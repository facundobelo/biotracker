'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Calendar,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Study } from '@/lib/supabase/types';

interface StudyListProps {
  studies: Study[];
  onDelete?: (id: string) => void;
}

export function StudyList({ studies, onDelete }: StudyListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (!onDelete) return;

    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  if (studies.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-600 mb-2">
          No hay estudios cargados
        </h3>
        <p className="text-slate-500">
          Sube tu primer análisis clínico para comenzar
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {studies.map((study) => {
        const isDeleting = deletingId === study.id;

        return (
          <Card
            key={study.id}
            className={`group hover:shadow-md transition-shadow ${
              isDeleting ? 'opacity-50' : ''
            }`}
          >
            <CardContent className="p-0">
              <div className="flex items-center">
                {/* Main content - clickable */}
                <Link
                  href={`/study/${study.id}`}
                  className="flex-1 flex items-center gap-4 p-4"
                >
                  <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 truncate">
                      {study.file_name}
                    </p>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {new Date(study.study_date).toLocaleDateString('es-AR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-600 transition-colors" />
                </Link>

                {/* Delete button */}
                {onDelete && (
                  <div className="pr-4">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                      onClick={() => handleDelete(study.id)}
                      disabled={isDeleting}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
