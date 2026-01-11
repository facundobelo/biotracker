import Dexie, { type EntityTable } from 'dexie';

// Tipos
export interface Study {
  id: string;
  date: Date;
  fileName: string;
  uploadedAt: Date;
}

export interface Biomarker {
  id: string;
  studyId: string;
  name: string;
  normalizedName: string;
  value: number;
  unit: string;
  refMin: number | null;
  refMax: number | null;
  date: Date;
}

// Database
const db = new Dexie('BioTrackerDB') as Dexie & {
  studies: EntityTable<Study, 'id'>;
  biomarkers: EntityTable<Biomarker, 'id'>;
};

db.version(1).stores({
  studies: 'id, date, uploadedAt',
  biomarkers: 'id, studyId, name, normalizedName, date',
});

export { db };

// Helper functions
export async function addStudy(study: Omit<Study, 'id' | 'uploadedAt'>): Promise<string> {
  const id = crypto.randomUUID();
  await db.studies.add({
    ...study,
    id,
    uploadedAt: new Date(),
  });
  return id;
}

export async function addBiomarkers(biomarkers: Omit<Biomarker, 'id'>[]): Promise<void> {
  const withIds = biomarkers.map(b => ({
    ...b,
    id: crypto.randomUUID(),
  }));
  await db.biomarkers.bulkAdd(withIds);
}

export async function getStudies(): Promise<Study[]> {
  return db.studies.orderBy('date').reverse().toArray();
}

export async function getStudyById(id: string): Promise<Study | undefined> {
  return db.studies.get(id);
}

export async function getBiomarkersByStudy(studyId: string): Promise<Biomarker[]> {
  return db.biomarkers.where('studyId').equals(studyId).toArray();
}

export async function getBiomarkerHistory(normalizedName: string): Promise<Biomarker[]> {
  return db.biomarkers
    .where('normalizedName')
    .equals(normalizedName)
    .toArray()
    .then(results => results.sort((a, b) => a.date.getTime() - b.date.getTime()));
}

export async function getAllUniqueBiomarkerNames(): Promise<string[]> {
  const biomarkers = await db.biomarkers.toArray();
  const names = new Set(biomarkers.map(b => b.normalizedName));
  return Array.from(names);
}

export async function deleteStudy(id: string): Promise<void> {
  await db.biomarkers.where('studyId').equals(id).delete();
  await db.studies.delete(id);
}
