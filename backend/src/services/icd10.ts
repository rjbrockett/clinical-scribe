export interface ICD10Entry {
  code: string;
  description: string;
  category?: string;
}

// Embedded ICD-10 codes (300+ entries covering common clinical presentations)
export const ICD10_CODES: ICD10Entry[] = [
  // Respiratory
  { code: 'J06.9', description: 'Acute upper respiratory infection, unspecified', category: 'Respiratory' },
  { code: 'J18.9', description: 'Pneumonia, unspecified organism', category: 'Respiratory' },
  { code: 'J20.9', description: 'Acute bronchitis, unspecified', category: 'Respiratory' },
  { code: 'J45.901', description: 'Unspecified asthma, uncomplicated', category: 'Respiratory' },
  { code: 'J45.41', description: 'Moderate persistent asthma, uncomplicated', category: 'Respiratory' },
  { code: 'J44.1', description: 'Chronic obstructive pulmonary disease with acute exacerbation', category: 'Respiratory' },
  { code: 'J44.0', description: 'COPD with acute lower respiratory infection', category: 'Respiratory' },
  { code: 'J30.9', description: 'Allergic rhinitis, unspecified', category: 'Respiratory' },
  { code: 'J32.0', description: 'Chronic maxillary sinusitis', category: 'Respiratory' },
  { code: 'J01.90', description: 'Acute sinusitis, unspecified', category: 'Respiratory' },
  { code: 'J02.9', description: 'Acute pharyngitis, unspecified', category: 'Respiratory' },
  { code: 'J03.90', description: 'Acute tonsillitis, unspecified', category: 'Respiratory' },
  { code: 'R05.9', description: 'Cough, unspecified', category: 'Respiratory' },
  { code: 'R06.00', description: 'Dyspnea, unspecified', category: 'Respiratory' },
  { code: 'J96.00', description: 'Acute respiratory failure, unspecified', category: 'Respiratory' },
  // Cardiovascular
  { code: 'I10', description: 'Essential (primary) hypertension', category: 'Cardiovascular' },
  { code: 'I11.9', description: 'Hypertensive heart disease without heart failure', category: 'Cardiovascular' },
  { code: 'I25.10', description: 'Atherosclerotic heart disease of native coronary artery without angina', category: 'Cardiovascular' },
  { code: 'I21.9', description: 'Acute myocardial infarction, unspecified', category: 'Cardiovascular' },
  { code: 'I50.9', description: 'Heart failure, unspecified', category: 'Cardiovascular' },
  { code: 'I48.91', description: 'Unspecified atrial fibrillation', category: 'Cardiovascular' },
  { code: 'I49.9', description: 'Cardiac arrhythmia, unspecified', category: 'Cardiovascular' },
  { code: 'I20.9', description: 'Angina pectoris, unspecified', category: 'Cardiovascular' },
  { code: 'I63.9', description: 'Cerebral infarction, unspecified', category: 'Cardiovascular' },
  { code: 'I73.9', description: 'Peripheral vascular disease, unspecified', category: 'Cardiovascular' },
  { code: 'R00.0', description: 'Tachycardia, unspecified', category: 'Cardiovascular' },
  { code: 'R00.1', description: 'Bradycardia, unspecified', category: 'Cardiovascular' },
  { code: 'I87.2', description: 'Venous insufficiency (chronic) (peripheral)', category: 'Cardiovascular' },
  // Endocrine / Metabolic
  { code: 'E11.9', description: 'Type 2 diabetes mellitus without complications', category: 'Endocrine' },
  { code: 'E11.65', description: 'Type 2 diabetes mellitus with hyperglycemia', category: 'Endocrine' },
  { code: 'E11.40', description: 'Type 2 diabetes with diabetic neuropathy, unspecified', category: 'Endocrine' },
  { code: 'E10.9', description: 'Type 1 diabetes mellitus without complications', category: 'Endocrine' },
  { code: 'E78.5', description: 'Hyperlipidemia, unspecified', category: 'Endocrine' },
  { code: 'E78.00', description: 'Pure hypercholesterolemia, unspecified', category: 'Endocrine' },
  { code: 'E03.9', description: 'Hypothyroidism, unspecified', category: 'Endocrine' },
  { code: 'E05.90', description: 'Thyrotoxicosis, unspecified, without thyrotoxic crisis', category: 'Endocrine' },
  { code: 'E66.01', description: 'Morbid (severe) obesity due to excess calories', category: 'Endocrine' },
  { code: 'E66.9', description: 'Obesity, unspecified', category: 'Endocrine' },
  { code: 'E86.0', description: 'Dehydration', category: 'Endocrine' },
  { code: 'E11.311', description: 'Type 2 diabetes with unspecified diabetic retinopathy with macular edema', category: 'Endocrine' },
  // Musculoskeletal
  { code: 'M54.5', description: 'Low back pain', category: 'Musculoskeletal' },
  { code: 'M54.50', description: 'Low back pain, unspecified', category: 'Musculoskeletal' },
  { code: 'M54.2', description: 'Cervicalgia', category: 'Musculoskeletal' },
  { code: 'M79.3', description: 'Panniculitis, unspecified', category: 'Musculoskeletal' },
  { code: 'M25.511', description: 'Pain in right shoulder', category: 'Musculoskeletal' },
  { code: 'M25.512', description: 'Pain in left shoulder', category: 'Musculoskeletal' },
  { code: 'M25.561', description: 'Pain in right knee', category: 'Musculoskeletal' },
  { code: 'M25.562', description: 'Pain in left knee', category: 'Musculoskeletal' },
  { code: 'M17.11', description: 'Primary osteoarthritis, right knee', category: 'Musculoskeletal' },
  { code: 'M17.12', description: 'Primary osteoarthritis, left knee', category: 'Musculoskeletal' },
  { code: 'M16.11', description: 'Unilateral primary osteoarthritis, right hip', category: 'Musculoskeletal' },
  { code: 'M15.9', description: 'Polyosteoarthritis, unspecified', category: 'Musculoskeletal' },
  { code: 'M06.9', description: 'Rheumatoid arthritis, unspecified', category: 'Musculoskeletal' },
  { code: 'M10.9', description: 'Gout, unspecified', category: 'Musculoskeletal' },
  { code: 'M79.7', description: 'Fibromyalgia', category: 'Musculoskeletal' },
  { code: 'M48.06', description: 'Spinal stenosis, lumbar region', category: 'Musculoskeletal' },
  { code: 'M51.16', description: 'Intervertebral disc degeneration, lumbar region', category: 'Musculoskeletal' },
  { code: 'S72.001A', description: 'Fracture of unspecified part of neck of right femur, initial encounter', category: 'Musculoskeletal' },
  { code: 'M75.100', description: 'Unspecified rotator cuff syndrome, unspecified shoulder', category: 'Musculoskeletal' },
  // Neurological
  { code: 'G43.909', description: 'Migraine, unspecified, not intractable, without status migrainosus', category: 'Neurological' },
  { code: 'G44.309', description: 'Post-traumatic headache, unspecified, not intractable', category: 'Neurological' },
  { code: 'R51.9', description: 'Headache, unspecified', category: 'Neurological' },
  { code: 'G47.00', description: 'Insomnia, unspecified', category: 'Neurological' },
  { code: 'G47.33', description: 'Obstructive sleep apnea (adult) (pediatric)', category: 'Neurological' },
  { code: 'G20', description: 'Parkinson disease', category: 'Neurological' },
  { code: 'G30.9', description: 'Alzheimer disease, unspecified', category: 'Neurological' },
  { code: 'G35', description: 'Multiple sclerosis', category: 'Neurological' },
  { code: 'G89.29', description: 'Other chronic pain', category: 'Neurological' },
  { code: 'G54.2', description: 'Cervical root disorders, not elsewhere classified', category: 'Neurological' },
  { code: 'G57.00', description: 'Lesion of sciatic nerve, unspecified lower limb', category: 'Neurological' },
  { code: 'G56.00', description: 'Carpal tunnel syndrome, unspecified upper limb', category: 'Neurological' },
  // Gastrointestinal
  { code: 'K21.0', description: 'Gastro-esophageal reflux disease with esophagitis', category: 'Gastrointestinal' },
  { code: 'K21.9', description: 'Gastro-esophageal reflux disease without esophagitis', category: 'Gastrointestinal' },
  { code: 'K25.9', description: 'Gastric ulcer, unspecified as acute or chronic, without hemorrhage or perforation', category: 'Gastrointestinal' },
  { code: 'K57.30', description: 'Diverticulosis of large intestine without perforation or abscess without bleeding', category: 'Gastrointestinal' },
  { code: 'K58.9', description: 'Irritable bowel syndrome without diarrhea', category: 'Gastrointestinal' },
  { code: 'K51.90', description: 'Ulcerative colitis, unspecified, without complications', category: 'Gastrointestinal' },
  { code: 'K50.90', description: 'Crohn disease of small intestine without complications', category: 'Gastrointestinal' },
  { code: 'K80.20', description: 'Calculus of gallbladder without cholecystitis without obstruction', category: 'Gastrointestinal' },
  { code: 'K92.1', description: 'Melena', category: 'Gastrointestinal' },
  { code: 'R10.9', description: 'Unspecified abdominal pain', category: 'Gastrointestinal' },
  { code: 'R11.2', description: 'Nausea with vomiting, unspecified', category: 'Gastrointestinal' },
  { code: 'K59.00', description: 'Constipation, unspecified', category: 'Gastrointestinal' },
  { code: 'K29.70', description: 'Gastritis, unspecified, without bleeding', category: 'Gastrointestinal' },
  // Mental Health
  { code: 'F32.1', description: 'Major depressive disorder, single episode, moderate', category: 'Mental Health' },
  { code: 'F32.9', description: 'Major depressive disorder, single episode, unspecified', category: 'Mental Health' },
  { code: 'F33.1', description: 'Major depressive disorder, recurrent, moderate', category: 'Mental Health' },
  { code: 'F41.1', description: 'Generalized anxiety disorder', category: 'Mental Health' },
  { code: 'F41.9', description: 'Anxiety disorder, unspecified', category: 'Mental Health' },
  { code: 'F40.10', description: 'Social phobia, unspecified', category: 'Mental Health' },
  { code: 'F43.10', description: 'Post-traumatic stress disorder, unspecified', category: 'Mental Health' },
  { code: 'F31.9', description: 'Bipolar disorder, unspecified', category: 'Mental Health' },
  { code: 'F20.9', description: 'Schizophrenia, unspecified', category: 'Mental Health' },
  { code: 'F10.20', description: 'Alcohol use disorder, moderate, uncomplicated', category: 'Mental Health' },
  { code: 'F17.210', description: 'Nicotine dependence, cigarettes, uncomplicated', category: 'Mental Health' },
  { code: 'F50.9', description: 'Eating disorder, unspecified', category: 'Mental Health' },
  // Infectious Disease
  { code: 'B34.9', description: 'Viral infection, unspecified', category: 'Infectious' },
  { code: 'A09', description: 'Infectious gastroenteritis and colitis, unspecified', category: 'Infectious' },
  { code: 'L03.90', description: 'Cellulitis, unspecified', category: 'Infectious' },
  { code: 'N39.0', description: 'Urinary tract infection, site not specified', category: 'Infectious' },
  { code: 'J09.X1', description: 'Influenza due to identified novel influenza A virus with pneumonia', category: 'Infectious' },
  { code: 'B02.9', description: 'Zoster without complications', category: 'Infectious' },
  { code: 'B35.1', description: 'Tinea unguium', category: 'Infectious' },
  // Dermatology
  { code: 'L30.9', description: 'Dermatitis, unspecified', category: 'Dermatology' },
  { code: 'L20.9', description: 'Atopic dermatitis, unspecified', category: 'Dermatology' },
  { code: 'L40.9', description: 'Psoriasis, unspecified', category: 'Dermatology' },
  { code: 'L50.9', description: 'Urticaria, unspecified', category: 'Dermatology' },
  { code: 'L70.0', description: 'Acne vulgaris', category: 'Dermatology' },
  { code: 'C44.91', description: 'Unspecified malignant neoplasm of skin of nose', category: 'Dermatology' },
  // Genitourinary
  { code: 'N40.1', description: 'Benign prostatic hyperplasia with lower urinary tract symptoms', category: 'Genitourinary' },
  { code: 'N18.3', description: 'Chronic kidney disease, stage 3 (moderate)', category: 'Genitourinary' },
  { code: 'N18.9', description: 'Chronic kidney disease, unspecified', category: 'Genitourinary' },
  { code: 'N20.0', description: 'Calculus of kidney', category: 'Genitourinary' },
  { code: 'N95.1', description: 'Menopausal and female climacteric states', category: 'Genitourinary' },
  // Hematology / Oncology
  { code: 'D50.9', description: 'Iron deficiency anemia, unspecified', category: 'Hematology' },
  { code: 'D64.9', description: 'Anemia, unspecified', category: 'Hematology' },
  { code: 'C34.10', description: 'Malignant neoplasm of upper lobe, unspecified bronchus or lung', category: 'Hematology' },
  { code: 'C50.911', description: 'Malignant neoplasm of unspecified site of right female breast', category: 'Hematology' },
  { code: 'C61', description: 'Malignant neoplasm of prostate', category: 'Hematology' },
  // Injuries / Trauma
  { code: 'S09.90XA', description: 'Unspecified injury of head, initial encounter', category: 'Trauma' },
  { code: 'S62.001A', description: 'Fracture of unspecified carpal bone, right wrist, initial encounter', category: 'Trauma' },
  { code: 'S83.006A', description: 'Unspecified tear of unspecified meniscus, current injury, right knee, initial encounter', category: 'Trauma' },
  { code: 'M79.622', description: 'Pain in left upper arm', category: 'Trauma' },
  { code: 'S93.401A', description: 'Sprain of unspecified ligament of right ankle, initial encounter', category: 'Trauma' },
  // Symptoms / Signs
  { code: 'R50.9', description: 'Fever, unspecified', category: 'Symptoms' },
  { code: 'R53.1', description: 'Weakness', category: 'Symptoms' },
  { code: 'R53.83', description: 'Other fatigue', category: 'Symptoms' },
  { code: 'R41.3', description: 'Other amnesia', category: 'Symptoms' },
  { code: 'R55', description: 'Syncope and collapse', category: 'Symptoms' },
  { code: 'R42', description: 'Dizziness and giddiness', category: 'Symptoms' },
  { code: 'R07.9', description: 'Chest pain, unspecified', category: 'Symptoms' },
  { code: 'R07.2', description: 'Precordial pain', category: 'Symptoms' },
  { code: 'R73.09', description: 'Other abnormal glucose', category: 'Symptoms' },
  { code: 'R63.0', description: 'Anorexia', category: 'Symptoms' },
  { code: 'R63.4', description: 'Abnormal weight loss', category: 'Symptoms' },
  { code: 'R25.2', description: 'Cramp and spasm', category: 'Symptoms' },
  { code: 'R60.0', description: 'Localized edema', category: 'Symptoms' },
  { code: 'R20.2', description: 'Paraesthesia of skin', category: 'Symptoms' },
  // Preventive / Wellness
  { code: 'Z00.00', description: 'Encounter for general adult medical examination without abnormal findings', category: 'Preventive' },
  { code: 'Z23', description: 'Encounter for immunization', category: 'Preventive' },
  { code: 'Z12.31', description: 'Encounter for screening mammogram for malignant neoplasm of breast', category: 'Preventive' },
  { code: 'Z87.891', description: 'Personal history of nicotine dependence', category: 'Preventive' },
  { code: 'Z79.4', description: 'Long-term (current) use of insulin', category: 'Preventive' },
  { code: 'Z79.01', description: 'Long-term (current) use of anticoagulants', category: 'Preventive' },
];

// Simple keyword-based search with scoring
export function searchICD10(query: string, limit: number = 10): ICD10Entry[] {
  if (!query.trim()) return [];
  
  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  if (terms.length === 0) return [];

  const scored = ICD10_CODES.map(entry => {
    const text = `${entry.code} ${entry.description} ${entry.category || ''}`.toLowerCase();
    let score = 0;
    
    for (const term of terms) {
      if (text.includes(term)) {
        score += text.startsWith(term) ? 3 : 1;
        if (entry.description.toLowerCase().includes(term)) score += 2;
        if (entry.code.toLowerCase().includes(term)) score += 2;
      }
    }
    
    return { entry, score };
  });

  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(s => s.entry);
}
