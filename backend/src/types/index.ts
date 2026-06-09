export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'provider' | 'admin';
  specialty?: string;
  is_active: boolean;
  created_at: string;
}

export interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  created_at: string;
}

export interface Template {
  id: string;
  name: string;
  description?: string;
  system_prompt: string;
  encounter_type?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface SOAPNote {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  icd10_codes?: ICD10Code[];
}

export interface ICD10Code {
  code: string;
  description: string;
  confidence?: 'high' | 'medium' | 'low';
}

export interface Encounter {
  id: string;
  patient_id: string;
  provider_id: string;
  template_id?: string;
  transcript?: string;
  draft_json?: SOAPNote;
  status: 'draft' | 'finalized';
  encounter_date: string;
  created_at: string;
  updated_at: string;
}

export interface NoteVersion {
  id: string;
  encounter_id: string;
  version_number: number;
  content: SOAPNote;
  saved_by: string;
  saved_by_name?: string;
  created_at: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'provider' | 'admin';
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}
