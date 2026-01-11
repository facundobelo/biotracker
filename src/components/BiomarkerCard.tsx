'use client';

import { useState, useEffect } from 'react';
import { TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { RangeBar } from './RangeBar';
import { TrendChart } from './TrendChart';
import { getBiomarkerHistory } from '@/lib/supabase/db';
import type { Biomarker } from '@/lib/supabase/types';
import { getBiomarkerCategory } from '@/lib/biomarker-dictionary';

interface BiomarkerCardProps {
  biomarker: Biomarker;
}

export function BiomarkerCard({ biomarker }: BiomarkerCardProps) {
  const [history, setHistory] = useState<Biomarker[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const category = getBiomarkerCategory(biomarker.normalized_name);

  useEffect(() => {
    if (isExpanded && history.length === 0) {
      const loadHistory = async () => {
        setLoadingHistory(true);
        try {
          const data = await getBiomarkerHistory(biomarker.normalized_name);
          setHistory(data);
        } catch (error) {
          console.error('Error loading history:', error);
        } finally {
          setLoadingHistory(false);
        }
      };
      loadHistory();
    }
  }, [isExpanded, history.length, biomarker.normalized_name]);

  // Determinar estado del biomarcador
  const getStatus = () => {
    const { value, ref_min, ref_max } = biomarker;

    if (ref_max !== null && value > ref_max) {
      const percentOver = ((value - ref_max) / ref_max) * 100;
      return percentOver > 20 ? 'danger' : 'warning';
    }
    if (ref_min !== null && value < ref_min) {
      const percentUnder = ((ref_min - value) / ref_min) * 100;
      return percentUnder > 20 ? 'danger' : 'warning';
    }
    return 'normal';
  };

  const status = getStatus();

  const statusStyles = {
    normal: 'border-l-emerald-500',
    warning: 'border-l-amber-500',
    danger: 'border-l-red-500',
  };

  return (
    <Card className={`border-l-4 ${statusStyles[status]} hover:shadow-md transition-shadow`}>
      <Accordion
        type="single"
        collapsible
        onValueChange={(value) => setIsExpanded(value === 'history')}
      >
        <AccordionItem value="history" className="border-none">
          <CardContent className="p-4">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-800">
                  {biomarker.normalized_name}
                </h3>
                {biomarker.name !== biomarker.normalized_name && (
                  <p className="text-xs text-slate-400">{biomarker.name}</p>
                )}
                {category && (
                  <Badge variant="secondary" className="mt-1 text-xs">
                    {category}
                  </Badge>
                )}
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-slate-800">
                  {biomarker.value}
                </span>
                <span className="text-sm text-slate-500 ml-1">{biomarker.unit}</span>
              </div>
            </div>

            {/* Range Bar */}
            <RangeBar
              value={biomarker.value}
              min={biomarker.ref_min}
              max={biomarker.ref_max}
              unit={biomarker.unit}
              size="md"
            />

            {/* Accordion Trigger */}
            <AccordionTrigger className="py-2 hover:no-underline">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <TrendingUp className="w-4 h-4" />
                <span>Ver historial</span>
              </div>
            </AccordionTrigger>

            {/* Trend Chart */}
            <AccordionContent>
              <div className="pt-2 border-t border-slate-100">
                {loadingHistory ? (
                  <div className="h-48 flex items-center justify-center">
                    <div className="animate-pulse text-slate-400">Cargando historial...</div>
                  </div>
                ) : (
                  <TrendChart
                    history={history}
                    refMin={biomarker.ref_min}
                    refMax={biomarker.ref_max}
                  />
                )}
              </div>
            </AccordionContent>
          </CardContent>
        </AccordionItem>
      </Accordion>
    </Card>
  );
}
