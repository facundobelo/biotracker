import OpenAI from 'openai';

export interface ExtractedBiomarker {
  name: string;
  value: number;
  unit: string;
  refMin: number | null;
  refMax: number | null;
}

export interface ExtractionResult {
  biomarkers: ExtractedBiomarker[];
  studyDate: string | null;
  laboratoryName: string | null;
}

const EXTRACTION_PROMPT = `Eres un experto en análisis clínicos. Extrae TODOS los biomarcadores/análisis del siguiente texto de un estudio de laboratorio.

Para cada biomarcador encontrado, extrae:
- name: nombre del análisis (ej: "Glucemia", "Colesterol Total", "Hemoglobina")
- value: valor numérico del resultado
- unit: unidad de medida (ej: "mg/dL", "g/L", "%")
- refMin: valor mínimo de referencia (null si no está)
- refMax: valor máximo de referencia (null si no está)

También extrae:
- studyDate: fecha del estudio en formato YYYY-MM-DD (null si no se encuentra)
- laboratoryName: nombre del laboratorio (null si no se encuentra)

IMPORTANTE:
- Extrae TODOS los valores numéricos que sean resultados de análisis
- Los valores de referencia pueden aparecer como "70-100", "< 200", "> 40", "V.R.: 0.5-4.5", etc.
- Ignora encabezados, datos del paciente, y texto que no sea resultados
- Si un valor usa coma como decimal (ej: "1,5"), conviértelo a punto (1.5)

Responde SOLO con un JSON válido con esta estructura:
{
  "biomarkers": [...],
  "studyDate": "YYYY-MM-DD" o null,
  "laboratoryName": "nombre" o null
}`;

export async function extractBiomarkersWithAI(
  text: string,
  apiKey: string
): Promise<ExtractionResult> {
  const openai = new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true,
  });

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: EXTRACTION_PROMPT,
      },
      {
        role: 'user',
        content: `Texto del estudio:\n\n${text}`,
      },
    ],
    temperature: 0,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No se recibió respuesta de la IA');
  }

  try {
    const result = JSON.parse(content) as ExtractionResult;
    return result;
  } catch {
    throw new Error('Error al procesar la respuesta de la IA');
  }
}

// Función para guardar la API key en localStorage
export function saveApiKey(key: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('openai_api_key', key);
  }
}

// Función para obtener la API key de localStorage
export function getApiKey(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('openai_api_key');
  }
  return null;
}

// Función para eliminar la API key
export function clearApiKey(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('openai_api_key');
  }
}
