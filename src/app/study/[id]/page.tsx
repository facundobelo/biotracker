'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BiomarkerCard } from '@/components/BiomarkerCard';
import { AIInsight } from '@/components/AIInsight';
import { getStudyById, getBiomarkersByStudy } from '@/lib/supabase/db';
import type { Study, Biomarker } from '@/lib/supabase/types';
import { getBiomarkerCategory, biomarkerCategories } from '@/lib/biomarker-dictionary';

export default function StudyPage() {
  const params = useParams();
  const router = useRouter();
  const studyId = params.id as string;

  const [study, setStudy] = useState<Study | null>(null);
  const [biomarkers, setBiomarkers] = useState<Biomarker[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [studyData, biomarkersData] = await Promise.all([
          getStudyById(studyId),
          getBiomarkersByStudy(studyId),
        ]);

        if (!studyData) {
          router.push('/');
          return;
        }

        setStudy(studyData);
        setBiomarkers(biomarkersData);
      } catch (error) {
        console.error('Error loading study:', error);
        router.push('/');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [studyId, router]);

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-pulse text-slate-400">Cargando estudio...</div>
      </div>
    );
  }

  if (!study) {
    return null;
  }

  // Agrupar biomarcadores por categoría
  const groupedBiomarkers = biomarkers.reduce((acc, biomarker) => {
    const category = getBiomarkerCategory(biomarker.normalized_name) || 'Otros';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(biomarker);
    return acc;
  }, {} as Record<string, Biomarker[]>);

  // Ordenar categorías según el orden definido
  const categoryOrder = [...Object.keys(biomarkerCategories), 'Otros'];
  const sortedCategories = Object.keys(groupedBiomarkers).sort(
    (a, b) => categoryOrder.indexOf(a) - categoryOrder.indexOf(b)
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/')}
          className="mb-4 -ml-2"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver
        </Button>

        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
            <FileText className="w-7 h-7 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{study.file_name}</h1>
            <div className="flex items-center gap-2 text-slate-500 mt-1">
              <Calendar className="w-4 h-4" />
              <span>
                {new Date(study.study_date).toLocaleDateString('es-AR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Insight */}
      <AIInsight biomarkers={biomarkers} />

      {/* Biomarkers by category */}
      {sortedCategories.map((category) => (
        <section key={category}>
          <h2 className="text-lg font-semibold text-slate-700 mb-4">{category}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {groupedBiomarkers[category].map((biomarker) => (
              <BiomarkerCard key={biomarker.id} biomarker={biomarker} />
            ))}
          </div>
        </section>
      ))}

      {/* Summary */}
      <div className="text-center text-sm text-slate-400 pt-4 border-t border-slate-200">
        {biomarkers.length} biomarcadores detectados
      </div>
    </div>
  );
}
