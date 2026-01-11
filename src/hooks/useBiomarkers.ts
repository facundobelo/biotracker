'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getBiomarkersByStudy,
  getBiomarkerHistory,
  addBiomarkers,
  type Biomarker,
} from '@/lib/db';

export function useBiomarkersByStudy(studyId: string | null) {
  const [biomarkers, setBiomarkers] = useState<Biomarker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBiomarkers = useCallback(async () => {
    if (!studyId) {
      setBiomarkers([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await getBiomarkersByStudy(studyId);
      setBiomarkers(data);
      setError(null);
    } catch (err) {
      setError('Error al cargar los biomarcadores');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [studyId]);

  useEffect(() => {
    loadBiomarkers();
  }, [loadBiomarkers]);

  return {
    biomarkers,
    loading,
    error,
    refresh: loadBiomarkers,
  };
}

export function useBiomarkerHistory(normalizedName: string | null) {
  const [history, setHistory] = useState<Biomarker[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!normalizedName) {
      setHistory([]);
      return;
    }

    try {
      setLoading(true);
      const data = await getBiomarkerHistory(normalizedName);
      setHistory(data);
      setError(null);
    } catch (err) {
      setError('Error al cargar el historial');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [normalizedName]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return {
    history,
    loading,
    error,
    refresh: loadHistory,
  };
}

export function useAddBiomarkers() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = useCallback(async (biomarkers: Omit<Biomarker, 'id'>[]) => {
    try {
      setLoading(true);
      await addBiomarkers(biomarkers);
      setError(null);
    } catch (err) {
      setError('Error al guardar los biomarcadores');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    add,
    loading,
    error,
  };
}
