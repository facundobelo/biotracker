import { createClient } from './client';
import type { Study, Biomarker } from './types';

// Studies

export async function getStudies(): Promise<Study[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('studies')
    .select('*')
    .order('study_date', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getStudyById(id: string): Promise<Study | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('studies')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw error;
  }
  return data;
}

export async function addStudy(study: {
  fileName: string;
  studyDate: Date;
}): Promise<string> {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('studies')
    .insert({
      user_id: userData.user.id,
      file_name: study.fileName,
      study_date: study.studyDate.toISOString().split('T')[0],
    })
    .select('id')
    .single();

  if (error) throw error;
  return data.id;
}

export async function deleteStudy(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('studies')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// Biomarkers

export async function getBiomarkersByStudy(studyId: string): Promise<Biomarker[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('biomarkers')
    .select('*')
    .eq('study_id', studyId)
    .order('normalized_name');

  if (error) throw error;
  return data || [];
}

export async function getBiomarkerHistory(normalizedName: string): Promise<Biomarker[]> {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) throw new Error('Not authenticated');

  // First get study dates to join
  const { data, error } = await supabase
    .from('biomarkers')
    .select(`
      *,
      studies!inner(study_date)
    `)
    .eq('normalized_name', normalizedName)
    .eq('user_id', userData.user.id)
    .order('created_at', { ascending: true });

  if (error) throw error;

  // Transform data to include study_date as date
  return (data || []).map(item => ({
    ...item,
    date: (item.studies as { study_date: string }).study_date,
  })) as Biomarker[];
}

export async function addBiomarkers(
  biomarkers: {
    studyId: string;
    name: string;
    normalizedName: string;
    value: number;
    unit: string;
    refMin: number | null;
    refMax: number | null;
  }[]
): Promise<void> {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) throw new Error('Not authenticated');

  const rows = biomarkers.map(b => ({
    study_id: b.studyId,
    user_id: userData.user!.id,
    name: b.name,
    normalized_name: b.normalizedName,
    value: b.value,
    unit: b.unit,
    ref_min: b.refMin,
    ref_max: b.refMax,
  }));

  const { error } = await supabase
    .from('biomarkers')
    .insert(rows);

  if (error) throw error;
}

// User Settings (API Key)

export async function saveApiKey(apiKey: string): Promise<void> {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) throw new Error('Not authenticated');

  // Simple encoding (in production, use proper server-side encryption)
  const encoded = btoa(apiKey);

  const { error } = await supabase
    .from('user_settings')
    .upsert({
      user_id: userData.user.id,
      openai_api_key_encrypted: encoded,
    }, {
      onConflict: 'user_id',
    });

  if (error) throw error;
}

export async function getApiKey(): Promise<string | null> {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) return null;

  const { data, error } = await supabase
    .from('user_settings')
    .select('openai_api_key_encrypted')
    .eq('user_id', userData.user.id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw error;
  }

  if (!data?.openai_api_key_encrypted) return null;

  // Decode
  return atob(data.openai_api_key_encrypted);
}

export async function clearApiKey(): Promise<void> {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) return;

  await supabase
    .from('user_settings')
    .update({ openai_api_key_encrypted: null })
    .eq('user_id', userData.user.id);
}
