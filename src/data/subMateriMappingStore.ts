import {
  TRAINING_PROGRAMS,
  getProgramCurriculumTree,
  getCanonicalSubjectForLeaf,
  areCanonicalSubjectsEqual,
  type TrainingProgram,
  type CurriculumMateriGroup
} from './programsData.ts';
import {
  LECTURERS_DATA,
  DEFAULT_EXTERNAL_SPEAKERS,
  getStoredExternalSpeakers,
  classifySubjectForWiGrade,
  evaluateCertificationAndCompetencyAlignment,
  getWiGradeStandard,
  getGradeSuitabilityDirection,
  hasWordBoundary,
  stripSubjectPrefix,
  MADYA_SUBJECT_REGEX,
  PERTAMA_SUBJECT_REGEX,
  MUDA_SUBJECT_REGEX,
  type GradeSuitabilityDirection,
  type Lecturer,
  type LecturerPreference,
  type ExternalSpeaker
} from './lecturersData.ts';
import {
  checkProgramDateOverlap,
  type AssignmentRecord,
  type ProgramLeadershipRecommendation
} from './assignmentStore.ts';

export type SubMateriFactorKey =
  | 'kompetensi'
  | 'riwayat_penugasan'
  | 'sertifikasi'
  | 'jenjang_wi'
  | 'pilihan_wi'
  | 'penugasan_aktif'
  | 'keseimbangan';

export interface SubMateriMatchReason {
  factor: SubMateriFactorKey;
  factorLabel: string;
  detail: string;
  points: number;
}

export interface SubMateriCandidate {
  lecturerId: number;
  name: string;
  rankTitle: string;
  grade: 'Pertama' | 'Muda' | 'Madya' | 'Utama' | 'Eksternal';
  category: string;
  isExternal: boolean;
  institution?: string;
  score: number;
  matchPercent: number;
  gradeSuitability: 'TEPAT' | 'KOMPATIBEL' | 'PENYESUAIAN';
  gradeDirection?: GradeSuitabilityDirection;
  isActiveInProgram: boolean;
  isChosenInForm: boolean;
  hasDateConflict: boolean;
  reasons: SubMateriMatchReason[];
  matchedCompetencies: string[];
  matchedCertifications: string[];
  matchedWorkHistory: string[];
}

export type SpeakerSlotRole = 'Cadangan' | 'Pendamping';

export interface SubMateriBackupSlot {
  lecturerId: number;
  role: SpeakerSlotRole;
}

export interface SubMateriBackupCandidate {
  candidate: SubMateriCandidate;
  role: SpeakerSlotRole;
}

export interface SubMateriOverride {
  key: string;
  programId: number;
  lecturerId?: number;
  notes?: string;
  backupSlots?: SubMateriBackupSlot[];
  updatedAt: string;
}

export interface SubMateriMappingRow {
  key: string;
  compositeCode: string;
  hierarchyPath: string;
  programId: number;
  programCode: string;
  programName: string;
  groupId: string;
  groupIndex: number;
  groupType: CurriculumMateriGroup['groupType'];
  materiTitle: string;
  subMateriId: string;
  subMateriIndex: number;
  subMateriTitle: string;
  linkedSubjectCode?: string;
  subSubIndex: number;
  subSubTitle: string;
  hasSubSubMateri: boolean;
  estimatedJp: number;
  targetGrade: 'Pertama' | 'Muda' | 'Madya';
  targetRanah: string;
  recommended: SubMateriCandidate;
  effective: SubMateriCandidate;
  alternatives: SubMateriCandidate[];
  backupSpeakers: SubMateriBackupCandidate[];
  hasManualBackup: boolean;
  isManualOverride: boolean;
  overrideNote?: string;
  isClinicalExternalPreferred: boolean;
}

export interface SubMateriMappingSummary {
  totalRows: number;
  subSubRowCount: number;
  flatRowCount: number;
  totalJp: number;
  autoCount: number;
  manualCount: number;
  rowsWithBackupCount: number;
  totalBackupSlotsCount: number;
  cadanganCount: number;
  pendampingCount: number;
  clinicalExternalCount: number;
  uniqueSpeakersCount: number;
  gradeDistribution: {
    Madya: number;
    Muda: number;
    Pertama: number;
    Eksternal: number;
  };
  targetGradeDistribution: {
    Madya: number;
    Muda: number;
    Pertama: number;
  };
  avgMatchPercent: number;
  tepatJenjangCount: number;
}

export const STORAGE_KEY_SUBMATERI_OVERRIDES = 'sim_diklat_submateri_mapping_overrides_v3_katalog2027_split';

export function getStoredSubMateriOverrides(): Record<string, SubMateriOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SUBMATERI_OVERRIDES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, SubMateriOverride>;
  } catch (e) {
    console.error('Failed to read sub-materi mapping overrides', e);
    return {};
  }
}

function persistSubMateriOverrides(map: Record<string, SubMateriOverride>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_SUBMATERI_OVERRIDES, JSON.stringify(map));
  } catch (e) {
    console.error('Failed to save sub-materi mapping overrides', e);
  }
}

function sanitizeBackupSlots(
  slots: SubMateriBackupSlot[] | undefined,
  excludeLecturerId?: number
): SubMateriBackupSlot[] {
  if (!Array.isArray(slots)) return [];
  const seen = new Set<number>();
  if (typeof excludeLecturerId === 'number') seen.add(excludeLecturerId);
  const clean: SubMateriBackupSlot[] = [];
  for (const s of slots) {
    if (!s || typeof s.lecturerId !== 'number' || !Number.isFinite(s.lecturerId)) continue;
    if (seen.has(s.lecturerId)) continue;
    seen.add(s.lecturerId);
    clean.push({
      lecturerId: s.lecturerId,
      role: s.role === 'Pendamping' ? 'Pendamping' : 'Cadangan'
    });
    if (clean.length >= 6) break;
  }
  return clean;
}

export function saveSubMateriOverride(
  entry: Omit<SubMateriOverride, 'updatedAt'>
): Record<string, SubMateriOverride> {
  const current = { ...getStoredSubMateriOverrides() };
  const existing = current[entry.key];
  const nextLecturerId =
    typeof entry.lecturerId === 'number' ? entry.lecturerId : existing?.lecturerId;
  const rawBackups =
    entry.backupSlots !== undefined ? entry.backupSlots : existing?.backupSlots;
  const cleanBackups = sanitizeBackupSlots(rawBackups, nextLecturerId);
  const nextNotes = entry.notes !== undefined ? entry.notes : existing?.notes;

  current[entry.key] = {
    key: entry.key,
    programId: entry.programId,
    ...(typeof nextLecturerId === 'number' ? { lecturerId: nextLecturerId } : {}),
    ...(nextNotes?.trim() ? { notes: nextNotes.trim() } : {}),
    ...(cleanBackups.length > 0 ? { backupSlots: cleanBackups } : {}),
    updatedAt: new Date().toISOString()
  };
  persistSubMateriOverrides(current);
  return current;
}

export function saveSubMateriBackupSlots(
  key: string,
  programId: number,
  backupSlots: SubMateriBackupSlot[],
  primaryLecturerId?: number
): Record<string, SubMateriOverride> {
  const current = { ...getStoredSubMateriOverrides() };
  const existing = current[key];
  const excludeId =
    typeof primaryLecturerId === 'number' ? primaryLecturerId : existing?.lecturerId;
  const cleanBackups = sanitizeBackupSlots(backupSlots, excludeId);
  const hasPrimary = typeof existing?.lecturerId === 'number';
  const hasNotes = Boolean(existing?.notes?.trim());

  if (cleanBackups.length === 0 && !hasPrimary && !hasNotes) {
    if (existing) {
      delete current[key];
      persistSubMateriOverrides(current);
    }
    return current;
  }

  current[key] = {
    key,
    programId: existing?.programId ?? programId,
    ...(hasPrimary ? { lecturerId: existing.lecturerId } : {}),
    ...(hasNotes ? { notes: existing!.notes } : {}),
    ...(cleanBackups.length > 0 ? { backupSlots: cleanBackups } : {}),
    updatedAt: new Date().toISOString()
  };
  persistSubMateriOverrides(current);
  return current;
}

export function clearSubMateriPrimaryOverride(key: string): Record<string, SubMateriOverride> {
  const current = { ...getStoredSubMateriOverrides() };
  const existing = current[key];
  if (!existing) return current;
  const cleanBackups = sanitizeBackupSlots(existing.backupSlots);
  const hasNotes = Boolean(existing.notes?.trim());
  if (cleanBackups.length === 0 && !hasNotes) {
    delete current[key];
  } else {
    current[key] = {
      key: existing.key,
      programId: existing.programId,
      ...(hasNotes ? { notes: existing.notes } : {}),
      ...(cleanBackups.length > 0 ? { backupSlots: cleanBackups } : {}),
      updatedAt: new Date().toISOString()
    };
  }
  persistSubMateriOverrides(current);
  return current;
}

export function autoFillProgramBackupSlots(
  rows: SubMateriMappingRow[],
  mode: 'fill-empty' | 'overwrite' = 'fill-empty',
  defaultRole: SpeakerSlotRole = 'Cadangan'
): Record<string, SubMateriOverride> {
  const current = { ...getStoredSubMateriOverrides() };
  let changed = false;
  const now = new Date().toISOString();

  for (const row of rows) {
    const existing = current[row.key];
    const existingBackups = sanitizeBackupSlots(existing?.backupSlots, row.effective.lecturerId);
    if (mode === 'fill-empty' && existingBackups.length > 0) continue;

    const pick = [...row.alternatives, row.recommended].find(
      c => c.lecturerId !== row.effective.lecturerId
    );
    if (!pick) continue;

    const nextBackups: SubMateriBackupSlot[] = [{ lecturerId: pick.lecturerId, role: defaultRole }];
    current[row.key] = {
      key: row.key,
      programId: row.programId,
      ...(typeof existing?.lecturerId === 'number' ? { lecturerId: existing.lecturerId } : {}),
      ...(existing?.notes?.trim() ? { notes: existing.notes } : {}),
      backupSlots: nextBackups,
      updatedAt: now
    };
    changed = true;
  }

  if (changed) persistSubMateriOverrides(current);
  return current;
}

export function clearSubMateriOverride(key: string): Record<string, SubMateriOverride> {
  const current = { ...getStoredSubMateriOverrides() };
  if (current[key]) {
    delete current[key];
    persistSubMateriOverrides(current);
  }
  return current;
}

export function clearProgramSubMateriOverrides(
  programId: number
): Record<string, SubMateriOverride> {
  const current = { ...getStoredSubMateriOverrides() };
  let changed = false;
  Object.keys(current).forEach(k => {
    if (current[k]?.programId === programId) {
      delete current[k];
      changed = true;
    }
  });
  if (changed) persistSubMateriOverrides(current);
  return current;
}

export function resetAllSubMateriOverrides(): Record<string, SubMateriOverride> {
  persistSubMateriOverrides({});
  return {};
}

// ============================================================================
// HELPERS: CODE, JP SPLIT, TOKENIZATION & CLASSIFICATION
// ============================================================================

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toUpperAlpha(index: number): string {
  let n = index;
  let out = '';
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

function toLowerAlpha(index: number): string {
  return toUpperAlpha(index).toLowerCase();
}

export function formatJpValue(jp: number): string {
  if (!Number.isFinite(jp)) return '0';
  return Number.isInteger(jp) ? String(jp) : jp.toFixed(1).replace(/\.0$/, '');
}

function distributeJpAcrossLeaves(totalJp: number, count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [totalJp];
  if (totalJp >= count) {
    const base = Math.floor(totalJp / count);
    const rem = totalJp % count;
    return Array.from({ length: count }, (_, i) => (i < rem ? base + 1 : base));
  }
  const unit = Math.max(0.5, Math.round((totalJp / count) * 10) / 10);
  const arr = Array.from({ length: count }, () => unit);
  const sumBeforeLast = arr.slice(0, -1).reduce((s, v) => s + v, 0);
  const last = Math.max(0.5, Math.round((totalJp - sumBeforeLast) * 10) / 10);
  arr[count - 1] = last;
  return arr;
}

const STOPWORDS = new Set([
  'dan', 'atau', 'yang', 'pada', 'untuk', 'serta', 'dalam', 'dari', 'dengan', 'oleh',
  'tentang', 'terhadap', 'melalui', 'sebagai', 'guna', 'antar', 'bagi', 'atas', 'secara',
  'tingkat', 'bidang', 'studi', 'materi', 'sub', 'pelatihan', 'diklat', 'kursus', 'program',
  'tahun', 'the', 'and', 'for', 'with', 'into', 'from', 'of', 'in', 'to', 'as', 'di', 'ke',
  'unit', 'kerja', 'satker', 'lingkungan', 'kemhan', 'tni', 'negara', 'pertahanan', 'hanneg',
  'dasar', 'umum', 'inti', 'pendukung', 'lain', 'tahap', 'bagian', 'sbs', 'agenda', 'sistem',
  'manajemen', 'teknik', 'konsep', 'prinsip', 'pelaksanaan', 'kegiatan', 'penyelenggaraan'
]);

const SHORT_DOMAIN_ACRONYMS = new Set([
  'ti', 'it', 'ai', 'k3', 'hr', 'r', 'up', 'ls', 'lo', 'ik', 'pp', 'uu',
  'pbj', 'bmn', 'pka', 'pkp', 'apn', 'sdm', 'skp', 'rup', 'hps', 'scm', 'blu', 'sai',
  'sas', 'spj', 'lpj', 'jra', 'jpt', 'soc', 'lms', 'blc', 'tot', 'tof', 'kti', 'hki',
  'pbb', 'bhd', 'ekg', 'gcs', 'igd', 'ham', 'asn', 'pns', 'bkn', 'lan', 'bps', 'kpk',
  'pln', 'pdn', 'rka', 'rkp', 'iku', 'ikp', 'kak', 'sop', 'tor', 'rab', 'spa', 'ppa',
  'spp', 'otk', 'bku', 'pph', 'ppn', 'tkn', 'djp', 'oss', 'iso', 'ids', 'ips', 'dns',
  'lgd', 'bei', 'idp', 'jpm', 'mcu', 'hdp', 'hva', 'b3', 'ska', 'acs', 'rjp', 'cpr',
  'aed', 'sds', 'eda', 'cve', 'log', 'vpn', 'sql', 'api', 'lab', 'pkl', 'rtl', 'kba'
]);

function extractLeafTokens(text: string): string[] {
  const raw = (text || '')
    .toLowerCase()
    .replace(/['’"`]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  const unique: string[] = [];
  for (const w of raw) {
    if (STOPWORDS.has(w)) continue;
    if (w.length >= 4 || SHORT_DOMAIN_ACRONYMS.has(w)) {
      if (!unique.includes(w)) unique.push(w);
    }
  }
  return unique;
}

function hasWholeWord(haystack: string, word: string): boolean {
  return hasWordBoundary(haystack, word);
}

const STRICT_CLINICAL_LEAF_REGEX =
  /\b(tatalaksana|stroke|intrakranial|airway|breathing|jalan nafas|pernafasan|syok|bantuan hidup dasar|bhd|rjp|cpr|aed|keperawatan|neurologi|saraf|anatomi|fisiologi|otak|vaskularisasi|hipoksia|hipotensi|neuromuskular|ct-scan|mri|angiografi|eeg|gcs|glasgow|nihss|cidera kepala|herniasi|medula spinalis|servikal|log-roll|meningitis|ensefalitis|antimikroba|osmoterapi|perfusi serebral|guillain-barre|myasthenia|ventilasi|plasmaparesis|kejang|epileptikus|antikonvulsan|cairan dan elektrolit|mannitol|hipertonik|fasyankes|k3rs|smk3|k3|hva|hiradc|medical check-up|vaksinasi|pajanan|ergonomic?|kalibrasi alat medis|alat medis|radiologi|oksigen|terapi oksigen|gas medis|utilitas listrik|limbah b3|limbah medis|sitotoksik|infeksius|msds|spill kit|hospital disaster|code red|evakuasi pasien|evakuasi korban|apar|hydrant|tanggap darurat|kondisi darurat|kebakaran|risiko fisik|kegawatdaruratan|triage|igd|primary survey|secondary survey|head-to-toe|head-tilt|jaw-thrust|bag-valve-mask|abcde|resusitasi|intubasi|endotrakeal|hipovolemik|perdarahan|dehidrasi|kristaloid|ska|acs|ekg|monaco|reperfusi|koroner|trauma|balut bidai|etikolegal|informed consent|nakes|tenaga kesehatan|kesehatan kerja|promotif preventif|perawat|handover klinis|sbar|terapeutik|keselamatan pasien|keselamatan kerja|akreditasi|kementerian kesehatan|kemenkes|pengembangan keprofesian|pkb)\b/i;

const NON_CLINICAL_EXCEPTION_REGEX =
  /\b(bela negara|anti korupsi|gratifikasi|nilai jujur|building learning|blc|kontrak belajar|dinamika kelompok|rencana tindak lanjut|rtl|rencana implementasi|evaluasi penyelenggaraan)\b/i;

const CLINICAL_POLICY_REGEX =
  /\b(kebijakan|etikolegal|etika profesi|kode etik|tenaga kesehatan|aspek hukum|perlindungan hukum|akreditasi|pkb|pengembangan keprofesian|kementerian kesehatan|kemenkes|regulasi)\b/i;

const INTERNAL_MEDICAL_PROFILE_REGEX =
  /\b(dokter|medis|perawat|keperawatan|kesehatan masyarakat|farmasi|klinis|kesdam|rspad|puskes|k3rs|neurologi|gawat darurat|epidemiologi|ckm|ners|s\.kep|m\.kes|s\.km|s\.ked)\b/i;

export function getRanahLabelForGrade(grade: 'Pertama' | 'Muda' | 'Madya'): string {
  if (grade === 'Madya') return 'Menengah · PKA (Administrator) & Teknis Menengah';
  if (grade === 'Muda') return 'Lanjutan · PKP (Pengawas) & Teknis Lanjutan';
  return 'Dasar · Latsar CPNS & Teknis Dasar';
}

export function classifySubSubMateriGrade(
  subSubTitle: string,
  _subMateriTitle: string,
  groupType: CurriculumMateriGroup['groupType'],
  prog: TrainingProgram
): { recommendedGrade: 'Pertama' | 'Muda' | 'Madya'; ranahLabel: string } {
  const leaf = (subSubTitle || '').trim();
  const isMadya = MADYA_SUBJECT_REGEX.test(leaf);
  const isPertama = PERTAMA_SUBJECT_REGEX.test(leaf);
  const isMuda = MUDA_SUBJECT_REGEX.test(leaf);
  const isBasicOrSupport = groupType === 'Dasar' || groupType === 'Pendukung';
  const isIntro = /\b(pengantar|dasar-dasar|konsep dasar|pengenalan|pengetahuan dasar)\b/i.test(leaf);

  if (groupType === 'Lain-Lain' && !/\b(ceramah|jam pimpinan|kebijakan|seminar)\b/i.test(leaf)) {
    return {
      recommendedGrade: 'Pertama',
      ranahLabel: getRanahLabelForGrade('Pertama')
    };
  }

  let grade: 'Pertama' | 'Muda' | 'Madya';
  if (isIntro && isMadya) {
    grade = isBasicOrSupport ? 'Pertama' : 'Muda';
  } else if (
    hasWordBoundary(leaf, 'bela negara') &&
    !/\b(kebijakan|kepemimpinan|wawasan kebangsaan|ketahanan nasional|ceramah|doktrin|sishanneg)\b/i.test(leaf)
  ) {
    const isExecProg = /\b(eksekutif|pka|administrator|perencanaan dan strategis|analis pertahanan negara|apn|tingkat ii|suskatjemen)\b/i.test(prog.name);
    grade = isExecProg ? 'Madya' : isBasicOrSupport ? 'Pertama' : 'Muda';
  } else if (isMadya && !isPertama) {
    grade = 'Madya';
  } else if (isPertama && !isMadya && !isMuda) {
    grade = 'Pertama';
  } else if (isPertama && isMuda && !isMadya) {
    if (isIntro || isBasicOrSupport) {
      grade = 'Pertama';
    } else if (/\b(adobe|premiere|transisi|efek video|title|audio|export|bantuan hidup dasar|bhd|outbound|dinamika kelompok|blc|pre test|post test|tata naskah|persuratan|naskah dinas|try out|excel|ms office|microsoft office|upacara|kebugaran|pbb|pelabelan|kodefikasi|inventarisasi|alih media)\b/i.test(leaf)) {
      grade = 'Pertama';
    } else {
      grade = 'Muda';
    }
  } else if (isMadya && isPertama) {
    grade = /\b(ceramah|jam pimpinan|kebijakan|seminar|strategi|doktrin|eksekutif)\b/i.test(leaf)
      ? 'Madya'
      : isBasicOrSupport
      ? 'Pertama'
      : 'Muda';
  } else if (isMuda) {
    grade = 'Muda';
  } else {
    grade = classifySubjectForWiGrade(leaf, prog).recommendedGrade;
  }

  return { recommendedGrade: grade, ranahLabel: getRanahLabelForGrade(grade) };
}

function getGradeSuitability(
  lecturerGrade: Lecturer['grade'],
  targetGrade: 'Pertama' | 'Muda' | 'Madya'
): { suitability: 'TEPAT' | 'KOMPATIBEL' | 'PENYESUAIAN'; direction: GradeSuitabilityDirection } {
  const std = getWiGradeStandard(lecturerGrade);
  const direction = getGradeSuitabilityDirection(std.gradeKey, targetGrade);
  if (direction === 'EXACT') return { suitability: 'TEPAT', direction };
  if (direction === 'STEP_DOWN_1') return { suitability: 'KOMPATIBEL', direction };
  return { suitability: 'PENYESUAIAN', direction };
}

function subjectCodeMatches(a: string, b?: string): boolean {
  if (!a || !b) return false;
  if (areCanonicalSubjectsEqual(a, b)) return true;
  const hasCodeA = /^\d{2}_\d{2}\b/.test(a.trim());
  const hasCodeB = /^\d{2}_\d{2}\b/.test(b.trim());
  if (hasCodeA && hasCodeB) return false;
  const sa = stripSubjectPrefix(a).trim().toLowerCase();
  const sb = stripSubjectPrefix(b).trim().toLowerCase();
  return sa.length > 0 && sa === sb;
}

// External satker matcher for specialist alternatives & clinical auto-routing
const EXTERNAL_DOMAIN_RULES: { speakerId: number; regex: RegExp; note: string }[] = [
  { speakerId: 904, regex: /\b(stroke|intrakranial|airway|breathing|jalan nafas|syok|bhd|rjp|cpr|aed|keperawatan|neurologi|saraf|cidera kepala|medula spinalis|meningitis|ensefalitis|guillain|myasthenia|kejang|elektrolit|k3rs|fasyankes|smk3|hiradc|ergonomic?|kesehatan kerja|promotif preventif|kondisi darurat|kebakaran|alat medis|limbah b3|triage|igd|resusitasi|ska|acs|ekg|trauma|handover|sbar|hospital disaster)\b/i, note: 'Spesialis klinis & K3RS RSPAD/Puskes TNI' },
  { speakerId: 912, regex: /\b(kemenkes|kementerian kesehatan|etikolegal|kode etik.*kesehatan|tenaga kesehatan|perlindungan hukum.*nakes|akreditasi rs|k3.*akreditasi|pkb|pengembangan keprofesian.*perawat|kebijakan k3|kegawatdaruratan)\b/i, note: 'Regulator kebijakan kesehatan Kemenkes RI' },
  { speakerId: 901, regex: /\b(siber|cyber|forensik|adefr|jpt|penetration|exploitation|vulnerability|soc|siem|csirt|kriptografi|wireshark|kali linux|smki|iso 27001|perang informasi|enkripsi)\b/i, note: 'Otoritas keamanan siber & sandi BSSN RI' },
  { speakerId: 902, regex: /\b(lan ri|kebijakan pka|kebijakan pkp|kebijakan.*latsar|widyaiswara|dupak|reformasi birokrasi|aksi perubahan)\b/i, note: 'Instansi pembina diklat aparatur LAN RI' },
  { speakerId: 903, regex: /\b(pbj|pbjp|lkpp|pengadaan|swakelola|spse|katalog elektronik|scm|rantai pasok|rup|hps)\b/i, note: 'Instansi pembina PBJP LKPP RI' },
  { speakerId: 905, regex: /\b(span|sakti|saiba|sas|simak|siman|sabmn|bmn|rkbmn|djkn|djpb|perbendaharaan|kppn|rka-k\/l|dipa|apbn|pnbp|perpajakan|pajak|akuntansi|sai|blu|lpj bendahara)\b/i, note: 'Otoritas perbendaharaan & BMN Kemenkeu RI' },
  { speakerId: 906, regex: /\b(arsip|kearsipan|arsiparis|anri|srikandi|jra|alih media|preservasi|memori kolektif)\b/i, note: 'Instansi pembina kearsipan ANRI' },
  { speakerId: 907, regex: /\b(statistik|satu data|gsbpm|metadata|ms-keg|ms-var|ms-ind|sds|wilkerstat|kbli|kbji|bps)\b/i, note: 'Pembina data statistik nasional BPS RI' },
  { speakerId: 908, regex: /\b(assessor|assessment center|manajemen asn|uu asn|skp|e-kinerja|disiplin pns|bkn|bei|lgd)\b/i, note: 'Instansi pembina kepegawaian BKN RI' },
  { speakerId: 909, regex: /\b(geopolitik|geostrategis|ketahanan nasional|astagrata|wawasan kebangsaan|wawasan nusantara|indo-pasifik|lemhannas)\b/i, note: 'Narasumber geopolitik & tannas Lemhannas RI' },
  { speakerId: 910, regex: /\b(apip|spip|wasrik|audit|tp\/tgr|manajemen risiko|anti korupsi|tipikor|kpk|tppu|sakip|lakip|lkjip|bpkp)\b/i, note: 'Pengawasan intern & manajemen risiko BPKP/Itjen' },
  { speakerId: 911, regex: /\b(machine learning|big data|orsa|litbang|litjianbang|penelitian|metodologi penelitian|hki|paten|brin|data dengan r|analisis prediktif|eda)\b/i, note: 'Mitra riset & analisis data BRIN' }
];

function buildExternalCandidate(
  speaker: ExternalSpeaker,
  score: number,
  detailNote: string
): SubMateriCandidate {
  const matchPercent = Math.max(78, Math.min(97, Math.round(78 + Math.min(score, 600) / 32)));
  return {
    lecturerId: speaker.id,
    name: speaker.name,
    rankTitle: speaker.rankTitle,
    grade: 'Eksternal',
    category: 'Satker Eksternal',
    isExternal: true,
    institution: speaker.institution,
    score,
    matchPercent,
    gradeSuitability: 'TEPAT',
    isActiveInProgram: false,
    isChosenInForm: false,
    hasDateConflict: false,
    reasons: [
      {
        factor: 'kompetensi',
        factorLabel: 'Satker Spesialis',
        detail: `${speaker.institution} — ${detailNote}`,
        points: Math.round(score)
      },
      {
        factor: 'sertifikasi',
        factorLabel: 'Otoritas Bidang',
        detail: speaker.specialization,
        points: 120
      }
    ],
    matchedCompetencies: [speaker.specialization],
    matchedCertifications: [speaker.institution],
    matchedWorkHistory: [speaker.institution]
  };
}

// ============================================================================
// CORE SCORING ENGINE
// ============================================================================

function computeCandidateMatchPercent(score: number, hasAnyEvidence: boolean): number {
  if (score <= -500) return 36;
  const base = hasAnyEvidence ? 60 : 46;
  const scaled = Math.round(base + (Math.max(0, score) / 1080) * 37);
  return Math.max(42, Math.min(99, scaled));
}

function scoreInternalLecturerForLeaf(
  lec: Lecturer,
  pref: LecturerPreference | undefined,
  prog: TrainingProgram,
  subSubTitle: string,
  subMateriTitle: string,
  linkedSubjectCode: string | undefined,
  leafTokens: string[],
  targetGrade: 'Pertama' | 'Muda' | 'Madya',
  progAssignmentsForLec: AssignmentRecord[],
  hasDateConflict: boolean,
  countAssignedInProgram: number,
  extraLinkedCodes: string[] = [],
  hasSubSubMateri = true
): SubMateriCandidate & { isDomainMismatch: boolean } {
  const combinedLeaf = hasSubSubMateri ? `${subSubTitle} ${subMateriTitle}` : subSubTitle;
  const align = evaluateCertificationAndCompetencyAlignment(
    combinedLeaf,
    prog,
    lec,
    pref
  );

  const reasons: SubMateriMatchReason[] = [];
  const matchedCompetencies = [...align.matchedCompetencies];
  const matchedCertifications = [...align.matchedCertifications];
  const matchedWorkHistory = [...align.matchedWorkHistory];

  let score = 0;

  // 1. Kompetensi (grounded 4-pillar cluster + leaf token overlap on subjects, stated priorities, positionTitle)
  let compPoints = align.isDomainMismatch ? -1800 : Math.round(align.competencyScore * 0.85);
  if (!align.isDomainMismatch) {
    for (const subj of lec.subjects) {
      const subjLower = subj.toLowerCase();
      const hitTokens = leafTokens.filter(t => hasWholeWord(subjLower, t));
      if (hitTokens.length >= 2 || (hitTokens.length === 1 && hitTokens[0].length >= 6)) {
        if (!matchedCompetencies.includes(subj)) matchedCompetencies.push(subj);
        compPoints += 45 + Math.min(hitTokens.length * 22, 65);
      }
    }
    const statedPriors = [pref?.primarySubject, pref?.secondarySubject, pref?.tertiarySubject].filter(
      (x): x is string => Boolean(x && x.trim())
    );
    for (const ps of statedPriors) {
      const cleanPs = stripSubjectPrefix(ps);
      const hitTokens = leafTokens.filter(t => hasWholeWord(cleanPs.toLowerCase(), t));
      if (hitTokens.length >= 2 || (hitTokens.length === 1 && hitTokens[0].length >= 7)) {
        compPoints += 35;
        const label = cleanPs.length > 52 ? `${cleanPs.slice(0, 51).trim()}…` : cleanPs;
        if (!matchedCompetencies.includes(label)) matchedCompetencies.push(label);
      }
    }
    if (lec.positionTitle && !/widyaiswara ahli (pertama|muda|madya|utama)/i.test(lec.positionTitle)) {
      const posHits = leafTokens.filter(t => hasWholeWord(lec.positionTitle!.toLowerCase(), t));
      if (posHits.length > 0) compPoints += 30;
    }
    compPoints = Math.min(compPoints, 380);
  }
  score += compPoints;
  if (matchedCompetencies.length > 0 && !align.isDomainMismatch) {
    reasons.push({
      factor: 'kompetensi',
      factorLabel: 'Keahlian & Kompetensi',
      detail: matchedCompetencies.slice(0, 2).join('; '),
      points: compPoints
    });
  } else if (align.isDomainMismatch) {
    reasons.push({
      factor: 'kompetensi',
      factorLabel: 'Keahlian & Kompetensi',
      detail: 'Materi klinis/K3RS — di luar rumpun non-medis',
      points: compPoints
    });
  }

  // 2. Riwayat Penugasan (grounded cluster + workHistoryFields, workHistorySummary)
  let workPoints = align.isDomainMismatch ? 0 : Math.round(align.workHistoryScore * 0.85);
  if (!align.isDomainMismatch) {
    const workFields = pref?.workHistoryFields || [];
    const workSum = pref?.workHistorySummary || '';
    const workLeafHits: string[] = [];
    for (const wf of workFields) {
      const hit = leafTokens.filter(t => hasWholeWord(wf.toLowerCase(), t));
      if (hit.length > 0 && !workLeafHits.includes(wf)) {
        workLeafHits.push(wf);
        if (!matchedWorkHistory.includes(wf)) matchedWorkHistory.push(wf);
        workPoints += 55;
      }
    }
    const sumTokenHits = leafTokens.filter(t => hasWholeWord(workSum.toLowerCase(), t));
    if (sumTokenHits.length > 0) {
      workPoints += Math.min(sumTokenHits.length * 32, 95);
      if (workLeafHits.length === 0 && workSum.trim() && !/^(tidak ada|belum ada|ada|nihil|-+)$/i.test(workSum.trim())) {
        const snippet = workSum.trim().slice(0, 72) + (workSum.trim().length > 72 ? '…' : '');
        if (!matchedWorkHistory.includes(snippet)) matchedWorkHistory.push(snippet);
      }
    }
    workPoints = Math.min(workPoints, 340);
  }
  score += workPoints;
  if (workPoints > 0 && matchedWorkHistory.length > 0) {
    reasons.push({
      factor: 'riwayat_penugasan',
      factorLabel: 'Riwayat Penugasan',
      detail: matchedWorkHistory.slice(0, 2).join('; '),
      points: workPoints
    });
  }

  // 3. Sertifikasi (grounded word-boundary cluster + certificationCategories, certificationDetails, legacy)
  let certPoints = align.isDomainMismatch ? 0 : Math.round(align.certificationScore * 0.9);
  if (!align.isDomainMismatch) {
    const certCats = pref?.certificationCategories || [];
    const certDetails = pref?.certificationDetails || '';
    const legacyCerts = Array.isArray(pref?.certifications)
      ? pref.certifications.join('; ')
      : pref?.certifications || '';
    const certDetailHits: string[] = [];
    for (const cat of certCats) {
      const hit = leafTokens.filter(t => hasWholeWord(cat.toLowerCase(), t));
      if (hit.length > 0 && !certDetailHits.includes(cat)) {
        certDetailHits.push(cat);
        if (!matchedCertifications.includes(cat)) matchedCertifications.push(cat);
        certPoints += 60;
      }
    }
    const detailText = `${certDetails} ${legacyCerts}`.trim();
    const detailTokenHits = leafTokens.filter(t => hasWholeWord(detailText.toLowerCase(), t));
    if (detailTokenHits.length > 0) {
      certPoints += Math.min(detailTokenHits.length * 36, 105);
      if (certDetailHits.length === 0 && certDetails.trim() && !/^(tidak ada|belum ada|ada|nihil|-+)$/i.test(certDetails.trim())) {
        const snippet = certDetails.trim().slice(0, 68) + (certDetails.trim().length > 68 ? '…' : '');
        if (!matchedCertifications.includes(snippet)) matchedCertifications.push(snippet);
      }
    }
    certPoints = Math.min(certPoints, 350);
  }
  score += certPoints;
  if (certPoints > 0 && matchedCertifications.length > 0) {
    reasons.push({
      factor: 'sertifikasi',
      factorLabel: 'Sertifikasi',
      detail: matchedCertifications.slice(0, 2).join('; '),
      points: certPoints
    });
  }

  // 4. Jenjang JF WI & Ranah Substansi (directional: penalizes upward jumps much more than step-down)
  const { suitability: gradeSuitability, direction: gradeDirection } = getGradeSuitability(lec.grade, targetGrade);
  const std = getWiGradeStandard(lec.grade);
  const targetRanahLabel = getRanahLabelForGrade(targetGrade);
  let gradePoints = 0;
  let gradeDetail = '';
  if (gradeDirection === 'EXACT') {
    gradePoints = 320;
    gradeDetail = `Setara · ${std.fullTitle} (100% AK · Pasal 8)`;
  } else if (gradeDirection === 'STEP_DOWN_1') {
    gradePoints = 135;
    gradeDetail = `Turun 1 tingkat · 100% AK + surat tugas tertulis (Pasal 10 & 11b)`;
  } else if (gradeDirection === 'STEP_UP_1') {
    gradePoints = -120;
    gradeDetail = `Naik 1 tingkat · 80% AK + surat tugas tertulis (Pasal 10 & 11a)`;
  } else if (gradeDirection === 'STEP_DOWN_2') {
    gradePoints = -560;
    gradeDetail = `Di luar batas ±1 tingkat Pasal 10 (2 tingkat di bawah ${std.gradeKey})`;
  } else {
    gradePoints = -680;
    gradeDetail = `Di luar batas ±1 tingkat Pasal 10 (2 tingkat di atas ${std.gradeKey})`;
  }
  reasons.push({
    factor: 'jenjang_wi',
    factorLabel: 'Ranah & Jenjang JF WI',
    detail: gradeDetail,
    points: gradePoints
  });
  score += gradePoints;

  const allLinkedCodes = [linkedSubjectCode, ...extraLinkedCodes].filter(
    (c): c is string => Boolean(c && c.trim())
  );
  const matchesLeafSubject = (subjectStr: string): boolean => {
    if (allLinkedCodes.some(code => subjectCodeMatches(subjectStr, code))) return true;
    if (subjectCodeMatches(subjectStr, subSubTitle)) return true;
    if (!hasSubSubMateri || allLinkedCodes.length === 0) {
      return subjectCodeMatches(subjectStr, subMateriTitle);
    }
    return false;
  };

  // 5. Pilihan Form Identifikasi WI
  const chosenProg = pref?.selectedPrograms?.find(sp => sp.programId === prog.id);
  const isChosenInForm = Boolean(chosenProg);
  if (chosenProg && !align.isDomainMismatch) {
    const chosenList =
      chosenProg.allSelectedSubjects && chosenProg.allSelectedSubjects.length > 0
        ? chosenProg.allSelectedSubjects
        : [chosenProg.subject1, chosenProg.subject2].filter((x): x is string => Boolean(x));
    const exactSubjChosen = chosenList.some(matchesLeafSubject);
    const choicePts = exactSubjChosen ? 220 : 120;
    score += choicePts;
    reasons.push({
      factor: 'pilihan_wi',
      factorLabel: 'Pilihan Form WI',
      detail: exactSubjChosen
        ? 'Memilih langsung mata pelatihan ini di Form WI'
        : 'Memilih program diklat ini di Form WI',
      points: choicePts
    });
  }

  // 6. Pengampu Aktif di Matriks Penugasan Program
  const isActiveInProgram = progAssignmentsForLec.length > 0;
  const activeSameSubject = progAssignmentsForLec.some(a => matchesLeafSubject(a.subject));
  if (activeSameSubject && !align.isDomainMismatch) {
    score += 210;
    reasons.push({
      factor: 'penugasan_aktif',
      factorLabel: 'Pengampu Aktif',
      detail: 'Terdaftar sebagai pengampu materi ini di jadwal aktif',
      points: 210
    });
  } else if (isActiveInProgram && !align.isDomainMismatch) {
    score += 80;
  }

  // 7. Keseimbangan beban butir materi dalam 1 diklat (diminishing penalty so specialists aren't displaced on large courses)
  if (countAssignedInProgram > 0) {
    const balancePenalty = Math.min(
      340,
      countAssignedInProgram <= 4
        ? countAssignedInProgram * 52
        : 208 + (countAssignedInProgram - 4) * 18
    );
    score -= balancePenalty;
    reasons.push({
      factor: 'keseimbangan',
      factorLabel: 'Pemerataan',
      detail: `Sudah direkomendasikan pada ${countAssignedInProgram} ${hasSubSubMateri ? 'sub-sub materi' : 'butir materi'} lain di diklat ini`,
      points: -balancePenalty
    });
  }
  if (hasDateConflict && !isActiveInProgram) {
    score -= 130;
    reasons.push({
      factor: 'keseimbangan',
      factorLabel: 'Jadwal',
      detail: 'Memiliki penugasan aktif lain pada rentang tanggal beririsan',
      points: -130
    });
  }

  if (reasons.length === 0) {
    reasons.push({
      factor: 'kompetensi',
      factorLabel: 'Kompetensi',
      detail: lec.subjects[0] || lec.department,
      points: 0
    });
  }

  const hasAnyEvidence =
    matchedCompetencies.length > 0 ||
    matchedCertifications.length > 0 ||
    matchedWorkHistory.length > 0 ||
    isChosenInForm ||
    activeSameSubject;

  const normalizedGrade: SubMateriCandidate['grade'] =
    lec.grade === 'Utama' || lec.grade === 'Madya' || lec.grade === 'Muda' || lec.grade === 'Pertama'
      ? lec.grade
      : 'Madya';

  return {
    lecturerId: lec.id,
    name: lec.name,
    rankTitle: lec.rankTitle,
    grade: normalizedGrade,
    category: lec.category,
    isExternal: false,
    score,
    matchPercent: computeCandidateMatchPercent(score, hasAnyEvidence),
    gradeSuitability,
    gradeDirection,
    isActiveInProgram,
    isChosenInForm,
    hasDateConflict: hasDateConflict && !isActiveInProgram,
    reasons,
    matchedCompetencies,
    matchedCertifications,
    matchedWorkHistory,
    isDomainMismatch: align.isDomainMismatch
  };
}

export function resolveCandidateById(
  lecturerId: number,
  prog: TrainingProgram,
  subSubTitle: string,
  subMateriTitle: string,
  linkedSubjectCode: string | undefined,
  targetGrade: 'Pertama' | 'Muda' | 'Madya',
  assignments: AssignmentRecord[],
  prefs: Record<number, LecturerPreference>,
  externalSpeakers: ExternalSpeaker[] = DEFAULT_EXTERNAL_SPEAKERS,
  extraLinkedCodes: string[] = [],
  hasSubSubMateri = true
): SubMateriCandidate | null {
  if (lecturerId >= 900) {
    const ext =
      externalSpeakers.find(s => s.id === lecturerId) ||
      DEFAULT_EXTERNAL_SPEAKERS.find(s => s.id === lecturerId);
    if (!ext) return null;
    return buildExternalCandidate(ext, 360, 'Ditetapkan sebagai narasumber eksternal');
  }
  const lec = LECTURERS_DATA.find(l => l.id === lecturerId);
  if (!lec) return null;
  const programById = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach(p => programById.set(p.id, p));
  const lecAsgs = assignments.filter(a => !a.isExternal && a.role !== 'Cadangan' && a.lecturerId === lec.id);
  const progAsgs = lecAsgs.filter(a => a.programId === prog.id);
  const hasConflict = lecAsgs.some(a => {
    if (a.programId === prog.id) return false;
    const other = programById.get(a.programId);
    return other ? checkProgramDateOverlap(other, prog) : false;
  });
  const tokens = extractLeafTokens(hasSubSubMateri ? `${subSubTitle} ${subMateriTitle}` : subSubTitle);
  const scored = scoreInternalLecturerForLeaf(
    lec,
    prefs[lec.id],
    prog,
    subSubTitle,
    subMateriTitle,
    linkedSubjectCode,
    tokens,
    targetGrade,
    progAsgs,
    hasConflict,
    0,
    extraLinkedCodes,
    hasSubSubMateri
  );
  const { isDomainMismatch: _, ...candidate } = scored;
  return candidate;
}

export function buildProgramSubMateriMapping(
  prog: TrainingProgram,
  assignments: AssignmentRecord[],
  prefs: Record<number, LecturerPreference>,
  overridesMap: Record<string, SubMateriOverride> = {},
  externalSpeakersInput?: ExternalSpeaker[]
): SubMateriMappingRow[] {
  const externalSpeakers = externalSpeakersInput || getStoredExternalSpeakers();
  const tree = getProgramCurriculumTree(prog);
  const programById = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach(p => programById.set(p.id, p));

  // Pre-index internal lecturer assignments & date conflicts with this program
  const progAsgsByLec = new Map<number, AssignmentRecord[]>();
  const conflictByLec = new Map<number, boolean>();
  for (const a of assignments) {
    if (a.isExternal || a.lecturerId >= 900 || a.role === 'Cadangan') continue;
    if (a.programId === prog.id) {
      const list = progAsgsByLec.get(a.lecturerId) || [];
      list.push(a);
      progAsgsByLec.set(a.lecturerId, list);
    } else if (!conflictByLec.get(a.lecturerId)) {
      const other = programById.get(a.programId);
      if (other && checkProgramDateOverlap(other, prog)) {
        conflictByLec.set(a.lecturerId, true);
      }
    }
  }

  const assignedCountInProg = new Map<number, number>();
  const rows: SubMateriMappingRow[] = [];
  const isHealthProgram = prog.id === 4 || prog.id === 19 || prog.id === 28;
  const hasClinicalInternalExpert = isHealthProgram
    ? LECTURERS_DATA.some(l => {
        const p = prefs[l.id];
        const profileBlob = [
          l.name,
          l.rankTitle,
          l.subjects.join(' '),
          p?.workHistorySummary || '',
          (p?.certificationCategories || []).join(' '),
          p?.certificationDetails || ''
        ].join(' ');
        return INTERNAL_MEDICAL_PROFILE_REGEX.test(profileBlob);
      })
    : false;

  tree.forEach((grp, gIdx) => {
    const groupLetter = toUpperAlpha(gIdx);
    grp.subMateris.forEach((sm, smIdx) => {
      const hasSubSubMateri = Boolean(sm.subSubMateris && sm.subSubMateris.length > 0);
      const leaves = hasSubSubMateri ? sm.subSubMateris : [sm.title];
      const jpSplits = distributeJpAcrossLeaves(sm.jp, leaves.length);

      leaves.forEach((subSubTitle, ssIdx) => {
        const key = `${sm.id}::${ssIdx}`;
        const compositeCode = hasSubSubMateri
          ? `${pad2(prog.id)}_${groupLetter}_${smIdx + 1}_${toLowerAlpha(ssIdx)}`
          : `${pad2(prog.id)}_${groupLetter}_${smIdx + 1}`;
        const hierarchyPath = hasSubSubMateri
          ? `${prog.code} · ${grp.materiTitle} · ${sm.title} · ${subSubTitle}`
          : `${prog.code} · ${grp.materiTitle} · ${sm.title}`;
        const primaryLinkedCode = getCanonicalSubjectForLeaf(sm.id, ssIdx);
        const extraLinkedCodes: string[] = [];
        const { recommendedGrade, ranahLabel } = classifySubSubMateriGrade(
          subSubTitle,
          sm.title,
          grp.groupType,
          prog
        );

        const combinedLeafText = hasSubSubMateri ? `${subSubTitle} ${sm.title}` : subSubTitle;
        const leafTokens = extractLeafTokens(combinedLeafText);
        const scoredInternal = LECTURERS_DATA.map(lec =>
          scoreInternalLecturerForLeaf(
            lec,
            prefs[lec.id],
            prog,
            subSubTitle,
            sm.title,
            primaryLinkedCode,
            leafTokens,
            recommendedGrade,
            progAsgsByLec.get(lec.id) || [],
            Boolean(conflictByLec.get(lec.id)),
            assignedCountInProg.get(lec.id) || 0,
            extraLinkedCodes,
            hasSubSubMateri
          )
        ).sort((a, b) => b.score - a.score || a.lecturerId - b.lecturerId);

        const cleanInternal: SubMateriCandidate[] = scoredInternal.map(
          ({ isDomainMismatch: _, ...rest }) => rest
        );
        const isClinicalLeaf =
          isHealthProgram &&
          !NON_CLINICAL_EXCEPTION_REGEX.test(subSubTitle) &&
          (STRICT_CLINICAL_LEAF_REGEX.test(subSubTitle) ||
            (grp.groupType === 'Inti' && STRICT_CLINICAL_LEAF_REGEX.test(sm.title)));
        const allInternalMismatched =
          isClinicalLeaf && scoredInternal.every(c => c.isDomainMismatch);

        // Find matching specialist external satkers
        const matchingExternals: SubMateriCandidate[] = [];
        for (const rule of EXTERNAL_DOMAIN_RULES) {
          if (rule.regex.test(combinedLeafText)) {
            const spk = externalSpeakers.find(s => s.id === rule.speakerId);
            if (spk && !matchingExternals.some(m => m.lecturerId === spk.id)) {
              const extScore = rule.speakerId === 904 || rule.speakerId === 912 ? 480 : 340;
              matchingExternals.push(buildExternalCandidate(spk, extScore, rule.note));
            }
          }
        }

        let recommended: SubMateriCandidate;
        let alternatives: SubMateriCandidate[];
        let isClinicalExternalPreferred = false;

        if (
          isClinicalLeaf &&
          (!hasClinicalInternalExpert || allInternalMismatched || (scoredInternal[0]?.score ?? 0) < 0)
        ) {
          isClinicalExternalPreferred = true;
          const preferKemenkes = CLINICAL_POLICY_REGEX.test(subSubTitle);
          const primaryExtId = preferKemenkes ? 912 : 904;
          const secondaryExtId = preferKemenkes ? 904 : 912;
          const primaryExtSpk =
            externalSpeakers.find(s => s.id === primaryExtId) ||
            DEFAULT_EXTERNAL_SPEAKERS.find(s => s.id === primaryExtId)!;
          const secondaryExtSpk =
            externalSpeakers.find(s => s.id === secondaryExtId) ||
            DEFAULT_EXTERNAL_SPEAKERS.find(s => s.id === secondaryExtId);

          recommended = buildExternalCandidate(
            primaryExtSpk,
            520,
            preferKemenkes
              ? 'Materi regulasi/kebijakan klinis — disarankan Satker Kemenkes RI'
              : 'Materi teknis klinis/K3RS — disarankan Satker RSPAD/Puskes TNI'
          );
          alternatives = [];
          if (secondaryExtSpk) {
            alternatives.push(
              buildExternalCandidate(
                secondaryExtSpk,
                430,
                'Alternatif satker kesehatan rujukan'
              )
            );
          }
          // Add top 2 internal WIs as fallback/pendamping
          for (const ic of cleanInternal.slice(0, 2)) {
            alternatives.push(ic);
          }
        } else {
          recommended = cleanInternal[0];
          const altPool: SubMateriCandidate[] = [...cleanInternal.slice(1, 3)];
          if (matchingExternals.length > 0) {
            altPool.push(matchingExternals[0]);
          } else if (cleanInternal[3]) {
            altPool.push(cleanInternal[3]);
          }
          alternatives = altPool.slice(0, 3);
        }

        const resolveFromPool = (targetId: number): SubMateriCandidate | null =>
          cleanInternal.find(c => c.lecturerId === targetId) ||
          matchingExternals.find(c => c.lecturerId === targetId) ||
          resolveCandidateById(
            targetId,
            prog,
            subSubTitle,
            sm.title,
            primaryLinkedCode,
            recommendedGrade,
            assignments,
            prefs,
            externalSpeakers,
            extraLinkedCodes,
            hasSubSubMateri
          );

        // Apply manual override if saved
        const override = overridesMap[key];
        let effective = recommended;
        let isManualOverride = false;
        let overrideNote: string | undefined;

        if (
          override &&
          typeof override.lecturerId === 'number' &&
          override.lecturerId !== recommended.lecturerId
        ) {
          const fromPool = resolveFromPool(override.lecturerId);
          if (fromPool) {
            effective = {
              ...fromPool,
              reasons: [
                {
                  factor: 'penugasan_aktif',
                  factorLabel: 'Edit Manual',
                  detail: override.notes?.trim()
                    ? `Ditetapkan manual · ${override.notes.trim()}`
                    : 'Ditetapkan manual oleh admin/perencana diklat',
                  points: 0
                },
                ...fromPool.reasons
              ]
            };
            isManualOverride = true;
            overrideNote = override.notes;
          }
        } else if (override?.notes) {
          overrideNote = override.notes;
        }

        // Resolve manual backup / co-speaker slots (Cadangan / Pendamping)
        const backupSpeakers: SubMateriBackupCandidate[] = [];
        if (override?.backupSlots && override.backupSlots.length > 0) {
          const seenBackup = new Set<number>([effective.lecturerId]);
          for (const slot of override.backupSlots) {
            if (!slot || typeof slot.lecturerId !== 'number' || seenBackup.has(slot.lecturerId)) continue;
            const resolved = resolveFromPool(slot.lecturerId);
            if (resolved) {
              seenBackup.add(slot.lecturerId);
              backupSpeakers.push({
                candidate: resolved,
                role: slot.role === 'Pendamping' ? 'Pendamping' : 'Cadangan'
              });
            }
          }
        }
        const hasManualBackup = backupSpeakers.length > 0;

        if (!effective.isExternal) {
          assignedCountInProg.set(
            effective.lecturerId,
            (assignedCountInProg.get(effective.lecturerId) || 0) + 1
          );
        }

        rows.push({
          key,
          compositeCode,
          hierarchyPath,
          programId: prog.id,
          programCode: prog.code,
          programName: prog.name,
          groupId: grp.id,
          groupIndex: gIdx,
          groupType: grp.groupType,
          materiTitle: grp.materiTitle,
          subMateriId: sm.id,
          subMateriIndex: smIdx,
          subMateriTitle: sm.title,
          linkedSubjectCode: primaryLinkedCode,
          subSubIndex: ssIdx,
          subSubTitle,
          hasSubSubMateri,
          estimatedJp: jpSplits[ssIdx] ?? 1,
          targetGrade: recommendedGrade,
          targetRanah: ranahLabel,
          recommended,
          effective,
          alternatives,
          backupSpeakers,
          hasManualBackup,
          isManualOverride,
          overrideNote,
          isClinicalExternalPreferred
        });
      });
    });
  });

  return rows;
}

export function buildAllProgramsSubMateriMapping(
  assignments: AssignmentRecord[],
  prefs: Record<number, LecturerPreference>,
  overridesMap: Record<string, SubMateriOverride> = {},
  externalSpeakersInput?: ExternalSpeaker[]
): SubMateriMappingRow[] {
  const externalSpeakers = externalSpeakersInput || getStoredExternalSpeakers();
  const all: SubMateriMappingRow[] = [];
  for (const prog of TRAINING_PROGRAMS) {
    all.push(
      ...buildProgramSubMateriMapping(prog, assignments, prefs, overridesMap, externalSpeakers)
    );
  }
  return all;
}

export function getSubMateriMappingSummary(
  rows: SubMateriMappingRow[]
): SubMateriMappingSummary {
  const gradeDistribution = { Madya: 0, Muda: 0, Pertama: 0, Eksternal: 0 };
  const targetGradeDistribution = { Madya: 0, Muda: 0, Pertama: 0 };
  const uniqueSpeakers = new Set<number>();
  let totalJp = 0;
  let subSubRowCount = 0;
  let flatRowCount = 0;
  let manualCount = 0;
  let rowsWithBackupCount = 0;
  let totalBackupSlotsCount = 0;
  let cadanganCount = 0;
  let pendampingCount = 0;
  let clinicalExternalCount = 0;
  let matchSum = 0;
  let tepatJenjangCount = 0;

  for (const r of rows) {
    totalJp += r.estimatedJp;
    if (r.hasSubSubMateri) subSubRowCount++;
    else flatRowCount++;
    if (r.isManualOverride) manualCount++;
    if (r.backupSpeakers.length > 0) {
      rowsWithBackupCount++;
      totalBackupSlotsCount += r.backupSpeakers.length;
      for (const b of r.backupSpeakers) {
        if (b.role === 'Pendamping') pendampingCount++;
        else cadanganCount++;
      }
    }
    if (r.isClinicalExternalPreferred) clinicalExternalCount++;
    uniqueSpeakers.add(r.effective.lecturerId);
    matchSum += r.effective.matchPercent;
    if (r.effective.gradeSuitability === 'TEPAT') tepatJenjangCount++;

    if (r.effective.isExternal || r.effective.grade === 'Eksternal') {
      gradeDistribution.Eksternal++;
    } else if (r.effective.grade === 'Pertama') {
      gradeDistribution.Pertama++;
    } else if (r.effective.grade === 'Muda') {
      gradeDistribution.Muda++;
    } else {
      gradeDistribution.Madya++;
    }

    targetGradeDistribution[r.targetGrade]++;
  }

  return {
    totalRows: rows.length,
    subSubRowCount,
    flatRowCount,
    totalJp: Math.round(totalJp * 10) / 10,
    autoCount: rows.length - manualCount,
    manualCount,
    rowsWithBackupCount,
    totalBackupSlotsCount,
    cadanganCount,
    pendampingCount,
    clinicalExternalCount,
    uniqueSpeakersCount: uniqueSpeakers.size,
    gradeDistribution,
    targetGradeDistribution,
    avgMatchPercent: rows.length > 0 ? Math.round(matchSum / rows.length) : 0,
    tepatJenjangCount
  };
}

function csvEscape(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\r\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSubMateriMappingCsv(
  rows: SubMateriMappingRow[],
  leadershipMap: Map<number, ProgramLeadershipRecommendation>,
  filename = 'mapping-pemateri-sub-sub-materi-ta2027.csv'
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const headers = [
    'Kode Hierarki',
    'Kode Diklat',
    'Nama Diklat',
    'Kakursus (Muda/Madya/Utama)',
    'Status Kakursus',
    'Wakakursus (Pertama/Muda/Madya/Utama)',
    'Status Wakakursus',
    'Kelompok',
    'Materi',
    'Sub Materi',
    'Sub-Sub Materi',
    'Estimasi JP',
    'Target Jenjang WI',
    'Pemateri Utama Efektif',
    'Jenjang/Kategori Pemateri',
    'Status Penetapan',
    'Slot Cadangan 1 (Peran)',
    'Slot Cadangan 2 (Peran)',
    'Slot Cadangan Lainnya',
    'Skor Kecocokan (%)',
    'Kesesuaian Jenjang',
    'Dasar Rekomendasi (Kompetensi/Riwayat/Sertifikasi/Jenjang)',
    'Alternatif 1',
    'Alternatif 2',
    'Catatan Manual'
  ];

  const lines = [headers.map(csvEscape).join(',')];
  for (const r of rows) {
    const lead = leadershipMap.get(r.programId);
    const reasonText = r.effective.reasons
      .filter(rs => rs.points >= 0 || rs.factor === 'jenjang_wi')
      .map(rs => `${rs.factorLabel}: ${rs.detail}`)
      .join(' | ');
    const fmtBackup = (idx: number) =>
      r.backupSpeakers[idx]
        ? `${r.backupSpeakers[idx].candidate.name} (${r.backupSpeakers[idx].role})`
        : '-';
    const extraBackups =
      r.backupSpeakers.length > 2
        ? r.backupSpeakers
            .slice(2)
            .map(b => `${b.candidate.name} (${b.role})`)
            .join('; ')
        : '-';

    lines.push(
      [
        r.compositeCode,
        r.programCode,
        r.programName,
        lead?.kakursus ? `${lead.kakursus.name} (WI Ahli ${lead.kakursus.grade})` : '-',
        lead?.isKakursusManual ? 'Manual' : 'Otomatis',
        lead?.wakakursus ? `${lead.wakakursus.name} (WI Ahli ${lead.wakakursus.grade})` : '-',
        lead?.isWakakursusManual ? 'Manual' : 'Otomatis',
        r.groupType,
        r.materiTitle,
        r.subMateriTitle,
        r.hasSubSubMateri ? r.subSubTitle : '-',
        formatJpValue(r.estimatedJp),
        `Ahli ${r.targetGrade}`,
        r.effective.name,
        r.effective.isExternal ? 'Satker Eksternal' : `WI Ahli ${r.effective.grade}`,
        r.isManualOverride ? 'Manual' : 'Otomatis',
        fmtBackup(0),
        fmtBackup(1),
        extraBackups,
        r.effective.matchPercent,
        r.effective.gradeSuitability,
        reasonText,
        r.alternatives[0]?.name || '-',
        r.alternatives[1]?.name || '-',
        r.overrideNote || ''
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
