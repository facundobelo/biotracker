import { normalizeBiomarkerName } from './biomarker-dictionary';
import type { Biomarker } from './db';

export interface ParsedBiomarker {
  name: string;
  normalizedName: string;
  value: number;
  unit: string;
  refMin: number | null;
  refMax: number | null;
}

// Patrones de extracción para laboratorios argentinos
const patterns = [
  // Formato 1: Nombre con espacios + valor + unidad + rango (min - max)
  // "Glucemia                95        mg/dL       70 - 100"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s\d\(\)\-\/]+?)\s{2,}(\d+[.,]?\d*)\s+([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³]+)?)\s+(\d+[.,]?\d*)\s*[-–aA]\s*(\d+[.,]?\d*)/,

  // Formato 2: Nombre: valor unidad (Ref: min-max) o (min - max)
  // "Colesterol Total: 185 mg/dL (Ref: 0-200)"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s\d\(\)\-\/]+?):\s*(\d+[.,]?\d*)\s*([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³]+)?)\s*\((?:[Rr]ef:?\s*)?(\d+[.,]?\d*)\s*[-–]\s*(\d+[.,]?\d*)\)/,

  // Formato 3: Con "menor que" para valores límite
  // "Triglicéridos    280    mg/dL    < 150"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s\d\(\)\-\/]+?)\s{2,}(\d+[.,]?\d*)\s+([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³]+)?)\s+<\s*(\d+[.,]?\d*)/,

  // Formato 4: Con "mayor que" para valores mínimos
  // "HDL Colesterol    45    mg/dL    > 40"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s\d\(\)\-\/]+?)\s{2,}(\d+[.,]?\d*)\s+([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³]+)?)\s+>\s*(\d+[.,]?\d*)/,

  // Formato 5: Valor Referencia en columnas separadas
  // "Hemoglobina    14.5    g/dL    V.R.: 12.0 - 16.0"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s\d\(\)\-\/]+?)\s{2,}(\d+[.,]?\d*)\s+([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³]+)?)\s+(?:V\.?R\.?:?\s*|Ref\.?:?\s*)(\d+[.,]?\d*)\s*[-–]\s*(\d+[.,]?\d*)/,

  // Formato 6: Simple con rango al final
  // "TSH  2.5  mUI/L  0.4-4.0"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s\d\(\)\-\/]+?)\s+(\d+[.,]?\d*)\s+([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³]+)?)\s+(\d+[.,]?\d*)\s*[-–]\s*(\d+[.,]?\d*)/,

  // Formato 7: Separado por tabs o muchos espacios sin rango explícito
  // "Glucemia en ayunas    98    mg/dL"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s\d\(\)]+?)\s{2,}(\d+[.,]?\d*)\s+([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³µμ]+)?)\s*$/,

  // Formato 8: Con resultado y unidad pegados
  // "Colesterol HDL 55mg/dL 40-60"
  /^[\*\s]*([A-Za-záéíóúñÁÉÍÓÚÑü\s]+?)\s+(\d+[.,]?\d*)([a-zA-Z%\/³µμ]+(?:\/[a-zA-Z³]+)?)\s+(\d+[.,]?\d*)\s*[-–]\s*(\d+[.,]?\d*)/,
];

function parseNumber(str: string): number {
  // Manejar formato argentino (coma como decimal, punto como miles)
  let cleaned = str.trim();

  // Si tiene coma y punto, asumimos formato 1.234,56
  if (cleaned.includes('.') && cleaned.includes(',')) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    // Solo coma, asumimos decimal
    cleaned = cleaned.replace(',', '.');
  }

  return parseFloat(cleaned);
}

function extractBiomarkersFromText(text: string): ParsedBiomarker[] {
  const results: ParsedBiomarker[] = [];
  const lines = text.split('\n');
  const seen = new Set<string>();

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.length < 5) continue;

    // Saltar líneas que son claramente encabezados o metadatos
    if (/^(fecha|paciente|doctor|médico|laboratorio|muestra|página|page)/i.test(trimmedLine)) {
      continue;
    }

    for (const pattern of patterns) {
      const match = trimmedLine.match(pattern);
      if (match) {
        const name = match[1].trim();
        const value = parseNumber(match[2]);
        const unit = match[3]?.trim() || '';

        // Determinar min/max según el patrón
        let refMin: number | null = null;
        let refMax: number | null = null;

        if (match[4] && match[5]) {
          // Tiene min y max
          refMin = parseNumber(match[4]);
          refMax = parseNumber(match[5]);
        } else if (match[4]) {
          // Solo tiene un valor de referencia
          if (trimmedLine.includes('<')) {
            refMax = parseNumber(match[4]);
          } else if (trimmedLine.includes('>')) {
            refMin = parseNumber(match[4]);
          }
        }

        // Validar que el nombre sea razonable
        if (name.length < 2 || name.length > 60) continue;
        if (isNaN(value)) continue;
        // Validar que el nombre no sea solo números
        if (/^\d+$/.test(name)) continue;

        const normalizedName = normalizeBiomarkerName(name);

        // Evitar duplicados en el mismo documento
        const key = `${normalizedName}-${value}`;
        if (seen.has(key)) continue;
        seen.add(key);

        results.push({
          name,
          normalizedName,
          value,
          unit,
          refMin,
          refMax,
        });

        break; // No seguir probando patrones para esta línea
      }
    }
  }

  return results;
}

// Función para extraer la fecha del estudio del PDF
function extractDateFromText(text: string): Date | null {
  // Patrones comunes de fecha en documentos argentinos
  const datePatterns = [
    // "Fecha: 15/03/2024" o "Fecha de extracción: 15/03/2024"
    /(?:fecha|date|emisi[oó]n|extracci[oó]n|toma)[:\s]+(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/i,
    // DD/MM/YYYY o DD-MM-YYYY al inicio de línea
    /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/m,
    // DD de Mes de YYYY
    /(\d{1,2})\s+de\s+([a-zA-Z]+)\s+(?:de\s+)?(\d{4})/i,
    // YYYY-MM-DD (formato ISO)
    /(\d{4})-(\d{2})-(\d{2})/,
    // Cualquier fecha DD/MM/YYYY en el texto
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/,
  ];

  const months: Record<string, number> = {
    'enero': 0, 'febrero': 1, 'marzo': 2, 'abril': 3,
    'mayo': 4, 'junio': 5, 'julio': 6, 'agosto': 7,
    'septiembre': 8, 'octubre': 9, 'noviembre': 10, 'diciembre': 11,
    'ene': 0, 'feb': 1, 'mar': 2, 'abr': 3,
    'may': 4, 'jun': 5, 'jul': 6, 'ago': 7,
    'sep': 8, 'oct': 9, 'nov': 10, 'dic': 11,
  };

  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      // Formato YYYY-MM-DD
      if (pattern.source.includes('(\\d{4})-(\\d{2})-(\\d{2})')) {
        const year = parseInt(match[1]);
        const month = parseInt(match[2]) - 1;
        const day = parseInt(match[3]);
        if (day >= 1 && day <= 31 && month >= 0 && month <= 11 && year >= 1900 && year <= 2100) {
          return new Date(year, month, day);
        }
      }
      // Formato con nombre de mes
      else if (match[2] && isNaN(parseInt(match[2]))) {
        const day = parseInt(match[1]);
        const month = months[match[2].toLowerCase()];
        const year = parseInt(match[3]);
        if (month !== undefined && day >= 1 && day <= 31 && year >= 1900 && year <= 2100) {
          return new Date(year, month, day);
        }
      }
      // Formato numérico DD/MM/YYYY
      else {
        const day = parseInt(match[1]);
        const month = parseInt(match[2]) - 1;
        let year = parseInt(match[3]);
        // Manejar años de 2 dígitos
        if (year < 100) {
          year = year > 50 ? 1900 + year : 2000 + year;
        }
        if (day >= 1 && day <= 31 && month >= 0 && month <= 11 && year >= 1900 && year <= 2100) {
          return new Date(year, month, day);
        }
      }
    }
  }

  return null;
}

// Dynamic import of pdfjs-dist to avoid SSR issues
async function getPdfJs() {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf');
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
  return pdfjsLib;
}

export async function extractTextFromPDF(file: File): Promise<string> {
  const pdfjsLib = await getPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();

    // Reconstruir el texto preservando la estructura de líneas
    let lastY: number | null = null;
    let lineText = '';

    for (const item of textContent.items) {
      const textItem = item as { str: string; transform: number[] };
      const currentY = textItem.transform[5];

      // Si cambió la posición Y significativamente, es una nueva línea
      if (lastY !== null && Math.abs(currentY - lastY) > 5) {
        fullText += lineText.trim() + '\n';
        lineText = '';
      }

      lineText += textItem.str + ' ';
      lastY = currentY;
    }

    if (lineText.trim()) {
      fullText += lineText.trim() + '\n';
    }

    fullText += '\n';
  }

  return fullText;
}

export async function parsePDF(file: File): Promise<{
  biomarkers: Omit<Biomarker, 'id' | 'studyId' | 'date'>[];
  extractedDate: Date | null;
  rawText: string;
}> {
  const rawText = await extractTextFromPDF(file);
  const extractedDate = extractDateFromText(rawText);
  const parsed = extractBiomarkersFromText(rawText);

  const biomarkers = parsed.map(p => ({
    name: p.name,
    normalizedName: p.normalizedName,
    value: p.value,
    unit: p.unit,
    refMin: p.refMin,
    refMax: p.refMax,
  }));

  return { biomarkers, extractedDate, rawText };
}
