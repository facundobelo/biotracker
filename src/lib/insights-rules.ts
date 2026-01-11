import type { Biomarker } from './db';

export interface Insight {
  type: 'success' | 'warning' | 'danger' | 'info';
  title: string;
  message: string;
}

type InsightRule = {
  biomarker: string;
  check: (value: number, refMin: number | null, refMax: number | null) => Insight | null;
};

const rules: InsightRule[] = [
  // Glucosa
  {
    biomarker: 'Glucosa',
    check: (value, refMin, refMax) => {
      if (refMax && value > refMax) {
        if (value > 126) {
          return {
            type: 'danger',
            title: 'Glucosa elevada',
            message: `Tu glucosa en ayunas es de ${value} mg/dL, lo cual supera el umbral de 126 mg/dL que puede indicar diabetes. Es importante consultar con un médico para una evaluación completa.`,
          };
        }
        return {
          type: 'warning',
          title: 'Glucosa ligeramente elevada',
          message: `Tu glucosa de ${value} mg/dL está por encima del rango normal. Considera reducir el consumo de azúcares simples y carbohidratos refinados.`,
        };
      }
      if (refMin && value < refMin) {
        return {
          type: 'warning',
          title: 'Glucosa baja',
          message: `Tu glucosa de ${value} mg/dL está por debajo del rango normal. Si experimentas mareos o fatiga, consulta con tu médico.`,
        };
      }
      return {
        type: 'success',
        title: 'Glucosa normal',
        message: `Tu nivel de glucosa de ${value} mg/dL está dentro del rango saludable. Mantén una alimentación equilibrada.`,
      };
    },
  },

  // Colesterol Total
  {
    biomarker: 'Colesterol Total',
    check: (value) => {
      if (value > 240) {
        return {
          type: 'danger',
          title: 'Colesterol alto',
          message: `Tu colesterol total de ${value} mg/dL es elevado. Se recomienda consultar con un médico y considerar cambios en la dieta, aumentando fibra y reduciendo grasas saturadas.`,
        };
      }
      if (value > 200) {
        return {
          type: 'warning',
          title: 'Colesterol borderline',
          message: `Tu colesterol total de ${value} mg/dL está en el límite superior. Considera aumentar el consumo de fibra, pescado y reducir grasas saturadas.`,
        };
      }
      return {
        type: 'success',
        title: 'Colesterol óptimo',
        message: `Tu colesterol total de ${value} mg/dL está en un rango saludable. Continúa con buenos hábitos alimenticios.`,
      };
    },
  },

  // Colesterol HDL
  {
    biomarker: 'Colesterol HDL',
    check: (value) => {
      if (value < 40) {
        return {
          type: 'danger',
          title: 'HDL bajo',
          message: `Tu HDL de ${value} mg/dL es bajo. El HDL es el colesterol "bueno" que ayuda a eliminar el LDL. Aumenta el ejercicio aeróbico y considera incluir más ácidos grasos omega-3.`,
        };
      }
      if (value >= 60) {
        return {
          type: 'success',
          title: 'HDL excelente',
          message: `Tu HDL de ${value} mg/dL es excelente. Niveles altos de HDL ayudan a proteger contra enfermedades cardiovasculares.`,
        };
      }
      return {
        type: 'info',
        title: 'HDL aceptable',
        message: `Tu HDL de ${value} mg/dL está en rango aceptable. Podrías mejorarlo con ejercicio regular y consumo de grasas saludables.`,
      };
    },
  },

  // Colesterol LDL
  {
    biomarker: 'Colesterol LDL',
    check: (value) => {
      if (value > 160) {
        return {
          type: 'danger',
          title: 'LDL elevado',
          message: `Tu LDL de ${value} mg/dL es alto. El LDL elevado aumenta el riesgo cardiovascular. Consulta con tu médico sobre opciones de tratamiento y cambios en el estilo de vida.`,
        };
      }
      if (value > 130) {
        return {
          type: 'warning',
          title: 'LDL borderline alto',
          message: `Tu LDL de ${value} mg/dL está en el límite. Reduce el consumo de grasas saturadas, aumenta la fibra y considera más actividad física.`,
        };
      }
      if (value < 100) {
        return {
          type: 'success',
          title: 'LDL óptimo',
          message: `Tu LDL de ${value} mg/dL es óptimo. Mantén tus hábitos saludables actuales.`,
        };
      }
      return {
        type: 'info',
        title: 'LDL aceptable',
        message: `Tu LDL de ${value} mg/dL está en rango aceptable, aunque lo ideal es mantenerlo por debajo de 100 mg/dL.`,
      };
    },
  },

  // Triglicéridos
  {
    biomarker: 'Triglicéridos',
    check: (value) => {
      if (value > 500) {
        return {
          type: 'danger',
          title: 'Triglicéridos muy altos',
          message: `Tus triglicéridos de ${value} mg/dL son muy elevados y pueden indicar riesgo de pancreatitis. Consulta urgentemente con tu médico.`,
        };
      }
      if (value > 200) {
        return {
          type: 'warning',
          title: 'Triglicéridos elevados',
          message: `Tus triglicéridos de ${value} mg/dL están elevados. Reduce el consumo de alcohol, azúcares y carbohidratos refinados. El ejercicio regular ayuda a reducirlos.`,
        };
      }
      if (value < 150) {
        return {
          type: 'success',
          title: 'Triglicéridos normales',
          message: `Tus triglicéridos de ${value} mg/dL están en rango óptimo.`,
        };
      }
      return {
        type: 'info',
        title: 'Triglicéridos borderline',
        message: `Tus triglicéridos de ${value} mg/dL están en el límite. Considera reducir carbohidratos simples.`,
      };
    },
  },

  // Hemoglobina
  {
    biomarker: 'Hemoglobina',
    check: (value, refMin, refMax) => {
      if (refMin && value < refMin) {
        return {
          type: 'warning',
          title: 'Hemoglobina baja',
          message: `Tu hemoglobina de ${value} g/dL está por debajo del rango normal, lo que podría indicar anemia. Considera aumentar el consumo de hierro (carnes rojas, legumbres, espinaca) y vitamina C. Consulta con tu médico.`,
        };
      }
      if (refMax && value > refMax) {
        return {
          type: 'warning',
          title: 'Hemoglobina elevada',
          message: `Tu hemoglobina de ${value} g/dL está elevada. Esto puede ocurrir por deshidratación o condiciones médicas. Consulta con tu médico.`,
        };
      }
      return {
        type: 'success',
        title: 'Hemoglobina normal',
        message: `Tu hemoglobina de ${value} g/dL está en rango normal. Tu capacidad de transporte de oxígeno es adecuada.`,
      };
    },
  },

  // TSH
  {
    biomarker: 'TSH',
    check: (value, refMin, refMax) => {
      if (refMax && value > refMax) {
        return {
          type: 'warning',
          title: 'TSH elevada',
          message: `Tu TSH de ${value} mUI/L está elevada, lo que podría indicar hipotiroidismo. Síntomas comunes incluyen fatiga y aumento de peso. Consulta con un endocrinólogo.`,
        };
      }
      if (refMin && value < refMin) {
        return {
          type: 'warning',
          title: 'TSH baja',
          message: `Tu TSH de ${value} mUI/L está baja, lo que podría indicar hipertiroidismo. Consulta con un endocrinólogo para evaluación.`,
        };
      }
      return {
        type: 'success',
        title: 'Función tiroidea normal',
        message: `Tu TSH de ${value} mUI/L indica que tu tiroides está funcionando correctamente.`,
      };
    },
  },

  // Vitamina D
  {
    biomarker: 'Vitamina D',
    check: (value) => {
      if (value < 20) {
        return {
          type: 'danger',
          title: 'Deficiencia de Vitamina D',
          message: `Tu nivel de vitamina D de ${value} ng/mL indica deficiencia. Considera suplementación y aumentar la exposición solar moderada. Consulta con tu médico.`,
        };
      }
      if (value < 30) {
        return {
          type: 'warning',
          title: 'Vitamina D insuficiente',
          message: `Tu vitamina D de ${value} ng/mL está por debajo del nivel óptimo. Aumenta la exposición solar y considera alimentos fortificados o suplementos.`,
        };
      }
      return {
        type: 'success',
        title: 'Vitamina D adecuada',
        message: `Tu nivel de vitamina D de ${value} ng/mL es adecuado para la salud ósea y el sistema inmune.`,
      };
    },
  },

  // Creatinina
  {
    biomarker: 'Creatinina',
    check: (value, refMin, refMax) => {
      if (refMax && value > refMax) {
        return {
          type: 'warning',
          title: 'Creatinina elevada',
          message: `Tu creatinina de ${value} mg/dL está elevada, lo que podría indicar problemas en la función renal. Es importante mantener una buena hidratación y consultar con tu médico.`,
        };
      }
      return {
        type: 'success',
        title: 'Función renal normal',
        message: `Tu creatinina de ${value} mg/dL está en rango normal, indicando buena función renal.`,
      };
    },
  },

  // Hemoglobina Glicosilada
  {
    biomarker: 'Hemoglobina Glicosilada',
    check: (value) => {
      if (value >= 6.5) {
        return {
          type: 'danger',
          title: 'HbA1c indica diabetes',
          message: `Tu HbA1c de ${value}% está en rango diabético. Es importante trabajar con tu médico en un plan de control de glucosa que incluya dieta, ejercicio y posiblemente medicación.`,
        };
      }
      if (value >= 5.7) {
        return {
          type: 'warning',
          title: 'HbA1c en rango prediabético',
          message: `Tu HbA1c de ${value}% indica prediabetes. Es un buen momento para hacer cambios: aumenta la actividad física, reduce carbohidratos refinados y mantén un peso saludable.`,
        };
      }
      return {
        type: 'success',
        title: 'HbA1c normal',
        message: `Tu HbA1c de ${value}% indica buen control glucémico en los últimos 3 meses.`,
      };
    },
  },
];

// Regla genérica para biomarcadores sin regla específica
function genericCheck(biomarker: Biomarker): Insight | null {
  const { value, refMin, refMax, normalizedName } = biomarker;

  if (refMax !== null && value > refMax) {
    const percentOver = ((value - refMax) / refMax * 100).toFixed(0);
    return {
      type: value > refMax * 1.2 ? 'danger' : 'warning',
      title: `${normalizedName} elevado`,
      message: `Tu ${normalizedName} de ${value} ${biomarker.unit} está ${percentOver}% por encima del límite superior. Consulta con tu médico para evaluar este resultado.`,
    };
  }

  if (refMin !== null && value < refMin) {
    const percentUnder = ((refMin - value) / refMin * 100).toFixed(0);
    return {
      type: value < refMin * 0.8 ? 'danger' : 'warning',
      title: `${normalizedName} bajo`,
      message: `Tu ${normalizedName} de ${value} ${biomarker.unit} está ${percentUnder}% por debajo del límite inferior. Consulta con tu médico.`,
    };
  }

  return null;
}

export function generateInsights(biomarkers: Biomarker[]): Insight[] {
  const insights: Insight[] = [];

  for (const biomarker of biomarkers) {
    // Buscar regla específica
    const rule = rules.find(r => r.biomarker === biomarker.normalizedName);

    if (rule) {
      const insight = rule.check(biomarker.value, biomarker.refMin, biomarker.refMax);
      if (insight) {
        insights.push(insight);
      }
    } else {
      // Usar regla genérica
      const insight = genericCheck(biomarker);
      if (insight) {
        insights.push(insight);
      }
    }
  }

  // Ordenar: danger primero, luego warning, luego info, luego success
  const order: Record<Insight['type'], number> = { danger: 0, warning: 1, info: 2, success: 3 };
  insights.sort((a, b) => order[a.type] - order[b.type]);

  return insights;
}

// Generar resumen general
export function generateSummary(biomarkers: Biomarker[]): string {
  const total = biomarkers.length;
  let outOfRange = 0;
  let critical = 0;

  for (const b of biomarkers) {
    if (b.refMax !== null && b.value > b.refMax) {
      outOfRange++;
      if (b.value > b.refMax * 1.2) critical++;
    } else if (b.refMin !== null && b.value < b.refMin) {
      outOfRange++;
      if (b.value < b.refMin * 0.8) critical++;
    }
  }

  const inRange = total - outOfRange;

  if (outOfRange === 0) {
    return `Excelente noticia: todos tus ${total} biomarcadores analizados están dentro de los rangos de referencia. Continúa manteniendo un estilo de vida saludable.`;
  }

  if (critical > 0) {
    return `De ${total} biomarcadores analizados, ${inRange} están en rango normal y ${outOfRange} requieren atención (${critical} con valores significativamente fuera de rango). Te recomendamos consultar con un profesional de la salud.`;
  }

  return `De ${total} biomarcadores analizados, ${inRange} están en rango normal y ${outOfRange} presentan valores ligeramente fuera del rango de referencia. Revisa las recomendaciones específicas para cada uno.`;
}
