'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PDFUploader } from '@/components/PDFUploader';
import { StudyList } from '@/components/StudyList';
import { useStudies } from '@/hooks/useStudies';

export default function HomePage() {
  const { studies, loading, removeStudy, refresh } = useStudies();
  const [showUploader, setShowUploader] = useState(false);

  const handleUploadComplete = () => {
    setShowUploader(false);
    refresh();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Mis Analisis</h1>
          <p className="text-slate-500 mt-1">
            Seguimiento inteligente de tus biomarcadores
          </p>
        </div>
        <Button onClick={() => setShowUploader(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nuevo analisis
        </Button>
      </div>

      {/* Uploader */}
      {showUploader && (
        <div className="animate-in slide-in-from-top-4 fade-in duration-300">
          <PDFUploader onUploadComplete={handleUploadComplete} />
          <div className="mt-3 text-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowUploader(false)}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Studies list */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-pulse text-slate-400">Cargando estudios...</div>
        </div>
      ) : (
        <StudyList studies={studies} onDelete={removeStudy} />
      )}

      {/* Empty state with uploader */}
      {!loading && studies.length === 0 && !showUploader && (
        <div className="mt-8">
          <PDFUploader onUploadComplete={handleUploadComplete} />
        </div>
      )}
    </div>
  );
}
