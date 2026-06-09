import Anthropic from '@anthropic-ai/sdk';
import { Response } from 'express';
import { queryOne, query } from '../db/pool';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

interface GenerateOptions {
  transcript: string;
  templatePrompt: string;
  patientId: string;
  providerId: string;
  encounterDate: string;
  res: Response;
}

const TOOLS: Anthropic.Tool[] = [
  {
    name: 'fetch_patient_history',
    description: 'Retrieves prior encounter notes for a returning patient to provide clinical context. Call this to check if the patient has prior visits before generating the note.',
    input_schema: {
      type: 'object' as const,
      properties: {
        patient_id: {
          type: 'string',
          description: 'The patient UUID to look up prior encounters for',
        },
      },
      required: ['patient_id'],
    },
  },
];

async function fetchPatientHistory(patientId: string, currentProviderId: string): Promise<string> {
  const rows = await query<any>(`
    SELECT 
      e.encounter_date,
      e.id as encounter_id,
      u.full_name as provider_name,
      nv.content
    FROM encounters e
    JOIN users u ON u.id = e.provider_id
    JOIN note_versions nv ON nv.encounter_id = e.id
    WHERE e.patient_id = $1
      AND e.status = 'finalized'
    ORDER BY nv.version_number DESC, e.encounter_date DESC
    LIMIT 5
  `, [patientId]);

  const seen = new Set<string>();
  const unique = rows.filter(r => {
    if (seen.has(r.encounter_id)) return false;
    seen.add(r.encounter_id);
    return true;
  });

  if (unique.length === 0) {
    return 'NO_PRIOR_HISTORY: This is a new patient with no prior encounters in the system.';
  }

  const summary = unique.map(row => {
    const note = row.content;
    return `--- Encounter: ${row.encounter_date} (Provider: ${row.provider_name}) ---
Subjective: ${note.subjective || 'N/A'}
Assessment: ${note.assessment || 'N/A'}
Plan: ${note.plan || 'N/A'}`;
  }).join('\n\n');

  return `PRIOR_ENCOUNTER_HISTORY (${unique.length} prior visits found):\n\n${summary}`;
}

export async function generateSOAPNote(options: GenerateOptions): Promise<void> {
  const { transcript, templatePrompt, patientId, providerId, encounterDate, res } = options;

  // Detect clinically empty transcript
  const clinicalKeywords = /patient|complaint|pain|symptom|history|exam|medication|diagnosis|treatment|bp|hr|temp|weight|fever|cough|nausea|fatigue|injury|follow.?up|assessment|vital/i;
  if (!clinicalKeywords.test(transcript) && transcript.split(' ').length < 15) {
    res.write(`data: ${JSON.stringify({ type: 'error', error: 'no_clinical_content', message: 'The transcript does not appear to contain clinically meaningful content. Please provide a patient encounter transcript or clinical observations.' })}\n\n`);
    res.end();
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const systemPrompt = `${templatePrompt}

You are generating a structured SOAP note. You MUST call the fetch_patient_history tool FIRST to check for prior patient encounters before writing the note.

After retrieving patient history (or confirming no prior history), generate the SOAP note in this EXACT JSON format:
{
  "subjective": "...",
  "objective": "...", 
  "assessment": "...",
  "plan": "...",
  "icd10_codes": [
    {"code": "X00.0", "description": "...", "confidence": "high|medium|low"}
  ]
}

Rules:
- Return ONLY the JSON object, no markdown, no extra text
- Include 1-5 ICD-10 codes semantically matched to the clinical content
- If prior history exists, reference relevant prior diagnoses/treatments in assessment/plan
- If NO_PRIOR_HISTORY, note this is a new patient
- Be clinically precise and professional
- Assessment must include at least one ICD-10 code with description`;

  const messages: Anthropic.MessageParam[] = [
    {
      role: 'user',
      content: `Please generate a SOAP note for the following encounter.\n\nEncounter Date: ${encounterDate}\nPatient ID (for history lookup): ${patientId}\n\nTranscript/Clinical Notes:\n${transcript}`,
    },
  ];

  try {
    let iterationCount = 0;
    const MAX_ITERATIONS = 5;

    while (iterationCount < MAX_ITERATIONS) {
      iterationCount++;

      const response = await client.messages.create({
        model: 'claude-sonnet-4-5',
        max_tokens: 2000,
        system: systemPrompt,
        tools: TOOLS,
        messages,
      });

      // Handle tool use
      if (response.stop_reason === 'tool_use') {
        const toolUseBlock = response.content.find(b => b.type === 'tool_use');
        if (toolUseBlock && toolUseBlock.type === 'tool_use' && toolUseBlock.name === 'fetch_patient_history') {
          res.write(`data: ${JSON.stringify({ type: 'status', message: 'Retrieving patient history...' })}\n\n`);
          
          const input = toolUseBlock.input as { patient_id: string };
          const history = await fetchPatientHistory(input.patient_id, providerId);
          
          const hasHistory = !history.startsWith('NO_PRIOR_HISTORY');
          res.write(`data: ${JSON.stringify({ 
            type: 'history_retrieved', 
            isReturningPatient: hasHistory,
            message: hasHistory ? 'Prior patient history found — context injected' : 'New patient — no prior history'
          })}\n\n`);

          messages.push({ role: 'assistant', content: response.content });
          messages.push({
            role: 'user',
            content: [{
              type: 'tool_result',
              tool_use_id: toolUseBlock.id,
              content: history,
            }],
          });
          continue;
        }
      }

      // Extract final text response
      const textBlock = response.content.find(b => b.type === 'text');
      if (textBlock && textBlock.type === 'text') {
        const rawText = textBlock.text.trim();
        
        // Stream character by character for visual effect
        res.write(`data: ${JSON.stringify({ type: 'start' })}\n\n`);
        
        try {
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (!jsonMatch) throw new Error('No JSON found');
          
          const parsed = JSON.parse(jsonMatch[0]);
          
          // Stream each section
          const sections = ['subjective', 'objective', 'assessment', 'plan'] as const;
          for (const section of sections) {
            if (parsed[section]) {
              const text = parsed[section] as string;
              const chunkSize = 20;
              for (let i = 0; i < text.length; i += chunkSize) {
                const chunk = text.slice(i, i + chunkSize);
                res.write(`data: ${JSON.stringify({ type: 'chunk', section, text: chunk })}\n\n`);
                await new Promise(r => setTimeout(r, 15));
              }
              res.write(`data: ${JSON.stringify({ type: 'section_complete', section })}\n\n`);
            }
          }

          res.write(`data: ${JSON.stringify({ type: 'complete', data: parsed })}\n\n`);
        } catch {
          res.write(`data: ${JSON.stringify({ type: 'error', error: 'parse_error', message: 'Failed to parse generated note. Please try again.' })}\n\n`);
        }
        break;
      }

      break;
    }
  } catch (err: any) {
    console.error('AI generation error:', err);
    res.write(`data: ${JSON.stringify({ type: 'error', error: 'generation_failed', message: 'Note generation failed. Please try again.' })}\n\n`);
  } finally {
    res.end();
  }
}

// ─── Red Flag Detection ───────────────────────────────────────────────────────

interface RedFlag {
  term: string;
  category: string;
  severity: 'critical' | 'high' | 'moderate';
}

const RED_FLAG_PATTERNS: Array<{ pattern: RegExp; category: string; severity: RedFlag['severity'] }> = [
  { pattern: /chest pain|chest tightness|crushing pain/i,          category: 'Cardiac',      severity: 'critical' },
  { pattern: /shortness of breath|can't breathe|respiratory distress/i, category: 'Respiratory', severity: 'critical' },
  { pattern: /stroke|facial droop|arm weakness|speech difficulty|FAST/i, category: 'Neurological', severity: 'critical' },
  { pattern: /suicidal|suicide|self.harm|kill myself/i,            category: 'Psychiatric',  severity: 'critical' },
  { pattern: /anaphylaxis|severe allergic|throat closing/i,        category: 'Allergic',     severity: 'critical' },
  { pattern: /sepsis|septic shock|high fever.*confusion/i,         category: 'Infectious',   severity: 'critical' },
  { pattern: /blood pressure.*[2-9]\d{2}|hypertensive crisis/i,   category: 'Cardiac',      severity: 'high' },
  { pattern: /blood sugar.*[3-9]\d{2}|glucose.*[3-9]\d{2}|hyperglycemic/i, category: 'Endocrine', severity: 'high' },
  { pattern: /unresponsive|unconscious|altered mental status/i,    category: 'Neurological', severity: 'critical' },
  { pattern: /severe abdominal pain|rigid abdomen|guarding/i,      category: 'Abdominal',    severity: 'high' },
  { pattern: /falls.*elderly|fall.*anticoagulant|head injury/i,    category: 'Trauma',       severity: 'high' },
  { pattern: /sudden vision loss|diplopia|blindness/i,             category: 'Neurological', severity: 'high' },
  { pattern: /hemoptysis|coughing blood/i,                         category: 'Pulmonary',    severity: 'high' },
  { pattern: /hematuria|blood in urine/i,                          category: 'Urological',   severity: 'moderate' },
  { pattern: /unexplained weight loss|night sweats.*fatigue/i,     category: 'Oncological',  severity: 'moderate' },
  { pattern: /new seizure|first seizure/i,                         category: 'Neurological', severity: 'high' },
  { pattern: /pediatric fever.*infant|febrile.*neonate/i,          category: 'Pediatric',    severity: 'high' },
];

export function detectRedFlags(transcript: string): RedFlag[] {
  const found: RedFlag[] = [];
  const seen = new Set<string>();

  for (const { pattern, category, severity } of RED_FLAG_PATTERNS) {
    const match = transcript.match(pattern);
    if (match) {
      const term = match[0];
      const key = category + term.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        found.push({ term, category, severity });
      }
    }
  }

  // Sort: critical first
  return found.sort((a, b) => {
    const order = { critical: 0, high: 1, moderate: 2 };
    return order[a.severity] - order[b.severity];
  });
}
