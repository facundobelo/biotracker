'use client';

import { useState, useEffect, useCallback } from 'react';
import { getStudies, deleteStudy } from '@/lib/supabase/db';
import type { Study } from '@/lib/supabase/types';

export function useStudies() {
  const [studies, setStudies] = useState<Study[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStudies = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getStudies();
      setStudies(data);
      setError(null);
    } catch (err) {
      setError('Error al cargar los estudios');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudies();
  }, [loadStudies]);

  const removeStudy = useCallback(async (id: string) => {
    try {
      await deleteStudy(id);
      await loadStudies();
    } catch (err) {
      setError('Error al eliminar el estudio');
      throw err;
    }
  }, [loadStudies]);

  return {
    studies,
    loading,
    error,
    removeStudy,
    refresh: loadStudies,
  };
}
