'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface RangeBarProps {
  value: number;
  min: number | null;
  max: number | null;
  unit: string;
  showLabels?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function RangeBar({
  value,
  min,
  max,
  unit,
  showLabels = true,
  size = 'md',
}: RangeBarProps) {
  const { status, position, displayMin, displayMax } = useMemo(() => {
    // Si no hay rangos de referencia, mostrar como info
    if (min === null && max === null) {
      return {
        status: 'unknown' as const,
        position: 50,
        displayMin: 0,
        displayMax: value * 2,
      };
    }

    // Calcular el rango visual (extender 20% más allá de los límites)
    const refMin = min ?? 0;
    const refMax = max ?? value * 1.5;
    const range = refMax - refMin;
    const padding = range * 0.2;
    const displayMin = Math.max(0, refMin - padding);
    const displayMax = refMax + padding;
    const displayRange = displayMax - displayMin;

    // Calcular posición del valor (0-100%)
    const position = Math.max(0, Math.min(100, ((value - displayMin) / displayRange) * 100));

    // Determinar estado
    let status: 'success' | 'warning' | 'danger' | 'unknown';

    if (max !== null && value > max) {
      const percentOver = ((value - max) / max) * 100;
      status = percentOver > 20 ? 'danger' : 'warning';
    } else if (min !== null && value < min) {
      const percentUnder = ((min - value) / min) * 100;
      status = percentUnder > 20 ? 'danger' : 'warning';
    } else {
      status = 'success';
    }

    return { status, position, displayMin, displayMax };
  }, [value, min, max]);

  // Calcular posiciones de los límites de referencia
  const minPosition = min !== null ? ((min - displayMin) / (displayMax - displayMin)) * 100 : null;
  const maxPosition = max !== null ? ((max - displayMin) / (displayMax - displayMin)) * 100 : null;

  const statusColors = {
    success: {
      marker: 'bg-emerald-500',
      glow: 'shadow-emerald-500/50',
      text: 'text-emerald-600',
    },
    warning: {
      marker: 'bg-amber-500',
      glow: 'shadow-amber-500/50',
      text: 'text-amber-600',
    },
    danger: {
      marker: 'bg-red-500',
      glow: 'shadow-red-500/50',
      text: 'text-red-600',
    },
    unknown: {
      marker: 'bg-slate-400',
      glow: 'shadow-slate-400/50',
      text: 'text-slate-600',
    },
  };

  const sizeClasses = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4',
  };

  const markerSizes = {
    sm: 'w-3 h-3 -top-0.5',
    md: 'w-4 h-4 -top-0.5',
    lg: 'w-5 h-5 -top-0.5',
  };

  return (
    <div className="w-full">
      {/* Barra principal */}
      <div className="relative">
        {/* Track base */}
        <div className={cn('w-full rounded-full bg-slate-100 overflow-hidden', sizeClasses[size])}>
          {/* Zona de referencia (verde claro) */}
          {minPosition !== null && maxPosition !== null && (
            <div
              className="absolute h-full bg-emerald-100"
              style={{
                left: `${minPosition}%`,
                width: `${maxPosition - minPosition}%`,
              }}
            />
          )}

          {/* Zona fuera de rango izquierda */}
          {minPosition !== null && (
            <div
              className="absolute h-full bg-red-50"
              style={{
                left: 0,
                width: `${minPosition}%`,
              }}
            />
          )}

          {/* Zona fuera de rango derecha */}
          {maxPosition !== null && (
            <div
              className="absolute h-full bg-red-50"
              style={{
                left: `${maxPosition}%`,
                right: 0,
              }}
            />
          )}
        </div>

        {/* Líneas de límite */}
        {minPosition !== null && (
          <div
            className="absolute top-0 bottom-0 w-px bg-slate-300"
            style={{ left: `${minPosition}%` }}
          />
        )}
        {maxPosition !== null && (
          <div
            className="absolute top-0 bottom-0 w-px bg-slate-300"
            style={{ left: `${maxPosition}%` }}
          />
        )}

        {/* Marcador del valor */}
        <div
          className={cn(
            'absolute rounded-full transition-all duration-300',
            markerSizes[size],
            statusColors[status].marker,
            'shadow-lg',
            statusColors[status].glow
          )}
          style={{
            left: `${position}%`,
            transform: 'translateX(-50%)',
          }}
        />
      </div>

      {/* Labels */}
      {showLabels && (
        <div className="flex justify-between mt-1 text-xs text-slate-500">
          <span>{min !== null ? min : '-'}</span>
          <span className={cn('font-semibold', statusColors[status].text)}>
            {value} {unit}
          </span>
          <span>{max !== null ? max : '-'}</span>
        </div>
      )}
    </div>
  );
}
