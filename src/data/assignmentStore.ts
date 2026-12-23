import {
  TRAINING_PROGRAMS,
  type TrainingProgram,
  getSubjectHierarchyDetails,
  getSubjectJpFromHierarchy,
  expandSubjectToCanonical,
  areCanonicalSubjectsEqual
} from './programsData.ts';
import { 
  LECTURERS_DATA, 
  type Lecturer, 
  SUBJECT_MATRICES, 
  type LecturerPreference,
  getStoredLecturerPreferences,
  DEFAULT_LECTURER_PREFERENCES,
  DEFAULT_EXTERNAL_SPEAKERS,
  getStoredExternalSpeakers,
  getWiGradeStandard,
  evaluateSubjectSuitabilityForGrade,
  classifySubjectForWiGrade,
  evaluateCertificationAndCompetencyAlignment,
  evaluateWiAssignmentProfileFit,
  getProgramSubjects,
  saveLecturerPreference,
  type ProgramSubjectChoice,
  type WiAssignmentProfileFit
} from './lecturersData.ts';
import { isOutOfPasal10Limit } from './permenPanrb42Data.ts';

export type AssignmentSpeakerRole = 'Utama' | 'Cadangan' | 'Pendamping';

export function getSpeakerRoleRank(role?: AssignmentSpeakerRole): number {
  if (!role || role === 'Utama') return 0;
  if (role === 'Pendamping') return 1;
  return 2;
}

export interface AssignmentRecord {
  id: string;
  lecturerId: number;
  lecturerName: string;
  programId: number;
  programName: string;
  subject: string;
  dateAssigned: string;
  role?: AssignmentSpeakerRole;
  room?: string;
  sessionNotes?: string;
  hoursJp?: number;
  curriculumJp?: number;
  subMateriList?: string[];
  isHoursManuallyEdited?: boolean;
  preferenceRank?: 'Prioritas 1' | 'Prioritas 2' | 'Prioritas 3' | 'Sesuai Rumpun Kompetensi' | 'Narasumber Eksternal';
  isPreferenceMatch?: boolean;
  isExternal?: boolean;
  externalInstitution?: string;
  externalRankTitle?: string;
  jfGradeKey?: 'Pertama' | 'Muda' | 'Madya' | 'Utama';
  ranahSubstansi?: string;
  fokusPeran?: string;
  luaranOutput?: string;
  jfSuitabilityMatch?: 'Sesuai Jenjang' | 'Kompatibel' | 'Penyesuaian Lintas Jenjang';
  certificationMatch?: string;
  matchedCertifications?: string[];
  matchedCompetencies?: string[];
  matchedWorkHistory?: string[];
  targetGradeKey?: 'Pertama' | 'Muda' | 'Madya';
  targetRanahLabel?: string;
  fitPercent?: number;
  fitBreakdown?: { workHistory: number; certification: number; competency: number; gradeRanah: number };
  syncBasis?: string;
}

export interface ConflictAlert {
  lecturerId: number;
  lecturerName: string;
  programA: TrainingProgram;
  programB: TrainingProgram;
  overlapPeriod: string;
}

export interface LecturerWorkloadStats {
  lecturerId: number;
  lecturerName: string;
  rankTitle: string;
  category: 'Militer' | 'Sipil (PNS)';
  grade: 'Utama' | 'Madya/Muda' | 'Pertama' | 'Madya' | 'Muda';
  department: string;
  assignmentCount: number;
  backupCount: number;
  assignments: AssignmentRecord[];
  totalJp: number;
  subMateriCount: number;
  targetJpMin: number;
  targetJpMax: number;
  jpBalanceStatus: 'KURANG_JP' | 'SEIMBANG' | 'KELEBIHAN_JP';
  jpBalanceLabel: string;
  jpRecommendation: string;
  status: 'UNDERLOAD' | 'BALANCED' | 'OVERLOAD';
  statusLabel: string;
  targetQuota: string;
  hasConflict: boolean;
  conflictDetails?: string[];
  preferenceMatchRate: number; // Percentage of assignments matching P1/P2/P3/Kompetensi
  jfAlignmentRate: number; // Percentage of assignments aligned with WI JF Grade (Pertama/Muda/Madya)
  priority1Count: number;
  priority2Count: number;
  preferences?: LecturerPreference;
}

export interface JfGradeDistributionStat {
  gradeKey: 'Pertama' | 'Muda' | 'Madya';
  fullTitle: string;
  lecturerCount: number;
  assignmentCount: number;
  alignedCount: number;
  alignmentRatePercent: number;
  ranahSubstansi: string;
  fokusPeran: string;
  luaranOutput: string;
  sampleSubjects: string[];
}

export interface ProgramTniSipilBalance {
  programId: number;
  programCode: string;
  programName: string;
  totalInstructors: number;
  tniCount: number;
  sipilCount: number;
  externalCount?: number;
  isBalanced: boolean; // Both TNI and Sipil present
  statusLabel: string; // e.g. "Sinergi Berimbang: 2 TNI • 1 Sipil"
  tniInstructors: { id: number; name: string; rankTitle: string; subject: string; assignmentId?: string; role?: AssignmentSpeakerRole }[];
  sipilInstructors: { id: number; name: string; rankTitle: string; subject: string; assignmentId?: string; role?: AssignmentSpeakerRole }[];
  externalInstructors?: { id: number; name: string; rankTitle: string; institution: string; subject: string; assignmentId?: string; role?: AssignmentSpeakerRole }[];
}

export interface WorkloadDistributionSummary {
  totalLecturers: number;
  totalAssignments: number;
  totalExternalAssignments?: number;
  totalBackupAssignments?: number;
  averageLoad: number;
  minLoad: number;
  maxLoad: number;
  underloadedCount: number;
  balancedCount: number;
  overloadedCount: number;
  balanceIndexPercent: number;
  totalAssignedJp: number;
  averageJpPerLecturer: number;
  minJp: number;
  maxJp: number;
  targetJpBandMin: number;
  targetJpBandMax: number;
  balancedJpCount: number;
  underJpCount: number;
  overJpCount: number;
  jpBalanceIndexPercent: number;
  conflictCount: number;
  preferenceAlignmentIndexPercent: number; // Persentase keselarasan pilihan materi Widyaiswara
  jfAlignmentRatePercent: number; // Persentase kesesuaian pembagian materi per Jenjang JF WI (Pertama, Muda, Madya)
  exactJfAlignedPercent?: number;
  pasal10CompliantCount?: number;
  pasal10CompliantRatePercent?: number;
  stepUp1Count?: number;
  stepDown1Count?: number;
  outOfLimitCount?: number;
  averageProfileFitPercent?: number;
  workHistoryAlignedPercent?: number;
  certificationAlignedPercent?: number;
  competencyAlignedPercent?: number;
  jfGradeStats: JfGradeDistributionStat[];
  totalPriority1Matches: number;
  totalPriority2Matches: number;
  lecturerStats: LecturerWorkloadStats[];
  // Azas Keberimbangan TNI - Sipil Metrics
  totalTniLecturers: number; // 39
  totalSipilLecturers: number; // 26
  totalTniAssignments: number;
  totalSipilAssignments: number;
  averageTniLoad: number;
  averageSipilLoad: number;
  tniSipilBalancedProgramsCount: number; // 43
  totalProgramsCount: number; // 43
  tniSipilSynergyRatePercent: number; // 100%
  programBalances: ProgramTniSipilBalance[];
}

const STORAGE_KEY_ASSIGNMENTS = 'sim_diklat_assignments_v22_katalog2027_split';

export function getAssignmentEffectiveJp(asg: AssignmentRecord): number {
  if (typeof asg.hoursJp === 'number' && asg.hoursJp > 0) {
    return asg.hoursJp;
  }
  return getSubjectJpFromHierarchy(asg.programId, asg.subject);
}

export function getAssignmentSubMateriList(asg: AssignmentRecord): string[] {
  if (Array.isArray(asg.subMateriList) && asg.subMateriList.length > 0) {
    return asg.subMateriList;
  }
  return getSubjectHierarchyDetails(asg.programId, asg.subject).subSubMateris;
}

// Check whether two ISO date ranges overlap
export function checkDateOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return (startA <= endB) && (endA >= startB);
}

// Wave-aware schedule overlap check: multi-wave programs only block during their active Gelombang windows
export function checkProgramDateOverlap(progA: TrainingProgram, progB: TrainingProgram): boolean {
  const wavesA = progA.waves && progA.waves.length > 0
    ? progA.waves
    : [{ startDate: progA.startDate, endDate: progA.endDate }];
  const wavesB = progB.waves && progB.waves.length > 0
    ? progB.waves
    : [{ startDate: progB.startDate, endDate: progB.endDate }];

  for (const wa of wavesA) {
    for (const wb of wavesB) {
      if (checkDateOverlap(wa.startDate, wa.endDate, wb.startDate, wb.endDate)) {
        return true;
      }
    }
  }
  return false;
}

export interface SubjectTakenResult {
  isTaken: boolean;
  hasPrimary?: boolean;
  assignedRecord?: AssignmentRecord;
  allRecords?: AssignmentRecord[];
  isSameLecturerAlreadyAssigned?: boolean;
  reason?: string;
}

// Check if a specific subject in a specific training program has already been assigned (supports Utama, Pendamping, Cadangan)
export function checkSubjectTaken(
  programId: number, 
  subject: string, 
  assignments: AssignmentRecord[],
  targetLecturerId?: number
): SubjectTakenResult {
  const normSubject = subject.trim().toLowerCase();
  const allRecords = assignments
    .filter(a => a.programId === programId && a.subject.trim().toLowerCase() === normSubject)
    .sort((a, b) => getSpeakerRoleRank(a.role) - getSpeakerRoleRank(b.role));

  if (allRecords.length > 0) {
    const primaryRecord = allRecords.find(a => !a.role || a.role === 'Utama') || allRecords[0];
    const hasPrimary = allRecords.some(a => !a.role || a.role === 'Utama');
    const isSameLecturerAlreadyAssigned = targetLecturerId !== undefined && allRecords.some(a => a.lecturerId === targetLecturerId);
    const sameLecRec = targetLecturerId !== undefined ? allRecords.find(a => a.lecturerId === targetLecturerId) : undefined;
    return {
      isTaken: hasPrimary,
      hasPrimary,
      assignedRecord: primaryRecord,
      allRecords,
      isSameLecturerAlreadyAssigned,
      reason: isSameLecturerAlreadyAssigned
        ? `Mata pelatihan "${primaryRecord.subject}" sudah terdaftar untuk pemateri ini sebagai ${sameLecRec?.role || 'Utama'} pada program tersebut.`
        : hasPrimary
        ? `Slot Pemateri Utama "${primaryRecord.subject}" sudah terisi oleh ${primaryRecord.lecturerName} (${primaryRecord.room || 'Salemba'}). Anda dapat menambahkan sebagai Cadangan/Pendamping atau mengalihkan slot utama.`
        : undefined
    };
  }

  return { isTaken: false, hasPrimary: false, allRecords: [], isSameLecturerAlreadyAssigned: false };
}

// Get primary assigned subject record for a specific program (prefers Utama > Pendamping > Cadangan)
export function getProgramAssignedSubjects(
  programId: number, 
  assignments: AssignmentRecord[]
): Map<string, AssignmentRecord> {
  const map = new Map<string, AssignmentRecord>();
  assignments
    .filter(a => a.programId === programId)
    .forEach(a => {
      const key = a.subject.trim().toLowerCase();
      const prev = map.get(key);
      if (!prev || getSpeakerRoleRank(a.role) < getSpeakerRoleRank(prev.role)) {
        map.set(key, a);
      }
    });
  return map;
}

// Get all assigned speaker records grouped by normalized subject, sorted Utama -> Pendamping -> Cadangan
export function getProgramSubjectAssignmentsList(
  programId: number,
  assignments: AssignmentRecord[]
): Map<string, AssignmentRecord[]> {
  const map = new Map<string, AssignmentRecord[]>();
  assignments
    .filter(a => a.programId === programId)
    .forEach(a => {
      const key = a.subject.trim().toLowerCase();
      const list = map.get(key) || [];
      list.push(a);
      map.set(key, list);
    });
  map.forEach(list => list.sort((a, b) => getSpeakerRoleRank(a.role) - getSpeakerRoleRank(b.role)));
  return map;
}

// Calculate the TNI - Sipil balance for a single training program (plus External Speakers)
export function getProgramTniSipilBalance(
  programId: number, 
  assignments: AssignmentRecord[]
): ProgramTniSipilBalance {
  const prog = TRAINING_PROGRAMS.find(p => p.id === programId);
  const progAssignments = assignments
    .filter(a => a.programId === programId)
    .sort((a, b) => getSpeakerRoleRank(a.role) - getSpeakerRoleRank(b.role));
  
  const tniInstructors: { id: number; name: string; rankTitle: string; subject: string; assignmentId?: string; role?: AssignmentSpeakerRole }[] = [];
  const sipilInstructors: { id: number; name: string; rankTitle: string; subject: string; assignmentId?: string; role?: AssignmentSpeakerRole }[] = [];
  const externalInstructors: { id: number; name: string; rankTitle: string; institution: string; subject: string; assignmentId?: string; role?: AssignmentSpeakerRole }[] = [];

  progAssignments.forEach(asg => {
    const role: AssignmentSpeakerRole = asg.role || 'Utama';
    if (asg.isExternal || asg.lecturerId >= 900) {
      externalInstructors.push({
        id: asg.lecturerId,
        name: asg.lecturerName,
        rankTitle: asg.externalRankTitle || 'Narasumber Eksternal',
        institution: asg.externalInstitution || 'Instansi Eksternal',
        subject: asg.subject,
        assignmentId: asg.id,
        role
      });
      return;
    }
    const lec = LECTURERS_DATA.find(l => l.id === asg.lecturerId);
    if (lec?.category === 'Militer') {
      tniInstructors.push({ id: lec.id, name: lec.name, rankTitle: lec.rankTitle, subject: asg.subject, assignmentId: asg.id, role });
    } else if (lec?.category === 'Sipil (PNS)') {
      sipilInstructors.push({ id: lec.id, name: lec.name, rankTitle: lec.rankTitle, subject: asg.subject, assignmentId: asg.id, role });
    }
  });

  // Count active (non-standby) instructors for primary TNI-Sipil synergy balance
  const tniCount = tniInstructors.filter(i => i.role !== 'Cadangan').length;
  const sipilCount = sipilInstructors.filter(i => i.role !== 'Cadangan').length;
  const externalCount = externalInstructors.filter(i => i.role !== 'Cadangan').length;
  const isBalanced = tniCount > 0 && sipilCount > 0;

  let statusLabel = '';
  if (isBalanced) {
    statusLabel = `Sinergi Berimbang: ${tniCount} TNI • ${sipilCount} PNS${externalCount > 0 ? ` • ${externalCount} Eksternal` : ''}`;
  } else if (tniCount > 0 && sipilCount === 0) {
    statusLabel = `Hanya Militer TNI (${tniCount} Pengampu)`;
  } else if (sipilCount > 0 && tniCount === 0) {
    statusLabel = `Hanya Sipil PNS (${sipilCount} Pengampu)`;
  } else {
    statusLabel = 'Belum Ada Pengampu';
  }

  return {
    programId,
    programCode: prog?.code || `DIKLAT-${programId}`,
    programName: prog?.name || 'Program Diklat',
    totalInstructors: tniCount + sipilCount + externalCount,
    tniCount,
    sipilCount,
    externalCount,
    isBalanced,
    statusLabel,
    tniInstructors,
    sipilInstructors,
    externalInstructors
  };
}

// Find all current conflicts across stored assignments
export function detectAllAssignmentConflicts(assignments: AssignmentRecord[]): ConflictAlert[] {
  const conflicts: ConflictAlert[] = [];
  const programMap = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach(p => programMap.set(p.id, p));

  for (let i = 0; i < assignments.length; i++) {
    for (let j = i + 1; j < assignments.length; j++) {
      const a = assignments[i];
      const b = assignments[j];

      // External Satkers (id >= 900) represent agency speaker pools, not single individuals
      if (a.lecturerId >= 900 || b.lecturerId >= 900 || a.isExternal || b.isExternal) {
        continue;
      }

      // Standby backup slots (Cadangan) do not trigger hard schedule conflicts
      if (a.role === 'Cadangan' || b.role === 'Cadangan') {
        continue;
      }

      // Same internal Widyaiswara in different programs
      if (a.lecturerId === b.lecturerId && a.programId !== b.programId) {
        const progA = programMap.get(a.programId);
        const progB = programMap.get(b.programId);

        if (progA && progB) {
          if (checkProgramDateOverlap(progA, progB)) {
            const exists = conflicts.some(c => 
              c.lecturerId === a.lecturerId && 
              ((c.programA.id === progA.id && c.programB.id === progB.id) || (c.programA.id === progB.id && c.programB.id === progA.id))
            );
            if (!exists) {
              conflicts.push({
                lecturerId: a.lecturerId,
                lecturerName: a.lecturerName,
                programA: progA,
                programB: progB,
                overlapPeriod: `${progA.displayDate} vs ${progB.displayDate}`
              });
            }
          }
        }
      }
    }
  }

  return conflicts;
}

// Evaluate preference rank and competency match for an assignment
export function evaluateAssignmentPreference(
  subject: string, 
  lecturerId: number,
  preferencesMap?: Record<number, LecturerPreference>,
  programId?: number
): { rank: 'Prioritas 1' | 'Prioritas 2' | 'Prioritas 3' | 'Sesuai Rumpun Kompetensi'; isMatch: boolean; badgeColor: string } {
  const prefs = preferencesMap || getStoredLecturerPreferences();
  const pref = prefs[lecturerId];
  const lecturer = LECTURERS_DATA.find(l => l.id === lecturerId);

  const cleanSubj = subject.trim().toLowerCase();
  
  const matchesChoice = (candidate?: string): boolean => {
    if (!candidate) return false;
    if (areCanonicalSubjectsEqual(subject, candidate)) return true;
    const trimmed = candidate.trim();
    if (/^\d{2}_\d{2}\b/.test(trimmed) || trimmed.length < 8) return false;
    const norm = trimmed.toLowerCase();
    return cleanSubj.includes(norm) || norm.includes(cleanSubj);
  };

  if (pref) {
    // Check dynamic selected programs dropdown choices first
    if (pref.selectedPrograms && pref.selectedPrograms.length > 0) {
      if (programId) {
        const chosenInProg = pref.selectedPrograms.find(sp => sp.programId === programId);
        if (chosenInProg) {
          const allFormSubjs = chosenInProg.allSelectedSubjects || [];
          if (matchesChoice(chosenInProg.subject1)) {
            return { rank: 'Prioritas 1', isMatch: true, badgeColor: 'bg-amber-100 text-amber-900 border-amber-300' };
          }
          if (matchesChoice(chosenInProg.subject2)) {
            return { rank: 'Prioritas 2', isMatch: true, badgeColor: 'bg-blue-100 text-blue-900 border-blue-300' };
          }
          if (allFormSubjs.some(af => matchesChoice(af))) {
            return { rank: 'Prioritas 1', isMatch: true, badgeColor: 'bg-amber-100 text-amber-900 border-amber-300' };
          }
          return { rank: 'Prioritas 1', isMatch: true, badgeColor: 'bg-amber-100 text-amber-900 border-amber-300' };
        }
      }

      for (const sp of pref.selectedPrograms) {
        const allFormSubjs = sp.allSelectedSubjects || [];
        if (matchesChoice(sp.subject1)) {
          return { rank: 'Prioritas 1', isMatch: true, badgeColor: 'bg-amber-100 text-amber-900 border-amber-300' };
        }
        if (matchesChoice(sp.subject2)) {
          return { rank: 'Prioritas 2', isMatch: true, badgeColor: 'bg-blue-100 text-blue-900 border-blue-300' };
        }
        if (allFormSubjs.some(af => matchesChoice(af))) {
          return { rank: 'Prioritas 2', isMatch: true, badgeColor: 'bg-blue-100 text-blue-900 border-blue-300' };
        }
      }
    }

    if (matchesChoice(pref.primarySubject)) {
      return { rank: 'Prioritas 1', isMatch: true, badgeColor: 'bg-amber-100 text-amber-900 border-amber-300' };
    }
    if (matchesChoice(pref.secondarySubject)) {
      return { rank: 'Prioritas 2', isMatch: true, badgeColor: 'bg-blue-100 text-blue-900 border-blue-300' };
    }
    if (matchesChoice(pref.tertiarySubject)) {
      return { rank: 'Prioritas 3', isMatch: true, badgeColor: 'bg-purple-100 text-purple-900 border-purple-300' };
    }
  }

  // Certified Competencies & keywords from Puspimjemenhan Badiklat Kemhan
  if (lecturer?.subjects.some(s => {
    const norm = s.trim().toLowerCase();
    if (cleanSubj.includes(norm) || norm.includes(cleanSubj)) return true;
    const tokens = norm.split(/[\s,–—\-\/]+/).filter(w => w.length >= 4 && !['dan', 'yang', 'pada', 'untuk', 'serta', 'dalam'].includes(w));
    return tokens.some(tok => cleanSubj.includes(tok));
  })) {
    return { rank: 'Sesuai Rumpun Kompetensi', isMatch: true, badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
  }

  // Default to certified competency alignment for official Puspimjemenhan faculty
  return { rank: 'Sesuai Rumpun Kompetensi', isMatch: true, badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
}

// Calculate workload statistics, balance metrics, JP hours, and TNI-Sipil synergy across all 65 Widyaiswara
export function getWorkloadDistributionSummary(
  assignments: AssignmentRecord[],
  preferencesMap?: Record<number, LecturerPreference>
): WorkloadDistributionSummary {
  const conflicts = detectAllAssignmentConflicts(assignments);
  const totalLecturers = LECTURERS_DATA.length;
  const totalAssignments = assignments.filter(a => a.role !== 'Cadangan').length;
  const prefs = preferencesMap || getStoredLecturerPreferences();

  let totalPriority1Matches = 0;
  let totalPriority2Matches = 0;
  let totalMatchedAssignments = 0;

  let totalTniAssignments = 0;
  let totalSipilAssignments = 0;

  // Evaluate JF WI alignment & 4-pillar profile fit across active internal assignments
  let totalJfAlignedAssignments = 0;
  let totalExactJfAligned = 0;
  let totalPasal10Compliant = 0;
  let totalStepUp1 = 0;
  let totalStepDown1 = 0;
  let totalOutOfLimit = 0;
  let totalProfileFitSum = 0;
  let totalWorkHistoryAligned = 0;
  let totalCertificationAligned = 0;
  let totalCompetencyAligned = 0;
  const programById = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach(p => programById.set(p.id, p));

  const totalBackupAssignments = assignments.filter(a => a.role === 'Cadangan').length;
  const internalAssignments = assignments.filter(a => !a.isExternal && a.lecturerId < 900 && a.role !== 'Cadangan');
  const totalInternalJp = internalAssignments.reduce((sum, a) => sum + getAssignmentEffectiveJp(a), 0);
  const averageJpPerLecturer = totalLecturers > 0 ? Number((totalInternalJp / totalLecturers).toFixed(1)) : 0;
  const targetJpBandMin = Math.max(12, Math.round(averageJpPerLecturer * 0.65));
  const targetJpBandMax = Math.max(targetJpBandMin + 14, Math.round(averageJpPerLecturer * 1.45));

  const lecturerStats: LecturerWorkloadStats[] = LECTURERS_DATA.map(lec => {
    const lecAssignments = assignments
      .filter(a => a.lecturerId === lec.id)
      .sort((a, b) => getSpeakerRoleRank(a.role) - getSpeakerRoleRank(b.role));
    const activeLecAssignments = lecAssignments.filter(a => a.role !== 'Cadangan');
    const backupCount = lecAssignments.length - activeLecAssignments.length;
    const count = activeLecAssignments.length;
    const lecConflicts = conflicts.filter(c => c.lecturerId === lec.id);
    const hasConflict = lecConflicts.length > 0;
    const conflictDetails = lecConflicts.map(c => `${c.programA.code} vs ${c.programB.code} (${c.overlapPeriod})`);

    if (lec.category === 'Militer') {
      totalTniAssignments += count;
    } else {
      totalSipilAssignments += count;
    }

    let status: 'UNDERLOAD' | 'BALANCED' | 'OVERLOAD' = 'BALANCED';
    let statusLabel = 'Ideal / Berimbang (2-3 Diklat)';

    // Standard workload quota for 65 Widyaiswara in TA 2027: 2-3 programs (up to 4 for Ahli Utama)
    const maxQuota = (lec.grade === 'Utama') ? 4 : 3;
    if (count < 2) {
      status = 'UNDERLOAD';
      statusLabel = count === 0 ? 'Belum Ada Tugas (0 Diklat)' : 'Kurang Beban (1 Diklat)';
    } else if (count > maxQuota) {
      status = 'OVERLOAD';
      statusLabel = `Kelebihan Beban (> ${maxQuota})`;
    } else {
      status = 'BALANCED';
      statusLabel = 'Ideal / Berimbang';
    }

    // Evaluate preference, JF WI grade alignment, and JP hours for this lecturer
    let p1Count = 0;
    let p2Count = 0;
    let matchedCount = 0;
    let jfAlignedCount = 0;
    let totalJp = 0;
    let subMateriCount = 0;

    activeLecAssignments.forEach(asg => {
      totalJp += getAssignmentEffectiveJp(asg);
      subMateriCount += Math.max(1, getAssignmentSubMateriList(asg).length);

      const evalResult = evaluateAssignmentPreference(asg.subject, lec.id, prefs, asg.programId);
      if (evalResult.rank === 'Prioritas 1') {
        p1Count++;
        totalPriority1Matches++;
      } else if (evalResult.rank === 'Prioritas 2') {
        p2Count++;
        totalPriority2Matches++;
      }
      if (evalResult.isMatch) {
        matchedCount++;
        totalMatchedAssignments++;
      }

      const progObj = programById.get(asg.programId);
      const fit = evaluateWiAssignmentProfileFit(asg.subject, progObj, lec, prefs[lec.id]);
      totalProfileFitSum += fit.fitPercent;
      if (fit.alignment.matchedWorkHistory.length > 0 && !fit.isDomainMismatch) totalWorkHistoryAligned++;
      if (fit.alignment.matchedCertifications.length > 0 && !fit.isDomainMismatch) totalCertificationAligned++;
      if (fit.alignment.matchedCompetencies.length > 0 && !fit.isDomainMismatch) totalCompetencyAligned++;
      if (fit.suitability.isOptimal) {
        jfAlignedCount++;
        totalJfAlignedAssignments++;
      }
      if (fit.suitability.isExactMatch) {
        totalExactJfAligned++;
      }
      if (fit.suitability.isPasal10Allowed) {
        totalPasal10Compliant++;
      }
      if (fit.suitability.direction === 'STEP_UP_1') {
        totalStepUp1++;
      } else if (fit.suitability.direction === 'STEP_DOWN_1') {
        totalStepDown1++;
      } else if (isOutOfPasal10Limit(fit.suitability.direction)) {
        totalOutOfLimit++;
      }
    });

    const lecTargetJpMin = lec.grade === 'Pertama' ? Math.max(10, targetJpBandMin - 2) : targetJpBandMin;
    const lecTargetJpMax = lec.grade === 'Utama' ? targetJpBandMax + 10 : targetJpBandMax;

    let jpBalanceStatus: 'KURANG_JP' | 'SEIMBANG' | 'KELEBIHAN_JP' = 'SEIMBANG';
    let jpBalanceLabel = `Seimbang (${totalJp} JP)`;
    let jpRecommendation = `Beban ${totalJp} JP dan ${count} diklat sudah proporsional (${lecTargetJpMin}–${lecTargetJpMax} JP).`;

    if (totalJp < lecTargetJpMin) {
      const gap = lecTargetJpMin - totalJp;
      jpBalanceStatus = 'KURANG_JP';
      jpBalanceLabel = `Kurang JP (-${gap} JP)`;
      jpRecommendation = `Total ${totalJp} JP masih di bawah rentang ideal ${lecTargetJpMin}–${lecTargetJpMax} JP. Disarankan tambah ${gap} JP (sub-materi praktik/pendalaman) atau 1 mata diklat.`;
    } else if (totalJp > lecTargetJpMax) {
      const excess = totalJp - lecTargetJpMax;
      jpBalanceStatus = 'KELEBIHAN_JP';
      jpBalanceLabel = `Lebih JP (+${excess} JP)`;
      jpRecommendation = `Total ${totalJp} JP melampaui batas wajar ${lecTargetJpMax} JP (+${excess} JP). Disarankan bagi jam dengan tim pengampu/Wakakursus atau kurangi ${excess} JP.`;
    }

    const preferenceMatchRate = count > 0 ? Math.round((matchedCount / count) * 100) : 100;
    const jfAlignmentRate = count > 0 ? Math.round((jfAlignedCount / count) * 100) : 100;

    return {
      lecturerId: lec.id,
      lecturerName: lec.name,
      rankTitle: lec.rankTitle,
      category: lec.category,
      grade: lec.grade,
      department: lec.department,
      assignmentCount: count,
      backupCount,
      assignments: lecAssignments,
      totalJp,
      subMateriCount,
      targetJpMin: lecTargetJpMin,
      targetJpMax: lecTargetJpMax,
      jpBalanceStatus,
      jpBalanceLabel,
      jpRecommendation,
      status,
      statusLabel,
      targetQuota: `2-${maxQuota} Diklat • ${lecTargetJpMin}-${lecTargetJpMax} JP`,
      hasConflict,
      conflictDetails,
      preferenceMatchRate,
      jfAlignmentRate,
      priority1Count: p1Count,
      priority2Count: p2Count,
      preferences: prefs[lec.id]
    };
  });

  const loads = lecturerStats.map(s => s.assignmentCount);
  const minLoad = loads.length ? Math.min(...loads) : 0;
  const maxLoad = loads.length ? Math.max(...loads) : 0;
  const jps = lecturerStats.map(s => s.totalJp);
  const minJp = jps.length ? Math.min(...jps) : 0;
  const maxJp = jps.length ? Math.max(...jps) : 0;

  const internalAssignmentsCount = totalTniAssignments + totalSipilAssignments;
  const totalExternalAssignments = assignments.filter(a => (a.isExternal || a.lecturerId >= 900) && a.role !== 'Cadangan').length;
  const averageLoad = totalLecturers > 0 ? Number((internalAssignmentsCount / totalLecturers).toFixed(2)) : 0;

  const underloadedCount = lecturerStats.filter(s => s.status === 'UNDERLOAD').length;
  const balancedCount = lecturerStats.filter(s => s.status === 'BALANCED').length;
  const overloadedCount = lecturerStats.filter(s => s.status === 'OVERLOAD').length;

  const underJpCount = lecturerStats.filter(s => s.jpBalanceStatus === 'KURANG_JP').length;
  const balancedJpCount = lecturerStats.filter(s => s.jpBalanceStatus === 'SEIMBANG').length;
  const overJpCount = lecturerStats.filter(s => s.jpBalanceStatus === 'KELEBIHAN_JP').length;
  const jpBalanceIndexPercent = totalLecturers > 0 ? Math.round((balancedJpCount / totalLecturers) * 100) : 100;

  // Balance Index: percentage of lecturers with balanced load and no conflicts
  const balancedWithoutConflictCount = lecturerStats.filter(s => s.status === 'BALANCED' && !s.hasConflict).length;
  const balanceIndexPercent = totalLecturers > 0 
    ? Math.round((balancedWithoutConflictCount / totalLecturers) * 100) 
    : 0;

  const preferenceAlignmentIndexPercent = internalAssignmentsCount > 0
    ? Math.round((totalMatchedAssignments / internalAssignmentsCount) * 100)
    : 100;

  const jfAlignmentRatePercent = internalAssignmentsCount > 0
    ? Math.round((totalJfAlignedAssignments / internalAssignmentsCount) * 100)
    : 100;
  const exactJfAlignedPercent = internalAssignmentsCount > 0
    ? Math.round((totalExactJfAligned / internalAssignmentsCount) * 100)
    : 100;
  const pasal10CompliantRatePercent = internalAssignmentsCount > 0
    ? Math.round((totalPasal10Compliant / internalAssignmentsCount) * 100)
    : 100;
  const averageProfileFitPercent = internalAssignmentsCount > 0
    ? Math.round(totalProfileFitSum / internalAssignmentsCount)
    : 100;
  const workHistoryAlignedPercent = internalAssignmentsCount > 0
    ? Math.round((totalWorkHistoryAligned / internalAssignmentsCount) * 100)
    : 100;
  const certificationAlignedPercent = internalAssignmentsCount > 0
    ? Math.round((totalCertificationAligned / internalAssignmentsCount) * 100)
    : 100;
  const competencyAlignedPercent = internalAssignmentsCount > 0
    ? Math.round((totalCompetencyAligned / internalAssignmentsCount) * 100)
    : 100;

  const jfGradeStats: JfGradeDistributionStat[] = (['Pertama', 'Muda', 'Madya'] as const).map((gKey) => {
    const std = getWiGradeStandard(gKey);
    const matchingStats = lecturerStats.filter(s => getWiGradeStandard(s.grade).gradeKey === gKey);
    const gradeAsgs = matchingStats.flatMap(s => s.assignments.filter(a => a.role !== 'Cadangan'));
    const alignedCount = gradeAsgs.filter(asg => {
      const progObj = TRAINING_PROGRAMS.find(p => p.id === asg.programId);
      return evaluateSubjectSuitabilityForGrade(asg.subject, gKey, progObj).isOptimal;
    }).length;
    const sampleSubjects: string[] = [];
    for (const asg of gradeAsgs) {
      if (!sampleSubjects.includes(asg.subject) && sampleSubjects.length < 4) {
        sampleSubjects.push(asg.subject);
      }
    }
    return {
      gradeKey: gKey,
      fullTitle: std.fullTitle,
      lecturerCount: matchingStats.length,
      assignmentCount: gradeAsgs.length,
      alignedCount,
      alignmentRatePercent: gradeAsgs.length > 0 ? Math.round((alignedCount / gradeAsgs.length) * 100) : 100,
      ranahSubstansi: std.ranahSubstansi,
      fokusPeran: std.fokusPeran,
      luaranOutput: std.luaranOutput,
      sampleSubjects
    };
  });

  // Compute TNI - Sipil program balance across all 43 programs
  const programBalances: ProgramTniSipilBalance[] = TRAINING_PROGRAMS.map(prog => {
    return getProgramTniSipilBalance(prog.id, assignments);
  });

  const totalTniLecturers = LECTURERS_DATA.filter(l => l.category === 'Militer').length;
  const totalSipilLecturers = LECTURERS_DATA.filter(l => l.category === 'Sipil (PNS)').length;
  const averageTniLoad = totalTniLecturers > 0 ? Number((totalTniAssignments / totalTniLecturers).toFixed(2)) : 0;
  const averageSipilLoad = totalSipilLecturers > 0 ? Number((totalSipilAssignments / totalSipilLecturers).toFixed(2)) : 0;

  const tniSipilBalancedProgramsCount = programBalances.filter(b => b.isBalanced).length;
  const totalProgramsCount = TRAINING_PROGRAMS.length;
  const tniSipilSynergyRatePercent = totalProgramsCount > 0 
    ? Math.round((tniSipilBalancedProgramsCount / totalProgramsCount) * 100) 
    : 100;

  return {
    totalLecturers,
    totalAssignments,
    totalExternalAssignments,
    totalBackupAssignments,
    averageLoad,
    minLoad,
    maxLoad,
    underloadedCount,
    balancedCount,
    overloadedCount,
    balanceIndexPercent,
    totalAssignedJp: totalInternalJp,
    averageJpPerLecturer,
    minJp,
    maxJp,
    targetJpBandMin,
    targetJpBandMax,
    balancedJpCount,
    underJpCount,
    overJpCount,
    jpBalanceIndexPercent,
    conflictCount: conflicts.length,
    preferenceAlignmentIndexPercent,
    jfAlignmentRatePercent,
    exactJfAlignedPercent,
    pasal10CompliantCount: totalPasal10Compliant,
    pasal10CompliantRatePercent,
    stepUp1Count: totalStepUp1,
    stepDown1Count: totalStepDown1,
    outOfLimitCount: totalOutOfLimit,
    averageProfileFitPercent,
    workHistoryAlignedPercent,
    certificationAlignedPercent,
    competencyAlignedPercent,
    jfGradeStats,
    totalPriority1Matches,
    totalPriority2Matches,
    lecturerStats,
    // TNI-Sipil synergy stats
    totalTniLecturers,
    totalSipilLecturers,
    totalTniAssignments,
    totalSipilAssignments,
    averageTniLoad,
    averageSipilLoad,
    tniSipilBalancedProgramsCount,
    totalProgramsCount,
    tniSipilSynergyRatePercent,
    programBalances
  };
}

// Generate an automated, conflict-free, and balanced teaching schedule across all 65 Widyaiswara
// with strict AZAS KEBERIMBANGAN ANTARA TNI DAN SIPIL DALAM MASING-MASING DIKLAT
// (Target: 2-3 diklat per WI, balanced JP hours, zero unassigned, zero conflicts, and both TNI + Sipil represented in every diklat)
export function generateBalancedAssignments(customPrefs?: Record<number, LecturerPreference>): AssignmentRecord[] {
  const result: AssignmentRecord[] = [];
  const programMap = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach(p => programMap.set(p.id, p));

  const prefs = customPrefs || getStoredLecturerPreferences();

  // Sort programs chronologically
  const sortedPrograms = [...TRAINING_PROGRAMS].sort((a, b) => a.startDate.localeCompare(b.startDate));

  // Track lecturer assignments & accumulated JP hours for balanced distribution
  const lecturerAssignmentCounts = new Map<number, number>();
  const lecturerAssignedPrograms = new Map<number, Set<number>>();
  const lecturerAccumulatedJp = new Map<number, number>();
  const programAssignedSubjects = new Map<number, Set<string>>();
  const programAssignedLecturers = new Map<number, Set<number>>();

  LECTURERS_DATA.forEach(l => {
    lecturerAssignmentCounts.set(l.id, 0);
    lecturerAssignedPrograms.set(l.id, new Set<number>());
    lecturerAccumulatedJp.set(l.id, 0);
  });

  sortedPrograms.forEach(p => {
    programAssignedSubjects.set(p.id, new Set<string>());
    programAssignedLecturers.set(p.id, new Set<number>());
  });

  // Helper to test if a lecturer is available (no date conflict and not in same program)
  const isLecturerAvailable = (lecturerId: number, targetProg: TrainingProgram): boolean => {
    const assignedProgIds = lecturerAssignedPrograms.get(lecturerId);
    if (!assignedProgIds) return true;
    if (assignedProgIds.has(targetProg.id)) return false; // Already teaching in this program

    for (const progId of assignedProgIds) {
      const otherProg = programMap.get(progId);
      if (otherProg && checkProgramDateOverlap(targetProg, otherProg)) {
        return false; // Date collision
      }
    }
    return true;
  };

  let assignmentSerial = 1;

  // Strategic programs with expanded 4-slot curriculum (2 TNI + 2 Sipil)
  const strategicProgIds = new Set([1, 2, 3, 4, 7, 10, 15, 18, 22, 25, 30, 35]);

  // Track TNI & Sipil counts per program to guarantee 43/43 TNI-Sipil balance mathematically
  const programTniCount = new Map<number, number>();
  const programSipilCount = new Map<number, number>();
  sortedPrograms.forEach(p => {
    programTniCount.set(p.id, 0);
    programSipilCount.set(p.id, 0);
  });

  const totalSipilLecturers = LECTURERS_DATA.filter(l => l.category === 'Sipil (PNS)').length;
  let totalSipilAssigned = 0;

  // Helper: remaining total Sipil slot budget across Sipil WIs (max 3 per WI)
  const getSipilRemainingBudget = (): number => totalSipilLecturers * 3 - totalSipilAssigned;

  // Helper: count programs that still need their first Sipil instructor
  const getZeroSipilProgramsCount = (excludeProgId?: number): number => {
    let count = 0;
    for (const p of sortedPrograms) {
      if (p.id !== excludeProgId && (programSipilCount.get(p.id) || 0) === 0) {
        count++;
      }
    }
    return count;
  };

  // Safe guard: prevent extra Sipil assignments from starving 0-Sipil programs
  const canAssignSipilToProgram = (progId: number): boolean => {
    const currentInProg = programSipilCount.get(progId) || 0;
    if (currentInProg === 0) return true; // Directly satisfies a 0-Sipil program!
    const zeroSipilOthers = getZeroSipilProgramsCount(progId);
    // Keep a 2-slot safety cushion after reserving 1 slot per 0-Sipil program
    return (getSipilRemainingBudget() - 1) >= (zeroSipilOthers + 2);
  };

  // Precompute subject scarcity across all Google Form respondents so single-subject specialists get priority
  const subjectDemandMap = new Map<string, number>();
  Object.values(prefs).forEach(p => {
    if (!p?.isFormSubmitted) return;
    p.selectedPrograms.forEach(sp => {
      const subjs = sp.allSelectedSubjects && sp.allSelectedSubjects.length > 0
        ? sp.allSelectedSubjects
        : [sp.subject1, sp.subject2].filter((x): x is string => Boolean(x));
      subjs.forEach(s => {
        const key = `${sp.programId}::${s.trim().toLowerCase()}`;
        subjectDemandMap.set(key, (subjectDemandMap.get(key) || 0) + 1);
      });
    });
  });

  const HEALTH_SUPPORTING_FALLBACKS: Record<number, string[]> = {
    4: [...(programMap.get(4)?.curriculum.supporting || [])],
    19: [...(programMap.get(19)?.curriculum.supporting || [])],
    28: [...(programMap.get(28)?.curriculum.supporting || [])]
  };

  const buildInternalRecord = (
    id: string,
    chosen: Lecturer,
    prog: TrainingProgram,
    subjectName: string,
    fitInput?: WiAssignmentProfileFit
  ): AssignmentRecord => {
    const hierarchyDetails = getSubjectHierarchyDetails(prog.id, subjectName);
    const curriculumJp = hierarchyDetails.jp > 0 ? hierarchyDetails.jp : 4;
    // Single WI teaching share: full JP up to 28 JP, or team-teaching allocation (24-28 JP) on mega-modules (>28 JP)
    const subjectJp = curriculumJp > 28 ? 24 + (curriculumJp % 5) : curriculumJp;

    const pref = prefs[chosen.id];
    const evalResult = evaluateAssignmentPreference(subjectName, chosen.id, prefs, prog.id);
    const std = getWiGradeStandard(chosen.grade);
    const fit = fitInput || evaluateWiAssignmentProfileFit(subjectName, prog, chosen, pref);
    const { alignment: certAlign, suitability: suit } = fit;

    const basisParts: string[] = [];
    if (pref?.selectedPrograms?.some(sp => sp.programId === prog.id)) basisParts.push('Pilihan WI');
    if (certAlign.matchedCertifications.length > 0) basisParts.push('Sertifikasi');
    if (certAlign.matchedWorkHistory.length > 0) basisParts.push('Riwayat Tugas');
    if (certAlign.matchedCompetencies.length > 0) basisParts.push('Keahlian');
    basisParts.push(
      suit.isOptimal
        ? `Ranah JF ${std.gradeKey}`
        : `Lintas JF ${std.gradeKey}→${suit.recommendedGrade}`
    );

    const jpNote = curriculumJp > subjectJp
      ? `${subjectJp} JP (Porsi Tim dari ${curriculumJp} JP)`
      : `${subjectJp} JP`;

    return {
      id,
      lecturerId: chosen.id,
      lecturerName: chosen.name,
      programId: prog.id,
      programName: prog.name,
      subject: subjectName,
      dateAssigned: prog.startDate,
      room: targetProgRoom(prog),
      hoursJp: subjectJp,
      curriculumJp,
      subMateriList: hierarchyDetails.subSubMateris,
      sessionNotes: `${std.fullTitle} • ${jpNote} • ${suit.complexityLabel} • ${certAlign.summaryBadge}`,
      preferenceRank: evalResult.rank,
      isPreferenceMatch: evalResult.isMatch,
      jfGradeKey: std.gradeKey,
      ranahSubstansi: std.ranahSubstansi,
      fokusPeran: std.fokusPeran,
      luaranOutput: std.luaranOutput,
      jfSuitabilityMatch: suit.matchLevel === 'EXACT' ? 'Sesuai Jenjang' : suit.matchLevel === 'COMPATIBLE' ? 'Kompatibel' : 'Penyesuaian Lintas Jenjang',
      certificationMatch: certAlign.summaryBadge,
      matchedCertifications: certAlign.matchedCertifications,
      matchedCompetencies: certAlign.matchedCompetencies,
      matchedWorkHistory: certAlign.matchedWorkHistory,
      targetGradeKey: suit.recommendedGrade,
      targetRanahLabel: suit.targetRanahLabel,
      fitPercent: fit.fitPercent,
      fitBreakdown: fit.breakdown,
      syncBasis: basisParts.join(' + ')
    };
  };

  // Helper to commit an assignment record and update all tracking structures
  const commitAssignment = (
    chosen: Lecturer,
    prog: TrainingProgram,
    subjectName: string,
    fit?: WiAssignmentProfileFit
  ) => {
    const rec = buildInternalRecord(
      `ASG-${String(assignmentSerial++).padStart(3, '0')}`,
      chosen,
      prog,
      subjectName,
      fit
    );
    const normSubj = subjectName.trim().toLowerCase();
    lecturerAssignmentCounts.set(chosen.id, (lecturerAssignmentCounts.get(chosen.id) || 0) + 1);
    lecturerAssignedPrograms.get(chosen.id)?.add(prog.id);
    programAssignedLecturers.get(prog.id)?.add(chosen.id);
    programAssignedSubjects.get(prog.id)?.add(normSubj);
    lecturerAccumulatedJp.set(chosen.id, (lecturerAccumulatedJp.get(chosen.id) || 0) + (rec.hoursJp || 0));

    if (chosen.category === 'Militer') {
      programTniCount.set(prog.id, (programTniCount.get(prog.id) || 0) + 1);
    } else {
      programSipilCount.set(prog.id, (programSipilCount.get(prog.id) || 0) + 1);
      totalSipilAssigned++;
    }

    result.push(rec);
  };

  // Helper to score intrinsic 4-pillar + explicit choice fit (without mutable JP nudge)
  const scoreCoreFit = (
    lecturer: Lecturer,
    prog: TrainingProgram,
    subjectName: string,
    preferExplicitSubjectWeight = 1150
  ): { score: number; fit: WiAssignmentProfileFit; certAlign: ReturnType<typeof evaluateCertificationAndCompetencyAlignment> } => {
    const pref = prefs[lecturer.id];
    const normSubj = subjectName.trim().toLowerCase();
    const chosenInProg = pref?.selectedPrograms?.find(sp => sp.programId === prog.id);

    const fit = evaluateWiAssignmentProfileFit(subjectName, prog, lecturer, pref);
    const certAlign = fit.alignment;
    const suit = fit.suitability;

    let score = fit.rawProfileScore;

    // Explicit Google Form / Preference choice match (scaled down on severe grade gap or clinical mismatch)
    if (chosenInProg) {
      const s1 = chosenInProg.subject1?.trim().toLowerCase();
      const s2 = chosenInProg.subject2?.trim().toLowerCase();
      const allFormSubjs = (chosenInProg.allSelectedSubjects || []).map(x => x.trim().toLowerCase());
      const baseWeight = pref?.isFormSubmitted ? preferExplicitSubjectWeight : Math.min(preferExplicitSubjectWeight, 420);
      const guardScale = certAlign.isDomainMismatch || isOutOfPasal10Limit(suit.direction) ? 0.25 : 1.0;
      const effectiveSubjWeight = baseWeight * guardScale;
      const progCount = pref?.selectedPrograms?.length || 1;
      const focusFactor = progCount <= 4 ? 1.1 : progCount <= 10 ? 1.0 : 0.8;

      if (s1 && (normSubj === s1 || normSubj.includes(s1) || s1.includes(normSubj))) {
        score += Math.round((effectiveSubjWeight + 150 * guardScale) * focusFactor);
      } else if (s2 && (normSubj === s2 || normSubj.includes(s2) || s2.includes(normSubj))) {
        score += Math.round((effectiveSubjWeight + 55 * guardScale) * focusFactor);
      } else if (allFormSubjs.some(af => af && (normSubj === af || normSubj.includes(af) || af.includes(normSubj)))) {
        score += Math.round(effectiveSubjWeight * focusFactor);
      } else {
        score += Math.round((pref?.isFormSubmitted ? 340 : 180) * guardScale * focusFactor);
      }

      // Scarcity bonus: favor giving scarce/exclusive subjects to WIs who explicitly requested them
      if (guardScale === 1.0) {
        const demand = subjectDemandMap.get(`${prog.id}::${normSubj}`) || 0;
        if (demand === 1) score += 140;
        else if (demand === 2) score += 70;
      }
    }

    if (pref?.preferredCategory === prog.category && !certAlign.isDomainMismatch) {
      score += 45;
    }

    return { score, fit, certAlign };
  };

  // Helper to score a (lecturer, prog, subject) triple including JP hour balance nudge
  const scoreLecturerSubjectForProgram = (
    lecturer: Lecturer,
    prog: TrainingProgram,
    subjectName: string,
    preferExplicitSubjectWeight = 1150
  ): { score: number; fit: WiAssignmentProfileFit; certAlign: ReturnType<typeof evaluateCertificationAndCompetencyAlignment> } => {
    const core = scoreCoreFit(lecturer, prog, subjectName, preferExplicitSubjectWeight);
    let score = core.score;

    // JP hour balance nudge: keep accumulated JP hours balanced across all 65 WIs
    const currentJp = lecturerAccumulatedJp.get(lecturer.id) || 0;
    const rawSubjJp = getSubjectJpFromHierarchy(prog.id, subjectName) || 4;
    const effectiveSubjJp = rawSubjJp > 28 ? 24 + (rawSubjJp % 5) : rawSubjJp;
    const projectedJp = currentJp + effectiveSubjJp;
    if (currentJp < 18 && effectiveSubjJp >= 10) {
      score += 180;
    } else if (projectedJp > 48) {
      score -= (projectedJp - 48) * 32;
    }

    return { score, fit: core.fit, certAlign: core.certAlign };
  };

  // ============================================================================
  // PASS 0: GOOGLE-SHEET-FIRST PRIORITIZATION (Focused WIs lock in exact picks first)
  // ============================================================================
  const getFormTotalChosenSubjects = (p?: LecturerPreference): number => {
    if (!p?.selectedPrograms) return 0;
    return p.selectedPrograms.reduce((acc, sp) => {
      const len = sp.allSelectedSubjects?.length || [sp.subject1, sp.subject2].filter(Boolean).length;
      return acc + len;
    }, 0);
  };

  // Count how many focused WIs (<= 4 choices) demand each program so high-demand programs allow up to their curriculum count (max 6)
  const focusedProgDemand = new Map<number, number>();
  LECTURERS_DATA.forEach(l => {
    const p = prefs[l.id];
    if (p?.isFormSubmitted && p.selectedPrograms.length <= 4) {
      p.selectedPrograms.forEach(sp => {
        focusedProgDemand.set(sp.programId, (focusedProgDemand.get(sp.programId) || 0) + 1);
      });
    }
  });

  const getPass0ProgramCap = (prog: TrainingProgram): number => {
    const allSubjCount = getProgramSubjects(prog).length;
    const focusedDemand = focusedProgDemand.get(prog.id) || 0;
    const baseCap = strategicProgIds.has(prog.id) ? 4 : 3;
    if (focusedDemand >= 4) {
      return Math.min(allSubjCount, Math.max(baseCap, 6));
    }
    if (focusedDemand >= 2) {
      return Math.min(allSubjCount, Math.max(baseCap, 4));
    }
    return baseCap;
  };

  const formWIsSorted = LECTURERS_DATA
    .filter(l => prefs[l.id]?.isFormSubmitted && (prefs[l.id]?.selectedPrograms?.length || 0) > 0)
    .sort((a, b) => {
      const pa = prefs[a.id];
      const pb = prefs[b.id];
      const diffProgs = (pa?.selectedPrograms?.length || 0) - (pb?.selectedPrograms?.length || 0);
      if (diffProgs !== 0) return diffProgs;
      const diffSubjs = getFormTotalChosenSubjects(pa) - getFormTotalChosenSubjects(pb);
      if (diffSubjs !== 0) return diffSubjs;
      return a.id - b.id;
    });

  // Round 1 (1 assignment per Form WI), Round 2 (2nd assignment for >=2-choice Form WIs), Round 3 (3rd assignment ONLY for focused <=4-choice Form WIs)
  for (let round = 1; round <= 3; round++) {
    for (const lec of formWIsSorted) {
      const pref = prefs[lec.id];
      if (!pref || pref.selectedPrograms.length < round) continue;
      // In Round 3, reserve extra slot for focused non-overload WIs (<= 4 program choices) so overload WIs stay balanced across all 43 programs in Pass 1
      if (round === 3 && pref.selectedPrograms.length > 4) continue;

      const currentCount = lecturerAssignmentCounts.get(lec.id) || 0;
      const maxRoundQuota = round === 3 ? (lec.grade === 'Utama' ? 4 : 3) : round;
      if (currentCount >= maxRoundQuota) continue;

      let bestChoice: {
        prog: TrainingProgram;
        subjectName: string;
        score: number;
        fit: WiAssignmentProfileFit;
      } | null = null;

      for (const sp of pref.selectedPrograms) {
        const prog = programMap.get(sp.programId);
        if (!prog) continue;
        if (!isLecturerAvailable(lec.id, prog)) continue;

        const currentInProg = programAssignedLecturers.get(prog.id)?.size || 0;
        const progCap = getPass0ProgramCap(prog);
        if (currentInProg >= progCap) continue;

        if (lec.category === 'Sipil (PNS)' && !canAssignSipilToProgram(prog.id)) continue;

        const currentProgSubjects = programAssignedSubjects.get(prog.id);
        const explicitSubjs = sp.allSelectedSubjects && sp.allSelectedSubjects.length > 0
          ? sp.allSelectedSubjects
          : [sp.subject1, sp.subject2].filter((x): x is string => Boolean(x));
        const progSubjs = getProgramSubjects(prog);
        const vacantPool = Array.from(new Set([...explicitSubjs, ...progSubjs]))
          .filter(s => !currentProgSubjects?.has(s.trim().toLowerCase()));

        if (vacantPool.length === 0) continue;

        for (const subjectName of vacantPool) {
          const { score, fit, certAlign } = scoreLecturerSubjectForProgram(lec, prog, subjectName, 1250);
          // Never lock clinical mismatch or out-of-limit (±2 tingkat Pasal 10) assignment in Pass 0
          if (certAlign.isDomainMismatch || isOutOfPasal10Limit(fit.suitability.direction)) continue;
          let finalScore = score;
          // Prefer programs that don't yet have this lecturer's category
          if (lec.category === 'Sipil (PNS)' && (programSipilCount.get(prog.id) || 0) === 0) {
            finalScore += 220;
          } else if (lec.category === 'Militer' && (programTniCount.get(prog.id) || 0) === 0) {
            finalScore += 180;
          }
          // Slightly prefer programs with fewer assigned instructors so load spreads well
          finalScore -= currentInProg * 45;

          if (!bestChoice || finalScore > bestChoice.score) {
            bestChoice = { prog, subjectName, score: finalScore, fit };
          }
        }
      }

      if (bestChoice) {
        commitAssignment(lec, bestChoice.prog, bestChoice.subjectName, bestChoice.fit);
      }
    }
  }

  // ============================================================================
  // PASS 0.5: RESERVE MODUL KLINIS SPESIALIS RSPAD (BNLS Stroke, Intrakranial, K3 Fasyankes, BHD)
  // agar tidak terisi WI non-kesehatan pada Pass 1 & Pass 2.
  // ============================================================================
  const externalSpeakers = getStoredExternalSpeakers();
  const rspadSpeaker = externalSpeakers.find(e => e.id === 904);
  if (rspadSpeaker) {
    for (const subj of rspadSpeaker.subjects) {
      const codeMatch = subj.match(/^(\d{2})_\d{2}/);
      const progId = codeMatch ? parseInt(codeMatch[1], 10) : null;
      if (!progId) continue;
      const targetProg = programMap.get(progId);
      if (!targetProg) continue;
      const currentProgSubjects = programAssignedSubjects.get(targetProg.id);
      const normSubj = subj.trim().toLowerCase();
      if (currentProgSubjects && !currentProgSubjects.has(normSubj)) {
        currentProgSubjects.add(normSubj);
        const hDetails = getSubjectHierarchyDetails(targetProg.id, subj);
        result.push({
          id: `ASG-EXT-${String(assignmentSerial++).padStart(3, '0')}`,
          lecturerId: rspadSpeaker.id,
          lecturerName: rspadSpeaker.name,
          programId: targetProg.id,
          programName: targetProg.name,
          subject: subj,
          dateAssigned: targetProg.startDate,
          room: targetProg.location.includes('Pondok Labu') ? 'Auditorium Utama Pondok Labu' : 'Aula Utama Puspimjemenhan Salemba',
          hoursJp: hDetails.jp,
          subMateriList: hDetails.subSubMateris,
          sessionNotes: `Alokasi Pemateri Eksternal dari ${rspadSpeaker.institution} (${rspadSpeaker.specialization}) • ${hDetails.jp} JP`,
          preferenceRank: 'Narasumber Eksternal',
          isPreferenceMatch: true,
          isExternal: true,
          externalInstitution: rspadSpeaker.institution,
          externalRankTitle: rspadSpeaker.rankTitle
        });
      }
    }
  }

  // Helper to build prioritized subject list for a program
  const buildProgramSubjectPool = (prog: TrainingProgram): string[] => {
    const coreList = prog.curriculum.core || [];
    const basicList = prog.curriculum.basic || [];
    const supportList = prog.curriculum.supporting || [];
    const allSubjectsRaw = Array.from(new Set([...coreList, ...basicList, ...supportList]));

    const formRequestedSubjects: string[] = [];
    Object.values(prefs).forEach(p => {
      if (p.isFormSubmitted) {
        const match = p.selectedPrograms.find(sp => sp.programId === prog.id);
        if (match) {
          const candidates = match.allSelectedSubjects || [match.subject1, match.subject2].filter(Boolean) as string[];
          candidates.forEach(c => {
            if (allSubjectsRaw.includes(c) && !formRequestedSubjects.includes(c)) {
              formRequestedSubjects.push(c);
            }
          });
        }
      }
    });

    const madyaPool = allSubjectsRaw.filter(s => classifySubjectForWiGrade(s, prog).recommendedGrade === 'Madya');
    const mudaPool = allSubjectsRaw.filter(s => classifySubjectForWiGrade(s, prog).recommendedGrade === 'Muda');
    const pertamaPool = allSubjectsRaw.filter(s => classifySubjectForWiGrade(s, prog).recommendedGrade === 'Pertama');

    const candidateSubjectPool: string[] = [];
    const pushUnique = (s?: string) => {
      if (s && !candidateSubjectPool.includes(s)) candidateSubjectPool.push(s);
    };
    formRequestedSubjects.forEach(s => pushUnique(s));
    madyaPool.forEach(s => pushUnique(s));
    mudaPool.forEach(s => pushUnique(s));
    pertamaPool.forEach(s => pushUnique(s));
    allSubjectsRaw.forEach(s => pushUnique(s));
    return candidateSubjectPool;
  };

  // Helper to assign one best available instructor of a given category to a program
  const assignCategorySlotToProgram = (
    prog: TrainingProgram,
    targetCategory: 'Militer' | 'Sipil (PNS)',
    candidateSubjectPool: string[],
    allowMismatchFallback = true
  ) => {
    const currentProgSubjects = programAssignedSubjects.get(prog.id);
    const availableCandidates = LECTURERS_DATA.filter(lec => {
      if (lec.category !== targetCategory) return false;
      if (!isLecturerAvailable(lec.id, prog)) return false;
      const cnt = lecturerAssignmentCounts.get(lec.id) || 0;
      const maxAllowed = lec.grade === 'Utama' ? 4 : 3;
      return cnt < maxAllowed;
    });

    if (availableCandidates.length === 0) return false;

    const vacantSubjects = candidateSubjectPool.filter(
      s => !currentProgSubjects?.has(s.trim().toLowerCase())
    );

    // For health programs (P4/P19/P28), if all remaining coded subjects are strictly clinical,
    // surface the official Bidang Studi Pendukung module from the syllabus so non-medical WIs are never placed on clinical care
    const supportFallbacks = HEALTH_SUPPORTING_FALLBACKS[prog.id] || [];
    if (supportFallbacks.length > 0) {
      const hasAnyNonMismatch = availableCandidates.some(cand =>
        vacantSubjects.some(
          s => !evaluateCertificationAndCompetencyAlignment(s, prog, cand, prefs[cand.id]).isDomainMismatch
        )
      );
      if (!hasAnyNonMismatch) {
        const unusedSupport = supportFallbacks.filter(
          s => !currentProgSubjects?.has(s.trim().toLowerCase())
        );
        vacantSubjects.push(...unusedSupport);
      }
    }

    if (vacantSubjects.length === 0) {
      if (!allowMismatchFallback) return false;
      vacantSubjects.push(`Pendalaman Praktik: ${prog.name} (Sesi ${(programAssignedLecturers.get(prog.id)?.size || 0) + 1})`);
    }

    type PairPick = {
      candidate: Lecturer;
      subjectName: string;
      score: number;
      fit: WiAssignmentProfileFit;
    };
    let bestCleanPair: PairPick | null = null;
    let bestNonMismatchPair: PairPick | null = null;
    let bestAnyPair: PairPick | null = null;

    for (const candidate of availableCandidates) {
      const currentCount = lecturerAssignmentCounts.get(candidate.id) || 0;
      let baseLoadScore = 0;
      if (currentCount === 0) baseLoadScore += 1050;
      else if (currentCount === 1) baseLoadScore += 600;
      else if (currentCount === 2) baseLoadScore -= 320;
      else baseLoadScore -= 900;

      for (const subjectName of vacantSubjects) {
        const { score: matchScore, fit, certAlign } = scoreLecturerSubjectForProgram(candidate, prog, subjectName, 1050);
        const totalScore = baseLoadScore + matchScore;
        if (!bestAnyPair || totalScore > bestAnyPair.score) {
          bestAnyPair = { candidate, subjectName, score: totalScore, fit };
        }
        if (!certAlign.isDomainMismatch) {
          if (!bestNonMismatchPair || totalScore > bestNonMismatchPair.score) {
            bestNonMismatchPair = { candidate, subjectName, score: totalScore, fit };
          }
          if (!isOutOfPasal10Limit(fit.suitability.direction)) {
            if (!bestCleanPair || totalScore > bestCleanPair.score) {
              bestCleanPair = { candidate, subjectName, score: totalScore, fit };
            }
          }
        }
      }
    }

    const chosenPair = bestCleanPair || bestNonMismatchPair || (allowMismatchFallback ? bestAnyPair : null);
    if (chosenPair) {
      commitAssignment(chosenPair.candidate, prog, chosenPair.subjectName, chosenPair.fit);
      return true;
    }
    return false;
  };

  // ============================================================================
  // PASS 1A: GUARANTEE MINIMUM 1 TNI + 1 SIPIL IN ALL 43 DIKLATS FIRST
  // Process Sipil-missing programs ordered by fewest currently available Sipil WIs
  // ============================================================================
  const programsNeedingSipil = sortedPrograms
    .filter(p => (programSipilCount.get(p.id) || 0) === 0)
    .sort((a, b) => {
      const availA = LECTURERS_DATA.filter(l => l.category === 'Sipil (PNS)' && isLecturerAvailable(l.id, a) && (lecturerAssignmentCounts.get(l.id) || 0) < 3).length;
      const availB = LECTURERS_DATA.filter(l => l.category === 'Sipil (PNS)' && isLecturerAvailable(l.id, b) && (lecturerAssignmentCounts.get(l.id) || 0) < 3).length;
      return availA - availB;
    });

  for (const prog of programsNeedingSipil) {
    if ((programSipilCount.get(prog.id) || 0) === 0) {
      assignCategorySlotToProgram(prog, 'Sipil (PNS)', buildProgramSubjectPool(prog), true);
    }
  }

  for (const prog of sortedPrograms) {
    if ((programTniCount.get(prog.id) || 0) === 0) {
      assignCategorySlotToProgram(prog, 'Militer', buildProgramSubjectPool(prog), true);
    }
  }

  // ============================================================================
  // PASS 1B: FILL REMAINING CURRICULUM SLOTS (TARGET 3-4 PER DIKLAT)
  // ============================================================================
  for (const prog of sortedPrograms) {
    const candidateSubjectPool = buildProgramSubjectPool(prog);
    const targetTotalSlots = strategicProgIds.has(prog.id) ? 4 : 3;
    const currentTotal = programAssignedLecturers.get(prog.id)?.size || 0;
    const remainingSlotsNeeded = Math.max(0, targetTotalSlots - currentTotal);
    const isHealthProg = Boolean(HEALTH_SUPPORTING_FALLBACKS[prog.id]);

    for (let k = 0; k < remainingSlotsNeeded; k++) {
      const curSipil = programSipilCount.get(prog.id) || 0;
      let targetCategory: 'Militer' | 'Sipil (PNS)' =
        curSipil < 2 && canAssignSipilToProgram(prog.id) && k % 2 === 1 ? 'Sipil (PNS)' : 'Militer';
      if (targetCategory === 'Sipil (PNS)' && !canAssignSipilToProgram(prog.id)) {
        targetCategory = 'Militer';
      }
      assignCategorySlotToProgram(prog, targetCategory, candidateSubjectPool, !isHealthProg);
    }
  }

  // ============================================================================
  // PASS 2: LEVELING PASS - GUARANTEE 100% OF ALL 65 WIs HAVE AT LEAST 2 DIKLATS
  // ============================================================================
  const underloadedLecturers = LECTURERS_DATA
    .filter(l => (lecturerAssignmentCounts.get(l.id) || 0) < 2)
    .sort((a, b) => (lecturerAssignmentCounts.get(a.id) || 0) - (lecturerAssignmentCounts.get(b.id) || 0));

  for (const lec of underloadedLecturers) {
    let currentCount = lecturerAssignmentCounts.get(lec.id) || 0;
    const pref = prefs[lec.id];

    while (currentCount < 2) {
      let candidatePrograms = sortedPrograms.filter(
        p => isLecturerAvailable(lec.id, p) && (programAssignedLecturers.get(p.id)?.size || 0) < 4
      );

      if (candidatePrograms.length === 0) {
        candidatePrograms = sortedPrograms.filter(p => isLecturerAvailable(lec.id, p));
      }

      if (candidatePrograms.length === 0) break;

      type Pass2Pick = {
        prog: TrainingProgram;
        subjectName: string;
        score: number;
        fit: WiAssignmentProfileFit;
      };
      let bestPass2Clean: Pass2Pick | null = null;
      let bestPass2Any: Pass2Pick | null = null;

      for (const prog of candidatePrograms) {
        const currentProgSubjects = programAssignedSubjects.get(prog.id);
        const chosenProgChoice = pref?.selectedPrograms?.find(sp => sp.programId === prog.id);
        const explicitChosenSubjs = chosenProgChoice
          ? (chosenProgChoice.allSelectedSubjects || [chosenProgChoice.subject1, chosenProgChoice.subject2].filter(Boolean) as string[])
          : [];
        const progCurriculumSubjs = getProgramSubjects(prog);
        const pool = Array.from(new Set([...explicitChosenSubjs, ...progCurriculumSubjs]))
          .filter(s => !currentProgSubjects?.has(s.trim().toLowerCase()));

        if (pool.length === 0) {
          pool.push(pref?.primarySubject || lec.subjects[0] || `Pendalaman ${prog.name}`);
        }

        const progSize = programAssignedLecturers.get(prog.id)?.size || 0;
        const needsSipilUrgently = lec.category === 'Sipil (PNS)' && (programSipilCount.get(prog.id) || 0) === 0;
        const needsTniUrgently = lec.category === 'Militer' && (programTniCount.get(prog.id) || 0) === 0;

        for (const subjectName of pool) {
          const { score: matchScore, fit, certAlign } = scoreLecturerSubjectForProgram(lec, prog, subjectName, 1100);
          let score = matchScore;
          if (needsSipilUrgently || needsTniUrgently) score += 2000;
          if (progSize < 3) score += 180;
          else if (progSize === 3) score += 40;
          if (lec.category === 'Sipil (PNS)' && !needsSipilUrgently && !canAssignSipilToProgram(prog.id)) {
            score -= 600;
          }

          if (!bestPass2Any || score > bestPass2Any.score) {
            bestPass2Any = { prog, subjectName, score, fit };
          }
          if (!certAlign.isDomainMismatch && !isOutOfPasal10Limit(fit.suitability.direction)) {
            if (!bestPass2Clean || score > bestPass2Clean.score) {
              bestPass2Clean = { prog, subjectName, score, fit };
            }
          }
        }
      }

      const bestPass2 = bestPass2Clean || bestPass2Any;
      if (!bestPass2) break;

      commitAssignment(lec, bestPass2.prog, bestPass2.subjectName, bestPass2.fit);
      currentCount = lecturerAssignmentCounts.get(lec.id) || currentCount + 1;
    }
  }

  // ============================================================================
  // PASS 2.25: LOCAL SWAP & SUBJECT-UPGRADE POLISH
  // Deterministically raises 4-pillar & JF WI alignment while preserving 43/43 TNI-Sipil & 0 conflicts
  // ============================================================================
  const lecturerById = new Map<number, Lecturer>();
  LECTURERS_DATA.forEach(l => lecturerById.set(l.id, l));

  const isAvailableExcluding = (lecturerId: number, excludeProgId: number, targetProg: TrainingProgram): boolean => {
    const assignedProgIds = lecturerAssignedPrograms.get(lecturerId);
    if (!assignedProgIds) return true;
    for (const pid of assignedProgIds) {
      if (pid === excludeProgId) continue;
      if (pid === targetProg.id) return false;
      const other = programMap.get(pid);
      if (other && checkProgramDateOverlap(other, targetProg)) return false;
    }
    return true;
  };

  for (let iter = 0; iter < 3; iter++) {
    let improved = false;

    // (a) Upgrade subject within the same program to a better-fitting vacant coded subject
    for (let i = 0; i < result.length; i++) {
      const rec = result[i];
      if (rec.isExternal || rec.lecturerId >= 900) continue;
      const lec = lecturerById.get(rec.lecturerId);
      const prog = programMap.get(rec.programId);
      if (!lec || !prog) continue;

      const curEval = scoreCoreFit(lec, prog, rec.subject, 1100);
      const curProgSubjs = programAssignedSubjects.get(prog.id);
      const vacant = getProgramSubjects(prog).filter(
        s => !curProgSubjs?.has(s.trim().toLowerCase())
      );
      if (vacant.length === 0) continue;

      const curJp = rec.hoursJp || 0;
      const totalJpOther = (lecturerAccumulatedJp.get(lec.id) || 0) - curJp;
      let bestSubj: { subject: string; gain: number; fit: WiAssignmentProfileFit } | null = null;

      for (const candSubj of vacant) {
        const candEval = scoreCoreFit(lec, prog, candSubj, 1100);
        if (candEval.certAlign.isDomainMismatch && !curEval.certAlign.isDomainMismatch) continue;
        if (isOutOfPasal10Limit(candEval.fit.suitability.direction) && !isOutOfPasal10Limit(curEval.fit.suitability.direction)) continue;
        const rawJp = getSubjectJpFromHierarchy(prog.id, candSubj) || 4;
        const effJp = rawJp > 28 ? 24 + (rawJp % 5) : rawJp;
        const newTotalJp = totalJpOther + effJp;
        if (newTotalJp > 56 && newTotalJp > totalJpOther + curJp) continue;
        const gain = candEval.score - curEval.score;
        if (gain >= 140 && (!bestSubj || gain > bestSubj.gain)) {
          bestSubj = { subject: candSubj, gain, fit: candEval.fit };
        }
      }

      if (bestSubj) {
        curProgSubjs?.delete(rec.subject.trim().toLowerCase());
        curProgSubjs?.add(bestSubj.subject.trim().toLowerCase());
        const updated = buildInternalRecord(rec.id, lec, prog, bestSubj.subject, bestSubj.fit);
        lecturerAccumulatedJp.set(lec.id, totalJpOther + (updated.hoursJp || 0));
        result[i] = updated;
        improved = true;
      }
    }

    // (b) Same-category pairwise program/subject swap between two internal assignments
    for (let i = 0; i < result.length; i++) {
      const a = result[i];
      if (a.isExternal || a.lecturerId >= 900) continue;
      const lecA = lecturerById.get(a.lecturerId);
      const progA = programMap.get(a.programId);
      if (!lecA || !progA) continue;

      for (let j = i + 1; j < result.length; j++) {
        const b = result[j];
        if (b.isExternal || b.lecturerId >= 900) continue;
        if (a.programId === b.programId || a.lecturerId === b.lecturerId) continue;
        const lecB = lecturerById.get(b.lecturerId);
        const progB = programMap.get(b.programId);
        if (!lecB || !progB || lecA.category !== lecB.category) continue;

        if (!isAvailableExcluding(lecA.id, progA.id, progB)) continue;
        if (!isAvailableExcluding(lecB.id, progB.id, progA)) continue;

        const oldA = scoreCoreFit(lecA, progA, a.subject, 1100);
        const oldB = scoreCoreFit(lecB, progB, b.subject, 1100);
        const newA = scoreCoreFit(lecA, progB, b.subject, 1100);
        const newB = scoreCoreFit(lecB, progA, a.subject, 1100);

        const oldMismatchCount = (oldA.certAlign.isDomainMismatch ? 1 : 0) + (oldB.certAlign.isDomainMismatch ? 1 : 0);
        const newMismatchCount = (newA.certAlign.isDomainMismatch ? 1 : 0) + (newB.certAlign.isDomainMismatch ? 1 : 0);
        if (newMismatchCount > oldMismatchCount) continue;

        const oldOutOfLimit = (isOutOfPasal10Limit(oldA.fit.suitability.direction) ? 1 : 0) + (isOutOfPasal10Limit(oldB.fit.suitability.direction) ? 1 : 0);
        const newOutOfLimit = (isOutOfPasal10Limit(newA.fit.suitability.direction) ? 1 : 0) + (isOutOfPasal10Limit(newB.fit.suitability.direction) ? 1 : 0);
        if (newOutOfLimit > oldOutOfLimit) continue;

        const jpA = a.hoursJp || 0;
        const jpB = b.hoursJp || 0;
        const curTotA = lecturerAccumulatedJp.get(lecA.id) || 0;
        const curTotB = lecturerAccumulatedJp.get(lecB.id) || 0;
        const nextTotA = curTotA - jpA + jpB;
        const nextTotB = curTotB - jpB + jpA;
        if ((nextTotA > 56 && nextTotA > curTotA) || (nextTotB > 56 && nextTotB > curTotB)) continue;
        if ((nextTotA < 18 && nextTotA < curTotA) || (nextTotB < 18 && nextTotB < curTotB)) continue;

        const gain = newA.score + newB.score - (oldA.score + oldB.score);
        if (gain >= 140) {
          lecturerAssignedPrograms.get(lecA.id)?.delete(progA.id);
          lecturerAssignedPrograms.get(lecA.id)?.add(progB.id);
          lecturerAssignedPrograms.get(lecB.id)?.delete(progB.id);
          lecturerAssignedPrograms.get(lecB.id)?.add(progA.id);

          programAssignedLecturers.get(progA.id)?.delete(lecA.id);
          programAssignedLecturers.get(progA.id)?.add(lecB.id);
          programAssignedLecturers.get(progB.id)?.delete(lecB.id);
          programAssignedLecturers.get(progB.id)?.add(lecA.id);

          const updatedA = buildInternalRecord(a.id, lecA, progB, b.subject, newA.fit);
          const updatedB = buildInternalRecord(b.id, lecB, progA, a.subject, newB.fit);
          lecturerAccumulatedJp.set(lecA.id, curTotA - jpA + (updatedA.hoursJp || 0));
          lecturerAccumulatedJp.set(lecB.id, curTotB - jpB + (updatedB.hoursJp || 0));
          result[i] = updatedA;
          result[j] = updatedB;
          improved = true;
          break;
        }
      }
    }

    if (!improved) break;
  }

  // ============================================================================
  // PASS 2.5: JP HOUR LEVELING - LIFT LOW-JP WIs (< 24 JP) BY ASSIGNING A 3RD CONFLICT-FREE SLOT
  // ============================================================================
  const lowJpLecturers = LECTURERS_DATA
    .filter(l => (lecturerAccumulatedJp.get(l.id) || 0) < 24 && (lecturerAssignmentCounts.get(l.id) || 0) < (l.grade === 'Utama' ? 4 : 3))
    .sort((a, b) => (lecturerAccumulatedJp.get(a.id) || 0) - (lecturerAccumulatedJp.get(b.id) || 0));

  for (const lec of lowJpLecturers) {
    const candidatePrograms = sortedPrograms.filter(
      p => isLecturerAvailable(lec.id, p) && (programAssignedLecturers.get(p.id)?.size || 0) < 5
    );
    let bestLift: {
      prog: TrainingProgram;
      subjectName: string;
      score: number;
      fit: WiAssignmentProfileFit;
    } | null = null;

    const pref = prefs[lec.id];
    for (const prog of candidatePrograms) {
      const currentProgSubjects = programAssignedSubjects.get(prog.id);
      const chosenProgChoice = pref?.selectedPrograms?.find(sp => sp.programId === prog.id);
      const explicitSubjs = chosenProgChoice
        ? (chosenProgChoice.allSelectedSubjects || [chosenProgChoice.subject1, chosenProgChoice.subject2].filter(Boolean) as string[])
        : [];
      const pool = Array.from(new Set([...explicitSubjs, ...getProgramSubjects(prog)]))
        .filter(s => !currentProgSubjects?.has(s.trim().toLowerCase()));
      if (pool.length === 0) continue;

      for (const subjectName of pool) {
        const { score: matchScore, fit, certAlign } = scoreLecturerSubjectForProgram(lec, prog, subjectName, 950);
        if (certAlign.isDomainMismatch || isOutOfPasal10Limit(fit.suitability.direction)) continue;
        const rawJp = getSubjectJpFromHierarchy(prog.id, subjectName) || 4;
        const effJp = rawJp > 28 ? 24 + (rawJp % 5) : rawJp;
        const projected = (lecturerAccumulatedJp.get(lec.id) || 0) + effJp;
        let liftScore = matchScore;
        if (projected >= 24 && projected <= 48) liftScore += 450;
        if (effJp >= 10) liftScore += 220;
        if (!bestLift || liftScore > bestLift.score) {
          bestLift = { prog, subjectName, score: liftScore, fit };
        }
      }
    }

    if (bestLift) {
      commitAssignment(lec, bestLift.prog, bestLift.subjectName, bestLift.fit);
    }
  }

  // ============================================================================
  // PASS 3: ALOKASI PEMATERI EKSTERNAL LAINNYA (BSSN, LAN, LKPP, Kemenkeu, ANRI, BPS, BKN, Lemhannas, BPKP, BRIN)
  // ============================================================================
  for (const ext of externalSpeakers) {
    if (ext.id === 904) continue; // Already reserved in Pass 0.5
    for (const subj of ext.subjects.slice(0, 2)) {
      const codeMatch = subj.match(/^(\d{2})_\d{2}/);
      const progId = codeMatch ? parseInt(codeMatch[1], 10) : null;
      if (!progId) continue;
      const targetProg = programMap.get(progId);
      if (!targetProg) continue;

      const currentProgSubjects = programAssignedSubjects.get(targetProg.id);
      const normSubj = subj.trim().toLowerCase();

      if (currentProgSubjects && !currentProgSubjects.has(normSubj)) {
        currentProgSubjects.add(normSubj);
        const hDetails = getSubjectHierarchyDetails(targetProg.id, subj);
        result.push({
          id: `ASG-EXT-${String(assignmentSerial++).padStart(3, '0')}`,
          lecturerId: ext.id,
          lecturerName: ext.name,
          programId: targetProg.id,
          programName: targetProg.name,
          subject: subj,
          dateAssigned: targetProg.startDate,
          room: targetProg.location.includes('Pondok Labu') ? 'Auditorium Utama Pondok Labu' : 'Aula Utama Puspimjemenhan Salemba',
          hoursJp: hDetails.jp,
          subMateriList: hDetails.subSubMateris,
          sessionNotes: `Alokasi Pemateri Eksternal dari ${ext.institution} (${ext.specialization}) • ${hDetails.jp} JP`,
          preferenceRank: 'Narasumber Eksternal',
          isPreferenceMatch: true,
          isExternal: true,
          externalInstitution: ext.institution,
          externalRankTitle: ext.rankTitle
        });
      }
    }
  }

  return result;
}

function targetProgRoom(prog: TrainingProgram): string {
  return prog.location.includes('Pondok Labu') ? 'Gedung Soedirman Pondok Labu' : 'Graha Yudha Badiklat Salemba';
}

// Precomputed balanced schedule default
export const DEFAULT_BALANCED_ASSIGNMENTS: AssignmentRecord[] = generateBalancedAssignments();

export function getStoredAssignments(): AssignmentRecord[] {
  if (typeof window === 'undefined') return DEFAULT_BALANCED_ASSIGNMENTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ASSIGNMENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_ASSIGNMENTS, JSON.stringify(DEFAULT_BALANCED_ASSIGNMENTS));
      return DEFAULT_BALANCED_ASSIGNMENTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEY_ASSIGNMENTS, JSON.stringify(DEFAULT_BALANCED_ASSIGNMENTS));
      return DEFAULT_BALANCED_ASSIGNMENTS;
    }
    const lecturerNameById = new Map<number, string>();
    LECTURERS_DATA.forEach(l => lecturerNameById.set(l.id, l.name));
    const programById = new Map(TRAINING_PROGRAMS.map(p => [p.id, p]));
    let healed = false;
    const synced = parsed.map((item: AssignmentRecord) => {
      if (!item) return item;
      let next = item;
      if (!item.isExternal && item.lecturerId < 900) {
        const canonical = lecturerNameById.get(item.lecturerId);
        if (canonical && next.lecturerName !== canonical) {
          healed = true;
          next = { ...next, lecturerName: canonical };
        }
      }
      const canonicalProg = programById.get(item.programId);
      if (canonicalProg && (next.programName !== canonicalProg.name || next.dateAssigned !== canonicalProg.startDate)) {
        healed = true;
        next = { ...next, programName: canonicalProg.name, dateAssigned: canonicalProg.startDate };
      }
      if (next.subject && next.subject.trim()) {
        const canonicalSubj = expandSubjectToCanonical(next.programId, next.subject, false)[0];
        if (canonicalSubj && canonicalSubj !== next.subject) {
          const details = getSubjectHierarchyDetails(next.programId, canonicalSubj);
          healed = true;
          next = {
            ...next,
            subject: canonicalSubj,
            subMateriList: details.subSubMateris,
            ...(next.isHoursManuallyEdited ? {} : { hoursJp: details.jp })
          };
        }
      }
      return next;
    });
    if (healed) {
      localStorage.setItem(STORAGE_KEY_ASSIGNMENTS, JSON.stringify(synced));
    }
    return synced;
  } catch (e) {
    console.error('Failed to read assignments from storage', e);
    return DEFAULT_BALANCED_ASSIGNMENTS;
  }
}

export function saveAssignments(assignments: AssignmentRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_ASSIGNMENTS, JSON.stringify(assignments));
  } catch (e) {
    console.error('Failed to write assignments to storage', e);
  }
}

export function resetToBalancedAssignments(customPrefs?: Record<number, LecturerPreference>): AssignmentRecord[] {
  const balanced = generateBalancedAssignments(customPrefs);
  saveAssignments(balanced);
  return balanced;
}

// Helper to construct a complete AssignmentRecord when manually adding/editing a WI's teaching assignment
export function buildAssignmentRecordFromInput(
  input: {
    id?: string;
    lecturerId: number;
    programId: number;
    subject: string;
    hoursJp?: number;
    subMateriList?: string[];
    room?: string;
    sessionNotes?: string;
    isHoursManuallyEdited?: boolean;
    role?: AssignmentSpeakerRole;
  },
  preferencesMap?: Record<number, LecturerPreference>
): AssignmentRecord | null {
  const lecturer = LECTURERS_DATA.find(l => l.id === input.lecturerId);
  const prog = TRAINING_PROGRAMS.find(p => p.id === input.programId);
  if (!lecturer || !prog) return null;

  const prefs = preferencesMap || getStoredLecturerPreferences();
  const pref = prefs[lecturer.id];
  const hierarchyDetails = getSubjectHierarchyDetails(prog.id, input.subject);
  const curriculumJp = hierarchyDetails.jp;
  const defaultShareJp = curriculumJp > 28 ? 24 + (curriculumJp % 5) : curriculumJp;
  const effectiveJp = typeof input.hoursJp === 'number' && input.hoursJp > 0 ? Math.round(input.hoursJp) : defaultShareJp;
  const subList = input.subMateriList && input.subMateriList.length > 0 ? input.subMateriList : hierarchyDetails.subSubMateris;

  const evalResult = evaluateAssignmentPreference(input.subject, lecturer.id, prefs, prog.id);
  const fit = evaluateWiAssignmentProfileFit(input.subject, prog, lecturer, pref);
  const { alignment: certAlign, suitability: suit } = fit;
  const std = getWiGradeStandard(lecturer.grade);

  const basisParts: string[] = [];
  if (pref?.selectedPrograms?.some(sp => sp.programId === prog.id)) basisParts.push('Pilihan WI');
  if (certAlign.matchedCertifications.length > 0) basisParts.push('Sertifikasi');
  if (certAlign.matchedWorkHistory.length > 0) basisParts.push('Riwayat Tugas');
  if (certAlign.matchedCompetencies.length > 0) basisParts.push('Keahlian');
  basisParts.push(
    suit.isOptimal
      ? `Ranah JF ${std.gradeKey}`
      : `Lintas JF ${std.gradeKey}→${suit.recommendedGrade}`
  );

  return {
    id: input.id || `ASG-ED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    lecturerId: lecturer.id,
    lecturerName: lecturer.name,
    programId: prog.id,
    programName: prog.name,
    subject: input.subject,
    dateAssigned: prog.startDate,
    ...(input.role ? { role: input.role } : {}),
    room: input.room || targetProgRoom(prog),
    hoursJp: effectiveJp,
    curriculumJp,
    subMateriList: subList,
    isHoursManuallyEdited: Boolean(input.isHoursManuallyEdited),
    sessionNotes:
      input.sessionNotes?.trim() ||
      `${std.fullTitle} • ${effectiveJp} JP • ${suit.complexityLabel} • ${certAlign.summaryBadge}`,
    preferenceRank: evalResult.rank,
    isPreferenceMatch: evalResult.isMatch,
    jfGradeKey: std.gradeKey,
    ranahSubstansi: std.ranahSubstansi,
    fokusPeran: std.fokusPeran,
    luaranOutput: std.luaranOutput,
    jfSuitabilityMatch: suit.matchLevel === 'EXACT' ? 'Sesuai Jenjang' : suit.matchLevel === 'COMPATIBLE' ? 'Kompatibel' : 'Penyesuaian Lintas Jenjang',
    certificationMatch: certAlign.summaryBadge,
    matchedCertifications: certAlign.matchedCertifications,
    matchedCompetencies: certAlign.matchedCompetencies,
    matchedWorkHistory: certAlign.matchedWorkHistory,
    targetGradeKey: suit.recommendedGrade,
    targetRanahLabel: suit.targetRanahLabel,
    fitPercent: fit.fitPercent,
    fitBreakdown: fit.breakdown,
    syncBasis: basisParts.join(' + ')
  };
}

// Rebalance a single WI's JP hours and subject load proportionally against target JP band (editable 1-click helper)
export function applyRecommendedJpBalanceForLecturer(
  lecturerId: number,
  assignments: AssignmentRecord[],
  preferencesMap?: Record<number, LecturerPreference>
): { updatedAssignments: AssignmentRecord[]; summaryNote: string } {
  const summary = getWorkloadDistributionSummary(assignments, preferencesMap);
  const stat = summary.lecturerStats.find(s => s.lecturerId === lecturerId);
  const lecturer = LECTURERS_DATA.find(l => l.id === lecturerId);
  if (!stat || !lecturer) {
    return { updatedAssignments: assignments, summaryNote: 'Data Widyaiswara tidak ditemukan.' };
  }

  let next = [...assignments];
  const targetMidJp = Math.round((stat.targetJpMin + stat.targetJpMax) / 2);

  // Case 1: WI has 0 or 1 assignments or totalJp < targetJpMin -> add a conflict-free vacant subject or adjust JP
  if (stat.assignments.length === 0 || stat.totalJp < stat.targetJpMin) {
    const existingProgIds = new Set(stat.assignments.map(a => a.programId));
    const currentProgs = TRAINING_PROGRAMS.filter(p => existingProgIds.has(p.id));

    // Try adding 1 compatible vacant subject if under maxQuota
    const maxQuota = lecturer.grade === 'Utama' ? 4 : 3;
    if (stat.assignments.length < maxQuota) {
      const candidateProgs = TRAINING_PROGRAMS.filter(
        p => !existingProgIds.has(p.id) && !currentProgs.some(cp => checkProgramDateOverlap(cp, p))
      );
      let bestPick: { prog: TrainingProgram; subj: string; score: number } | null = null;
      const prefs = preferencesMap || getStoredLecturerPreferences();
      const pref = prefs[lecturerId];

      for (const prog of candidateProgs) {
        const vacant = getProgramSubjects(prog).filter(
          s => !next.some(a => a.programId === prog.id && a.subject.trim().toLowerCase() === s.trim().toLowerCase())
        );
        for (const subj of vacant) {
          const fit = evaluateWiAssignmentProfileFit(subj, prog, lecturer, pref);
          if (fit.isDomainMismatch || isOutOfPasal10Limit(fit.suitability.direction)) continue;
          const chosen = pref?.selectedPrograms?.some(sp => sp.programId === prog.id) ? 620 : 0;
          const score = fit.rawProfileScore + chosen;
          if (!bestPick || score > bestPick.score) {
            bestPick = { prog, subj, score };
          }
        }
      }

      if (bestPick) {
        const newRec = buildAssignmentRecordFromInput(
          {
            lecturerId,
            programId: bestPick.prog.id,
            subject: bestPick.subj,
            hoursJp: Math.max(getSubjectJpFromHierarchy(bestPick.prog.id, bestPick.subj), Math.min(16, Math.max(6, targetMidJp - stat.totalJp))),
            isHoursManuallyEdited: true
          },
          preferencesMap
        );
        if (newRec) {
          next.push(newRec);
          return {
            updatedAssignments: next,
            summaryNote: `Ditambahkan ${newRec.subject.split(' - ')[0]} (${newRec.hoursJp} JP) agar total beban mencapai rentang seimbang.`
          };
        }
      }
    }

    // Fallback: adjust JP across existing active assignments evenly to hit targetJpMin + 2
    const activeCount = stat.assignments.filter(a => a.role !== 'Cadangan').length;
    if (activeCount > 0) {
      const targetTotal = Math.max(stat.targetJpMin + 2, targetMidJp);
      const deficit = targetTotal - stat.totalJp;
      const perItemAdd = Math.ceil(deficit / activeCount);
      let remainingAdd = deficit;
      next = next.map(asg => {
        if (asg.lecturerId !== lecturerId || asg.role === 'Cadangan' || remainingAdd <= 0) return asg;
        const curJp = getAssignmentEffectiveJp(asg);
        const add = Math.min(remainingAdd, perItemAdd);
        remainingAdd -= add;
        return {
          ...asg,
          hoursJp: curJp + add,
          isHoursManuallyEdited: true,
          sessionNotes: `${asg.sessionNotes?.replace(/\s*\(Penyesuaian JP.*?\)/g, '') || ''} (Penyesuaian JP +${add})`.trim()
        };
      });
      return {
        updatedAssignments: next,
        summaryNote: `Porsi JP disesuaikan +${deficit} JP hingga mencapai ${targetTotal} JP (seimbang).`
      };
    }
  }

  // Case 2: WI exceeds targetJpMax -> proportionally scale down hours across active assignments
  if (stat.totalJp > stat.targetJpMax && stat.assignmentCount > 0) {
    const targetTotal = stat.targetJpMax - 2;
    const ratio = targetTotal / stat.totalJp;
    next = next.map(asg => {
      if (asg.lecturerId !== lecturerId || asg.role === 'Cadangan') return asg;
      const curJp = getAssignmentEffectiveJp(asg);
      const scaledJp = Math.max(4, Math.round(curJp * ratio));
      return {
        ...asg,
        hoursJp: scaledJp,
        isHoursManuallyEdited: true,
        sessionNotes: `${asg.sessionNotes?.replace(/\s*\(Penyesuaian JP.*?\)/g, '') || ''} (Penyesuaian JP Berimbang ${scaledJp} JP)`.trim()
      };
    });
    return {
      updatedAssignments: next,
      summaryNote: `Porsi JP dikalibrasi menjadi ~${targetTotal} JP agar proporsional (pembagian tim pengajar).`
    };
  }

  return {
    updatedAssignments: next,
    summaryNote: `Beban ${lecturer.name} sudah seimbang (${stat.totalJp} JP • ${stat.assignmentCount} diklat).`
  };
}

// ================= OVERLOAD RECOMMENDATION & SYNC ENGINE =================

export type OverloadStatus = 'OVERLOAD_BOTH' | 'OVERLOAD_DIKLAT' | 'OVERLOAD_MATERI' | 'UNDER_CHOSEN' | 'IDEAL';

export interface RecommendedProgramChoice {
  programId: number;
  programCode: string;
  programName: string;
  displayDate: string;
  subject1: string;
  subject2?: string;
  isAssignedNow: boolean;
  wasChosenByWi: boolean;
  jfSuitabilityLabel: string;
  certificationMatchLabel: string;
  workHistoryMatchLabel?: string;
  competencyMatchLabel?: string;
  targetGradeKey?: 'Pertama' | 'Muda' | 'Madya';
  targetRanahLabel?: string;
  fitPercent?: number;
  fitBreakdown?: { workHistory: number; certification: number; competency: number; gradeRanah: number };
  reasons: string[];
  score: number;
}

export interface OverloadReleaseItem {
  programId: number;
  programCode: string;
  programName: string;
  displayDate: string;
  releasedSubjects: string[];
  type: 'RELEASE_PROGRAM' | 'TRIM_EXCESS_SUBJECTS';
  reason: string;
}

export interface LecturerSyncAndOverloadRecommendation {
  lecturerId: number;
  lecturerName: string;
  grade: Lecturer['grade'];
  gradeFullTitle: string;
  category: Lecturer['category'];
  maxQuota: number;
  chosenProgramCount: number;
  chosenSubjectCount: number;
  assignedProgramsCount: number;
  isOverloadPrograms: boolean;
  isOverloadSubjects: boolean;
  isUnderChosen: boolean;
  overloadStatus: OverloadStatus;
  overloadBadge: string;
  overloadExplanation: string;
  certificationList: string[];
  workHistoryList: string[];
  recommendedSelections: RecommendedProgramChoice[];
  overloadToRelease: OverloadReleaseItem[];
  syncNeedsAction: boolean;
}

export function getLecturerSyncAndOverloadRecommendation(
  lecturerId: number,
  assignments: AssignmentRecord[],
  preferencesMap?: Record<number, LecturerPreference>
): LecturerSyncAndOverloadRecommendation | null {
  const lecturer = LECTURERS_DATA.find(l => l.id === lecturerId);
  if (!lecturer) return null;

  const prefs = preferencesMap || getStoredLecturerPreferences();
  const pref = prefs[lecturerId] || DEFAULT_LECTURER_PREFERENCES[lecturerId];
  const std = getWiGradeStandard(lecturer.grade);
  const maxQuota = std.gradeKey === 'Utama' ? 4 : 3;

  const selectedPrograms = pref?.selectedPrograms || [];
  const chosenProgramCount = selectedPrograms.length;

  let chosenSubjectCount = 0;
  let hasPerProgramSubjectOverload = false;
  selectedPrograms.forEach(sp => {
    const subjs = sp.allSelectedSubjects && sp.allSelectedSubjects.length > 0
      ? sp.allSelectedSubjects
      : [sp.subject1, sp.subject2].filter((x): x is string => Boolean(x && x.trim()));
    chosenSubjectCount += subjs.length;
    if (subjs.length > 2) hasPerProgramSubjectOverload = true;
  });

  const lecAssignments = assignments.filter(a => a.lecturerId === lecturerId && !a.isExternal && a.role !== 'Cadangan');
  const assignedProgramsCount = lecAssignments.length;

  const isOverloadPrograms = chosenProgramCount > maxQuota;
  const isOverloadSubjects = hasPerProgramSubjectOverload || chosenSubjectCount > maxQuota * 2;
  const isUnderChosen = chosenProgramCount < 2;

  let overloadStatus: OverloadStatus = 'IDEAL';
  let overloadBadge = '✓ Pilihan Ideal & Berimbang';
  if (isOverloadPrograms && isOverloadSubjects) {
    overloadStatus = 'OVERLOAD_BOTH';
    overloadBadge = `⚠ Overload Diklat (${chosenProgramCount}/${maxQuota}) & Materi (${chosenSubjectCount})`;
  } else if (isOverloadPrograms) {
    overloadStatus = 'OVERLOAD_DIKLAT';
    overloadBadge = `⚠ Overload Pilihan Diklat (${chosenProgramCount} > Maks ${maxQuota})`;
  } else if (isOverloadSubjects) {
    overloadStatus = 'OVERLOAD_MATERI';
    overloadBadge = `⚠ Overload Materi (${chosenSubjectCount} materi / >2 per diklat)`;
  } else if (isUnderChosen) {
    overloadStatus = 'UNDER_CHOSEN';
    overloadBadge = `Rekomendasi Penambahan (${chosenProgramCount}/2–${maxQuota} Diklat)`;
  }

  let overloadExplanation = '';
  if (overloadStatus === 'OVERLOAD_BOTH' || overloadStatus === 'OVERLOAD_DIKLAT' || overloadStatus === 'OVERLOAD_MATERI') {
    overloadExplanation = `WI memilih ${chosenProgramCount} diklat (${chosenSubjectCount} mata pelatihan), melampaui batas beban berimbang ${maxQuota} diklat/WI (maks. 2 materi per diklat). Sistem menyinkronkan ${Math.min(maxQuota, Math.max(2, lecAssignments.length))} diklat paling selaras berdasarkan Riwayat Penugasan, Sertifikasi, Keahlian, dan Ranah Substansi ${std.fullTitle}, sementara sisanya disarankan dialihkan kepada WI sejawat agar distribusi merata.`;
  } else if (overloadStatus === 'UNDER_CHOSEN') {
    overloadExplanation = `Pilihan mandiri baru mencakup ${chosenProgramCount} diklat. Sistem merekomendasikan pengisian hingga ${Math.max(2, lecAssignments.length)} diklat yang sesuai dengan Riwayat Penugasan, Sertifikasi, Keahlian, dan Ranah Substansi ${std.fullTitle}.`;
  } else {
    overloadExplanation = `Jumlah pilihan (${chosenProgramCount} diklat, ${chosenSubjectCount} materi) telah selaras dengan prinsip keberimbangan (2–${maxQuota} diklat) serta Ranah Substansi ${std.fullTitle}.`;
  }

  const certSet = new Set<string>([
    ...(pref?.certificationCategories || []),
    ...(Array.isArray(pref?.certifications) ? pref.certifications : pref?.certifications ? [pref.certifications] : [])
  ].map(s => s.trim()).filter(Boolean));
  if (pref?.certificationDetails && pref.certificationDetails.trim()) {
    certSet.add(pref.certificationDetails.trim());
  }

  const workSet = new Set<string>([
    ...(pref?.workHistoryFields || []),
    ...(pref?.workHistorySummary ? [pref.workHistorySummary] : [])
  ].map(s => s.trim()).filter(Boolean));

  const programMap = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach(p => programMap.set(p.id, p));

  // Helper to rank subjects inside a given program for this WI
  const rankSubjectsForProgram = (prog: TrainingProgram, preferredSubjects: string[], forcedFirstSubject?: string) => {
    const allProgSubjs = getProgramSubjects(prog);
    const candidateSubjs = Array.from(new Set([...(forcedFirstSubject ? [forcedFirstSubject] : []), ...preferredSubjects, ...allProgSubjs]))
      .filter(Boolean);

    const scored = candidateSubjs.map(subj => {
      const fit = evaluateWiAssignmentProfileFit(subj, prog, lecturer, pref);
      const { suitability: suit, alignment: certAlign } = fit;
      const isForced = forcedFirstSubject && subj.trim().toLowerCase() === forcedFirstSubject.trim().toLowerCase();
      const isChosen = preferredSubjects.some(p => p.trim().toLowerCase() === subj.trim().toLowerCase());

      let sScore = fit.rawProfileScore;
      if (isChosen) {
        sScore += isOutOfPasal10Limit(suit.direction) || certAlign.isDomainMismatch ? 220 : 880;
      }
      if (isForced) sScore += 5000;

      return { subj, sScore, suit, certAlign, fit, isChosen, isForced };
    }).sort((a, b) => b.sScore - a.sScore);

    return scored;
  };

  // Build candidate program list: assigned programs + selectedPrograms + best overall TA 2027 programs if needed
  const candidateProgramIds = new Set<number>();
  lecAssignments.forEach(a => candidateProgramIds.add(a.programId));
  selectedPrograms.forEach(sp => candidateProgramIds.add(sp.programId));

  // If fewer than maxQuota candidates exist, include compatible programs from TRAINING_PROGRAMS
  if (candidateProgramIds.size < maxQuota) {
    TRAINING_PROGRAMS.forEach(p => candidateProgramIds.add(p.id));
  }

  interface ScoredProgramCandidate {
    prog: TrainingProgram;
    isAssignedNow: boolean;
    assignedRecord?: AssignmentRecord;
    wasChosenByWi: boolean;
    chosenEntry?: ProgramSubjectChoice;
    topSubjects: ReturnType<typeof rankSubjectsForProgram>;
    totalScore: number;
  }

  const scoredPrograms: ScoredProgramCandidate[] = [];

  candidateProgramIds.forEach(progId => {
    const prog = programMap.get(progId);
    if (!prog) return;

    const assignedRecord = lecAssignments.find(a => a.programId === progId);
    const chosenEntry = selectedPrograms.find(sp => sp.programId === progId);
    const preferredSubjs = chosenEntry
      ? (chosenEntry.allSelectedSubjects && chosenEntry.allSelectedSubjects.length > 0
          ? chosenEntry.allSelectedSubjects
          : [chosenEntry.subject1, chosenEntry.subject2].filter((x): x is string => Boolean(x)))
      : [];

    const topSubjects = rankSubjectsForProgram(prog, preferredSubjs, assignedRecord?.subject);
    if (topSubjects.length === 0) return;

    const bestSubj = topSubjects[0];
    let totalScore = bestSubj.sScore;
    if (assignedRecord) totalScore += 10000; // Assigned program always anchored first to preserve schedule sync
    if (chosenEntry) totalScore += pref?.isFormSubmitted ? 420 : 280;
    if (pref?.preferredCategory === prog.category) totalScore += 60;

    scoredPrograms.push({
      prog,
      isAssignedNow: Boolean(assignedRecord),
      assignedRecord,
      wasChosenByWi: Boolean(chosenEntry),
      chosenEntry,
      topSubjects,
      totalScore
    });
  });

  scoredPrograms.sort((a, b) => b.totalScore - a.totalScore);

  const targetCount = Math.min(maxQuota, Math.max(2, lecAssignments.length || 2));
  const recommendedSelections: RecommendedProgramChoice[] = [];
  const keptProgramObjs: TrainingProgram[] = [];

  for (const item of scoredPrograms) {
    if (recommendedSelections.length >= targetCount) break;
    // Enforce zero date conflict among recommended programs (assigned programs don't conflict in balanced schedule)
    const conflictsWithKept = keptProgramObjs.some(kp => kp.id !== item.prog.id && checkProgramDateOverlap(kp, item.prog));
    if (conflictsWithKept && !item.isAssignedNow) continue;

    // Avoid recommending clinical domain mismatch unless explicitly assigned
    if (!item.isAssignedNow && item.topSubjects[0]?.certAlign.isDomainMismatch) continue;

    keptProgramObjs.push(item.prog);
    const subj1Obj = item.topSubjects[0];
    const subj2Obj = item.topSubjects.find(
      s => s.subj.trim().toLowerCase() !== subj1Obj.subj.trim().toLowerCase() && !s.certAlign.isDomainMismatch
    );

    const reasons: string[] = [];
    if (subj1Obj.certAlign.matchedWorkHistory.length > 0) {
      reasons.push(`Riwayat Penugasan: ${subj1Obj.certAlign.matchedWorkHistory[0]}`);
    }
    if (subj1Obj.certAlign.matchedCertifications.length > 0) {
      reasons.push(`Sertifikasi: ${subj1Obj.certAlign.matchedCertifications[0]}`);
    }
    if (subj1Obj.certAlign.matchedCompetencies.length > 0) {
      reasons.push(`Keahlian: ${subj1Obj.certAlign.matchedCompetencies[0]}`);
    }
    if (subj1Obj.suit.isExactMatch) {
      reasons.push(`Ranah: Tepat Jenjang ${std.fullTitle}`);
    } else if (subj1Obj.suit.isOptimal) {
      reasons.push(`Ranah: Kompatibel (${subj1Obj.suit.recommendedGrade})`);
    } else {
      reasons.push(`Ranah: Penyesuaian (Target ${subj1Obj.suit.recommendedGrade})`);
    }
    if (item.isAssignedNow) reasons.push('Tersinkron Penugasan Resmi TA 2027');
    if (item.wasChosenByWi) reasons.push('Sesuai Pilihan Form WI');

    recommendedSelections.push({
      programId: item.prog.id,
      programCode: item.prog.code,
      programName: item.prog.name,
      displayDate: item.prog.displayDate,
      subject1: subj1Obj.subj,
      subject2: subj2Obj?.subj,
      isAssignedNow: item.isAssignedNow,
      wasChosenByWi: item.wasChosenByWi,
      jfSuitabilityLabel: subj1Obj.suit.suitabilityBadge,
      certificationMatchLabel: subj1Obj.certAlign.summaryBadge,
      workHistoryMatchLabel: subj1Obj.certAlign.matchedWorkHistory[0],
      competencyMatchLabel: subj1Obj.certAlign.matchedCompetencies[0],
      targetGradeKey: subj1Obj.suit.recommendedGrade,
      targetRanahLabel: subj1Obj.suit.targetRanahLabel,
      fitPercent: subj1Obj.fit.fitPercent,
      fitBreakdown: subj1Obj.fit.breakdown,
      reasons: reasons.length > 0 ? reasons : [`Proporsional dengan ${std.fullTitle}`],
      score: item.totalScore
    });
  }

  // Build overloadToRelease list from the WI's selectedPrograms
  const recommendedIds = new Set(recommendedSelections.map(r => r.programId));
  const overloadToRelease: OverloadReleaseItem[] = [];

  for (const sp of selectedPrograms) {
    const prog = programMap.get(sp.programId);
    if (!prog) continue;

    const chosenSubjs = sp.allSelectedSubjects && sp.allSelectedSubjects.length > 0
      ? sp.allSelectedSubjects
      : [sp.subject1, sp.subject2].filter((x): x is string => Boolean(x && x.trim()));

    if (recommendedIds.has(sp.programId)) {
      // Program kept: check if more than 2 subjects were selected inside it
      const rec = recommendedSelections.find(r => r.programId === sp.programId)!;
      const keptNorm = new Set([rec.subject1, rec.subject2].filter(Boolean).map(x => x!.trim().toLowerCase()));
      const trimmed = chosenSubjs.filter(cs => !keptNorm.has(cs.trim().toLowerCase()));
      if (trimmed.length > 0) {
        overloadToRelease.push({
          programId: prog.id,
          programCode: prog.code,
          programName: prog.name,
          displayDate: prog.displayDate,
          releasedSubjects: trimmed,
          type: 'TRIM_EXCESS_SUBJECTS',
          reason: `Diklat dipertahankan, namun ${trimmed.length} materi selebihnya disarankan dialihkan agar fokus maksimal 2 materi inti per diklat dan merata ke WI lain.`
        });
      }
      continue;
    }

    // Program released
    const hasConflictWithRecommended = keptProgramObjs.some(kp => checkProgramDateOverlap(kp, prog));
    const sampleSubj = chosenSubjs[0] || prog.name;
    const suit = evaluateSubjectSuitabilityForGrade(sampleSubj, lecturer.grade, prog);
    const certAlign = evaluateCertificationAndCompetencyAlignment(sampleSubj, prog, lecturer, pref);

    let reason = `Melebihi batas kuota berimbang (${maxQuota} diklat/WI) — disarankan dialihkan ke WI lain yang kekurangan beban.`;
    if (certAlign.isDomainMismatch) {
      reason = 'Materi spesialis klinis/K3RS — disarankan untuk WI berlatar belakang Kesehatan atau Pemateri Satker RSPAD/Kemenkes.';
    } else if (hasConflictWithRecommended) {
      reason = 'Jadwal pelaksanaan beririsan dengan diklat prioritas utama yang sudah ditugaskan.';
    } else if (suit.matchLevel === 'MISMATCH') {
      reason = suit.gradeGapNote;
    } else if (!certAlign.hasStrongAlignment) {
      reason = 'Belum ditemukan kecocokan langsung pada riwayat penugasan, sertifikasi, atau keahlian — diprioritaskan bagi WI dengan rumpun lebih dekat.';
    }

    overloadToRelease.push({
      programId: prog.id,
      programCode: prog.code,
      programName: prog.name,
      displayDate: prog.displayDate,
      releasedSubjects: chosenSubjs,
      type: 'RELEASE_PROGRAM',
      reason
    });
  }

  // Determine whether selectedPrograms already equals recommendedSelections cleanly
  const currentIdsSorted = selectedPrograms.map(sp => sp.programId).sort((a, b) => a - b).join(',');
  const recIdsSorted = recommendedSelections.map(r => r.programId).sort((a, b) => a - b).join(',');
  const syncNeedsAction =
    isOverloadPrograms ||
    isOverloadSubjects ||
    isUnderChosen ||
    currentIdsSorted !== recIdsSorted;

  return {
    lecturerId: lecturer.id,
    lecturerName: lecturer.name,
    grade: lecturer.grade,
    gradeFullTitle: std.fullTitle,
    category: lecturer.category,
    maxQuota,
    chosenProgramCount,
    chosenSubjectCount,
    assignedProgramsCount,
    isOverloadPrograms,
    isOverloadSubjects,
    isUnderChosen,
    overloadStatus,
    overloadBadge,
    overloadExplanation,
    certificationList: Array.from(certSet),
    workHistoryList: Array.from(workSet),
    recommendedSelections,
    overloadToRelease,
    syncNeedsAction
  };
}

export function applyRecommendedChoicesToLecturerPreference(
  lecturerId: number,
  assignments: AssignmentRecord[],
  preferencesMap?: Record<number, LecturerPreference>
): LecturerPreference | null {
  const prefs = preferencesMap || getStoredLecturerPreferences();
  const basePref = prefs[lecturerId] || DEFAULT_LECTURER_PREFERENCES[lecturerId];
  const rec = getLecturerSyncAndOverloadRecommendation(lecturerId, assignments, prefs);
  if (!basePref || !rec || rec.recommendedSelections.length === 0) return null;

  const newSelectedPrograms: ProgramSubjectChoice[] = rec.recommendedSelections.map(r => ({
    programId: r.programId,
    programCode: r.programCode,
    programName: r.programName,
    subject1: r.subject1,
    subject2: r.subject2
  }));

  const updatedPref: LecturerPreference = {
    ...basePref,
    selectedPrograms: newSelectedPrograms,
    primarySubject: newSelectedPrograms[0]?.subject1 || basePref.primarySubject,
    secondarySubject: newSelectedPrograms[0]?.subject2 || newSelectedPrograms[1]?.subject1 || basePref.secondarySubject,
    tertiarySubject: newSelectedPrograms[1]?.subject2 || newSelectedPrograms[2]?.subject1 || basePref.tertiarySubject,
    targetQuota: newSelectedPrograms.length,
    updatedAt: new Date().toISOString().split('T')[0],
    notes: `${basePref.notes ? basePref.notes.replace(/\s*\[Tersinkron.*$/i, '') + ' ' : ''}[Tersinkron Berimbang TA 2027: ${newSelectedPrograms.length} Diklat proporsional JF ${rec.grade}]`.trim()
  };

  saveLecturerPreference(updatedPref);
  return updatedPref;
}

export function syncAllOverloadedPreferencesWithAssignments(
  assignments: AssignmentRecord[],
  customPrefs?: Record<number, LecturerPreference>
): number {
  const prefs = { ...(customPrefs || getStoredLecturerPreferences()) };
  let updatedCount = 0;

  LECTURERS_DATA.forEach(lec => {
    const rec = getLecturerSyncAndOverloadRecommendation(lec.id, assignments, prefs);
    if (rec && (rec.isOverloadPrograms || rec.isOverloadSubjects || rec.isUnderChosen)) {
      const updated = applyRecommendedChoicesToLecturerPreference(lec.id, assignments, prefs);
      if (updated) {
        prefs[lec.id] = updated;
        updatedCount++;
      }
    }
  });

  return updatedCount;
}

// ================= KAKURSUS (WI AHLI MADYA) & WAKAKURSUS (WI AHLI MUDA) RECOMMENDATION ENGINE =================

export interface ProgramLeadershipCandidate {
  lecturerId: number;
  name: string;
  rankTitle: string;
  grade: Lecturer['grade'];
  category: Lecturer['category'];
  department: string;
  location: Lecturer['location'];
  isTeachingInProgram: boolean;
  assignedSubjectInProgram?: string;
  sameCampus: boolean;
  hasDateOverlapWithOtherLead: boolean;
  leadershipCount: number;
  score: number;
  reason: string;
  meetsGradeRequirement?: boolean;
  gradeRequirementNote?: string;
}

export const KAKURSUS_ALLOWED_GRADES: ReadonlyArray<Lecturer['grade']> = ['Muda', 'Madya', 'Utama'];
export const WAKAKURSUS_ALLOWED_GRADES: ReadonlyArray<Lecturer['grade']> = ['Pertama', 'Muda', 'Madya', 'Utama'];

export const KAKURSUS_REQUIREMENT_LABEL = 'WI Ahli Muda, Madya, atau Utama';
export const KAKURSUS_REQUIREMENT_SHORT = 'Muda/Madya/Utama';
export const WAKAKURSUS_REQUIREMENT_LABEL = 'WI Ahli Pertama, Muda, Madya, atau Utama';
export const WAKAKURSUS_REQUIREMENT_SHORT = 'Pertama/Muda/Madya/Utama';

export function isEligibleForKakursus(grade: Lecturer['grade']): boolean {
  return grade === 'Muda' || grade === 'Madya' || grade === 'Utama' || grade === 'Madya/Muda';
}

export function isEligibleForWakakursus(grade: Lecturer['grade']): boolean {
  return (
    grade === 'Pertama' ||
    grade === 'Muda' ||
    grade === 'Madya' ||
    grade === 'Utama' ||
    grade === 'Madya/Muda'
  );
}

export interface ProgramLeadershipOverride {
  programId: number;
  kakursusLecturerId?: number;
  wakakursusLecturerId?: number;
  updatedAt: string;
  note?: string;
}

export const STORAGE_KEY_LEADERSHIP_OVERRIDES = 'sim_diklat_leadership_overrides_v1';

export function getStoredLeadershipOverrides(): Record<number, ProgramLeadershipOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LEADERSHIP_OVERRIDES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<number, ProgramLeadershipOverride>;
  } catch (e) {
    console.error('Failed to read leadership overrides from storage', e);
    return {};
  }
}

function persistLeadershipOverrides(map: Record<number, ProgramLeadershipOverride>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_LEADERSHIP_OVERRIDES, JSON.stringify(map));
  } catch (e) {
    console.error('Failed to write leadership overrides to storage', e);
  }
}

export function saveLeadershipOverride(
  programId: number,
  patch: { kakursusLecturerId?: number; wakakursusLecturerId?: number; note?: string }
): Record<number, ProgramLeadershipOverride> {
  const current = { ...getStoredLeadershipOverrides() };
  const existing = current[programId];
  const next: ProgramLeadershipOverride = {
    programId,
    kakursusLecturerId:
      patch.kakursusLecturerId !== undefined ? patch.kakursusLecturerId : existing?.kakursusLecturerId,
    wakakursusLecturerId:
      patch.wakakursusLecturerId !== undefined ? patch.wakakursusLecturerId : existing?.wakakursusLecturerId,
    note: patch.note !== undefined ? patch.note : existing?.note,
    updatedAt: new Date().toISOString()
  };
  if (next.kakursusLecturerId === undefined && next.wakakursusLecturerId === undefined) {
    delete current[programId];
  } else {
    current[programId] = next;
  }
  persistLeadershipOverrides(current);
  return current;
}

export function clearLeadershipOverride(
  programId: number,
  role: 'kakursus' | 'wakakursus' | 'both' = 'both'
): Record<number, ProgramLeadershipOverride> {
  const current = { ...getStoredLeadershipOverrides() };
  const existing = current[programId];
  if (!existing) return current;
  if (role === 'both') {
    delete current[programId];
  } else {
    const next: ProgramLeadershipOverride = { ...existing, updatedAt: new Date().toISOString() };
    if (role === 'kakursus') delete next.kakursusLecturerId;
    if (role === 'wakakursus') delete next.wakakursusLecturerId;
    if (next.kakursusLecturerId === undefined && next.wakakursusLecturerId === undefined) {
      delete current[programId];
    } else {
      current[programId] = next;
    }
  }
  persistLeadershipOverrides(current);
  return current;
}

export function resetAllLeadershipOverrides(): Record<number, ProgramLeadershipOverride> {
  persistLeadershipOverrides({});
  return {};
}

export interface ProgramLeadershipRecommendation {
  programId: number;
  programCode: string;
  programName: string;
  kakursus: ProgramLeadershipCandidate; // Ketentuan: WI Ahli Muda, Madya, atau Utama
  wakakursus: ProgramLeadershipCandidate; // Ketentuan: WI Ahli Pertama, Muda, Madya, atau Utama
  kakursusBackup?: ProgramLeadershipCandidate;
  wakakursusBackup?: ProgramLeadershipCandidate;
  isKakursusManual?: boolean;
  isWakakursusManual?: boolean;
  autoKakursus?: ProgramLeadershipCandidate;
  autoWakakursus?: ProgramLeadershipCandidate;
  overrideNote?: string;
}

function getProgramCampusLocation(prog: TrainingProgram): 'Wilayah Salemba' | 'Wilayah Pondok Labu' {
  return prog.location.toLowerCase().includes('pondok labu') ? 'Wilayah Pondok Labu' : 'Wilayah Salemba';
}

export function getAllProgramLeadershipRecommendations(
  assignmentsInput?: AssignmentRecord[],
  preferencesMap?: Record<number, LecturerPreference>,
  overridesMap?: Record<number, ProgramLeadershipOverride>
): Map<number, ProgramLeadershipRecommendation> {
  const assignments = assignmentsInput || getStoredAssignments();
  const prefs = preferencesMap || getStoredLecturerPreferences();
  const overrides = overridesMap !== undefined ? overridesMap : getStoredLeadershipOverrides();

  const kakursusEligibleLecturers = LECTURERS_DATA.filter(l => isEligibleForKakursus(l.grade));
  const wakakursusEligibleLecturers = LECTURERS_DATA.filter(l => isEligibleForWakakursus(l.grade));

  const programMap = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach(p => programMap.set(p.id, p));

  const sortedPrograms = [...TRAINING_PROGRAMS].sort((a, b) => {
    // Prioritize programs that already have exactly 1 eligible Kakursus teaching, then chronologically
    const aEligibleTeaching = assignments.filter(
      x =>
        x.programId === a.id &&
        !x.isExternal &&
        x.role !== 'Cadangan' &&
        kakursusEligibleLecturers.some(m => m.id === x.lecturerId)
    ).length;
    const bEligibleTeaching = assignments.filter(
      x =>
        x.programId === b.id &&
        !x.isExternal &&
        x.role !== 'Cadangan' &&
        kakursusEligibleLecturers.some(m => m.id === x.lecturerId)
    ).length;
    if ((aEligibleTeaching === 1 ? 0 : 1) !== (bEligibleTeaching === 1 ? 0 : 1)) {
      return (aEligibleTeaching === 1 ? 0 : 1) - (bEligibleTeaching === 1 ? 0 : 1);
    }
    return a.startDate.localeCompare(b.startDate) || a.id - b.id;
  });

  // Track assigned Kakursus (Muda/Madya/Utama) and Wakakursus (Pertama/Muda/Madya/Utama) programs
  const kakursusAssignedProgs = new Map<number, TrainingProgram[]>();
  kakursusEligibleLecturers.forEach(l => kakursusAssignedProgs.set(l.id, []));

  const wakakursusAssignedProgs = new Map<number, TrainingProgram[]>();
  wakakursusEligibleLecturers.forEach(l => wakakursusAssignedProgs.set(l.id, []));

  const kakursusByProg = new Map<number, { primary: ProgramLeadershipCandidate; backup?: ProgramLeadershipCandidate }>();

  // Step 1: Select Kakursus (WI Ahli Muda, Madya, atau Utama) for all 43 programs
  for (const prog of sortedPrograms) {
    const targetCampus = getProgramCampusLocation(prog);
    const progAsgs = assignments.filter(a => a.programId === prog.id && !a.isExternal && a.role !== 'Cadangan');
    const coreSubjSample = prog.curriculum.core[0] || prog.name;

    const scoredCandidates: ProgramLeadershipCandidate[] = kakursusEligibleLecturers.map(lec => {
      const pref = prefs[lec.id];
      const teachingAsg = progAsgs.find(a => a.lecturerId === lec.id);
      const isTeaching = Boolean(teachingAsg);
      const existingLeadProgs = kakursusAssignedProgs.get(lec.id) || [];
      const leadCount = existingLeadProgs.length;
      const overlaps = existingLeadProgs.filter(ep => checkProgramDateOverlap(ep, prog));
      const hasOverlap = overlaps.length > 0;
      const sameCampus = lec.location === targetCampus;
      const chosenInForm = pref?.selectedPrograms?.some(sp => sp.programId === prog.id) || false;
      const certAlign = evaluateCertificationAndCompetencyAlignment(
        teachingAsg?.subject || coreSubjSample,
        prog,
        lec,
        pref
      );

      let score = Math.round(certAlign.score * 1.4);
      if (isTeaching) score += 2600;
      if (chosenInForm) score += 450;
      if (sameCampus) score += 380;

      // Mild seniority preference: Utama > Madya > Muda, while still allowing Muda who actively teach/match
      if (lec.grade === 'Utama') score += 350;
      else if (lec.grade === 'Madya' || lec.grade === 'Madya/Muda') score += 220;

      // Balance Kakursus load evenly across eligible WIs (49 WI for 43 programs -> ideally max 1 each)
      if (leadCount === 0) score += 1800;
      else if (leadCount === 1) score -= 900;
      else score -= 3500 + leadCount * 1000;

      // Strongly avoid date conflicts between two Kakursus appointments
      if (hasOverlap) score -= 2400 * overlaps.length;

      // Prefer experienced Kepemimpinan/Manajemen WIs on strategic leadership programs
      if (prog.category === 'Kepemimpinan' && lec.subjects.some(s => /kepemimpinan|pka|pkp|strategi|bela negara/i.test(s))) {
        score += 220;
      }

      const reasonParts: string[] = [`WI Ahli ${lec.grade}`];
      if (isTeaching) reasonParts.push(`Pengampu Aktif (${teachingAsg!.subject.split(' - ')[0]})`);
      else if (chosenInForm) reasonParts.push('Memilih Diklat di Form WI');
      if (certAlign.matchedWorkHistory.length > 0) reasonParts.push(`Riwayat ${certAlign.matchedWorkHistory[0]}`);
      if (certAlign.matchedCertifications.length > 0) reasonParts.push(`Sertifikasi ${certAlign.matchedCertifications[0]}`);
      else if (certAlign.matchedCompetencies.length > 0) reasonParts.push(`Keahlian ${certAlign.matchedCompetencies[0]}`);
      if (sameCampus) reasonParts.push(targetCampus === 'Wilayah Salemba' ? 'Kampus Salemba' : 'Kampus Pondok Labu');
      if (!hasOverlap) reasonParts.push('Bebas Benturan Kakursus');

      return {
        lecturerId: lec.id,
        name: lec.name,
        rankTitle: lec.rankTitle,
        grade: lec.grade,
        category: lec.category,
        department: lec.department,
        location: lec.location,
        isTeachingInProgram: isTeaching,
        assignedSubjectInProgram: teachingAsg?.subject,
        sameCampus,
        hasDateOverlapWithOtherLead: hasOverlap,
        leadershipCount: leadCount + 1,
        score,
        reason: reasonParts.join(' · '),
        meetsGradeRequirement: true
      };
    }).sort((a, b) => b.score - a.score || a.lecturerId - b.lecturerId);

    const primary = scoredCandidates[0];
    const backup = scoredCandidates[1];
    if (primary) {
      kakursusAssignedProgs.get(primary.lecturerId)?.push(prog);
      kakursusByProg.set(prog.id, { primary, backup });
    }
  }

  // Step 2: Select Wakakursus (WI Ahli Pertama, Muda, Madya, atau Utama) chronologically across all 43 programs
  const chronoPrograms = [...TRAINING_PROGRAMS].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id - b.id);
  const resultMap = new Map<number, ProgramLeadershipRecommendation>();

  for (const prog of chronoPrograms) {
    const kakursusEntry = kakursusByProg.get(prog.id)!;
    const targetCampus = getProgramCampusLocation(prog);
    const progAsgs = assignments.filter(a => a.programId === prog.id && !a.isExternal && a.role !== 'Cadangan');
    const coreSubjSample = prog.curriculum.core[0] || prog.name;

    const scoredWaka: ProgramLeadershipCandidate[] = wakakursusEligibleLecturers
      .filter(lec => lec.id !== kakursusEntry?.primary?.lecturerId)
      .map(lec => {
        const pref = prefs[lec.id];
        const teachingAsg = progAsgs.find(a => a.lecturerId === lec.id);
        const isTeaching = Boolean(teachingAsg);
        const existingWakaProgs = wakakursusAssignedProgs.get(lec.id) || [];
        const existingKakursusProgs = kakursusAssignedProgs.get(lec.id) || [];
        const wakaLeadCount = existingWakaProgs.length;
        const kakursusCount = existingKakursusProgs.length;
        const allOtherLeadProgs = [...existingWakaProgs, ...existingKakursusProgs];
        const overlaps = allOtherLeadProgs.filter(ep => checkProgramDateOverlap(ep, prog));
        const hasOverlap = overlaps.length > 0;
        const sameCampus = lec.location === targetCampus;
        const chosenInForm = pref?.selectedPrograms?.some(sp => sp.programId === prog.id) || false;
        const certAlign = evaluateCertificationAndCompetencyAlignment(
          teachingAsg?.subject || coreSubjSample,
          prog,
          lec,
          pref
        );

        let score = Math.round(certAlign.score * 1.4);
        if (isTeaching) score += 2200;
        if (chosenInForm) score += 400;
        if (sameCampus) score += 350;

        // Complementary TNI - Sipil synergy between Kakursus & Wakakursus
        if (kakursusEntry?.primary && lec.category !== kakursusEntry.primary.category) {
          score += 550;
        }

        // Balance Wakakursus evenly across eligible WIs (65 WI for 43 programs)
        if (wakaLeadCount === 0) score += 1500;
        else if (wakaLeadCount === 1) score -= 1200;
        else score -= 3000 + wakaLeadCount * 1000;

        // Prefer WIs not already carrying Kakursus duties
        score -= kakursusCount * 650;

        // Strongly penalize date overlap against both Kakursus and Wakakursus schedules
        if (hasOverlap) score -= overlaps.length * 1800;

        const reasonParts: string[] = [`WI Ahli ${lec.grade}`];
        if (isTeaching) reasonParts.push(`Pengampu Aktif (${teachingAsg!.subject.split(' - ')[0]})`);
        else if (chosenInForm) reasonParts.push('Memilih Diklat di Form WI');
        if (kakursusEntry?.primary && lec.category !== kakursusEntry.primary.category) {
          reasonParts.push(`Sinergi ${kakursusEntry.primary.category === 'Militer' ? 'TNI–PNS' : 'PNS–TNI'} dgn Kakursus`);
        }
        if (certAlign.matchedWorkHistory.length > 0) reasonParts.push(`Riwayat ${certAlign.matchedWorkHistory[0]}`);
        if (certAlign.matchedCertifications.length > 0) reasonParts.push(`Sertifikasi ${certAlign.matchedCertifications[0]}`);
        else if (certAlign.matchedCompetencies.length > 0) reasonParts.push(`Keahlian ${certAlign.matchedCompetencies[0]}`);
        if (sameCampus) reasonParts.push(targetCampus === 'Wilayah Salemba' ? 'Kampus Salemba' : 'Kampus Pondok Labu');
        if (!hasOverlap) reasonParts.push('Bebas Benturan Pimpinan Kursus');

        return {
          lecturerId: lec.id,
          name: lec.name,
          rankTitle: lec.rankTitle,
          grade: lec.grade,
          category: lec.category,
          department: lec.department,
          location: lec.location,
          isTeachingInProgram: isTeaching,
          assignedSubjectInProgram: teachingAsg?.subject,
          sameCampus,
          hasDateOverlapWithOtherLead: hasOverlap,
          leadershipCount: wakaLeadCount + kakursusCount + 1,
          score,
          reason: reasonParts.join(' · '),
          meetsGradeRequirement: true
        };
      })
      .sort((a, b) => b.score - a.score || a.lecturerId - b.lecturerId);

    const wakaPrimary = scoredWaka[0];
    const wakaBackup = scoredWaka[1];
    if (wakaPrimary) {
      wakakursusAssignedProgs.get(wakaPrimary.lecturerId)?.push(prog);
    }

    resultMap.set(prog.id, {
      programId: prog.id,
      programCode: prog.code,
      programName: prog.name,
      kakursus: kakursusEntry.primary,
      wakakursus: wakaPrimary,
      kakursusBackup: kakursusEntry.backup,
      wakakursusBackup: wakaBackup,
      isKakursusManual: false,
      isWakakursusManual: false,
      autoKakursus: kakursusEntry.primary,
      autoWakakursus: wakaPrimary
    });
  }

  // Step 3: Apply manual Kakursus / Wakakursus overrides if present
  const lecturerById = new Map<number, Lecturer>();
  LECTURERS_DATA.forEach(l => lecturerById.set(l.id, l));

  const buildManualCandidate = (
    lec: Lecturer,
    prog: TrainingProgram,
    role: 'kakursus' | 'wakakursus',
    otherRoleProgs: TrainingProgram[],
    autoScore: number,
    duplicatesOtherRoleInSameProg: boolean
  ): ProgramLeadershipCandidate => {
    const targetCampus = getProgramCampusLocation(prog);
    const teachingAsg = assignments.find(
      a => a.programId === prog.id && !a.isExternal && a.role !== 'Cadangan' && a.lecturerId === lec.id
    );
    const sameCampus = lec.location === targetCampus;
    const hasOverlap = otherRoleProgs.some(ep => ep.id !== prog.id && checkProgramDateOverlap(ep, prog));
    const meetsGradeRequirement =
      role === 'kakursus' ? isEligibleForKakursus(lec.grade) : isEligibleForWakakursus(lec.grade);
    const requiredLabel = role === 'kakursus' ? KAKURSUS_REQUIREMENT_LABEL : WAKAKURSUS_REQUIREMENT_LABEL;
    const gradeRequirementNote = meetsGradeRequirement
      ? undefined
      : `Tidak memenuhi syarat jenjang (wajib: ${requiredLabel})`;

    const parts: string[] = ['Ditetapkan Manual', `WI Ahli ${lec.grade}`];
    if (gradeRequirementNote) {
      parts.push(gradeRequirementNote);
    }
    if (duplicatesOtherRoleInSameProg) {
      parts.push('Peringatan: WI sama dengan peran pimpinan lain pada diklat ini');
    }
    if (teachingAsg) parts.push(`Pengampu Aktif (${teachingAsg.subject.split(' - ')[0]})`);
    if (sameCampus) parts.push(targetCampus === 'Wilayah Salemba' ? 'Kampus Salemba' : 'Kampus Pondok Labu');
    if (hasOverlap) parts.push('Tumpang Tindih Jadwal Pimpinan Kursus Lain');

    return {
      lecturerId: lec.id,
      name: lec.name,
      rankTitle: lec.rankTitle,
      grade: lec.grade,
      category: lec.category,
      department: lec.department,
      location: lec.location,
      isTeachingInProgram: Boolean(teachingAsg),
      assignedSubjectInProgram: teachingAsg?.subject,
      sameCampus,
      hasDateOverlapWithOtherLead: hasOverlap,
      leadershipCount: otherRoleProgs.length + 1,
      score: autoScore,
      reason: parts.join(' · '),
      meetsGradeRequirement,
      gradeRequirementNote
    };
  };

  if (overrides && Object.keys(overrides).length > 0) {
    // First determine effective lecturer IDs per role so overlap/count reflect final state
    const effectiveAllLeadProgs = new Map<number, TrainingProgram[]>();
    const addLeadProg = (lecId: number, prog: TrainingProgram) => {
      const existing = effectiveAllLeadProgs.get(lecId) || [];
      if (!existing.some(p => p.id === prog.id)) {
        effectiveAllLeadProgs.set(lecId, [...existing, prog]);
      }
    };

    resultMap.forEach((rec, progId) => {
      const prog = programMap.get(progId);
      if (!prog) return;
      const ov = overrides[progId];
      const kId = ov?.kakursusLecturerId && lecturerById.has(ov.kakursusLecturerId)
        ? ov.kakursusLecturerId
        : rec.kakursus.lecturerId;
      const wId = ov?.wakakursusLecturerId && lecturerById.has(ov.wakakursusLecturerId)
        ? ov.wakakursusLecturerId
        : rec.wakakursus.lecturerId;
      addLeadProg(kId, prog);
      addLeadProg(wId, prog);
    });

    resultMap.forEach((rec, progId) => {
      const ov = overrides[progId];
      const prog = programMap.get(progId);
      if (!ov || !prog) return;

      const finalKId = ov.kakursusLecturerId && lecturerById.has(ov.kakursusLecturerId)
        ? ov.kakursusLecturerId
        : rec.autoKakursus?.lecturerId ?? rec.kakursus.lecturerId;
      const finalWId = ov.wakakursusLecturerId && lecturerById.has(ov.wakakursusLecturerId)
        ? ov.wakakursusLecturerId
        : rec.autoWakakursus?.lecturerId ?? rec.wakakursus.lecturerId;
      const isDuplicatePair = finalKId === finalWId;

      let nextKakursus = rec.kakursus;
      let isKakursusManual = false;
      if (ov.kakursusLecturerId && ov.kakursusLecturerId !== rec.autoKakursus?.lecturerId) {
        const lec = lecturerById.get(ov.kakursusLecturerId);
        if (lec) {
          const others = (effectiveAllLeadProgs.get(lec.id) || []).filter(p => p.id !== progId);
          nextKakursus = buildManualCandidate(lec, prog, 'kakursus', others, rec.kakursus.score, isDuplicatePair);
          isKakursusManual = true;
        }
      }

      let nextWaka = rec.wakakursus;
      let isWakakursusManual = false;
      if (ov.wakakursusLecturerId && ov.wakakursusLecturerId !== rec.autoWakakursus?.lecturerId) {
        const lec = lecturerById.get(ov.wakakursusLecturerId);
        if (lec) {
          const others = (effectiveAllLeadProgs.get(lec.id) || []).filter(p => p.id !== progId);
          nextWaka = buildManualCandidate(lec, prog, 'wakakursus', others, rec.wakakursus.score, isDuplicatePair);
          isWakakursusManual = true;
        }
      }

      if (isKakursusManual || isWakakursusManual || ov.note) {
        resultMap.set(progId, {
          ...rec,
          kakursus: nextKakursus,
          wakakursus: nextWaka,
          isKakursusManual,
          isWakakursusManual,
          overrideNote: ov.note
        });
      }
    });
  }

  return resultMap;
}

// ================= CATALOG SUBJECT COVERAGE STATUS (TERISI / DIPILIH WI / BELUM TERISI) =================

export type SubjectCoverageStatus = 'ASSIGNED' | 'CHOSEN_NOT_ASSIGNED' | 'UNCOVERED';

export interface SubjectCoverageItem {
  subject: string;
  group: 'Dasar' | 'Inti' | 'Pendukung';
  status: SubjectCoverageStatus;
  statusLabel: string;
  assignedInstructors: { id: number; name: string; isExternal: boolean; institution?: string; assignmentId?: string; role?: AssignmentSpeakerRole }[];
  chosenByLecturers: { id: number; name: string; rankTitle: string; isFormSubmitted?: boolean }[];
  recommendedGrade: 'Pertama' | 'Muda' | 'Madya';
}

export interface ProgramSubjectCoverageSummary {
  programId: number;
  totalSubjects: number;
  assignedCount: number;
  chosenOnlyCount: number;
  chosenTotalCount: number;
  uncoveredCount: number;
  coveragePercent: number;
  assignedPercent: number;
  items: SubjectCoverageItem[];
}

function subjectMatches(a: string, b: string): boolean {
  return areCanonicalSubjectsEqual(a, b);
}

export function getProgramSubjectCoverage(
  prog: TrainingProgram,
  assignmentsInput?: AssignmentRecord[],
  preferencesMap?: Record<number, LecturerPreference>
): ProgramSubjectCoverageSummary {
  const assignments = assignmentsInput || getStoredAssignments();
  const prefs = preferencesMap || getStoredLecturerPreferences();

  const progAsgs = assignments.filter(a => a.programId === prog.id);
  const lecturerMap = new Map<number, Lecturer>();
  LECTURERS_DATA.forEach(l => lecturerMap.set(l.id, l));

  const groupedSubjects: { subject: string; group: 'Dasar' | 'Inti' | 'Pendukung' }[] = [];
  const seen = new Set<string>();

  const pushGroup = (list: string[] | undefined, group: 'Dasar' | 'Inti' | 'Pendukung') => {
    (list || []).forEach(s => {
      const key = s.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      groupedSubjects.push({ subject: s, group });
    });
  };

  pushGroup(prog.curriculum.basic, 'Dasar');
  pushGroup(prog.curriculum.core, 'Inti');
  pushGroup(prog.curriculum.supporting, 'Pendukung');

  let assignedCount = 0;
  let chosenOnlyCount = 0;
  let chosenTotalCount = 0;
  let uncoveredCount = 0;

  const items: SubjectCoverageItem[] = groupedSubjects.map(({ subject, group }) => {
    const matchedAsgs = progAsgs
      .filter(a => subjectMatches(a.subject, subject))
      .sort((a, b) => getSpeakerRoleRank(a.role) - getSpeakerRoleRank(b.role));
    const assignedInstructors = matchedAsgs.map(a => ({
      id: a.lecturerId,
      name: a.lecturerName,
      isExternal: Boolean(a.isExternal || a.lecturerId >= 900),
      institution: a.externalInstitution,
      assignmentId: a.id,
      role: (a.role || 'Utama') as AssignmentSpeakerRole
    }));

    const chosenByLecturers: { id: number; name: string; rankTitle: string; isFormSubmitted?: boolean }[] = [];
    Object.values(prefs).forEach(pref => {
      if (!pref?.selectedPrograms) return;
      const sp = pref.selectedPrograms.find(item => item.programId === prog.id);
      if (!sp) return;
      const list = sp.allSelectedSubjects && sp.allSelectedSubjects.length > 0
        ? sp.allSelectedSubjects
        : [sp.subject1, sp.subject2].filter((x): x is string => Boolean(x));
      if (list.some(s => subjectMatches(s, subject))) {
        const lec = lecturerMap.get(pref.lecturerId);
        if (lec) {
          chosenByLecturers.push({
            id: lec.id,
            name: lec.name,
            rankTitle: lec.rankTitle,
            isFormSubmitted: pref.isFormSubmitted
          });
        }
      }
    });

    if (chosenByLecturers.length > 0) chosenTotalCount++;

    let status: SubjectCoverageStatus = 'UNCOVERED';
    let statusLabel = 'Belum Terisi & Belum Dipilih WI';

    if (assignedInstructors.length > 0) {
      status = 'ASSIGNED';
      statusLabel = 'Sudah Terisi (Ada Pengampu)';
      assignedCount++;
    } else if (chosenByLecturers.length > 0) {
      status = 'CHOSEN_NOT_ASSIGNED';
      statusLabel = 'Sudah Dipilih WI (Belum Terjadwal)';
      chosenOnlyCount++;
    } else {
      status = 'UNCOVERED';
      statusLabel = 'Belum Terisi & Belum Dipilih WI';
      uncoveredCount++;
    }

    const cls = classifySubjectForWiGrade(subject, prog);

    return {
      subject,
      group,
      status,
      statusLabel,
      assignedInstructors,
      chosenByLecturers,
      recommendedGrade: cls.recommendedGrade
    };
  });

  const totalSubjects = items.length;
  const coveredCount = assignedCount + chosenOnlyCount;
  const coveragePercent = totalSubjects > 0 ? Math.round((coveredCount / totalSubjects) * 100) : 100;
  const assignedPercent = totalSubjects > 0 ? Math.round((assignedCount / totalSubjects) * 100) : 100;

  return {
    programId: prog.id,
    totalSubjects,
    assignedCount,
    chosenOnlyCount,
    chosenTotalCount,
    uncoveredCount,
    coveragePercent,
    assignedPercent,
    items
  };
}

export function getAllProgramSubjectCoverages(
  assignmentsInput?: AssignmentRecord[],
  preferencesMap?: Record<number, LecturerPreference>
): Map<number, ProgramSubjectCoverageSummary> {
  const assignments = assignmentsInput || getStoredAssignments();
  const prefs = preferencesMap || getStoredLecturerPreferences();
  const map = new Map<number, ProgramSubjectCoverageSummary>();
  TRAINING_PROGRAMS.forEach(p => {
    map.set(p.id, getProgramSubjectCoverage(p, assignments, prefs));
  });
  return map;
}


