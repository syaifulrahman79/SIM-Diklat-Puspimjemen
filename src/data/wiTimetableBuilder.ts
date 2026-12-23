import { TRAINING_PROGRAMS, type TrainingProgram } from './programsData.ts';
import {
  LECTURERS_DATA,
  type Lecturer,
  type LecturerPreference,
  type WiGradeStandard,
  getWiGradeStandard,
  evaluateSubjectSuitabilityForGrade,
} from './lecturersData.ts';
import {
  type AssignmentRecord,
  type AssignmentSpeakerRole,
  type ProgramLeadershipOverride,
  getAssignmentEffectiveJp,
  getAllProgramLeadershipRecommendations,
  checkProgramDateOverlap,
  checkDateOverlap,
} from './assignmentStore.ts';
import {
  type WiGradeKey,
  type CrossGradeDirection,
  type AkJpRateTable,
  type WiAkAdjustment,
  type WrittenCrossGradeOrder,
  evaluateCrossGradeCompliance,
  computeWiAnnualAkSummary,
  getStoredAkJpRates,
  getStoredWiAkAdjustments,
  getStoredWrittenOrders,
  escapeCsvCell,
  formatAkValue,
} from './permenPanrb42Data.ts';

export interface TimetableWindow {
  label: string;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // ISO YYYY-MM-DD
  displayDate: string;
  durationDays: number;
  startPercent2027: number;
  widthPercent2027: number;
  activeMonths: number[];
}

export interface TimetableComplianceInfo {
  wiGrade: WiGradeKey;
  targetGrade: WiGradeKey;
  direction: CrossGradeDirection;
  statusLabel: string;
  isAllowed: boolean;
  requiresWrittenOrder: boolean;
  hasWrittenOrder: boolean;
  letterNumber?: string;
  signedDate?: string;
  akMultiplierPercent: number;
  estimatedAk: number;
  pasalRef: string;
}

export interface TimetableSessionItem {
  id: string;
  assignmentId: string;
  assignment: AssignmentRecord;
  program: TrainingProgram;
  subject: string;
  role: AssignmentSpeakerRole;
  room: string;
  jp: number;
  curriculumJp: number;
  subMateriList: string[];
  windows: TimetableWindow[];
  primaryStartDate: string;
  primaryEndDate: string;
  activeMonths: number[];
  quarterIds: number[];
  gapDaysFromPrev: number | null;
  overlapsWithIds: string[];
  overlapsWithNames: string[];
  compliance: TimetableComplianceInfo;
  fitPercent: number | null;
  fitBreakdown: {
    workHistory: number;
    certification: number;
    competency: number;
    gradeRanah: number;
  } | null;
  matchedWorkHistory: string[];
  matchedCertifications: string[];
  matchedCompetencies: string[];
  preferenceRank: string;
  scheduleExplanation: string;
  roleExplanation: string;
  fitExplanation: string;
  complianceExplanation: string;
}

export interface TimetableLeadershipItem {
  program: TrainingProgram;
  role: 'Kakursus' | 'Wakakursus';
  isManual: boolean;
  reason: string;
  windows: TimetableWindow[];
  primaryStartDate: string;
  primaryEndDate: string;
  activeMonths: number[];
  overlapsWithTeaching: boolean;
  overlapProgramNames: string[];
  explanation: string;
}

export interface TimetableMonthCell {
  month: number; // 1..12
  name: string;
  shortName: string;
  quarter: number;
  teachingSessions: number;
  backupSessions: number;
  leadershipCount: number;
  estimatedJp: number;
  hasOverlap: boolean;
  programCodes: string[];
  programNames: string[];
}

export interface TimetableQuarterSummary {
  quarter: number;
  label: string;
  rangeLabel: string;
  activeSessions: number;
  backupSessions: number;
  leadershipCount: number;
  jp: number;
}

export interface WiTimetableProfile {
  lecturer: Lecturer;
  gradeStandard: WiGradeStandard;
  wiGradeKey: WiGradeKey;
  sessions: TimetableSessionItem[];
  leadershipDuties: TimetableLeadershipItem[];
  activeSessionsCount: number;
  backupSessionsCount: number;
  totalJp: number;
  teachingAk: number;
  nonTeachingAk: number;
  totalAk: number;
  targetAk: number;
  isMaintenanceMode: boolean;
  akProgressPercent: number;
  akStatusLabel: string;
  monthlyCells: TimetableMonthCell[];
  quarterSummaries: TimetableQuarterSummary[];
  busyMonthsCount: number;
  busiestMonth: TimetableMonthCell | null;
  freeMonths: TimetableMonthCell[];
  overlapPairCount: number;
  crossGradeCount: number;
  outOfLimitCount: number;
  missingWrittenOrderCount: number;
  loadStatus: 'RINGAN' | 'SEIMBANG' | 'PADAT';
  loadStatusLabel: string;
  overviewNarrative: string;
  recommendations: string[];
}

export const MONTHS_2027_META = [
  { month: 1, name: 'Januari', shortName: 'Jan', quarter: 1 },
  { month: 2, name: 'Februari', shortName: 'Feb', quarter: 1 },
  { month: 3, name: 'Maret', shortName: 'Mar', quarter: 1 },
  { month: 4, name: 'April', shortName: 'Apr', quarter: 2 },
  { month: 5, name: 'Mei', shortName: 'Mei', quarter: 2 },
  { month: 6, name: 'Juni', shortName: 'Jun', quarter: 2 },
  { month: 7, name: 'Juli', shortName: 'Jul', quarter: 3 },
  { month: 8, name: 'Agustus', shortName: 'Agu', quarter: 3 },
  { month: 9, name: 'September', shortName: 'Sep', quarter: 3 },
  { month: 10, name: 'Oktober', shortName: 'Okt', quarter: 4 },
  { month: 11, name: 'November', shortName: 'Nov', quarter: 4 },
  { month: 12, name: 'Desember', shortName: 'Des', quarter: 4 },
] as const;

const YEAR_2027_START_MS = Date.UTC(2027, 0, 1);
const YEAR_2027_END_MS = Date.UTC(2027, 11, 31);
const YEAR_2027_DAYS = 365;
const MS_PER_DAY = 86_400_000;

function parseIsoUtcMs(iso: string): number {
  const parts = iso.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return YEAR_2027_START_MS;
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

function getDiffDaysInclusive(startIso: string, endIso: string): number {
  const s = parseIsoUtcMs(startIso);
  const e = parseIsoUtcMs(endIso);
  if (e < s) return 1;
  return Math.round((e - s) / MS_PER_DAY) + 1;
}

function getActiveMonthsForRange(startIso: string, endIso: string): number[] {
  const startParts = startIso.split('-').map((n) => parseInt(n, 10));
  const endParts = endIso.split('-').map((n) => parseInt(n, 10));
  if (startParts.length < 2 || endParts.length < 2) return [1];
  const sm = startParts[0] < 2027 ? 1 : startParts[0] > 2027 ? 12 : Math.max(1, Math.min(12, startParts[1]));
  const em = endParts[0] < 2027 ? 1 : endParts[0] > 2027 ? 12 : Math.max(1, Math.min(12, endParts[1]));
  const months: number[] = [];
  for (let m = sm; m <= em; m += 1) {
    months.push(m);
  }
  return months.length > 0 ? months : [sm];
}

function toYearPercent(iso: string, isEnd = false): number {
  const raw = parseIsoUtcMs(iso) + (isEnd ? MS_PER_DAY : 0);
  const clamped = Math.max(YEAR_2027_START_MS, Math.min(YEAR_2027_END_MS + MS_PER_DAY, raw));
  return Math.round(((clamped - YEAR_2027_START_MS) / (YEAR_2027_DAYS * MS_PER_DAY)) * 1000) / 10;
}

export function getProgramScheduleWindows(prog: TrainingProgram): TimetableWindow[] {
  const rawWindows =
    prog.waves && prog.waves.length > 0
      ? prog.waves.map((w) => ({
          label: w.name,
          startDate: w.startDate,
          endDate: w.endDate,
          displayDate: w.displayDate,
        }))
      : [
          {
            label: prog.method,
            startDate: prog.startDate,
            endDate: prog.endDate,
            displayDate: prog.displayDate,
          },
        ];

  return [...rawWindows]
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((w) => {
      const startPercent2027 = toYearPercent(w.startDate, false);
      const endPercent2027 = toYearPercent(w.endDate, true);
      return {
        ...w,
        durationDays: getDiffDaysInclusive(w.startDate, w.endDate),
        startPercent2027,
        widthPercent2027: Math.max(1.2, Math.round((endPercent2027 - startPercent2027) * 10) / 10),
        activeMonths: getActiveMonthsForRange(w.startDate, w.endDate),
      };
    });
}

function getCrossGradeStatusLabel(direction: CrossGradeDirection): string {
  switch (direction) {
    case 'EXACT':
      return 'Sesuai Jenjang';
    case 'STEP_UP_1':
      return 'Lintas Naik 1 Tingkat (80% AK)';
    case 'STEP_DOWN_1':
      return 'Lintas Turun 1 Tingkat (100% AK)';
    case 'STEP_UP_2':
      return 'Di Luar Batas (+2 Tingkat)';
    case 'STEP_DOWN_2':
      return 'Di Luar Batas (-2 Tingkat)';
  }
}

export function formatMonthListId(months: number[]): string {
  if (months.length === 0) return '-';
  const names = months.map((m) => MONTHS_2027_META[m - 1]?.shortName || String(m));
  if (names.length <= 2) return names.join(' & ');
  return `${names.slice(0, -1).join(', ')}, dan ${names[names.length - 1]}`;
}

export function formatDateIdShort(iso: string): string {
  const parts = iso.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const monthName = MONTHS_2027_META[parts[1] - 1]?.shortName || String(parts[1]);
  return `${parts[2]} ${monthName} ${parts[0]}`;
}

export interface BuildTimetableOptions {
  assignments: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  leadershipOverrides?: Record<number, ProgramLeadershipOverride>;
  writtenOrders?: Record<string, WrittenCrossGradeOrder>;
  akRates?: AkJpRateTable;
  wiAkAdjustments?: Record<string, WiAkAdjustment>;
}

function buildSingleWiTimetable(
  lecturer: Lecturer,
  programById: Map<number, TrainingProgram>,
  assignmentsForWi: AssignmentRecord[],
  leadershipEntriesForWi: { program: TrainingProgram; role: 'Kakursus' | 'Wakakursus'; isManual: boolean; reason: string }[],
  writtenOrders: Record<string, WrittenCrossGradeOrder>,
  akRates: AkJpRateTable,
  wiAkAdjustments: Record<string, WiAkAdjustment>,
): WiTimetableProfile {
  const gradeStandard = getWiGradeStandard(lecturer.grade);
  const wiGradeKey: WiGradeKey = gradeStandard.gradeKey;

  // Build initial session objects
  const rawSessions = assignmentsForWi
    .map((asg) => {
      const program = programById.get(asg.programId);
      if (!program) return null;
      const windows = getProgramScheduleWindows(program);
      const primaryStartDate = windows[0]?.startDate ?? program.startDate;
      const primaryEndDate = windows[windows.length - 1]?.endDate ?? program.endDate;
      const activeMonthSet = new Set<number>();
      const quarterSet = new Set<number>();
      windows.forEach((w) => {
        w.activeMonths.forEach((m) => {
          activeMonthSet.add(m);
          quarterSet.add(MONTHS_2027_META[m - 1].quarter);
        });
      });

      const role: AssignmentSpeakerRole = asg.role || 'Utama';
      const jp = getAssignmentEffectiveJp(asg);
      const curriculumJp = asg.curriculumJp ?? jp;
      const suit = evaluateSubjectSuitabilityForGrade(asg.subject, lecturer.grade, program);
      const targetGrade: WiGradeKey = asg.targetGradeKey ?? suit.recommendedGrade;
      const evalCompliance = evaluateCrossGradeCompliance(wiGradeKey, targetGrade, jp, {
        rates: akRates,
        isAsn: true,
      });
      const order = writtenOrders[`asg:${asg.id}`];

      return {
        asg,
        program,
        role,
        room: asg.room || program.location,
        jp,
        curriculumJp,
        subMateriList: asg.subMateriList ?? [],
        windows,
        primaryStartDate,
        primaryEndDate,
        activeMonths: Array.from(activeMonthSet).sort((a, b) => a - b),
        quarterIds: Array.from(quarterSet).sort((a, b) => a - b),
        suit,
        evalCompliance,
        targetGrade,
        order,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort(
      (a, b) =>
        a.primaryStartDate.localeCompare(b.primaryStartDate) ||
        a.program.id - b.program.id ||
        a.asg.subject.localeCompare(b.asg.subject),
    );

  // Pairwise overlap detection among active (non-backup) sessions across different programs
  const overlapMap = new Map<string, { ids: string[]; names: string[] }>();
  let overlapPairCount = 0;
  const seenPairs = new Set<string>();

  for (let i = 0; i < rawSessions.length; i += 1) {
    const a = rawSessions[i];
    if (a.role === 'Cadangan') continue;
    for (let j = i + 1; j < rawSessions.length; j += 1) {
      const b = rawSessions[j];
      if (b.role === 'Cadangan' || a.program.id === b.program.id) continue;
      if (checkProgramDateOverlap(a.program, b.program)) {
        const pairKey = [Math.min(a.program.id, b.program.id), Math.max(a.program.id, b.program.id)].join(':');
        if (!seenPairs.has(pairKey)) {
          seenPairs.add(pairKey);
          overlapPairCount += 1;
        }
        const entryA = overlapMap.get(a.asg.id) ?? { ids: [], names: [] };
        if (!entryA.ids.includes(b.asg.id)) {
          entryA.ids.push(b.asg.id);
          entryA.names.push(b.program.code);
        }
        overlapMap.set(a.asg.id, entryA);

        const entryB = overlapMap.get(b.asg.id) ?? { ids: [], names: [] };
        if (!entryB.ids.includes(a.asg.id)) {
          entryB.ids.push(a.asg.id);
          entryB.names.push(a.program.code);
        }
        overlapMap.set(b.asg.id, entryB);
      }
    }
  }

  // Enrich each session with gap calculation and full Indonesian explanations
  const sessions: TimetableSessionItem[] = [];
  let prevActiveEndMs: number | null = null;
  let prevActiveCode: string | null = null;

  for (const item of rawSessions) {
    const firstStartMs = parseIsoUtcMs(item.windows[0]?.startDate ?? item.primaryStartDate);
    const lastEndMs = parseIsoUtcMs(item.windows[item.windows.length - 1]?.endDate ?? item.primaryEndDate);

    let gapDaysFromPrev: number | null = null;
    if (item.role !== 'Cadangan' && prevActiveEndMs !== null) {
      gapDaysFromPrev = Math.round((firstStartMs - prevActiveEndMs) / MS_PER_DAY) - 1;
    }

    const overlaps = overlapMap.get(item.asg.id) ?? { ids: [], names: [] };
    const compliance: TimetableComplianceInfo = {
      wiGrade: wiGradeKey,
      targetGrade: item.targetGrade,
      direction: item.evalCompliance.direction,
      statusLabel: getCrossGradeStatusLabel(item.evalCompliance.direction),
      isAllowed: item.evalCompliance.isAllowed,
      requiresWrittenOrder: item.evalCompliance.requiresWrittenOrder,
      hasWrittenOrder: Boolean(item.order?.letterNumber),
      letterNumber: item.order?.letterNumber,
      signedDate: item.order?.signedDate,
      akMultiplierPercent: item.evalCompliance.akMultiplierPercent,
      estimatedAk: item.evalCompliance.estimatedAk,
      pasalRef: item.evalCompliance.pasalRef,
    };

    // 1. Schedule explanation
    const waveText =
      item.windows.length > 1
        ? `Dilaksanakan dalam ${item.windows.length} ${item.windows[0].label.toLowerCase().includes('tema') ? 'tema' : 'gelombang'} (${item.windows.map((w) => `${w.label}: ${w.displayDate}`).join('; ')}).`
        : `Periode pelaksanaan ${item.program.displayDate} (${item.program.durationLabel}).`;
    const gapText =
      item.role === 'Cadangan'
        ? 'Slot cadangan bersifat siaga (tidak memicu benturan jadwal wajib).'
        : overlaps.ids.length > 0
          ? `Perhatian: rentang waktu program beririsan dengan ${overlaps.names.join(', ')}; pastikan pembagian hari/jam tatap muka tidak bertabrakan.`
          : gapDaysFromPrev === null
            ? 'Merupakan penugasan mengajar pertama pada kalender TA 2027.'
            : gapDaysFromPrev >= 0
              ? `Terdapat jeda ${gapDaysFromPrev} hari kalender setelah ${prevActiveCode}, cukup untuk persiapan bahan ajar (Hanjar) dan evaluasi.`
              : `Beririsan tanggal secara umum dengan ${prevActiveCode}, namun perlu pengecekan hari pelaksanaan aktual per sesi.`;
    const scheduleExplanation = `${waveText} Metode ${item.program.method} di ${item.room}. ${gapText}`;

    // 2. Role explanation
    const roleExplanation =
      item.role === 'Utama'
        ? `Pengampu utama bertanggung jawab penuh atas penyampaian ${item.jp} JP (RBPMP/RP, bahan tayang, dan evaluasi hasil belajar peserta pada materi ini).`
        : item.role === 'Pendamping'
          ? `Pemateri pendamping mendukung pengampu utama (${item.jp} JP) untuk fasilitasi diskusi, praktik/simulasi, atau co-teaching kelas besar.`
          : `Pemateri cadangan disiagakan menggantikan pengampu utama apabila berhalangan hadir dinas; belum dihitung ke target AK wajib tahunan.`;

    // 3. Competency & Fit explanation
    const fitParts: string[] = [];
    if (typeof item.asg.fitPercent === 'number') {
      fitParts.push(`Skor kesesuaian profil ${item.asg.fitPercent}%`);
      if (item.asg.fitBreakdown) {
        const b = item.asg.fitBreakdown;
        fitParts.push(
          `(Riwayat Tugas ${b.workHistory}, Sertifikasi ${b.certification}, Kompetensi ${b.competency}, Ranah Jenjang ${b.gradeRanah})`,
        );
      }
    }
    const prefText = item.asg.preferenceRank ? `Status pilihan: ${item.asg.preferenceRank}.` : '';
    const matchNotes: string[] = [];
    if (item.asg.matchedCertifications?.length) {
      matchNotes.push(`Sertifikasi relevan: ${item.asg.matchedCertifications.slice(0, 2).join('; ')}`);
    }
    if (item.asg.matchedWorkHistory?.length) {
      matchNotes.push(`Riwayat tugas: ${item.asg.matchedWorkHistory.slice(0, 2).join('; ')}`);
    }
    if (item.asg.matchedCompetencies?.length) {
      matchNotes.push(`Kompetensi: ${item.asg.matchedCompetencies.slice(0, 2).join('; ')}`);
    }
    const fitExplanation = [
      fitParts.join(' '),
      prefText,
      matchNotes.length > 0 ? matchNotes.join('. ') + '.' : item.asg.certificationMatch || 'Dipetakan sesuai rumpun keahlian Widyaiswara.',
    ]
      .filter(Boolean)
      .join(' ');

    // 4. Permen PANRB No. 42/2021 compliance explanation
    let complianceExplanation = '';
    if (item.role === 'Cadangan') {
      complianceExplanation = `Slot cadangan (tidak dihitung ke capaian AK wajib). Jika nantinya ditugaskan menggantikan pengampu utama, berlaku ketentuan ${compliance.statusLabel} (${compliance.pasalRef}).`;
    } else if (compliance.direction === 'EXACT') {
      complianceExplanation = `Materi berada pada ranah Widyaiswara Ahli ${compliance.targetGrade} yang sesuai langsung dengan jenjang jabatan saat ini (${compliance.pasalRef}). Diakui 100% AK (simulasi ${formatAkValue(compliance.estimatedAk)} AK untuk ${item.jp} JP).`;
    } else if (compliance.direction === 'STEP_UP_1') {
      const orderNote = compliance.hasWrittenOrder
        ? `Surat tugas tertulis tercatat: No. ${compliance.letterNumber}${compliance.signedDate ? ` (${formatDateIdShort(compliance.signedDate)})` : ''}.`
        : 'Surat tugas tertulis pimpinan belum dicatat pada menu Audit Permen 42.';
      complianceExplanation = `Penugasan lintas 1 tingkat ke atas (WI Ahli ${compliance.wiGrade} mengampu ranah Ahli ${compliance.targetGrade}). Sesuai ${compliance.pasalRef}, AK diakui 80% (simulasi ${formatAkValue(compliance.estimatedAk)} AK untuk ${item.jp} JP) dengan syarat penugasan tertulis. ${orderNote}`;
    } else if (compliance.direction === 'STEP_DOWN_1') {
      const orderNote = compliance.hasWrittenOrder
        ? `Surat tugas tertulis tercatat: No. ${compliance.letterNumber}${compliance.signedDate ? ` (${formatDateIdShort(compliance.signedDate)})` : ''}.`
        : 'Surat tugas tertulis pimpinan belum dicatat pada menu Audit Permen 42.';
      complianceExplanation = `Penugasan lintas 1 tingkat ke bawah (WI Ahli ${compliance.wiGrade} mengampu ranah Ahli ${compliance.targetGrade}). Sesuai ${compliance.pasalRef}, AK diakui 100% (simulasi ${formatAkValue(compliance.estimatedAk)} AK untuk ${item.jp} JP) dengan syarat penugasan tertulis. ${orderNote}`;
    } else {
      complianceExplanation = `Melebihi batas lintas ±1 tingkat Permen PANRB No. 42/2021 (${compliance.statusLabel}, ${compliance.pasalRef}). Angka Kredit tidak diakui (0%) — disarankan dialihkan kepada WI pada jenjang yang sesuai.`;
    }

    sessions.push({
      id: `session:${item.asg.id}`,
      assignmentId: item.asg.id,
      assignment: item.asg,
      program: item.program,
      subject: item.asg.subject,
      role: item.role,
      room: item.room,
      jp: item.jp,
      curriculumJp: item.curriculumJp,
      subMateriList: item.subMateriList,
      windows: item.windows,
      primaryStartDate: item.primaryStartDate,
      primaryEndDate: item.primaryEndDate,
      activeMonths: item.activeMonths,
      quarterIds: item.quarterIds,
      gapDaysFromPrev,
      overlapsWithIds: overlaps.ids,
      overlapsWithNames: overlaps.names,
      compliance,
      fitPercent: typeof item.asg.fitPercent === 'number' ? item.asg.fitPercent : null,
      fitBreakdown: item.asg.fitBreakdown ?? null,
      matchedWorkHistory: item.asg.matchedWorkHistory ?? [],
      matchedCertifications: item.asg.matchedCertifications ?? [],
      matchedCompetencies: item.asg.matchedCompetencies ?? [],
      preferenceRank: item.asg.preferenceRank || 'Sesuai Rumpun Kompetensi',
      scheduleExplanation,
      roleExplanation,
      fitExplanation,
      complianceExplanation,
    });

    if (item.role !== 'Cadangan') {
      if (prevActiveEndMs === null || lastEndMs > prevActiveEndMs) {
        prevActiveEndMs = lastEndMs;
        prevActiveCode = item.program.code;
      }
    }
  }

  // Leadership duties (Kakursus / Wakakursus)
  const leadershipDuties: TimetableLeadershipItem[] = leadershipEntriesForWi
    .map((entry) => {
      const windows = getProgramScheduleWindows(entry.program);
      const activeMonthSet = new Set<number>();
      windows.forEach((w) => w.activeMonths.forEach((m) => activeMonthSet.add(m)));
      const overlapTeachingProgs = sessions
        .filter((s) => s.role !== 'Cadangan' && s.program.id !== entry.program.id && checkProgramDateOverlap(s.program, entry.program))
        .map((s) => s.program.code);
      const uniqueOverlapCodes = Array.from(new Set(overlapTeachingProgs));
      const sameProgTeaching = sessions.some((s) => s.role !== 'Cadangan' && s.program.id === entry.program.id);

      const explanationParts = [
        `${entry.role} bertugas mengoordinasikan penyelenggaraan, kesiapan jadwal fasilitator, serta evaluasi mutu pembelajaran pada ${entry.program.code}.`,
        entry.isManual ? 'Penetapan dilakukan secara manual oleh penyelenggara.' : `Rekomendasi otomatis: ${entry.reason}.`,
        sameProgTeaching
          ? 'WI juga tercatat mengajar aktif di diklat yang sama sehingga mempermudah pengendalian kelas.'
          : 'WI tidak mengampu materi tatap muka di diklat ini (fokus penuh pada pengendalian kursus).',
      ];
      if (uniqueOverlapCodes.length > 0) {
        explanationParts.push(`Periode kursus beririsan dengan jadwal mengajar pada ${uniqueOverlapCodes.join(', ')}.`);
      }

      return {
        program: entry.program,
        role: entry.role,
        isManual: entry.isManual,
        reason: entry.reason,
        windows,
        primaryStartDate: windows[0]?.startDate ?? entry.program.startDate,
        primaryEndDate: windows[windows.length - 1]?.endDate ?? entry.program.endDate,
        activeMonths: Array.from(activeMonthSet).sort((a, b) => a - b),
        overlapsWithTeaching: uniqueOverlapCodes.length > 0,
        overlapProgramNames: uniqueOverlapCodes,
        explanation: explanationParts.join(' '),
      };
    })
    .sort((a, b) => a.primaryStartDate.localeCompare(b.primaryStartDate) || a.program.id - b.program.id);

  // Active metrics
  const activeSessions = sessions.filter((s) => s.role !== 'Cadangan');
  const backupSessions = sessions.filter((s) => s.role === 'Cadangan');
  const totalJp = activeSessions.reduce((sum, s) => sum + s.jp, 0);
  const jpExact = activeSessions
    .filter((s) => s.compliance.direction === 'EXACT')
    .reduce((sum, s) => sum + s.jp, 0);
  const jpStepUp1 = activeSessions
    .filter((s) => s.compliance.direction === 'STEP_UP_1')
    .reduce((sum, s) => sum + s.jp, 0);
  const jpStepDown1 = activeSessions
    .filter((s) => s.compliance.direction === 'STEP_DOWN_1')
    .reduce((sum, s) => sum + s.jp, 0);
  const jpOutOfLimit = activeSessions
    .filter((s) => s.compliance.direction === 'STEP_UP_2' || s.compliance.direction === 'STEP_DOWN_2')
    .reduce((sum, s) => sum + s.jp, 0);
  const rawTeachingAk = activeSessions.reduce((sum, s) => sum + s.compliance.estimatedAk, 0);
  const adj = wiAkAdjustments[String(lecturer.id)];
  const annualAkSummary = computeWiAnnualAkSummary({
    lecturerId: String(lecturer.id),
    grade: wiGradeKey,
    jpExact,
    jpStepUp1,
    jpStepDown1,
    jpOutOfLimit,
    teachingAk: rawTeachingAk,
    sessionCount: activeSessions.length,
    adjustment: adj,
  });

  const crossGradeCount = activeSessions.filter(
    (s) => s.compliance.direction === 'STEP_UP_1' || s.compliance.direction === 'STEP_DOWN_1',
  ).length;
  const outOfLimitCount = activeSessions.filter(
    (s) => s.compliance.direction === 'STEP_UP_2' || s.compliance.direction === 'STEP_DOWN_2',
  ).length;
  const missingWrittenOrderCount = activeSessions.filter(
    (s) => s.compliance.requiresWrittenOrder && !s.compliance.hasWrittenOrder,
  ).length;

  // Monthly cells (Jan..Des 2027)
  const monthlyCells: TimetableMonthCell[] = MONTHS_2027_META.map((meta) => {
    const matchingActive = activeSessions.filter((s) => s.activeMonths.includes(meta.month));
    const matchingBackup = backupSessions.filter((s) => s.activeMonths.includes(meta.month));
    const matchingLead = leadershipDuties.filter((d) => d.activeMonths.includes(meta.month));

    // Distribute JP proportionally across each session's active months for readable monthly intensity
    const estimatedJp = matchingActive.reduce(
      (sum, s) => sum + s.jp / Math.max(1, s.activeMonths.length),
      0,
    );

    const hasOverlap = matchingActive.some((s) =>
      matchingActive.some((other) => {
        if (other.assignmentId === s.assignmentId || other.program.id === s.program.id) return false;
        const winA = s.windows.filter((w) => w.activeMonths.includes(meta.month));
        const winB = other.windows.filter((w) => w.activeMonths.includes(meta.month));
        return winA.some((wa) => winB.some((wb) => checkDateOverlap(wa.startDate, wa.endDate, wb.startDate, wb.endDate)));
      }),
    );

    const progCodeSet = new Set<string>();
    const progNameSet = new Set<string>();
    matchingActive.forEach((s) => {
      progCodeSet.add(s.program.code);
      progNameSet.add(s.program.name);
    });
    matchingLead.forEach((d) => {
      progCodeSet.add(`${d.program.code} (${d.role === 'Kakursus' ? 'K' : 'W'})`);
      progNameSet.add(`${d.role}: ${d.program.name}`);
    });

    return {
      month: meta.month,
      name: meta.name,
      shortName: meta.shortName,
      quarter: meta.quarter,
      teachingSessions: matchingActive.length,
      backupSessions: matchingBackup.length,
      leadershipCount: matchingLead.length,
      estimatedJp: Math.round(estimatedJp * 10) / 10,
      hasOverlap,
      programCodes: Array.from(progCodeSet),
      programNames: Array.from(progNameSet),
    };
  });

  // Quarter summaries
  const quarterLabels = [
    { q: 1, label: 'TW I', range: 'Jan–Mar' },
    { q: 2, label: 'TW II', range: 'Apr–Jun' },
    { q: 3, label: 'TW III', range: 'Jul–Sep' },
    { q: 4, label: 'TW IV', range: 'Okt–Des' },
  ];
  const quarterSummaries: TimetableQuarterSummary[] = quarterLabels.map(({ q, label, range }) => {
    const qActive = activeSessions.filter((s) => s.quarterIds.includes(q));
    const qBackup = backupSessions.filter((s) => s.quarterIds.includes(q));
    const qLead = leadershipDuties.filter((d) =>
      d.activeMonths.some((m) => MONTHS_2027_META[m - 1].quarter === q),
    );
    const qJp = monthlyCells
      .filter((c) => c.quarter === q)
      .reduce((sum, c) => sum + c.estimatedJp, 0);
    return {
      quarter: q,
      label,
      rangeLabel: range,
      activeSessions: qActive.length,
      backupSessions: qBackup.length,
      leadershipCount: qLead.length,
      jp: Math.round(qJp * 10) / 10,
    };
  });

  const busyMonths = monthlyCells.filter((c) => c.teachingSessions > 0);
  const freeMonths = monthlyCells.filter((c) => c.teachingSessions === 0 && c.leadershipCount === 0);
  const busiestMonth =
    busyMonths.length > 0
      ? [...busyMonths].sort((a, b) => b.teachingSessions - a.teachingSessions || b.estimatedJp - a.estimatedJp)[0]
      : null;

  // Load status
  const loadStatus: WiTimetableProfile['loadStatus'] =
    activeSessions.length >= 4 || totalJp >= 60
      ? 'PADAT'
      : activeSessions.length >= 2
        ? 'SEIMBANG'
        : 'RINGAN';
  const loadStatusLabel =
    loadStatus === 'PADAT' ? 'Padat' : loadStatus === 'SEIMBANG' ? 'Seimbang' : 'Ringan';

  // Narrative explanation (plain Bahasa Indonesia)
  const narrativeSentences: string[] = [];
  if (activeSessions.length === 0) {
    narrativeSentences.push(
      `Sepanjang TA 2027, ${lecturer.name} (${gradeStandard.fullTitle}) belum memiliki penugasan mengajar aktif pada jadwal berjalan.`,
    );
  } else {
    narrativeSentences.push(
      `Sepanjang TA 2027, ${lecturer.name} (${gradeStandard.fullTitle}) dijadwalkan mengampu ${activeSessions.length} materi aktif dengan total beban ${totalJp} JP${backupSessions.length > 0 ? ` serta ${backupSessions.length} slot cadangan` : ''}.`,
    );
  }

  if (busiestMonth) {
    const activeQuarterLabels = quarterSummaries.filter((q) => q.activeSessions > 0).map((q) => q.label);
    narrativeSentences.push(
      `Aktivitas mengajar tersebar di ${activeQuarterLabels.join(', ')} (${busyMonths.length} bulan aktif) dengan puncak kepadatan pada ${busiestMonth.name} (${busiestMonth.teachingSessions} materi, ±${busiestMonth.estimatedJp} JP).`,
    );
  }

  if (freeMonths.length > 0) {
    narrativeSentences.push(
      `Tersedia ${freeMonths.length} bulan kosong (${formatMonthListId(freeMonths.map((m) => m.month))}) yang dapat dimanfaatkan untuk penyusunan modul/RBPMP, pengembangan pelatihan, penjaminan mutu, atau karya tulis ilmiah sesuai Pasal 8 Permen PANRB No. 42/2021.`,
    );
  }

  if (leadershipDuties.length > 0) {
    const roleSummary = leadershipDuties.map((d) => `${d.role} ${d.program.code}`).join(', ');
    narrativeSentences.push(
      `Selain mengajar, yang bersangkutan juga mengemban peran pimpinan kursus pada ${leadershipDuties.length} diklat (${roleSummary}).`,
    );
  }

  if (overlapPairCount === 0) {
    narrativeSentences.push('Status jadwal: tidak ditemukan benturan tanggal antar program mengajar aktif (0 konflik).');
  } else {
    narrativeSentences.push(
      `Status jadwal: terdapat ${overlapPairCount} irisan periode antar program diklat yang perlu dikoordinasikan pembagian harinya.`,
    );
  }

  const akNote = `Dari sisi Permen PANRB No. 42/2021, simulasi capaian AK mengajar sebesar ${formatAkValue(annualAkSummary.teachingAk)} AK${annualAkSummary.nonTeachingAk > 0 ? ` ditambah AK unsur lain ${formatAkValue(annualAkSummary.nonTeachingAk)} AK` : ''} dari target minimal ${formatAkValue(annualAkSummary.targetAk)} AK/tahun${annualAkSummary.isMaintenanceMode ? ' (skema pemeliharaan Pasal 25)' : ' (Pasal 24)'}.`;
  narrativeSentences.push(akNote);

  // Actionable recommendations
  const recommendations: string[] = [];
  if (outOfLimitCount > 0) {
    recommendations.push(
      `Terdapat ${outOfLimitCount} materi di luar batas lintas ±1 tingkat (Pasal 10). Segera tinjau ulang dan alihkan ke Widyaiswara pada jenjang yang sesuai.`,
    );
  }
  if (missingWrittenOrderCount > 0) {
    recommendations.push(
      `Terdapat ${missingWrittenOrderCount} penugasan lintas jenjang ±1 tingkat yang belum memiliki nomor surat tugas tertulis pimpinan. Lengkapi pada menu Audit Permen 42 agar diakui dalam penilaian AK Pasal 11.`,
    );
  }
  if (overlapPairCount > 0) {
    recommendations.push(
      `Koordinasikan pembagian hari/jam tatap muka dengan penyelenggara untuk ${overlapPairCount} irisan tanggal antar program agar tidak terjadi tumpang tindih kehadiran di kelas.`,
    );
  }
  if (annualAkSummary.totalAk < annualAkSummary.targetAk) {
    const gap = Math.max(0, annualAkSummary.targetAk - annualAkSummary.totalAk);
    recommendations.push(
      `Simulasi total AK masih kurang ${formatAkValue(gap)} AK dari target tahunan. Manfaatkan bulan tersedia untuk butir kegiatan non-tatap muka (modul, bahan ajar, RBPMP, soal ujian, coaching, atau penjaminan mutu).`,
    );
  }
  if (activeSessions.length === 0) {
    recommendations.push(
      `Segera tambahkan penugasan mengajar atau slot pendamping pada Direktori WI agar beban tugas terdistribusi merata.`,
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `Timetable sudah seimbang, bebas benturan jadwal, dan memenuhi ketentuan batas lintas jenjang Permen PANRB No. 42/2021.`,
    );
  }

  return {
    lecturer,
    gradeStandard,
    wiGradeKey,
    sessions,
    leadershipDuties,
    activeSessionsCount: activeSessions.length,
    backupSessionsCount: backupSessions.length,
    totalJp,
    teachingAk: annualAkSummary.teachingAk,
    nonTeachingAk: annualAkSummary.nonTeachingAk,
    totalAk: annualAkSummary.totalAk,
    targetAk: annualAkSummary.targetAk,
    isMaintenanceMode: annualAkSummary.isMaintenanceMode,
    akProgressPercent: annualAkSummary.progressPercent,
    akStatusLabel: annualAkSummary.statusLabel,
    monthlyCells,
    quarterSummaries,
    busyMonthsCount: busyMonths.length,
    busiestMonth,
    freeMonths,
    overlapPairCount,
    crossGradeCount,
    outOfLimitCount,
    missingWrittenOrderCount,
    loadStatus,
    loadStatusLabel,
    overviewNarrative: narrativeSentences.join(' '),
    recommendations,
  };
}

export function buildAllWiTimetables(options: BuildTimetableOptions): WiTimetableProfile[] {
  const {
    assignments,
    preferencesMap,
    leadershipOverrides,
    writtenOrders = getStoredWrittenOrders(),
    akRates = getStoredAkJpRates(),
    wiAkAdjustments = getStoredWiAkAdjustments(),
  } = options;

  const programById = new Map<number, TrainingProgram>();
  TRAINING_PROGRAMS.forEach((p) => programById.set(p.id, p));

  const leadershipRecs = getAllProgramLeadershipRecommendations(
    assignments,
    preferencesMap,
    leadershipOverrides,
  );
  const leadershipByWi = new Map<
    number,
    { program: TrainingProgram; role: 'Kakursus' | 'Wakakursus'; isManual: boolean; reason: string }[]
  >();
  leadershipRecs.forEach((rec) => {
    const prog = programById.get(rec.programId);
    if (!prog) return;
    if (rec.kakursus) {
      const list = leadershipByWi.get(rec.kakursus.lecturerId) ?? [];
      list.push({
        program: prog,
        role: 'Kakursus',
        isManual: Boolean(rec.isKakursusManual),
        reason: rec.kakursus.reason,
      });
      leadershipByWi.set(rec.kakursus.lecturerId, list);
    }
    if (rec.wakakursus) {
      const list = leadershipByWi.get(rec.wakakursus.lecturerId) ?? [];
      list.push({
        program: prog,
        role: 'Wakakursus',
        isManual: Boolean(rec.isWakakursusManual),
        reason: rec.wakakursus.reason,
      });
      leadershipByWi.set(rec.wakakursus.lecturerId, list);
    }
  });

  const internalAssignmentsByWi = new Map<number, AssignmentRecord[]>();
  assignments.forEach((asg) => {
    if (asg.isExternal || asg.lecturerId >= 900) return;
    const list = internalAssignmentsByWi.get(asg.lecturerId) ?? [];
    list.push(asg);
    internalAssignmentsByWi.set(asg.lecturerId, list);
  });

  return LECTURERS_DATA.map((lec) =>
    buildSingleWiTimetable(
      lec,
      programById,
      internalAssignmentsByWi.get(lec.id) ?? [],
      leadershipByWi.get(lec.id) ?? [],
      writtenOrders,
      akRates,
      wiAkAdjustments,
    ),
  );
}

export function buildSingleWiTimetableById(
  lecturerId: number,
  options: BuildTimetableOptions,
): WiTimetableProfile | null {
  const lec = LECTURERS_DATA.find((l) => l.id === lecturerId);
  if (!lec) return null;
  return buildAllWiTimetables(options).find((t) => t.lecturer.id === lecturerId) ?? null;
}

export function buildWiTimetableCsv(profile: WiTimetableProfile): string {
  const headers = [
    'Nama Widyaiswara',
    'Kategori',
    'Jenjang WI',
    'Jenis Tugas',
    'Kode Diklat',
    'Nama Diklat',
    'Materi / Peran',
    'Periode Pelaksanaan',
    'Metode',
    'Lokasi / Ruang',
    'JP',
    'Jeda Hari dari Tugas Sebelumnya',
    'Status Benturan',
    'Status Permen PANRB 42/2021',
    'Pengali AK (%)',
    'Simulasi AK',
    'Nomor Surat Tugas',
    'Penjelasan Jadwal',
    'Penjelasan Kesesuaian & Kepatuhan',
  ];

  const rows: string[][] = [];

  profile.sessions.forEach((s) => {
    const periodText =
      s.windows.length > 1
        ? s.windows.map((w) => `${w.label}: ${w.displayDate}`).join(' | ')
        : s.program.displayDate;
    rows.push([
      profile.lecturer.name,
      profile.lecturer.category,
      profile.gradeStandard.fullTitle,
      `Mengajar (${s.role})`,
      s.program.code,
      s.program.name,
      s.subject,
      periodText,
      s.program.method,
      s.room,
      String(s.jp),
      s.gapDaysFromPrev === null ? '-' : String(s.gapDaysFromPrev),
      s.overlapsWithIds.length > 0 ? `Irisan: ${s.overlapsWithNames.join(', ')}` : 'Aman',
      s.compliance.statusLabel,
      String(s.compliance.akMultiplierPercent),
      s.compliance.estimatedAk.toFixed(2),
      s.compliance.letterNumber || '-',
      s.scheduleExplanation,
      `${s.fitExplanation} ${s.complianceExplanation}`.trim(),
    ]);
  });

  profile.leadershipDuties.forEach((d) => {
    const periodText =
      d.windows.length > 1
        ? d.windows.map((w) => `${w.label}: ${w.displayDate}`).join(' | ')
        : d.program.displayDate;
    rows.push([
      profile.lecturer.name,
      profile.lecturer.category,
      profile.gradeStandard.fullTitle,
      `Pimpinan (${d.role})`,
      d.program.code,
      d.program.name,
      d.isManual ? `${d.role} (Manual)` : `${d.role} (Rekomendasi)`,
      periodText,
      d.program.method,
      d.program.location,
      '0',
      '-',
      d.overlapsWithTeaching ? `Irisan: ${d.overlapProgramNames.join(', ')}` : 'Aman',
      'Tugas Pimpinan Kursus',
      '-',
      '-',
      '-',
      d.explanation,
      d.reason,
    ]);
  });

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildAllWiTimetableMatrixCsv(profiles: WiTimetableProfile[]): string {
  const headers = [
    'No',
    'Nama Widyaiswara',
    'Kategori',
    'Jenjang WI',
    'Lokasi Kampus',
    'Materi Aktif',
    'Slot Cadangan',
    'Total JP',
    'Peran Kakursus/Wakakursus',
    'Bulan Aktif',
    'Bulan Kosong',
    'Irisan Jadwal',
    'Lintas Jenjang ±1',
    'Belum Ada Surat Tugas',
    'Simulasi AK Mengajar',
    'Target AK Tahunan',
    ...MONTHS_2027_META.map((m) => m.name),
    'Ringkasan Penjelasan',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...profiles.map((p, idx) =>
      [
        idx + 1,
        p.lecturer.name,
        p.lecturer.category,
        p.gradeStandard.fullTitle,
        p.lecturer.location,
        p.activeSessionsCount,
        p.backupSessionsCount,
        p.totalJp,
        p.leadershipDuties.length,
        p.busyMonthsCount,
        p.freeMonths.length,
        p.overlapPairCount,
        p.crossGradeCount,
        p.missingWrittenOrderCount,
        p.teachingAk.toFixed(2),
        p.targetAk.toFixed(1),
        ...p.monthlyCells.map((c) => (c.programCodes.length > 0 ? c.programCodes.join(' | ') : '-')),
        p.overviewNarrative,
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}
