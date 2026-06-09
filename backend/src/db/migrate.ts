import { getPool } from './pool';
import * as bcrypt from 'bcryptjs';

async function migrate() {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('provider', 'admin')),
        specialty VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Patients table
    await client.query(`
      CREATE TABLE IF NOT EXISTS patients (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        date_of_birth DATE NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        CONSTRAINT patients_unique UNIQUE (first_name, last_name, date_of_birth)
      )
    `);

    // Templates table
    await client.query(`
      CREATE TABLE IF NOT EXISTS templates (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        system_prompt TEXT NOT NULL,
        encounter_type VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Encounters table
    await client.query(`
      CREATE TABLE IF NOT EXISTS encounters (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        patient_id UUID NOT NULL REFERENCES patients(id),
        provider_id UUID NOT NULL REFERENCES users(id),
        template_id UUID REFERENCES templates(id),
        transcript TEXT,
        draft_json JSONB,
        status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'finalized')),
        encounter_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Note versions (append-only audit trail)
    await client.query(`
      CREATE TABLE IF NOT EXISTS note_versions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        encounter_id UUID NOT NULL REFERENCES encounters(id),
        version_number INTEGER NOT NULL,
        content JSONB NOT NULL,
        saved_by UUID NOT NULL REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        CONSTRAINT note_versions_unique UNIQUE (encounter_id, version_number)
      )
    `);

    // Audit log
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id),
        action VARCHAR(100) NOT NULL,
        target_type VARCHAR(50),
        target_id UUID,
        payload JSONB,
        ip_address VARCHAR(45),
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Indexes
    await client.query(`CREATE INDEX IF NOT EXISTS idx_encounters_provider ON encounters(provider_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_encounters_patient ON encounters(patient_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_note_versions_encounter ON note_versions(encounter_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at DESC)`);

    // Seed default templates
    await client.query(`
      INSERT INTO templates (name, description, system_prompt, encounter_type) VALUES
      ('New Patient Evaluation', 'Comprehensive initial assessment', 
       'You are an expert medical scribe generating SOAP notes for a NEW PATIENT EVALUATION. This is the patient''s first visit. Be thorough in the Subjective section capturing chief complaint, HPI, PMH, PSH, medications, allergies, family history, and social history. The Objective section should note vital signs and complete physical exam findings mentioned. Assessment should include differential diagnosis considerations. Plan should be comprehensive with follow-up instructions. Use formal clinical language appropriate for a new patient chart.', 
       'new_patient'),
      ('Orthopedic Follow-Up', 'Orthopedic surgery or injury follow-up visit',
       'You are an expert medical scribe generating SOAP notes for an ORTHOPEDIC FOLLOW-UP visit. Focus on: range of motion, pain scores (0-10), functional status, surgical site if applicable, imaging results if mentioned, physical therapy progress, and medication efficacy. Use orthopedic-specific terminology. Plan section should address activity restrictions, PT orders, and imaging needs.',
       'ortho_followup'),
      ('Urgent Care Visit', 'Acute illness or injury urgent care encounter',
       'You are an expert medical scribe generating SOAP notes for an URGENT CARE VISIT. Be concise and action-oriented. Focus on the acute presenting complaint, relevant vitals, targeted physical exam, rapid assessment, and immediate treatment plan. Include disposition (discharge, admit, transfer) and return precautions in the Plan section.',
       'urgent_care'),
      ('Chronic Disease Management', 'Follow-up for ongoing chronic conditions',
       'You are an expert medical scribe generating SOAP notes for a CHRONIC DISEASE MANAGEMENT visit. Track disease progression, medication adherence and side effects, lab trends if mentioned, lifestyle modifications, and specialist referrals. Compare to prior visit findings where mentioned. Plan should address medication adjustments, lab orders, and care coordination.',
       'chronic_mgmt')
      ON CONFLICT DO NOTHING
    `);

    // Seed demo users
    const adminHash = await bcrypt.hash('Admin@123', 12);
    const providerHash1 = await bcrypt.hash('Provider@123', 12);
    const providerHash2 = await bcrypt.hash('Provider@123', 12);
    const providerHash3 = await bcrypt.hash('Provider@123', 12);

    await client.query(`
      INSERT INTO users (email, password_hash, full_name, role, specialty) VALUES
      ('admin@clinicscribe.com', $1, 'System Administrator', 'admin', NULL),
      ('dr.chen@clinicscribe.com', $2, 'Dr. Sarah Chen', 'provider', 'Internal Medicine'),
      ('dr.patel@clinicscribe.com', $3, 'Dr. Raj Patel', 'provider', 'Orthopedic Surgery'),
      ('dr.williams@clinicscribe.com', $4, 'Dr. Maya Williams', 'provider', 'Urgent Care')
      ON CONFLICT (email) DO NOTHING
    `, [adminHash, providerHash1, providerHash2, providerHash3]);

    await client.query('COMMIT');
    console.log('Migration completed successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

migrate().then(() => process.exit(0)).catch(() => process.exit(1));
