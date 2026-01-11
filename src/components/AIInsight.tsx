'use client';

import { useEffect, useState } from 'react';
import { Brain, Loader2, AlertCircle, RefreshCw, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getApiKey } from '@/lib/supabase/db';
import type { Biomarker } from '@/lib/supabase/types';
import OpenAI from 'openai';

interface AIInsightProps {
  biomarkers: Biomarker[];
}

interface InterpretationResult {
  resumen: {
    estado: 'excelente' | 'bueno' | 'atencion' | 'urgente';
    mensaje: string;
  };
  hallazgos: Array<{
    titulo: string;
    tipo: 'ok' | 'leve' | 'moderado' | 'importante';
    explicacion: string;
  }>;
  recomendacion: string;
}

const INTERPRETATION_PROMPT = `Eres un médico clínico experimentado. Analizás resultados de laboratorio de forma PROFUNDA y CONTEXTUAL.

TU ANÁLISIS DEBE SER INTELIGENTE:

1. **Cruza valores relacionados**:
   - Bilirrubina elevada + TGO/TGP/FA normales = probablemente Gilbert (benigno), NO problema hepático
   - Colesterol total alto + HDL alto + LDL normal = perfil lipídico favorable a pesar del total
   - Ferritina baja + hemoglobina normal = reservas bajas pero sin anemia actual
   - Creatinina levemente alta + urea normal = probablemente masa muscular, no daño renal
   - TSH levemente alta + T4 normal = hipotiroidismo subclínico, generalmente no requiere tratamiento
   - Glucosa 100-110 + HbA1c normal = no hay diabetes, quizás no estaba en ayunas completo
   - Plaquetas levemente bajas aisladas = frecuentemente variación normal
   - VCM alto + B12 y folato normales = probablemente sin significado clínico

2. **Evalúa la magnitud real**:
   - Apenas fuera del límite (1-10% afuera) = casi siempre insignificante
   - Moderadamente fuera (10-30%) = vale revisar pero raramente urgente
   - Muy alterado (>30-50%) = sí requiere atención médica

3. **Sé específico y útil**: No digas "consultá al médico" sin explicar por qué o si realmente es necesario.

RESPONDE EN ESTE JSON EXACTO:
{
  "resumen": {
    "estado": "excelente|bueno|atencion|urgente",
    "mensaje": "Una oración resumiendo el estado general"
  },
  "hallazgos": [
    {
      "titulo": "Nombre del hallazgo (ej: Perfil hepático, Bilirrubina)",
      "tipo": "ok|leve|moderado|importante",
      "explicacion": "Explicación contextualizada de 2-3 oraciones. Si está alterado, explicar si es preocupante o no y POR QUÉ basándote en otros valores relacionados."
    }
  ],
  "recomendacion": "Qué hacer concretamente: nada especial, cambios de hábitos, consulta de rutina, o consulta pronto"
}

IMPORTANTE:
- Agrupa hallazgos relacionados (no un item por cada valor)
- Si algo parece alterado pero el contexto indica que no es grave, DECILO CLARAMENTE
- Máximo 4-5 hallazgos, agrupando por sistemas (hepático, lipídico, renal, etc.)
- Sé honesto: si algo sí preocupa, decilo; si no, tranquilizá`;

async function generateInterpretation(biomarkers: Biomarker[], apiKey: string): Promise<InterpretationResult> {
  const openai = new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true,
  });

  const biomarkerData = biomarkers.map(b => {
    let status = 'NORMAL';
    if (b.ref_max !== null && b.value > b.ref_max) {
      const pct = ((b.value - b.ref_max) / b.ref_max * 100).toFixed(0);
      status = `ELEVADO (+${pct}% sobre el límite)`;
    }
    if (b.ref_min !== null && b.value < b.ref_min) {
      const pct = ((b.ref_min - b.value) / b.ref_min * 100).toFixed(0);
      status = `BAJO (-${pct}% bajo el límite)`;
    }

    const refRange = b.ref_min !== null && b.ref_max !== null
      ? `${b.ref_min}-${b.ref_max}`
      : b.ref_max !== null ? `<${b.ref_max}` : b.ref_min !== null ? `>${b.ref_min}` : 'N/A';

    return `${b.normalized_name}: ${b.value} ${b.unit} (ref: ${refRange}) → ${status}`;
  }).join('\n');

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: INTERPRETATION_PROMPT },
      { role: 'user', content: `Análisis completo:\n\n${biomarkerData}` },
    ],
    temperature: 0.3,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('No response');

  return JSON.parse(content) as InterpretationResult;
}

export function AIInsight({ biomarkers }: AIInsightProps) {
  const [result, setResult] = useState<InterpretationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInterpretation = async () => {
    const apiKey = await getApiKey();
    if (!apiKey || biomarkers.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const data = await generateInterpretation(biomarkers, apiKey);
      setResult(data);
    } catch (e) {
      console.error('Error:', e);
      setError('No se pudo generar la interpretación.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInterpretation();
  }, [biomarkers]);

  if (biomarkers.length === 0) return null;

  const estadoConfig = {
    excelente: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', icon: CheckCircle2 },
    bueno: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', icon: CheckCircle2 },
    atencion: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', icon: AlertTriangle },
    urgente: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', icon: AlertCircle },
  };

  const tipoConfig = {
    ok: { bg: 'bg-emerald-50', border: 'border-emerald-200', icon: CheckCircle2, iconColor: 'text-emerald-500' },
    leve: { bg: 'bg-blue-50', border: 'border-blue-200', icon: Info, iconColor: 'text-blue-500' },
    moderado: { bg: 'bg-amber-50', border: 'border-amber-200', icon: AlertTriangle, iconColor: 'text-amber-500' },
    importante: { bg: 'bg-red-50', border: 'border-red-200', icon: AlertCircle, iconColor: 'text-red-500' },
  };

  return (
    <Card className="border-slate-200 overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-violet-50 to-blue-50">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Brain className="w-5 h-5 text-violet-500" />
          Interpretación Inteligente
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 text-violet-500 animate-spin mr-3" />
            <span className="text-slate-600">Analizando en profundidad...</span>
          </div>
        ) : error ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
            <Button variant="outline" size="sm" onClick={loadInterpretation}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Reintentar
            </Button>
          </div>
        ) : result ? (
          <div className="space-y-5">
            {/* Resumen general */}
            {(() => {
              const config = estadoConfig[result.resumen.estado];
              const Icon = config.icon;
              return (
                <div className={`p-4 rounded-xl ${config.bg} ${config.border} border`}>
                  <div className="flex items-start gap-3">
                    <Icon className={`w-6 h-6 ${config.text} flex-shrink-0 mt-0.5`} />
                    <p className={`${config.text} font-medium`}>{result.resumen.mensaje}</p>
                  </div>
                </div>
              );
            })()}

            {/* Hallazgos */}
            {result.hallazgos.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">
                  Análisis detallado
                </h4>
                {result.hallazgos.map((hallazgo, i) => {
                  const config = tipoConfig[hallazgo.tipo];
                  const Icon = config.icon;
                  return (
                    <div
                      key={i}
                      className={`p-4 rounded-lg border ${config.border} ${config.bg}`}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0 mt-0.5`} />
                        <div>
                          <h5 className="font-semibold text-slate-800 mb-1">
                            {hallazgo.titulo}
                          </h5>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {hallazgo.explicacion}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Recomendación */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Recomendación
              </h4>
              <p className="text-slate-700">{result.recomendacion}</p>
            </div>

            {/* Disclaimer */}
            <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">
              Interpretación generada por IA. No reemplaza la consulta médica profesional.
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
