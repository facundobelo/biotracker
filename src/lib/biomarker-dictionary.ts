// Diccionario de normalización de nombres de biomarcadores
// Mapea variantes comunes a un nombre canónico

export const biomarkerSynonyms: Record<string, string[]> = {
  'Glucosa': [
    'Glucemia', 'Glucosa en sangre', 'Glucosa basal', 'Glicemia',
    'Glucemia basal', 'Glucose', 'Blood glucose'
  ],
  'Colesterol Total': [
    'Colesterol', 'Cholesterol', 'Colesterol sérico', 'CT'
  ],
  'Colesterol HDL': [
    'HDL', 'HDL-Colesterol', 'HDL Colesterol', 'Colesterol HDL',
    'High density lipoprotein', 'HDL-C'
  ],
  'Colesterol LDL': [
    'LDL', 'LDL-Colesterol', 'LDL Colesterol', 'Colesterol LDL',
    'Low density lipoprotein', 'LDL-C', 'LDL calculado'
  ],
  'Triglicéridos': [
    'Trigliceridos', 'Triglycerides', 'TG', 'Triacilgliceroles'
  ],
  'Hemoglobina': [
    'Hb', 'HGB', 'Hemoglobin'
  ],
  'Hemoglobina Glicosilada': [
    'HbA1c', 'A1C', 'Hemoglobina A1c', 'Hemoglobina glucosilada',
    'Glycated hemoglobin', 'HBA1C'
  ],
  'Hematocrito': [
    'Hcto', 'HCT', 'Hto'
  ],
  'Glóbulos Rojos': [
    'Eritrocitos', 'GR', 'RBC', 'Red blood cells', 'Hematies'
  ],
  'Glóbulos Blancos': [
    'Leucocitos', 'GB', 'WBC', 'White blood cells'
  ],
  'Plaquetas': [
    'PLT', 'Platelets', 'Trombocitos', 'Recuento de plaquetas'
  ],
  'Creatinina': [
    'Creatinine', 'Creat'
  ],
  'Urea': [
    'BUN', 'Nitrógeno ureico', 'Urea en sangre'
  ],
  'Ácido Úrico': [
    'Acido urico', 'Uric acid', 'Uricemia'
  ],
  'Bilirrubina Total': [
    'Bilirrubina', 'Total bilirubin', 'BT'
  ],
  'Bilirrubina Directa': [
    'Bilirrubina conjugada', 'Direct bilirubin', 'BD'
  ],
  'GOT/AST': [
    'GOT', 'AST', 'Aspartato aminotransferasa', 'TGO', 'SGOT'
  ],
  'GPT/ALT': [
    'GPT', 'ALT', 'Alanina aminotransferasa', 'TGP', 'SGPT'
  ],
  'Fosfatasa Alcalina': [
    'FAL', 'ALP', 'Alkaline phosphatase', 'FA'
  ],
  'GGT': [
    'Gamma GT', 'Gamma glutamil transferasa', 'γ-GT', 'GGTP'
  ],
  'TSH': [
    'Tirotropina', 'Thyroid stimulating hormone', 'Hormona tiroestimulante'
  ],
  'T4 Libre': [
    'T4L', 'Free T4', 'Tiroxina libre', 'FT4'
  ],
  'T3': [
    'Triyodotironina', 'T3 total'
  ],
  'Vitamina D': [
    '25-OH Vitamina D', 'Vitamina D3', '25-hidroxivitamina D',
    'Calcidiol', '25(OH)D'
  ],
  'Vitamina B12': [
    'Cobalamina', 'B12', 'Cianocobalamina'
  ],
  'Hierro': [
    'Hierro sérico', 'Fe', 'Iron', 'Ferremia'
  ],
  'Ferritina': [
    'Ferritin'
  ],
  'Calcio': [
    'Ca', 'Calcium', 'Calcemia'
  ],
  'Sodio': [
    'Na', 'Sodium', 'Natremia'
  ],
  'Potasio': [
    'K', 'Potassium', 'Kalemia'
  ],
  'PSA': [
    'Antígeno prostático específico', 'PSA total', 'Prostate specific antigen'
  ],
};

// Crear mapa inverso para búsqueda rápida
const normalizeMap = new Map<string, string>();

for (const [canonical, synonyms] of Object.entries(biomarkerSynonyms)) {
  // El nombre canónico se mapea a sí mismo
  normalizeMap.set(canonical.toLowerCase(), canonical);

  // Cada sinónimo se mapea al nombre canónico
  for (const synonym of synonyms) {
    normalizeMap.set(synonym.toLowerCase(), canonical);
  }
}

export function normalizeBiomarkerName(name: string): string {
  const cleaned = name.trim().toLowerCase();
  return normalizeMap.get(cleaned) || name.trim();
}

// Categorías para agrupar biomarcadores en la UI
export const biomarkerCategories: Record<string, string[]> = {
  'Perfil Lipídico': ['Colesterol Total', 'Colesterol HDL', 'Colesterol LDL', 'Triglicéridos'],
  'Glucemia': ['Glucosa', 'Hemoglobina Glicosilada'],
  'Hemograma': ['Hemoglobina', 'Hematocrito', 'Glóbulos Rojos', 'Glóbulos Blancos', 'Plaquetas'],
  'Función Renal': ['Creatinina', 'Urea', 'Ácido Úrico'],
  'Función Hepática': ['Bilirrubina Total', 'Bilirrubina Directa', 'GOT/AST', 'GPT/ALT', 'Fosfatasa Alcalina', 'GGT'],
  'Tiroides': ['TSH', 'T4 Libre', 'T3'],
  'Vitaminas y Minerales': ['Vitamina D', 'Vitamina B12', 'Hierro', 'Ferritina', 'Calcio', 'Sodio', 'Potasio'],
};

export function getBiomarkerCategory(normalizedName: string): string | null {
  for (const [category, biomarkers] of Object.entries(biomarkerCategories)) {
    if (biomarkers.includes(normalizedName)) {
      return category;
    }
  }
  return null;
}
