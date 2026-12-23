import { TRAINING_PROGRAMS, expandAnyLegacySubject } from './programsData.ts';
import { SUBJECT_MATRICES } from './lecturersData.ts';

export interface HanjarDocument {
  id: string;
  subjectName: string; // Exact or canonical subject name
  programId?: number;  // Optional: specific to a program, or global across all programs teaching this subject
  title: string;
  driveFileId: string;
  embedUrl: string;
  webViewUrl: string;
  mimeType: string;
  docType: 'pdf' | 'slides' | 'docs' | 'sheets' | 'drive-file';
  lecturerName?: string;
  updatedAt: string;
  notes?: string;
}

const STORAGE_KEY_HANJAR = 'sim_diklat_hanjar_drive_v1';

/**
 * Normalize subject string for flexible matching across 43 programs & 17 subject matrices
 * (e.g., strips leading subject codes like "[DAS-01] Bela Negara" -> "bela negara")
 */
export const normalizeSubjectKey = (subject: string): string => {
  return subject
    .trim()
    .replace(/^\d{2}_\d{2}(?:\s*[-–—:]\s*|\s+|$)/, '') // remove leading XX_YY code if present
    .replace(/^(?:\[[^\]]+\]\s*)+/, '') // remove leading [CODE-01] / [Bidang Studi ...] tags if present
    .replace(/\s+/g, ' ')
    .replace(/\.+$/, '')
    .trim()
    .toLowerCase();
};

export const getStoredHanjarDocuments = (): HanjarDocument[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HANJAR);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    let changed = false;
    const healed: HanjarDocument[] = [];
    const seenKeys = new Set<string>();
    const seenIds = new Set<string>();

    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const doc = item as HanjarDocument;
      const rawSubj = typeof doc.subjectName === 'string' ? doc.subjectName.trim() : '';
      const expanded = rawSubj ? expandAnyLegacySubject(rawSubj, false, doc.programId) : [];

      if (expanded.length === 1) {
        const nextSubj = expanded[0];
        const nextDoc = nextSubj !== doc.subjectName ? { ...doc, subjectName: nextSubj } : doc;
        if (nextSubj !== doc.subjectName) changed = true;
        const dedupeKey = `${nextDoc.driveFileId || ''}::${nextDoc.programId || 0}::${normalizeSubjectKey(nextDoc.subjectName || '')}`;
        if (!seenKeys.has(dedupeKey) && !seenIds.has(nextDoc.id)) {
          seenKeys.add(dedupeKey);
          seenIds.add(nextDoc.id);
          healed.push(nextDoc);
        } else {
          changed = true;
        }
      } else if (expanded.length > 1) {
        changed = true;
        expanded.forEach((subj, idx) => {
          const candidateId = idx === 0 && !seenIds.has(doc.id) ? doc.id : `${doc.id}_split_${idx}`;
          const dedupeKey = `${doc.driveFileId || ''}::${doc.programId || 0}::${normalizeSubjectKey(subj)}`;
          if (!seenKeys.has(dedupeKey) && !seenIds.has(candidateId)) {
            seenKeys.add(dedupeKey);
            seenIds.add(candidateId);
            healed.push({ ...doc, id: candidateId, subjectName: subj });
          }
        });
      } else if (!seenIds.has(doc.id)) {
        seenIds.add(doc.id);
        healed.push(doc);
      }
    }

    if (changed) {
      localStorage.setItem(STORAGE_KEY_HANJAR, JSON.stringify(healed));
    }
    return healed;
  } catch (e) {
    console.error('Failed to read Hanjar store:', e);
    return [];
  }
};

export const saveHanjarDocuments = (docs: HanjarDocument[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_HANJAR, JSON.stringify(docs));
  } catch (e) {
    console.error('Failed to save Hanjar store:', e);
  }
};

export const addOrUpdateHanjarDocument = (
  doc: Omit<HanjarDocument, 'id' | 'updatedAt'> & { id?: string }
): HanjarDocument[] => {
  const current = getStoredHanjarDocuments();
  const now = new Date().toISOString();

  if (doc.id) {
    const updated = current.map(item =>
      item.id === doc.id
        ? { ...item, ...doc, id: doc.id, updatedAt: now }
        : item
    );
    saveHanjarDocuments(updated);
    return updated;
  }

  const newRecord: HanjarDocument = {
    ...doc,
    id: `hanjar_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    updatedAt: now,
  };

  const next = [newRecord, ...current];
  saveHanjarDocuments(next);
  return next;
};

export const removeHanjarDocument = (id: string): HanjarDocument[] => {
  const current = getStoredHanjarDocuments();
  const next = current.filter(item => item.id !== id);
  saveHanjarDocuments(next);
  return next;
};

/**
 * Get all Hanjar documents matching a subject (and optionally a specific programId).
 * Matches both program-specific Hanjar and global subject Hanjar.
 */
export const getHanjarForSubject = (
  subjectName: string,
  programId?: number,
  allDocs?: HanjarDocument[]
): HanjarDocument[] => {
  const docs = allDocs || getStoredHanjarDocuments();
  const targetKey = normalizeSubjectKey(subjectName);

  return docs.filter(d => {
    const docKey = normalizeSubjectKey(d.subjectName);
    const subjectMatches =
      (targetKey.length > 0 && docKey === targetKey) ||
      (targetKey.length >= 4 &&
        docKey.length >= 4 &&
        (docKey.includes(targetKey) || targetKey.includes(docKey)));

    if (!subjectMatches) return false;
    if (programId && d.programId && d.programId !== programId) {
      return false;
    }
    return true;
  });
};

/**
 * Helper to collect all unique curriculum subjects across all 43 Training Programs & 17 Subject Matrices
 */
export interface SubjectCatalogEntry {
  subjectName: string;
  normalizedKey: string;
  category: 'Dasar' | 'Inti' | 'Pendukung' | 'Matriks Kompetensi';
  programs: { id: number; code: string; name: string }[];
}

export const getAllCurriculumSubjectsCatalog = (): SubjectCatalogEntry[] => {
  const map = new Map<string, SubjectCatalogEntry>();

  // First include all 17 core Subject Matrices
  Object.keys(SUBJECT_MATRICES).forEach(subjectTitle => {
    const key = normalizeSubjectKey(subjectTitle);
    if (!map.has(key)) {
      map.set(key, {
        subjectName: subjectTitle,
        normalizedKey: key,
        category: 'Matriks Kompetensi',
        programs: [],
      });
    }
  });

  // Then scan all 43 Training Programs
  TRAINING_PROGRAMS.forEach(prog => {
    const addSubj = (s: string, cat: 'Dasar' | 'Inti' | 'Pendukung') => {
      const key = normalizeSubjectKey(s);
      if (!key) return;
      const existing = map.get(key);
      if (existing) {
        if (!existing.programs.some(p => p.id === prog.id)) {
          existing.programs.push({ id: prog.id, code: prog.code, name: prog.name });
        }
      } else {
        map.set(key, {
          subjectName: s,
          normalizedKey: key,
          category: cat,
          programs: [{ id: prog.id, code: prog.code, name: prog.name }],
        });
      }
    };

    prog.curriculum.basic.forEach(s => addSubj(s, 'Dasar'));
    prog.curriculum.core.forEach(s => addSubj(s, 'Inti'));
    prog.curriculum.supporting.forEach(s => addSubj(s, 'Pendukung'));
  });

  return Array.from(map.values());
};
