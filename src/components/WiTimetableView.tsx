import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Calendar,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Download,
  FileText,
  Info,
  Printer,
  Scale,
  Search,
  User,
  Users,
  X,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  Clock,
  Crown,
} from 'lucide-react';
import { type TrainingProgram } from '../data/programsData.ts';
import { type Lecturer, type LecturerPreference } from '../data/lecturersData.ts';
import {
  type AssignmentRecord,
  type ProgramLeadershipOverride,
} from '../data/assignmentStore.ts';
import { formatAkValue, AK_JP_RATE_DISCLAIMER } from '../data/permenPanrb42Data.ts';
import {
  MONTHS_2027_META,
  type WiTimetableProfile,
  type TimetableSessionItem,
  buildAllWiTimetables,
  buildWiTimetableCsv,
  buildAllWiTimetableMatrixCsv,
  formatMonthListId,
} from '../data/wiTimetableBuilder.ts';

export interface WiTimetableViewProps {
  assignments: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  leadershipOverrides?: Record<number, ProgramLeadershipOverride>;
  initialLecturerId?: number | null;
  onSelectLecturer?: (lecturerId: number) => void;
  onSelectProgram: (prog: TrainingProgram) => void;
  onOpenRundownForProgram?: (prog: TrainingProgram) => void;
  onOpenHanjarForSubject?: (prog: TrainingProgram, subject: string) => void;
  onOpenComplianceAudit?: () => void;
  onOpenPrintTimetable?: (lec: Lecturer) => void;
  onOpenWiFormForLecturer?: (lecturerId: number) => void;
}

type TimetableSubMode = 'individual' | 'matrix';
type DetailFilter = 'ALL' | 'ACTIVE' | 'BACKUP' | 'LEADERSHIP';
type MatrixStatusFilter = 'ALL' | 'CROSS_GRADE' | 'OVERLAP' | 'BUSY' | 'MISSING_ORDER';

function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function getSafeFilenameSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

function getRoleBarClasses(role: TimetableSessionItem['role'], hasOverlap: boolean): string {
  if (hasOverlap && role !== 'Cadangan') {
    return 'bg-red-700 hover:bg-red-800 text-white border border-red-900/30';
  }
  switch (role) {
    case 'Utama':
      return 'bg-slate-800 hover:bg-slate-900 text-white border border-slate-950/20';
    case 'Pendamping':
      return 'bg-blue-700 hover:bg-blue-800 text-white border border-blue-900/20';
    case 'Cadangan':
      return 'bg-slate-200 hover:bg-slate-300 text-slate-800 border border-dashed border-slate-500';
  }
}

function getComplianceToneClasses(direction: TimetableSessionItem['compliance']['direction']): string {
  switch (direction) {
    case 'EXACT':
      return 'text-emerald-800';
    case 'STEP_UP_1':
      return 'text-amber-800';
    case 'STEP_DOWN_1':
      return 'text-blue-800';
    case 'STEP_UP_2':
    case 'STEP_DOWN_2':
      return 'text-red-800';
  }
}

function getLoadToneClasses(loadStatus: WiTimetableProfile['loadStatus']): string {
  switch (loadStatus) {
    case 'PADAT':
      return 'text-amber-800';
    case 'SEIMBANG':
      return 'text-emerald-800';
    case 'RINGAN':
      return 'text-slate-600';
  }
}

export const WiTimetableView: React.FC<WiTimetableViewProps> = ({
  assignments,
  preferencesMap,
  leadershipOverrides,
  initialLecturerId,
  onSelectLecturer,
  onSelectProgram,
  onOpenRundownForProgram,
  onOpenHanjarForSubject,
  onOpenComplianceAudit,
  onOpenPrintTimetable,
  onOpenWiFormForLecturer,
}) => {
  const [subMode, setSubMode] = useState<TimetableSubMode>('individual');
  const [selectedLecturerId, setSelectedLecturerId] = useState<number>(initialLecturerId ?? 1);
  const [pickerSearch, setPickerSearch] = useState('');
  const [detailFilter, setDetailFilter] = useState<DetailFilter>('ALL');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [allExpanded, setAllExpanded] = useState<boolean>(true);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Matrix filters
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixCategory, setMatrixCategory] = useState<'ALL' | 'Militer' | 'Sipil (PNS)'>('ALL');
  const [matrixGrade, setMatrixGrade] = useState<'ALL' | 'Utama' | 'Madya' | 'Muda' | 'Pertama'>('ALL');
  const [matrixLocation, setMatrixLocation] = useState<'ALL' | 'Salemba' | 'Pondok Labu'>('ALL');
  const [matrixStatus, setMatrixStatus] = useState<MatrixStatusFilter>('ALL');

  const detailContainerRef = useRef<HTMLDivElement>(null);

  // Sync external navigation into a specific WI
  useEffect(() => {
    if (typeof initialLecturerId === 'number' && initialLecturerId > 0) {
      setSelectedLecturerId(initialLecturerId);
      setSubMode('individual');
      setHighlightedId(null);
    }
  }, [initialLecturerId]);

  // Build all 65 WI timetable profiles from live state
  const allProfiles = useMemo(
    () =>
      buildAllWiTimetables({
        assignments,
        preferencesMap,
        leadershipOverrides,
      }),
    [assignments, preferencesMap, leadershipOverrides],
  );

  // Ensure selected lecturer exists
  const activeProfile = useMemo(() => {
    return (
      allProfiles.find((p) => p.lecturer.id === selectedLecturerId) ??
      allProfiles[0] ??
      null
    );
  }, [allProfiles, selectedLecturerId]);

  // Global summary metrics for the header strip
  const globalStats = useMemo(() => {
    const totalActive = allProfiles.reduce((s, p) => s + p.activeSessionsCount, 0);
    const totalBackup = allProfiles.reduce((s, p) => s + p.backupSessionsCount, 0);
    const totalOverlapWis = allProfiles.filter((p) => p.overlapPairCount > 0).length;
    const totalCrossGradeWis = allProfiles.filter((p) => p.crossGradeCount > 0).length;
    const totalMissingOrders = allProfiles.reduce((s, p) => s + p.missingWrittenOrderCount, 0);
    const totalLeadership = allProfiles.reduce((s, p) => s + p.leadershipDuties.length, 0);
    return {
      totalActive,
      totalBackup,
      totalOverlapWis,
      totalCrossGradeWis,
      totalMissingOrders,
      totalLeadership,
    };
  }, [allProfiles]);

  // Picker list filtered by search
  const pickerProfiles = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return allProfiles;
    return allProfiles.filter(
      (p) =>
        p.lecturer.name.toLowerCase().includes(q) ||
        p.lecturer.nipNrp.toLowerCase().includes(q) ||
        p.gradeStandard.fullTitle.toLowerCase().includes(q) ||
        (p.lecturer.location || '').toLowerCase().includes(q) ||
        p.sessions.some(
          (s) =>
            s.program.name.toLowerCase().includes(q) ||
            s.program.code.toLowerCase().includes(q) ||
            s.subject.toLowerCase().includes(q),
        ),
    );
  }, [allProfiles, pickerSearch]);

  // Filtered matrix rows
  const filteredMatrixProfiles = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    return allProfiles.filter((p) => {
      if (matrixCategory !== 'ALL' && p.lecturer.category !== matrixCategory) return false;
      if (matrixGrade !== 'ALL' && p.wiGradeKey !== matrixGrade) return false;
      if (matrixLocation !== 'ALL' && !(p.lecturer.location || '').toLowerCase().includes(matrixLocation.toLowerCase())) {
        return false;
      }
      if (matrixStatus === 'CROSS_GRADE' && p.crossGradeCount === 0) return false;
      if (matrixStatus === 'OVERLAP' && p.overlapPairCount === 0) return false;
      if (matrixStatus === 'BUSY' && p.loadStatus !== 'PADAT') return false;
      if (matrixStatus === 'MISSING_ORDER' && p.missingWrittenOrderCount === 0) return false;
      if (q) {
        const hit =
          p.lecturer.name.toLowerCase().includes(q) ||
          p.lecturer.rankTitle.toLowerCase().includes(q) ||
          p.gradeStandard.fullTitle.toLowerCase().includes(q) ||
          p.sessions.some(
            (s) =>
              s.program.code.toLowerCase().includes(q) ||
              s.program.name.toLowerCase().includes(q) ||
              s.subject.toLowerCase().includes(q),
          );
        if (!hit) return false;
      }
      return true;
    });
  }, [allProfiles, matrixSearch, matrixCategory, matrixGrade, matrixLocation, matrixStatus]);

  const currentIdx = activeProfile
    ? allProfiles.findIndex((p) => p.lecturer.id === activeProfile.lecturer.id)
    : -1;

  const handleSelectPrev = () => {
    if (allProfiles.length === 0) return;
    const prevIdx = currentIdx <= 0 ? allProfiles.length - 1 : currentIdx - 1;
    setSelectedLecturerId(allProfiles[prevIdx].lecturer.id);
    setHighlightedId(null);
  };

  const handleSelectNext = () => {
    if (allProfiles.length === 0) return;
    const nextIdx = currentIdx < 0 || currentIdx >= allProfiles.length - 1 ? 0 : currentIdx + 1;
    setSelectedLecturerId(allProfiles[nextIdx].lecturer.id);
    setHighlightedId(null);
  };

  const isItemExpanded = (id: string) => {
    if (id in expandedIds) return expandedIds[id];
    return allExpanded;
  };

  const toggleItemExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const current = id in prev ? prev[id] : allExpanded;
      return { ...prev, [id]: !current };
    });
  };

  const handleToggleAllExpanded = () => {
    const next = !allExpanded;
    setAllExpanded(next);
    setExpandedIds({});
  };

  const handleJumpToDetail = (targetId: string, neededFilter?: DetailFilter) => {
    if (neededFilter && detailFilter !== 'ALL' && detailFilter !== neededFilter) {
      setDetailFilter('ALL');
    }
    setExpandedIds((prev) => ({ ...prev, [targetId]: true }));
    setHighlightedId(targetId);
    window.requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  const handleExportIndividualCsv = () => {
    if (!activeProfile) return;
    const csv = buildWiTimetableCsv(activeProfile);
    downloadCsvFile(
      `timetable_wi_${getSafeFilenameSlug(activeProfile.lecturer.name)}_2027.csv`,
      csv,
    );
  };

  const handleExportMatrixCsv = () => {
    const csv = buildAllWiTimetableMatrixCsv(filteredMatrixProfiles);
    downloadCsvFile('ikhtisar_timetable_65_wi_ta_2027.csv', csv);
  };

  if (!activeProfile) return null;

  // Filtered detailed sessions
  const visibleSessions = activeProfile.sessions.filter((s) => {
    if (detailFilter === 'LEADERSHIP') return false;
    if (detailFilter === 'ACTIVE') return s.role !== 'Cadangan';
    if (detailFilter === 'BACKUP') return s.role === 'Cadangan';
    return true;
  });
  const showLeadershipSection = detailFilter === 'ALL' || detailFilter === 'LEADERSHIP';

  // Build Gantt tracks (each teaching session + each leadership duty)
  const ganttRows = [
    ...activeProfile.sessions.map((s) => ({
      kind: 'session' as const,
      id: `detail-${s.assignmentId}`,
      label: s.program.code,
      subLabel: s.subject,
      roleText: s.role,
      metaText: `${s.jp} JP`,
      windows: s.windows,
      hasOverlap: s.overlapsWithIds.length > 0 && s.role !== 'Cadangan',
      barClass: getRoleBarClasses(s.role, s.overlapsWithIds.length > 0),
      tooltipPrefix: `${s.program.code} · ${s.subject} (${s.role}, ${s.jp} JP)`,
      neededFilter: (s.role === 'Cadangan' ? 'BACKUP' : 'ACTIVE') as DetailFilter,
    })),
    ...activeProfile.leadershipDuties.map((d) => ({
      kind: 'leadership' as const,
      id: `detail-lead-${d.program.id}-${d.role}`,
      label: d.program.code,
      subLabel: `${d.role} Diklat`,
      roleText: d.role,
      metaText: d.isManual ? 'Manual' : 'Otomatis',
      windows: d.windows,
      hasOverlap: d.overlapsWithTeaching,
      barClass: 'bg-amber-500 hover:bg-amber-600 text-slate-950 border border-amber-700/30',
      tooltipPrefix: `${d.role}: ${d.program.code} · ${d.program.name}`,
      neededFilter: 'LEADERSHIP' as DetailFilter,
    })),
  ];

  const akBarPercent = Math.min(100, Math.round(activeProfile.akProgressPercent));

  return (
    <div className="space-y-5 pb-12">
      {/* Control Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Jadwal Mengajar &amp; Penugasan · TA 2027
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tracking-tight">
              Timetable Widyaiswara Puspimjemenhan
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Visualisasi kronologis Januari–Desember 2027 untuk masing-masing dari {allProfiles.length} Widyaiswara internal lengkap dengan penjelasan jadwal, jeda antar diklat, peran pengajaran, kesesuaian kompetensi, serta kepatuhan Permen PANRB No. 42 Tahun 2021.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Segmented Mode Switcher */}
            <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setSubMode('individual')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  subMode === 'individual'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span>Timetable Individu WI</span>
              </button>
              <button
                type="button"
                onClick={() => setSubMode('matrix')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  subMode === 'matrix'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>Ikhtisar 65 WI</span>
              </button>
            </div>
          </div>
        </div>

        {/* Summary meta strip (quiet typography, no static pills) */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
          <span>
            <strong className="text-slate-900">{allProfiles.length}</strong> WI Internal
          </span>
          <span className="text-slate-300">·</span>
          <span>
            <strong className="text-slate-900">{globalStats.totalActive}</strong> materi aktif
            {globalStats.totalBackup > 0 ? ` (+${globalStats.totalBackup} cadangan)` : ''}
          </span>
          <span className="text-slate-300">·</span>
          <span>
            <strong className="text-slate-900">{globalStats.totalLeadership}</strong> peran Kakursus/Wakakursus
          </span>
          <span className="text-slate-300">·</span>
          <span className={globalStats.totalOverlapWis === 0 ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
            {globalStats.totalOverlapWis === 0
              ? '0 WI beririsan jadwal'
              : `${globalStats.totalOverlapWis} WI ada irisan jadwal`}
          </span>
          <span className="text-slate-300">·</span>
          <span>
            <strong className="text-slate-900">{globalStats.totalCrossGradeWis}</strong> WI lintas jenjang ±1
            {globalStats.totalMissingOrders > 0
              ? ` (${globalStats.totalMissingOrders} belum tercatat surat tugas)`
              : ''}
          </span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODE 1: INDIVIDUAL WI TIMETABLE                                       */}
      {/* ===================================================================== */}
      {subMode === 'individual' && (
        <div className="space-y-5">
          {/* WI Picker & Actions Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col xl:flex-row xl:items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <button
                type="button"
                onClick={handleSelectPrev}
                title="Widyaiswara sebelumnya"
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                aria-label="Pilih Widyaiswara"
                value={activeProfile.lecturer.id}
                onChange={(e) => {
                  setSelectedLecturerId(Number(e.target.value));
                  setHighlightedId(null);
                }}
                className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500 cursor-pointer"
              >
                {(pickerProfiles.length > 0 ? pickerProfiles : allProfiles).map((p) => (
                  <option key={p.lecturer.id} value={p.lecturer.id}>
                    {p.lecturer.id}. {p.lecturer.name} — Ahli {p.wiGradeKey} ({p.lecturer.category}) · {p.activeSessionsCount} materi, {p.totalJp} JP
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleSelectNext}
                title="Widyaiswara berikutnya"
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="relative w-full xl:w-64 shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Saring nama, NIP, kode diklat..."
                className="w-full pl-8 pr-7 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500"
              />
              {pickerSearch && (
                <button
                  type="button"
                  onClick={() => setPickerSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportIndividualCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV Timetable</span>
              </button>
              {onOpenPrintTimetable && (
                <button
                  type="button"
                  onClick={() => onOpenPrintTimetable(activeProfile.lecturer)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>Cetak Timetable</span>
                </button>
              )}
            </div>
          </div>

          {pickerSearch && pickerProfiles.length === 0 && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Tidak ditemukan Widyaiswara yang cocok dengan kata kunci &ldquo;{pickerSearch}&rdquo;. Menampilkan daftar lengkap pada dropdown.
            </div>
          )}

          {/* WI Identity & KPI Strip */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">{activeProfile.gradeStandard.fullTitle}</span>
                  <span className="text-slate-300">·</span>
                  <span>{activeProfile.lecturer.category}</span>
                  <span className="text-slate-300">·</span>
                  <span>{activeProfile.lecturer.location || 'Puspimjemenhan'}</span>
                  <span className="text-slate-300">·</span>
                  <span className={`font-semibold ${getLoadToneClasses(activeProfile.loadStatus)}`}>
                    Beban {activeProfile.loadStatusLabel}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {activeProfile.lecturer.name}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  {activeProfile.lecturer.rankTitle} · NIP/NRP: {activeProfile.lecturer.nipNrp}
                  {activeProfile.lecturer.positionTitle ? ` · ${activeProfile.lecturer.positionTitle}` : ''}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Satker: {activeProfile.lecturer.department} · Ranah: {activeProfile.gradeStandard.shortBadge}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onSelectLecturer && (
                  <button
                    type="button"
                    onClick={() => onSelectLecturer(activeProfile.lecturer.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Buka Profil WI</span>
                  </button>
                )}
                {onOpenWiFormForLecturer && (
                  <button
                    type="button"
                    onClick={() => onOpenWiFormForLecturer(activeProfile.lecturer.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Form Identifikasi</span>
                  </button>
                )}
                {onOpenComplianceAudit && (
                  <button
                    type="button"
                    onClick={onOpenComplianceAudit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>Audit Permen 42</span>
                  </button>
                )}
              </div>
            </div>

            {/* 4 KPI tiles (single-elevation flat borders) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Beban Mengajar &amp; JP
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-bold text-slate-900">{activeProfile.activeSessionsCount}</span>
                  <span className="text-xs text-slate-600">materi · {activeProfile.totalJp} JP</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  {activeProfile.backupSessionsCount > 0
                    ? `${activeProfile.backupSessionsCount} slot cadangan siaga`
                    : 'Tidak ada slot cadangan'}
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Sebaran Aktif &amp; Jeda
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-bold text-slate-900">{activeProfile.busyMonthsCount}</span>
                  <span className="text-xs text-slate-600">bln aktif / {activeProfile.freeMonths.length} kosong</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 truncate">
                  {activeProfile.busiestMonth
                    ? `Puncak: ${activeProfile.busiestMonth.name} (${activeProfile.busiestMonth.teachingSessions} materi)`
                    : 'Seluruh bulan masih tersedia'}
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Peran Pimpinan
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-2xl font-bold text-slate-900">{activeProfile.leadershipDuties.length}</span>
                  <span className="text-xs text-slate-600">diklat dipimpin</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 truncate">
                  {activeProfile.leadershipDuties.length > 0
                    ? activeProfile.leadershipDuties.map((d) => `${d.role} ${d.program.code}`).join(', ')
                    : 'Fokus pengajaran / pembimbingan'}
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Simulasi AK / Target {activeProfile.isMaintenanceMode ? 'Ps. 25' : 'Ps. 24'}
                </div>
                <div className="mt-1.5 flex items-baseline gap-1 tabular-nums">
                  <span className="text-2xl font-bold text-slate-900">{formatAkValue(activeProfile.totalAk)}</span>
                  <span className="text-xs text-slate-600">/ {formatAkValue(activeProfile.targetAk)} AK</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      activeProfile.akProgressPercent >= 100
                        ? 'bg-emerald-600'
                        : activeProfile.akProgressPercent >= 50
                          ? 'bg-amber-500'
                          : 'bg-slate-600'
                    }`}
                    style={{ width: `${akBarPercent}%` }}
                  />
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  {activeProfile.akProgressPercent.toFixed(0)}% · {activeProfile.akStatusLabel}
                </div>
              </div>
            </div>
          </div>

          {/* Penjelasan Ringkas Jadwal & Beban Mengajar */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2.5">
                <h4 className="text-sm font-bold text-slate-900">
                  Penjelasan Ringkas Jadwal &amp; Beban Mengajar
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {activeProfile.overviewNarrative}
                </p>

                {/* Actionable recommendations */}
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Catatan &amp; Rekomendasi Tindak Lanjut
                  </div>
                  <ul className="space-y-1.5">
                    {activeProfile.recommendations.map((rec, i) => {
                      const isWarn =
                        rec.includes('di luar batas') ||
                        rec.includes('belum memiliki nomor surat tugas') ||
                        rec.includes('irisan tanggal');
                      return (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                          {isWarn ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                          )}
                          <span>{rec}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Color & Symbol Legend */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-700">Keterangan Warna &amp; Simbol:</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-2.5 rounded-sm bg-slate-800 inline-block" />
                    <span>Mengajar Utama</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-2.5 rounded-sm bg-blue-700 inline-block" />
                    <span>Mengajar Pendamping</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-2.5 rounded-sm bg-slate-200 border border-dashed border-slate-500 inline-block" />
                    <span>Slot Cadangan</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                    <span>Pimpinan (Kakursus/Wakakursus)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-2.5 rounded-sm bg-red-700 inline-block" />
                    <span>Perlu Cek Irisan Jadwal</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Gantt Timeline Jan-Des 2027 */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CalendarRange className="w-4 h-4 text-slate-700" />
                  <span>Grafik Timeline Jan–Des 2027</span>
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Setiap balok mewakili rentang tanggal pelaksanaan aktual (termasuk pemisahan multi-gelombang/tema). Klik balok untuk membuka penjelasan rincinya di bawah.
                </p>
              </div>
            </div>

            {ganttRows.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                Belum ada penugasan mengajar maupun peran pimpinan kursus untuk Widyaiswara ini pada TA 2027.
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[820px]">
                  {/* Quarter Header */}
                  <div className="grid grid-cols-[240px_1fr] border-b border-slate-200">
                    <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Program &amp; Materi / Peran
                    </div>
                    <div className="grid grid-cols-4 text-[11px] font-semibold text-slate-600 text-center">
                      <div className="py-1.5 border-l border-slate-200">TW I (Jan–Mar)</div>
                      <div className="py-1.5 border-l border-slate-200">TW II (Apr–Jun)</div>
                      <div className="py-1.5 border-l border-slate-200">TW III (Jul–Sep)</div>
                      <div className="py-1.5 border-l border-slate-200">TW IV (Okt–Des)</div>
                    </div>
                  </div>

                  {/* Month Header */}
                  <div className="grid grid-cols-[240px_1fr] border-b border-slate-200 bg-slate-50/70">
                    <div className="px-2 py-1 text-[10px] text-slate-500">
                      {ganttRows.length} baris jadwal
                    </div>
                    <div className="grid grid-cols-12 text-[10px] font-semibold text-slate-600 text-center tabular-nums">
                      {MONTHS_2027_META.map((m) => (
                        <div key={m.month} className="py-1 border-l border-slate-200/80">
                          {m.shortName}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Gantt Rows */}
                  <div className="divide-y divide-slate-100">
                    {ganttRows.map((row) => (
                      <div
                        key={row.id}
                        className={`grid grid-cols-[240px_1fr] items-center hover:bg-slate-50/80 transition ${
                          highlightedId === row.id ? 'bg-amber-50/60' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleJumpToDetail(row.id, row.neededFilter)}
                          className="text-left px-2 py-2.5 pr-3 min-w-0 cursor-pointer group"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-900 tabular-nums">
                            <span className="font-mono">{row.label}</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600 font-medium">{row.roleText}</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-500 font-normal">{row.metaText}</span>
                          </div>
                          <div className="text-[11px] text-slate-600 truncate group-hover:text-slate-900">
                            {row.subLabel}
                          </div>
                        </button>

                        <div className="relative h-10 flex items-center">
                          {/* 12 month grid background lines */}
                          <div className="absolute inset-0 grid grid-cols-12 pointer-events-none">
                            {MONTHS_2027_META.map((m) => (
                              <div
                                key={m.month}
                                className={`h-full border-l ${
                                  m.month % 3 === 1 ? 'border-slate-200' : 'border-slate-100'
                                }`}
                              />
                            ))}
                          </div>

                          {/* Actual wave window bars */}
                          {row.windows.map((win, wi) => (
                            <button
                              key={`${row.id}-w-${wi}`}
                              type="button"
                              onClick={() => handleJumpToDetail(row.id, row.neededFilter)}
                              title={`${row.tooltipPrefix} — ${win.label}: ${win.displayDate} (${win.durationDays} hari)`}
                              style={{
                                left: `${win.startPercent2027}%`,
                                width: `${win.widthPercent2027}%`,
                              }}
                              className={`absolute h-5 rounded-sm px-1 text-[10px] font-semibold leading-none truncate flex items-center cursor-pointer transition shadow-none ${row.barClass}`}
                            >
                              {win.widthPercent2027 >= 6 ? win.label : ''}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Compact Quarter Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
              {activeProfile.quarterSummaries.map((q) => (
                <div
                  key={q.quarter}
                  className="px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50/50 text-xs tabular-nums"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{q.label}</span>
                    <span className="text-[11px] font-normal text-slate-500">{q.rangeLabel}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    <strong className="text-slate-900">{q.activeSessions}</strong> materi · ~{q.jp} JP
                    {q.leadershipCount > 0 ? ` · ${q.leadershipCount} pimpinan` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Chronological Explanations */}
          <div ref={detailContainerRef} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Rincian Kronologis &amp; Penjelasan Lengkap
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Setiap sesi dilengkapi alasan penjadwalan, jeda waktu, kesesuaian sertifikasi/riwayat tugas, serta ketentuan Permen PANRB No. 42/2021.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                  {(
                    [
                      { id: 'ALL', label: `Semua (${activeProfile.sessions.length + activeProfile.leadershipDuties.length})` },
                      { id: 'ACTIVE', label: `Mengajar (${activeProfile.activeSessionsCount})` },
                      { id: 'BACKUP', label: `Cadangan (${activeProfile.backupSessionsCount})` },
                      { id: 'LEADERSHIP', label: `Pimpinan (${activeProfile.leadershipDuties.length})` },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDetailFilter(opt.id)}
                      className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                        detailFilter === opt.id
                          ? 'bg-white text-slate-900 border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleToggleAllExpanded}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  {allExpanded ? 'Ringkas Semua' : 'Buka Semua'}
                </button>
              </div>
            </div>

            {/* Teaching Sessions */}
            {visibleSessions.length > 0 && (
              <div className="space-y-3">
                {visibleSessions.map((session, idx) => {
                  const domId = `detail-${session.assignmentId}`;
                  const expanded = isItemExpanded(domId);
                  const isHighlighted = highlightedId === domId;
                  const periodSummary =
                    session.windows.length > 1
                      ? `${session.windows.length} jadwal (${session.windows.map((w) => w.displayDate).join(' · ')})`
                      : session.program.displayDate;

                  return (
                    <div
                      id={domId}
                      key={session.id}
                      className={`rounded-xl border transition bg-white ${
                        isHighlighted ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleItemExpanded(domId)}
                        className="w-full text-left p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 rounded-xl transition"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
                            <span className="font-mono font-bold text-slate-800">
                              {idx + 1}. {session.program.code}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-slate-700">
                              {session.role === 'Utama'
                                ? 'Pengampu Utama'
                                : session.role === 'Pendamping'
                                  ? 'Pendamping'
                                  : 'Slot Cadangan'}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600">{session.jp} JP</span>
                            <span className="text-slate-300">·</span>
                            <span className={`font-semibold ${getComplianceToneClasses(session.compliance.direction)}`}>
                              {session.compliance.statusLabel}
                            </span>
                            {session.overlapsWithIds.length > 0 && session.role !== 'Cadangan' && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="font-semibold text-red-700">
                                  Irisan: {session.overlapsWithNames.join(', ')}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-sm font-bold text-slate-900">
                            {session.subject}
                          </div>
                          <div className="text-xs text-slate-600">
                            {session.program.name}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-left md:text-right text-xs tabular-nums">
                            <div className="font-semibold text-slate-900 flex items-center md:justify-end gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span>{periodSummary}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {session.program.method} · {session.room}
                            </div>
                          </div>
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                        </div>
                      </button>

                      {expanded && (
                        <div className="px-4 pb-4 pt-3 border-t border-slate-100 space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-xs leading-relaxed">
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 mb-1">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Jadwal, Metode &amp; Jeda Waktu</span>
                              </div>
                              <p className="text-slate-700">{session.scheduleExplanation}</p>
                            </div>

                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 mb-1">
                                <User className="w-3.5 h-3.5" />
                                <span>Peran &amp; Tanggung Jawab Pengajaran</span>
                              </div>
                              <p className="text-slate-700">{session.roleExplanation}</p>
                            </div>

                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 mb-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Kesesuaian Profil, Sertifikasi &amp; Riwayat</span>
                              </div>
                              <p className="text-slate-700">{session.fitExplanation}</p>
                            </div>

                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 mb-1">
                                <Scale className="w-3.5 h-3.5" />
                                <span>Kepatuhan Permen PANRB No. 42/2021</span>
                              </div>
                              <p className="text-slate-700">{session.complianceExplanation}</p>
                            </div>
                          </div>

                          {session.subMateriList.length > 0 && (
                            <div className="pt-3 border-t border-slate-100">
                              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                                Cakupan Sub-Materi ({session.subMateriList.length})
                              </div>
                              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-700 list-disc pl-4">
                                {session.subMateriList.map((sm, smi) => (
                                  <li key={smi}>{sm}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectProgram(session.program)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Silabus Program</span>
                            </button>
                            {onOpenRundownForProgram && (
                              <button
                                type="button"
                                onClick={() => onOpenRundownForProgram(session.program)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                <span>Rundown Harian</span>
                              </button>
                            )}
                            {onOpenHanjarForSubject && (
                              <button
                                type="button"
                                onClick={() => onOpenHanjarForSubject(session.program, session.subject)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Buat Hanjar</span>
                              </button>
                            )}
                            {onOpenComplianceAudit && session.compliance.requiresWrittenOrder && (
                              <button
                                type="button"
                                onClick={onOpenComplianceAudit}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Scale className="w-3.5 h-3.5" />
                                <span>
                                  {session.compliance.hasWrittenOrder
                                    ? 'Lihat Surat Tugas'
                                    : 'Catat Surat Tugas'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Leadership Duties Section */}
            {showLeadershipSection && activeProfile.leadershipDuties.length > 0 && (
              <div className="pt-2 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700 pt-2 border-t border-slate-100">
                  <Crown className="w-4 h-4 text-amber-600" />
                  <span>Peran Pimpinan Diklat (Kakursus / Wakakursus)</span>
                </div>
                {activeProfile.leadershipDuties.map((duty) => {
                  const domId = `detail-lead-${duty.program.id}-${duty.role}`;
                  const isHighlighted = highlightedId === domId;
                  return (
                    <div
                      id={domId}
                      key={domId}
                      className={`p-4 rounded-xl border bg-amber-50/30 transition space-y-2 ${
                        isHighlighted ? 'border-amber-600 ring-2 ring-amber-500/20' : 'border-amber-200/80'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-[11px] tabular-nums">
                            <span className="font-mono font-bold text-slate-900">{duty.program.code}</span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-amber-900">{duty.role}</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600">
                              {duty.isManual ? 'Penetapan Manual' : 'Rekomendasi Sistem'}
                            </span>
                            {duty.overlapsWithTeaching && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="text-amber-800 font-semibold">
                                  Irisan dengan mengajar: {duty.overlapProgramNames.join(', ')}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-sm font-bold text-slate-900 mt-0.5">
                            {duty.program.name}
                          </div>
                        </div>
                        <div className="text-xs text-slate-700 font-medium tabular-nums shrink-0">
                          {duty.windows.length > 1
                            ? duty.windows.map((w) => w.displayDate).join(' · ')
                            : duty.program.displayDate}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{duty.explanation}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectProgram(duty.program)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Buka Diklat</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {visibleSessions.length === 0 && (!showLeadershipSection || activeProfile.leadershipDuties.length === 0) && (
              <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                Tidak ada jadwal pada filter ini.
              </div>
            )}
          </div>

          {/* Available Free Months & Disclaimer */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              Bulan Tersedia (Kosong) &amp; Pemanfaatan Pasal 8 Permen PANRB No. 42/2021
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              {activeProfile.freeMonths.length > 0 ? (
                <>
                  Bulan tanpa jadwal mengajar maupun peran pimpinan kursus:{' '}
                  <strong className="text-slate-900">
                    {formatMonthListId(activeProfile.freeMonths.map((m) => m.month))}
                  </strong>{' '}
                  ({activeProfile.freeMonths.length} bulan). Periode ini dapat dijadwalkan untuk kegiatan non-tatap muka sesuai Pasal 8 Permen PANRB No. 42/2021 seperti penyusunan kurikulum, modul, bahan ajar/tayang, RBPMP/RP, soal ujian, pengembangan media digital, penjaminan mutu pelatihan, atau penyusunan karya tulis ilmiah.
                </>
              ) : (
                'Seluruh 12 bulan TA 2027 sudah terisi aktivitas mengajar atau peran pimpinan kursus. Atur ulang penugasan bila diperlukan jeda persiapan bahan ajar.'
              )}
            </p>
            <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
              {AK_JP_RATE_DISCLAIMER}
            </p>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: OVERVIEW 65 WI MATRIX (JAN-DES 2027)                          */}
      {/* ===================================================================== */}
      {subMode === 'matrix' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          {/* Matrix Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={matrixSearch}
                onChange={(e) => setMatrixSearch(e.target.value)}
                placeholder="Cari nama WI, pangkat, kode diklat, atau materi..."
                className="w-full pl-8 pr-7 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500"
              />
              {matrixSearch && (
                <button
                  type="button"
                  onClick={() => setMatrixSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={matrixCategory}
              onChange={(e) => setMatrixCategory(e.target.value as 'ALL' | 'Militer' | 'Sipil (PNS)')}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="Militer">Militer (TNI)</option>
              <option value="Sipil (PNS)">Sipil (PNS)</option>
            </select>

            <select
              value={matrixGrade}
              onChange={(e) => setMatrixGrade(e.target.value as 'ALL' | 'Utama' | 'Madya' | 'Muda' | 'Pertama')}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
            >
              <option value="ALL">Semua Jenjang</option>
              <option value="Utama">Ahli Utama</option>
              <option value="Madya">Ahli Madya</option>
              <option value="Muda">Ahli Muda</option>
              <option value="Pertama">Ahli Pertama</option>
            </select>

            <select
              value={matrixLocation}
              onChange={(e) => setMatrixLocation(e.target.value as 'ALL' | 'Salemba' | 'Pondok Labu')}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
            >
              <option value="ALL">Semua Kampus</option>
              <option value="Salemba">Salemba</option>
              <option value="Pondok Labu">Pondok Labu</option>
            </select>

            <select
              value={matrixStatus}
              onChange={(e) => setMatrixStatus(e.target.value as MatrixStatusFilter)}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-800 cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              <option value="CROSS_GRADE">Lintas Jenjang ±1</option>
              <option value="MISSING_ORDER">Belum Ada Surat Tugas</option>
              <option value="OVERLAP">Ada Irisan Jadwal</option>
              <option value="BUSY">Beban Padat</option>
            </select>

            <button
              type="button"
              onClick={handleExportMatrixCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0 ml-auto"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV Matriks</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Menampilkan <strong className="text-slate-900">{filteredMatrixProfiles.length}</strong> dari {allProfiles.length} Widyaiswara. Klik baris mana saja untuk membuka Timetable Individu lengkap beserta penjelasannya.
            </span>
            <span className="text-[11px]">
              Angka = jumlah materi aktif · <strong>K</strong>/<strong>W</strong> = Kakursus/Wakakursus
            </span>
          </div>

          {/* 12-Month Matrix Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse min-w-[1060px]">
              <thead className="bg-slate-50 text-slate-600">
                <tr className="border-b border-slate-200">
                  <th className="sticky left-0 z-10 bg-slate-50 text-left px-3 py-2.5 font-semibold min-w-[240px] border-r border-slate-200">
                    Widyaiswara &amp; Jenjang
                  </th>
                  {MONTHS_2027_META.map((m) => (
                    <th key={m.month} className="px-1 py-2.5 text-center font-semibold w-12 border-r border-slate-100">
                      {m.shortName}
                    </th>
                  ))}
                  <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">Materi</th>
                  <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">JP</th>
                  <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">AK / Target</th>
                  <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMatrixProfiles.map((profile) => {
                  const statusText =
                    profile.outOfLimitCount > 0
                      ? 'Di luar batas ±1'
                      : profile.overlapPairCount > 0
                        ? `${profile.overlapPairCount} irisan`
                        : profile.missingWrittenOrderCount > 0
                          ? `${profile.missingWrittenOrderCount} perlu ST`
                          : profile.loadStatusLabel;
                  const statusTone =
                    profile.outOfLimitCount > 0 || profile.overlapPairCount > 0
                      ? 'text-red-700 font-semibold'
                      : profile.missingWrittenOrderCount > 0
                        ? 'text-amber-800 font-semibold'
                        : 'text-slate-600';

                  return (
                    <tr
                      key={profile.lecturer.id}
                      onClick={() => {
                        setSelectedLecturerId(profile.lecturer.id);
                        setSubMode('individual');
                        setHighlightedId(null);
                      }}
                      className="hover:bg-amber-50/40 cursor-pointer transition"
                    >
                      <td className="sticky left-0 z-10 bg-white px-3 py-2 border-r border-slate-200">
                        <div className="font-semibold text-slate-900 truncate max-w-[230px]">
                          {profile.lecturer.name}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Ahli {profile.wiGradeKey} · {profile.lecturer.category === 'Militer' ? 'TNI' : 'PNS'} · {(profile.lecturer.location || '').replace('Wilayah ', '') || 'Pusat'}
                        </div>
                      </td>

                      {profile.monthlyCells.map((cell) => {
                        const hasLead = cell.leadershipCount > 0;
                        const leadMarker = hasLead
                          ? profile.leadershipDuties
                              .filter((d) => d.activeMonths.includes(cell.month))
                              .map((d) => (d.role === 'Kakursus' ? 'K' : 'W'))
                              .slice(0, 2)
                              .join('')
                          : '';
                        let cellBg = 'bg-white text-slate-300';
                        if (cell.hasOverlap) {
                          cellBg = 'bg-red-100 text-red-900 font-bold';
                        } else if (cell.teachingSessions >= 2) {
                          cellBg = 'bg-slate-800 text-white font-bold';
                        } else if (cell.teachingSessions === 1) {
                          cellBg = 'bg-slate-200 text-slate-900 font-semibold';
                        } else if (hasLead) {
                          cellBg = 'bg-amber-100 text-amber-900 font-semibold';
                        }

                        const tooltip =
                          cell.programNames.length > 0
                            ? `${cell.name} 2027: ${cell.programNames.join(' | ')} (±${cell.estimatedJp} JP)`
                            : `${cell.name} 2027: Tersedia (kosong)`;

                        return (
                          <td
                            key={cell.month}
                            title={tooltip}
                            className={`px-1 py-2 text-center border-r border-slate-100 tabular-nums text-[10px] ${cellBg}`}
                          >
                            {cell.teachingSessions > 0 ? cell.teachingSessions : hasLead ? '' : '·'}
                            {leadMarker && (
                              <span
                                className={`ml-0.5 text-[9px] font-bold ${
                                  cell.teachingSessions >= 2 ? 'text-amber-300' : 'text-amber-800'
                                }`}
                              >
                                {leadMarker}
                              </span>
                            )}
                          </td>
                        );
                      })}

                      <td className="px-2.5 py-2 text-right font-semibold text-slate-900 tabular-nums">
                        {profile.activeSessionsCount}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-700 tabular-nums">
                        {profile.totalJp}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-700 tabular-nums whitespace-nowrap">
                        {formatAkValue(profile.totalAk)}/{formatAkValue(profile.targetAk)}
                      </td>
                      <td className={`px-3 py-2 text-left whitespace-nowrap text-[11px] ${statusTone}`}>
                        {statusText}
                      </td>
                    </tr>
                  );
                })}
                {filteredMatrixProfiles.length === 0 && (
                  <tr>
                    <td colSpan={17} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada Widyaiswara yang sesuai dengan filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
