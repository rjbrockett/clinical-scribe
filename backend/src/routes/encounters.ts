import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne } from '../db/pool';
import { verifyJWT, requireRole } from '../middleware/auth';
import { generateSOAPNote } from '../services/ai';
import { Encounter, Patient, NoteVersion, SOAPNote } from '../types';

const router = Router();
router.use(verifyJWT);

// Get or create patient, start encounter
router.post('/start', async (req: Request, res: Response) => {
  const { first_name, last_name, date_of_birth, template_id } = req.body;
  const providerId = req.user!.userId;

  if (!first_name || !last_name || !date_of_birth) {
    res.status(400).json({ error: 'Patient name and date of birth required' });
    return;
  }

  // Upsert patient
  const patient = await queryOne<Patient>(`
    INSERT INTO patients (first_name, last_name, date_of_birth)
    VALUES ($1, $2, $3)
    ON CONFLICT (first_name, last_name, date_of_birth) DO UPDATE SET first_name = EXCLUDED.first_name
    RETURNING *
  `, [first_name.trim(), last_name.trim(), date_of_birth]);

  if (!patient) {
    res.status(500).json({ error: 'Failed to create patient' });
    return;
  }

  // Check for in-progress draft for this patient/provider
  const existingDraft = await queryOne<Encounter>(`
    SELECT * FROM encounters 
    WHERE patient_id = $1 AND provider_id = $2 AND status = 'draft'
    ORDER BY updated_at DESC LIMIT 1
  `, [patient.id, providerId]);

  if (existingDraft) {
    res.json({ encounter: existingDraft, patient, resumed: true });
    return;
  }

  // Create new encounter
  const encounter = await queryOne<Encounter>(`
    INSERT INTO encounters (patient_id, provider_id, template_id)
    VALUES ($1, $2, $3)
    RETURNING *
  `, [patient.id, providerId, template_id || null]);

  res.json({ encounter, patient, resumed: false });
});

// Get provider's encounters list
router.get('/', async (req: Request, res: Response) => {
  const providerId = req.user!.userId;
  const { status, limit = 20, offset = 0 } = req.query;

  let whereClause = 'WHERE e.provider_id = $1';
  const params: any[] = [providerId];

  if (status) {
    params.push(status);
    whereClause += ` AND e.status = $${params.length}`;
  }

  const encounters = await query<any>(`
    SELECT 
      e.*,
      p.first_name, p.last_name, p.date_of_birth,
      t.name as template_name,
      (SELECT COUNT(*) FROM note_versions nv WHERE nv.encounter_id = e.id) as version_count
    FROM encounters e
    JOIN patients p ON p.id = e.patient_id
    LEFT JOIN templates t ON t.id = e.template_id
    ${whereClause}
    ORDER BY e.updated_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `, [...params, limit, offset]);

  res.json({ encounters });
});

// Get a single encounter
router.get('/:id', async (req: Request, res: Response) => {
  const providerId = req.user!.userId;
  const isAdmin = req.user!.role === 'admin';

  const encounter = await queryOne<any>(`
    SELECT 
      e.*,
      p.first_name, p.last_name, p.date_of_birth,
      t.name as template_name, t.system_prompt as template_prompt
    FROM encounters e
    JOIN patients p ON p.id = e.patient_id
    LEFT JOIN templates t ON t.id = e.template_id
    WHERE e.id = $1 ${isAdmin ? '' : 'AND e.provider_id = $2'}
  `, isAdmin ? [req.params.id] : [req.params.id, providerId]);

  if (!encounter) {
    res.status(404).json({ error: 'Encounter not found' });
    return;
  }

  res.json({ encounter });
});

// Auto-save draft
router.patch('/:id/draft', async (req: Request, res: Response) => {
  const { transcript, draft_json, template_id } = req.body;
  const providerId = req.user!.userId;

  // Verify provider owns this encounter
  const encounter = await queryOne<Encounter>(
    'SELECT * FROM encounters WHERE id = $1 AND provider_id = $2 AND status = $3',
    [req.params.id, providerId, 'draft']
  );

  if (!encounter) {
    res.status(404).json({ error: 'Draft encounter not found' });
    return;
  }

  const updated = await queryOne<Encounter>(`
    UPDATE encounters 
    SET transcript = COALESCE($1, transcript),
        draft_json = COALESCE($2, draft_json),
        template_id = COALESCE($3, template_id),
        updated_at = NOW()
    WHERE id = $4
    RETURNING *
  `, [transcript || null, draft_json ? JSON.stringify(draft_json) : null, template_id || null, req.params.id]);

  res.json({ encounter: updated });
});

// Generate SOAP note (SSE streaming)
router.post('/:id/generate', async (req: Request, res: Response) => {
  const providerId = req.user!.userId;
  
  const encounter = await queryOne<any>(`
    SELECT e.*, t.system_prompt as template_prompt
    FROM encounters e
    LEFT JOIN templates t ON t.id = e.template_id
    WHERE e.id = $1 AND e.provider_id = $2
  `, [req.params.id, providerId]);

  if (!encounter) {
    res.status(404).json({ error: 'Encounter not found' });
    return;
  }

  const transcript = req.body.transcript || encounter.transcript;
  if (!transcript) {
    res.status(400).json({ error: 'No transcript provided' });
    return;
  }

  const defaultTemplate = `You are an expert medical scribe generating professional SOAP notes. Use precise clinical language appropriate for medical records.`;

  await generateSOAPNote({
    transcript,
    templatePrompt: encounter.template_prompt || defaultTemplate,
    patientId: encounter.patient_id,
    providerId,
    encounterDate: encounter.encounter_date,
    res,
  });
});

// Save finalized note (creates new version)
router.post('/:id/save', async (req: Request, res: Response) => {
  const { content } = req.body;
  const providerId = req.user!.userId;

  if (!content) {
    res.status(400).json({ error: 'Note content required' });
    return;
  }

  const encounter = await queryOne<Encounter>(
    'SELECT * FROM encounters WHERE id = $1 AND provider_id = $2',
    [req.params.id, providerId]
  );

  if (!encounter) {
    res.status(404).json({ error: 'Encounter not found' });
    return;
  }

  // Get next version number
  const lastVersion = await queryOne<{ max_ver: number }>(
    'SELECT COALESCE(MAX(version_number), 0) as max_ver FROM note_versions WHERE encounter_id = $1',
    [req.params.id]
  );

  const versionNumber = (lastVersion?.max_ver || 0) + 1;

  // Insert new version (never update old ones)
  const version = await queryOne<NoteVersion>(`
    INSERT INTO note_versions (encounter_id, version_number, content, saved_by)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `, [req.params.id, versionNumber, JSON.stringify(content), providerId]);

  // Update encounter status and draft
  await query(`
    UPDATE encounters 
    SET status = 'finalized', draft_json = $1, updated_at = NOW()
    WHERE id = $2
  `, [JSON.stringify(content), req.params.id]);

  await query(
    'INSERT INTO audit_log (user_id, action, target_type, target_id, payload) VALUES ($1, $2, $3, $4, $5)',
    [providerId, 'save_note', 'encounter', req.params.id, JSON.stringify({ version: versionNumber })]
  );

  res.json({ version, versionNumber });
});

// Get version history
router.get('/:id/versions', async (req: Request, res: Response) => {
  const providerId = req.user!.userId;
  const isAdmin = req.user!.role === 'admin';

  const encounter = await queryOne<Encounter>(
    `SELECT * FROM encounters WHERE id = $1 ${isAdmin ? '' : 'AND provider_id = $2'}`,
    isAdmin ? [req.params.id] : [req.params.id, providerId]
  );

  if (!encounter) {
    res.status(404).json({ error: 'Encounter not found' });
    return;
  }

  const versions = await query<NoteVersion>(`
    SELECT nv.*, u.full_name as saved_by_name
    FROM note_versions nv
    JOIN users u ON u.id = nv.saved_by
    WHERE nv.encounter_id = $1
    ORDER BY nv.version_number DESC
  `, [req.params.id]);

  res.json({ versions });
});

export default router;

// Red flag pre-scan (runs before generation, no AI call needed)
router.post('/:id/scan', async (req: Request, res: Response) => {
  const { transcript } = req.body;
  if (!transcript) { res.status(400).json({ flags: [] }); return; }

  const { detectRedFlags } = await import('../services/ai');
  const flags = detectRedFlags(transcript);
  res.json({ flags });
});
