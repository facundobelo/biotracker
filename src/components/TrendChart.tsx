'use client';

import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import type { Biomarker } from '@/lib/supabase/types';

// Extended type with date from joined studies table
type BiomarkerWithDate = Biomarker & { date?: string };

interface TrendChartProps {
  history: BiomarkerWithDate[];
  refMin?: number | null;
  refMax?: number | null;
}

export function TrendChart({ history, refMin, refMax }: TrendChartProps) {
  const data = useMemo(() => {
    return history.map((b) => ({
      date: new Date(b.date || b.created_at).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
      }),
      value: b.value,
      fullDate: new Date(b.date || b.created_at).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    }));
  }, [history]);

  const { yMin, yMax } = useMemo(() => {
    const values = history.map((h) => h.value);
    const min = Math.min(...values, refMin ?? Infinity);
    const max = Math.max(...values, refMax ?? -Infinity);
    const padding = (max - min) * 0.2;
    return {
      yMin: Math.max(0, min - padding),
      yMax: max + padding,
    };
  }, [history, refMin, refMax]);

  if (history.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-slate-400">
        No hay datos históricos
      </div>
    );
  }

  if (history.length === 1) {
    return (
      <div className="h-48 flex items-center justify-center text-slate-400">
        Se necesitan al menos 2 mediciones para ver la tendencia
      </div>
    );
  }

  const unit = history[0]?.unit ?? '';

  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          {/* Área de referencia (rango normal) */}
          {refMin !== null && refMax !== null && (
            <ReferenceArea
              y1={refMin}
              y2={refMax}
              fill="#10b981"
              fillOpacity={0.1}
            />
          )}

          {/* Líneas de referencia */}
          {refMin !== null && (
            <ReferenceLine
              y={refMin}
              stroke="#94a3b8"
              strokeDasharray="3 3"
              label={{ value: 'Mín', position: 'left', fontSize: 10, fill: '#94a3b8' }}
            />
          )}
          {refMax !== null && (
            <ReferenceLine
              y={refMax}
              stroke="#94a3b8"
              strokeDasharray="3 3"
              label={{ value: 'Máx', position: 'left', fontSize: 10, fill: '#94a3b8' }}
            />
          )}

          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
          />
          <YAxis
            domain={[yMin, yMax]}
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
            width={40}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3">
                    <p className="text-sm text-slate-500">{data.fullDate}</p>
                    <p className="text-lg font-semibold text-slate-800">
                      {data.value} {unit}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{
              fill: '#3b82f6',
              strokeWidth: 2,
              r: 4,
            }}
            activeDot={{
              fill: '#3b82f6',
              strokeWidth: 0,
              r: 6,
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
