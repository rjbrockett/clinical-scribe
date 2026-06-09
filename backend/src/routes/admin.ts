import { Router, Request, Response } from 'express';
import * as bcrypt from 'bcryptjs';
import { query, queryOne } from '../db/pool';
import { verifyJWT, requireAdmin } from '../middleware/auth';
import { User, Template } from '../types';

const router = Router();
router.use(verifyJWT, requireAdmin);

// Get all encounters (admin view)
router.get('/encounters', async (req: Request, res: Response) => {
  const { provider_id, date_from, date_to, limit = 50, offset = 0 } = req.query;

  let where = 'WHERE 1=1';
  const params: any[] = [];

  if (provider_id) {
    params.push(provider_id);
    where += ` AND e.provider_id = $${params.length}`;
  }
  if (date_from) {
    params.push(date_from);
    where += ` AND e.encounter_date >= $${params.length}`;
  }
  if (date_to) {
    params.push(date_to);
    where += ` AND e.encounter_date <= $${params.length}`;
  }

  const encounters = await query<any>(`
    SELECT 
      e.*,
      p.first_name, p.last_name, p.date_of_birth,
      u.full_name as provider_name, u.specialty,
      t.name as template_name,
      (SELECT COUNT(*) FROM note_versions nv WHERE nv.encounter_id = e.id) as version_count
    FROM encounters e
    JOIN patients p ON p.id = e.patient_id
    JOIN users u ON u.id = e.provider_id
    LEFT JOIN templates t ON t.id = e.template_id
    ${where}
    ORDER BY e.updated_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `, [...params, limit, offset]);

  res.json({ encounters });
});

// Get all providers
router.get('/providers', async (req: Request, res: Response) => {
  const providers = await query<User>(`
    SELECT id, email, full_name, role, specialty, is_active, created_at
    FROM users
    ORDER BY role, full_name
  `);
  res.json({ providers });
});

// Create provider
router.post('/providers', async (req: Request, res: Response) => {
  const { email, password, full_name, specialty, role = 'provider' } = req.body;

  if (!email || !password || !full_name) {
    res.status(400).json({ error: 'Email, password, and name required' });
    return;
  }

  const hash = await bcrypt.hash(password, 12);
  
  const user = await queryOne<User>(`
    INSERT INTO users (email, password_hash, full_name, role, specialty)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, email, full_name, role, specialty, is_active, created_at
  `, [email.toLowerCase(), hash, full_name, role, specialty || null]);

  await query(
    'INSERT INTO audit_log (user_id, action, target_type, target_id) VALUES ($1, $2, $3, $4)',
    [req.user!.userId, 'create_provider', 'user', user!.id]
  );

  res.json({ user });
});

// Toggle provider active status
router.patch('/providers/:id/status', async (req: Request, res: Response) => {
  const { is_active } = req.body;
  
  if (req.params.id === req.user!.userId) {
    res.status(400).json({ error: 'Cannot deactivate your own account' });
    return;
  }

  const user = await queryOne<User>(`
    UPDATE users SET is_active = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING id, email, full_name, role, is_active
  `, [is_active, req.params.id]);

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  await query(
    'INSERT INTO audit_log (user_id, action, target_type, target_id, payload) VALUES ($1, $2, $3, $4, $5)',
    [req.user!.userId, is_active ? 'activate_provider' : 'deactivate_provider', 'user', req.params.id, JSON.stringify({ is_active })]
  );

  res.json({ user });
});

// Templates CRUD
router.get('/templates', async (req: Request, res: Response) => {
  const templates = await query<Template>('SELECT * FROM templates ORDER BY created_at DESC');
  res.json({ templates });
});

router.post('/templates', async (req: Request, res: Response) => {
  const { name, description, system_prompt, encounter_type } = req.body;

  if (!name || !system_prompt) {
    res.status(400).json({ error: 'Name and system prompt required' });
    return;
  }

  const template = await queryOne<Template>(`
    INSERT INTO templates (name, description, system_prompt, encounter_type, created_by)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `, [name, description || null, system_prompt, encounter_type || null, req.user!.userId]);

  res.json({ template });
});

router.put('/templates/:id', async (req: Request, res: Response) => {
  const { name, description, system_prompt, encounter_type, is_active } = req.body;

  const template = await queryOne<Template>(`
    UPDATE templates 
    SET name = COALESCE($1, name),
        description = COALESCE($2, description),
        system_prompt = COALESCE($3, system_prompt),
        encounter_type = COALESCE($4, encounter_type),
        is_active = COALESCE($5, is_active),
        updated_at = NOW()
    WHERE id = $6
    RETURNING *
  `, [name, description, system_prompt, encounter_type, is_active, req.params.id]);

  if (!template) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }

  res.json({ template });
});

router.delete('/templates/:id', async (req: Request, res: Response) => {
  await query('DELETE FROM templates WHERE id = $1', [req.params.id]);
  res.json({ message: 'Template deleted' });
});

export default router;
