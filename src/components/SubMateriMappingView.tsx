import React, { useState, useMemo, useEffect } from 'react';
import {
  TRAINING_PROGRAMS,
  CATALOG_CURRICULUM_STATS,
  TrainingProgram,
  getProgramTotalJp,
  getProgramCurriculumTree
} from '../data/programsData.ts';
import {
  LECTURERS_DATA,
  LecturerPreference,
  getStoredExternalSpeakers
} from '../data/lecturersData.ts';
import {
  AssignmentRecord,
  ProgramLeadershipOverride,
  ProgramLeadershipRecommendation,
  KAKURSUS_REQUIREMENT_LABEL,
  KAKURSUS_REQUIREMENT_SHORT,
  WAKAKURSUS_REQUIREMENT_LABEL,
  WAKAKURSUS_REQUIREMENT_SHORT,
  isEligibleForKakursus,
  isEligibleForWakakursus,
  getAllProgramLeadershipRecommendations
} from '../data/assignmentStore.ts';
import {
  SubMateriOverride,
  SubMateriMappingRow,
  SubMateriBackupSlot,
  SpeakerSlotRole,
  buildProgramSubMateriMapping,
  buildAllProgramsSubMateriMapping,
  getSubMateriMappingSummary,
  exportSubMateriMappingCsv,
  formatJpValue
} from '../data/subMateriMappingStore.ts';
import { SubMateriMappingCharts } from './SubMateriMappingCharts.tsx';
import {
  Layers,
  Search,
  Download,
  Printer,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Award,
  Shield,
  AlertTriangle,
  CheckCircle2,
  X,
  Users,
  Table2,
  BookOpen,
  ExternalLink,
  BarChart3,
  Plus,
  UserPlus
} from 'lucide-react';

export interface SubMateriMappingViewProps {
  assignments: AssignmentRecord[];
  preferencesMap: Record<number, LecturerPreference>;
  leadershipOverrides: Record<number, ProgramLeadershipOverride>;
  subMateriOverrides: Record<string, SubMateriOverride>;
  initialProgramId?: number | null;
  onSaveLeadershipOverride: (
    programId: number,
    patch: { kakursusLecturerId?: number; wakakursusLecturerId?: number; note?: string }
  ) => void;
  onClearLeadershipOverride: (programId: number, role?: 'kakursus' | 'wakakursus' | 'both') => void;
  onResetAllLeadershipOverrides: () => void;
  onSaveSubMateriOverride: (entry: Omit<SubMateriOverride, 'updatedAt'>) => void;
  onClearSubMateriOverride: (key: string) => void;
  onClearSubMateriPrimaryOverride: (key: string) => void;
  onSaveSubMateriBackupSlots: (
    key: string,
    programId: number,
    backupSlots: SubMateriBackupSlot[],
    primaryLecturerId?: number
  ) => void;
  onAutoFillProgramBackupSlots: (
    rows: SubMateriMappingRow[],
    mode?: 'fill-empty' | 'overwrite',
    defaultRole?: SpeakerSlotRole
  ) => void;
  onClearProgramSubMateriOverrides: (programId: number) => void;
  onResetAllSubMateriOverrides: () => void;
  onSelectLecturer?: (lecturerId: number) => void;
  onSelectProgram?: (program: TrainingProgram) => void;
  onOpenPrintMapping?: (program: TrainingProgram | null) => void;
}

const PAGE_SIZE = 100;

export const SubMateriMappingView: React.FC<SubMateriMappingViewProps> = ({
  assignments,
  preferencesMap,
  leadershipOverrides,
  subMateriOverrides,
  initialProgramId,
  onSaveLeadershipOverride,
  onClearLeadershipOverride,
  onResetAllLeadershipOverrides,
  onSaveSubMateriOverride,
  onClearSubMateriOverride: _onClearSubMateriOverride,
  onClearSubMateriPrimaryOverride,
  onSaveSubMateriBackupSlots,
  onAutoFillProgramBackupSlots,
  onClearProgramSubMateriOverrides,
  onResetAllSubMateriOverrides,
  onSelectLecturer,
  onSelectProgram,
  onOpenPrintMapping
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'mapping' | 'leadership'>('mapping');
  const [scopeMode, setScopeMode] = useState<'single' | 'all'>('single');
  const [selectedProgramId, setSelectedProgramId] = useState<number>(() =>
    initialProgramId && TRAINING_PROGRAMS.some(p => p.id === initialProgramId)
      ? initialProgramId
      : TRAINING_PROGRAMS[0].id
  );

  // Filters & view state for mapping matrix
  const [searchTerm, setSearchTerm] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<'ALL' | 'Madya' | 'Muda' | 'Pertama'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AUTO' | 'MANUAL' | 'HAS_BACKUP' | 'NO_BACKUP' | 'EXTERNAL' | 'PENYESUAIAN' | 'CONFLICT'>('ALL');
  const [expandedRowKeys, setExpandedRowKeys] = useState<Record<string, boolean>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [showCharts, setShowCharts] = useState(true);
  const [addingSlotKey, setAddingSlotKey] = useState<string | null>(null);

  // Filter for leadership 43-program table
  const [leadershipSearch, setLeadershipSearch] = useState('');
  const [leadershipFilter, setLeadershipFilter] = useState<'ALL' | 'MANUAL_ONLY' | 'AUTO_ONLY'>('ALL');
  const [leadershipNoteDraft, setLeadershipNoteDraft] = useState('');

  // Inline confirmation state (no window.confirm)
  const [pendingConfirm, setPendingConfirm] = useState<'program-mapping' | 'all-mapping' | 'all-leadership' | 'autofill-backup' | null>(null);

  useEffect(() => {
    if (initialProgramId && TRAINING_PROGRAMS.some(p => p.id === initialProgramId)) {
      setSelectedProgramId(initialProgramId);
      setScopeMode('single');
      setActiveSubTab('mapping');
      setCurrentPage(1);
    }
  }, [initialProgramId]);

  useEffect(() => {
    setCurrentPage(1);
    setPendingConfirm(null);
  }, [scopeMode, selectedProgramId, searchTerm, groupFilter, gradeFilter, statusFilter]);

  const externalSpeakers = useMemo(() => getStoredExternalSpeakers(), []);
  const utamaLecturers = useMemo(() => LECTURERS_DATA.filter(l => l.grade === 'Utama'), []);
  const madyaLecturers = useMemo(() => LECTURERS_DATA.filter(l => l.grade === 'Madya'), []);
  const mudaLecturers = useMemo(() => LECTURERS_DATA.filter(l => l.grade === 'Muda'), []);
  const pertamaLecturers = useMemo(() => LECTURERS_DATA.filter(l => l.grade === 'Pertama'), []);
  const kakursusEligibleLecturers = useMemo(
    () => LECTURERS_DATA.filter(l => isEligibleForKakursus(l.grade)),
    []
  );
  const wakakursusEligibleLecturers = useMemo(
    () => LECTURERS_DATA.filter(l => isEligibleForWakakursus(l.grade)),
    []
  );

  const renderLeadershipOptions = (
    role: 'kakursus' | 'wakakursus',
    rec: ProgramLeadershipRecommendation,
    teachingIds?: Set<number>
  ) => {
    const current = role === 'kakursus' ? rec.kakursus : rec.wakakursus;
    const autoId = role === 'kakursus' ? rec.autoKakursus?.lecturerId : rec.autoWakakursus?.lecturerId;
    const isCurrentEligible =
      role === 'kakursus' ? isEligibleForKakursus(current.grade) : isEligibleForWakakursus(current.grade);
    const groups =
      role === 'kakursus'
        ? [
            { label: 'WI Ahli Utama', list: utamaLecturers },
            { label: 'WI Ahli Madya', list: madyaLecturers },
            { label: 'WI Ahli Muda', list: mudaLecturers }
          ]
        : [
            { label: 'WI Ahli Pertama', list: pertamaLecturers },
            { label: 'WI Ahli Muda', list: mudaLecturers },
            { label: 'WI Ahli Madya', list: madyaLecturers },
            { label: 'WI Ahli Utama', list: utamaLecturers }
          ];

    return (
      <>
        {!isCurrentEligible && (
          <optgroup label="Tidak Memenuhi Syarat Jenjang (Perlu Diganti)">
            <option value={current.lecturerId}>
              {current.name} · Ahli {current.grade} (Tidak Sesuai Syarat)
            </option>
          </optgroup>
        )}
        {groups
          .filter(g => g.list.length > 0)
          .map(g => (
            <optgroup key={g.label} label={g.label}>
              {g.list.map(l => (
                <option key={l.id} value={l.id}>
                  {l.name} · {l.category}
                  {teachingIds?.has(l.id) ? ' ★ Pengampu Diklat' : ''}
                  {autoId === l.id ? ' (Rek.)' : ''}
                </option>
              ))}
            </optgroup>
          ))}
      </>
    );
  };

  const selectedProgram = useMemo(
    () => TRAINING_PROGRAMS.find(p => p.id === selectedProgramId) || TRAINING_PROGRAMS[0],
    [selectedProgramId]
  );

  const leadershipMap = useMemo<Map<number, ProgramLeadershipRecommendation>>(
    () => getAllProgramLeadershipRecommendations(assignments, preferencesMap, leadershipOverrides),
    [assignments, preferencesMap, leadershipOverrides]
  );

  const selectedLeadership = leadershipMap.get(selectedProgram.id);

  useEffect(() => {
    setLeadershipNoteDraft(leadershipOverrides[selectedProgram.id]?.note || '');
  }, [selectedProgram.id, leadershipOverrides]);

  const allScopeRows = useMemo<SubMateriMappingRow[]>(() => {
    if (scopeMode === 'single') {
      return buildProgramSubMateriMapping(
        selectedProgram,
        assignments,
        preferencesMap,
        subMateriOverrides,
        externalSpeakers
      );
    }
    return buildAllProgramsSubMateriMapping(
      assignments,
      preferencesMap,
      subMateriOverrides,
      externalSpeakers
    );
  }, [scopeMode, selectedProgram, assignments, preferencesMap, subMateriOverrides, externalSpeakers]);

  const availableGroupTypes = useMemo(() => {
    const set = new Set<string>();
    allScopeRows.forEach(r => set.add(r.groupType));
    return Array.from(set);
  }, [allScopeRows]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allScopeRows.filter(row => {
      if (groupFilter !== 'ALL' && row.groupType !== groupFilter) return false;
      if (gradeFilter !== 'ALL' && row.targetGrade !== gradeFilter) return false;
      if (statusFilter === 'AUTO' && row.isManualOverride) return false;
      if (statusFilter === 'MANUAL' && !row.isManualOverride) return false;
      if (statusFilter === 'HAS_BACKUP' && !row.hasManualBackup) return false;
      if (statusFilter === 'NO_BACKUP' && row.hasManualBackup) return false;
      if (statusFilter === 'EXTERNAL' && !row.effective.isExternal) return false;
      if (statusFilter === 'PENYESUAIAN' && row.effective.gradeSuitability !== 'PENYESUAIAN') return false;
      if (statusFilter === 'CONFLICT' && !row.effective.hasDateConflict) return false;

      if (q) {
        const haystack = [
          row.compositeCode,
          row.programCode,
          row.programName,
          row.materiTitle,
          row.subMateriTitle,
          row.subSubTitle,
          row.linkedSubjectCode || '',
          row.effective.name,
          row.effective.institution || '',
          row.recommended.name,
          ...row.backupSpeakers.map(b => b.candidate.name),
          ...row.effective.matchedCompetencies,
          ...row.effective.matchedCertifications
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allScopeRows, searchTerm, groupFilter, gradeFilter, statusFilter]);

  const summary = useMemo(() => getSubMateriMappingSummary(allScopeRows), [allScopeRows]);
  const totalManualOverridesGlobal = useMemo(() => Object.keys(subMateriOverrides).length, [subMateriOverrides]);
  const programManualOverridesCount = useMemo(
    () => Object.values(subMateriOverrides).filter((o: SubMateriOverride) => o.programId === selectedProgram.id).length,
    [subMateriOverrides, selectedProgram.id]
  );

  const totalManualLeadershipCount = useMemo(() => {
    let count = 0;
    leadershipMap.forEach(rec => {
      if (rec.isKakursusManual || rec.isWakakursusManual) count++;
    });
    return count;
  }, [leadershipMap]);

  const teachingLecturerIdsInProgram = useMemo(() => {
    const set = new Set<number>();
    assignments.forEach(a => {
      if (a.programId === selectedProgram.id) set.add(a.lecturerId);
    });
    return set;
  }, [assignments, selectedProgram.id]);

  // Pagination for large sets (e.g. All 43 programs)
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const visibleRows = useMemo(() => {
    if (filteredRows.length <= PAGE_SIZE) return filteredRows;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  const filteredLeadershipPrograms = useMemo(() => {
    const q = leadershipSearch.trim().toLowerCase();
    return TRAINING_PROGRAMS.filter(prog => {
      const rec = leadershipMap.get(prog.id);
      const isManual = Boolean(rec?.isKakursusManual || rec?.isWakakursusManual);
      if (leadershipFilter === 'MANUAL_ONLY' && !isManual) return false;
      if (leadershipFilter === 'AUTO_ONLY' && isManual) return false;
      if (q) {
        const text = [
          prog.code,
          prog.name,
          prog.category,
          prog.displayDate,
          rec?.kakursus.name || '',
          rec?.wakakursus.name || ''
        ]
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [leadershipMap, leadershipSearch, leadershipFilter]);

  const toggleRowExpand = (row: SubMateriMappingRow) => {
    setExpandedRowKeys(prev => {
      const nextOpen = !prev[row.key];
      if (nextOpen && noteDrafts[row.key] === undefined) {
        setNoteDrafts(d => ({ ...d, [row.key]: row.overrideNote || '' }));
      }
      return { ...prev, [row.key]: nextOpen };
    });
  };

  const handleSelectSpeaker = (row: SubMateriMappingRow, nextLecturerId: number) => {
    if (nextLecturerId === row.recommended.lecturerId && !noteDrafts[row.key]?.trim()) {
      onClearSubMateriPrimaryOverride(row.key);
      return;
    }
    onSaveSubMateriOverride({
      key: row.key,
      programId: row.programId,
      lecturerId: nextLecturerId,
      notes: noteDrafts[row.key]?.trim() || row.overrideNote || undefined
    });
  };

  const toBackupSlotList = (row: SubMateriMappingRow): SubMateriBackupSlot[] =>
    row.backupSpeakers.map(b => ({ lecturerId: b.candidate.lecturerId, role: b.role }));

  const handleAddBackupSlot = (
    row: SubMateriMappingRow,
    lecturerId: number,
    role: SpeakerSlotRole = 'Cadangan'
  ) => {
    if (!lecturerId || lecturerId === row.effective.lecturerId) return;
    const next = [...toBackupSlotList(row), { lecturerId, role }];
    onSaveSubMateriBackupSlots(row.key, row.programId, next, row.effective.lecturerId);
    setAddingSlotKey(null);
  };

  const handleUpdateBackupSlotLecturer = (
    row: SubMateriMappingRow,
    index: number,
    lecturerId: number
  ) => {
    const next = toBackupSlotList(row);
    if (!next[index]) return;
    next[index] = { ...next[index], lecturerId };
    onSaveSubMateriBackupSlots(row.key, row.programId, next, row.effective.lecturerId);
  };

  const handleToggleBackupSlotRole = (row: SubMateriMappingRow, index: number) => {
    const next = toBackupSlotList(row);
    if (!next[index]) return;
    next[index] = {
      ...next[index],
      role: next[index].role === 'Cadangan' ? 'Pendamping' : 'Cadangan'
    };
    onSaveSubMateriBackupSlots(row.key, row.programId, next, row.effective.lecturerId);
  };

  const handleRemoveBackupSlot = (row: SubMateriMappingRow, index: number) => {
    const next = toBackupSlotList(row).filter((_, i) => i !== index);
    onSaveSubMateriBackupSlots(row.key, row.programId, next, row.effective.lecturerId);
  };

  const handleSaveRowNote = (row: SubMateriMappingRow) => {
    const trimmed = (noteDrafts[row.key] || '').trim();
    if (!trimmed && !row.isManualOverride) return;
    onSaveSubMateriOverride({
      key: row.key,
      programId: row.programId,
      lecturerId: row.effective.lecturerId,
      notes: trimmed || undefined
    });
  };

  const handleExportCsv = () => {
    const targetRows = filteredRows.length > 0 ? filteredRows : allScopeRows;
    const filename =
      scopeMode === 'single'
        ? `Mapping_SubSubMateri_${selectedProgram.code}_TA2027.csv`
        : `Mapping_SubSubMateri_43_Diklat_TA2027.csv`;
    exportSubMateriMappingCsv(targetRows, leadershipMap, filename);
  };

  const hasActiveMappingFilter = Boolean(
    searchTerm.trim() || groupFilter !== 'ALL' || gradeFilter !== 'ALL' || statusFilter !== 'ALL'
  );

  const resetMappingFilters = () => {
    setSearchTerm('');
    setGroupFilter('ALL');
    setGradeFilter('ALL');
    setStatusFilter('ALL');
  };

  const confirmResetAction = () => {
    if (pendingConfirm === 'program-mapping') {
      onClearProgramSubMateriOverrides(selectedProgram.id);
    } else if (pendingConfirm === 'all-mapping') {
      onResetAllSubMateriOverrides();
    } else if (pendingConfirm === 'all-leadership') {
      onResetAllLeadershipOverrides();
    } else if (pendingConfirm === 'autofill-backup') {
      onAutoFillProgramBackupSlots(allScopeRows, 'fill-empty', 'Cadangan');
    }
    setPendingConfirm(null);
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header & Top Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
              Puspimjemenhan BPSDM Han Kemhan RI · TA 2027
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              Mapping Rekomendasi Pemateri Sub-Sub Materi
            </h1>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Pemetaan pengampu sesuai Katalog TA 2027 ({CATALOG_CURRICULUM_STATS.deepProgramsCount} diklat terperinci hingga <strong className="text-slate-800">Sub-Sub Materi</strong> 4-level dan {CATALOG_CURRICULUM_STATS.flatProgramsCount} diklat pada tingkat <strong className="text-slate-800">Sub Materi</strong> 3-level) berbasis kompetensi, riwayat penugasan, sertifikasi, dan jenjang JF WI, dilengkapi penetapan manual Kakursus &amp; Wakakursus.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveSubTab('mapping')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeSubTab === 'mapping'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Matriks Sub-Sub Materi</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('leadership')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeSubTab === 'leadership'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span className="tabular-nums">Kakursus &amp; Waka (43)</span>
              </button>
            </div>

            {activeSubTab === 'mapping' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowCharts(prev => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>{showCharts ? 'Sembunyikan Grafik' : 'Tampilkan Grafik'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor CSV</span>
                </button>
                {onOpenPrintMapping && (
                  <button
                    type="button"
                    onClick={() => onOpenPrintMapping(scopeMode === 'single' ? selectedProgram : null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cetak Resmi</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Inline Confirmation Strip */}
        {pendingConfirm && (
          <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-amber-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                {pendingConfirm === 'program-mapping' &&
                  `Kembalikan ${programManualOverridesCount} edit manual & slot cadangan pada ${selectedProgram.code} ke rekomendasi otomatis?`}
                {pendingConfirm === 'all-mapping' &&
                  `Kembalikan seluruh ${totalManualOverridesGlobal} edit manual & slot cadangan di semua 43 diklat ke rekomendasi otomatis?`}
                {pendingConfirm === 'all-leadership' &&
                  `Kembalikan seluruh ${totalManualLeadershipCount} penetapan manual Kakursus/Wakakursus ke rekomendasi otomatis?`}
                {pendingConfirm === 'autofill-backup' &&
                  `Isi otomatis 1 slot pemateri Cadangan (berdasarkan alternatif terbaik) pada ${Math.max(0, summary.totalRows - summary.rowsWithBackupCount)} butir yang belum memiliki cadangan? Slot yang sudah ada tidak diubah.`}
              </span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={confirmResetAction}
                className="px-3 py-1 rounded-md bg-amber-700 hover:bg-amber-800 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                {pendingConfirm === 'autofill-backup' ? 'Ya, Isi Otomatis' : 'Ya, Reset Sekarang'}
              </button>
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="px-3 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {/* Scope & Program Selector (Mapping Tab) */}
        {activeSubTab === 'mapping' && (
          <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
              <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => setScopeMode('single')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    scopeMode === 'single' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Per Diklat
                </button>
                <button
                  type="button"
                  onClick={() => setScopeMode('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    scopeMode === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Seluruh 43 Diklat
                </button>
              </div>

              {scopeMode === 'single' ? (
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <select
                    aria-label="Pilih Program Diklat"
                    value={selectedProgramId}
                    onChange={(e) => setSelectedProgramId(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-50 hover:bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-amber-600 focus:bg-white truncate"
                  >
                    {TRAINING_PROGRAMS.map((prog, idx) => {
                      const hasSubSub = getProgramCurriculumTree(prog).some(g =>
                        g.subMateris.some(sm => sm.subSubMateris.length > 0)
                      );
                      return (
                        <option key={prog.id} value={prog.id}>
                          {String(idx + 1).padStart(2, '0')}. [{prog.code}] {prog.name} ({getProgramTotalJp(prog)} JP{hasSubSub ? ' · Sub-Sub' : ''})
                        </option>
                      );
                    })}
                  </select>
                  {onSelectProgram && (
                    <button
                      type="button"
                      onClick={() => onSelectProgram(selectedProgram)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                      title="Buka silabus lengkap diklat ini"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Silabus</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs text-slate-600 font-medium">
                  Menampilkan matriks gabungan seluruh <strong className="text-slate-900">43 program diklat TA 2027</strong> (halaman otomatis per {PAGE_SIZE} baris agar ringan).
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
              {summary.rowsWithBackupCount < summary.totalRows && (
                <button
                  type="button"
                  onClick={() => setPendingConfirm('autofill-backup')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  title="Isi otomatis 1 pemateri cadangan dari rekomendasi alternatif terbaik pada baris yang masih kosong"
                >
                  <UserPlus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Isi Otomatis Cadangan 1</span>
                </button>
              )}
              {scopeMode === 'single' && programManualOverridesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setPendingConfirm('program-mapping')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Reset Diklat ({programManualOverridesCount})</span>
                </button>
              )}
              {totalManualOverridesGlobal > 0 && (
                <button
                  type="button"
                  onClick={() => setPendingConfirm('all-mapping')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 text-red-700 border border-red-200 font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Reset Semua ({totalManualOverridesGlobal})</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: MATRIKS SUB-SUB MATERI 4-LEVEL                                 */}
      {/* ===================================================================== */}
      {activeSubTab === 'mapping' && (
        <>
          {/* Compact 4-Metric Flat KPI Strip */}
          <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
            <div className="p-4">
              <div className="text-[11px] font-medium text-slate-500">Total Butir Materi</div>
              <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
                {summary.totalRows.toLocaleString('id-ID')} Butir
              </div>
              <div className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                {formatJpValue(summary.totalJp)} JP ·{' '}
                {summary.subSubRowCount > 0 && summary.flatRowCount > 0
                  ? `${summary.subSubRowCount} sub-sub · ${summary.flatRowCount} sub-materi`
                  : summary.subSubRowCount > 0
                  ? `${summary.subSubRowCount} sub-sub materi`
                  : `${summary.flatRowCount} sub-materi`}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-medium text-slate-500">Rata-Rata Kesesuaian</div>
              <div className="text-xl font-black text-emerald-700 tabular-nums mt-0.5">
                {summary.avgMatchPercent}%
              </div>
              <div className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                {summary.tepatJenjangCount} tepat jenjang JF WI ({Math.round((summary.tepatJenjangCount / Math.max(1, summary.totalRows)) * 100)}%)
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-medium text-slate-500">Status &amp; Slot Cadangan</div>
              <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
                {summary.autoCount} Otomatis
              </div>
              <div className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                <span className={summary.manualCount > 0 ? 'font-semibold text-amber-800' : ''}>
                  {summary.manualCount} manual
                </span>
                {' · '}
                <span className={summary.rowsWithBackupCount > 0 ? 'font-semibold text-slate-900' : ''}>
                  {summary.rowsWithBackupCount} ada cadangan ({summary.totalBackupSlotsCount} slot)
                </span>
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-medium text-slate-500">Sebaran Pemateri Efektif</div>
              <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
                {summary.uniqueSpeakersCount} Pemateri
              </div>
              <div className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                {summary.gradeDistribution.Madya} Madya · {summary.gradeDistribution.Muda} Muda · {summary.gradeDistribution.Pertama} Pertama · {summary.gradeDistribution.Eksternal} Ekst.
              </div>
            </div>
          </div>

          {/* Collapsible Data Visualizations */}
          {showCharts && (
            <SubMateriMappingCharts
              rows={allScopeRows}
              summary={summary}
              scopeLabel={scopeMode === 'single' ? selectedProgram.code : 'Seluruh 43 Diklat'}
            />
          )}

          {/* Inline Editable Kakursus & Wakakursus Panel (Single Program Mode) */}
          {scopeMode === 'single' && selectedLeadership && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-bold text-slate-900">
                  <Award className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Pimpinan Kursus [{selectedProgram.code}]</span>
                  <span className="font-normal text-slate-500">
                    · {selectedProgram.displayDate} · {selectedProgram.method} · {selectedProgram.location.split(',')[0]}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  {(selectedLeadership.isKakursusManual || selectedLeadership.isWakakursusManual) && (
                    <button
                      type="button"
                      onClick={() => onClearLeadershipOverride(selectedProgram.id, 'both')}
                      className="inline-flex items-center gap-1 text-amber-800 hover:text-amber-950 font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Kembalikan Otomatis</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('leadership')}
                    className="text-slate-600 hover:text-slate-900 font-semibold underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Kelola Semua 43 Diklat
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                {/* Kakursus (WI Ahli Muda, Madya, atau Utama) */}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Kakursus</span>
                      <span className="font-normal text-slate-500">(Syarat: {KAKURSUS_REQUIREMENT_SHORT})</span>
                    </span>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap ${
                        selectedLeadership.kakursus.meetsGradeRequirement === false
                          ? 'text-red-700'
                          : selectedLeadership.isKakursusManual
                          ? 'text-amber-800'
                          : 'text-emerald-700'
                      }`}
                    >
                      Ahli {selectedLeadership.kakursus.grade} · {selectedLeadership.isKakursusManual ? 'Manual' : 'Otomatis'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Pilih Kakursus (${KAKURSUS_REQUIREMENT_LABEL})`}
                      value={selectedLeadership.kakursus.lecturerId}
                      onChange={(e) => {
                        const nextId = Number(e.target.value);
                        if (selectedLeadership.autoKakursus && nextId === selectedLeadership.autoKakursus.lecturerId) {
                          onClearLeadershipOverride(selectedProgram.id, 'kakursus');
                        } else {
                          onSaveLeadershipOverride(selectedProgram.id, { kakursusLecturerId: nextId });
                        }
                      }}
                      className={`flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold text-slate-900 border rounded-lg focus:outline-none focus:bg-white ${
                        selectedLeadership.kakursus.meetsGradeRequirement === false
                          ? 'bg-red-50 border-red-400 focus:border-red-600'
                          : 'bg-slate-50 hover:bg-white border-slate-300 focus:border-amber-600'
                      }`}
                    >
                      {renderLeadershipOptions('kakursus', selectedLeadership, teachingLecturerIdsInProgram)}
                    </select>
                    {onSelectLecturer && (
                      <button
                        type="button"
                        onClick={() => onSelectLecturer(selectedLeadership.kakursus.lecturerId)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 cursor-pointer shrink-0"
                        title="Lihat profil Kakursus"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {selectedLeadership.isKakursusManual && (
                      <button
                        type="button"
                        onClick={() => onClearLeadershipOverride(selectedProgram.id, 'kakursus')}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-amber-800 hover:bg-amber-50 border border-amber-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {selectedLeadership.kakursus.meetsGradeRequirement === false && (
                    <div className="text-[11px] font-semibold text-red-700 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{selectedLeadership.kakursus.gradeRequirementNote}</span>
                    </div>
                  )}

                  <div className="text-[11px] text-slate-600">
                    {selectedLeadership.kakursus.rankTitle} · {selectedLeadership.kakursus.location} · {selectedLeadership.kakursus.reason}
                  </div>
                </div>

                {/* Wakakursus (WI Ahli Pertama, Muda, Madya, atau Utama) */}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Wakakursus</span>
                      <span className="font-normal text-slate-500">(Syarat: {WAKAKURSUS_REQUIREMENT_SHORT})</span>
                    </span>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap ${
                        selectedLeadership.wakakursus.meetsGradeRequirement === false
                          ? 'text-red-700'
                          : selectedLeadership.isWakakursusManual
                          ? 'text-amber-800'
                          : 'text-emerald-700'
                      }`}
                    >
                      Ahli {selectedLeadership.wakakursus.grade} · {selectedLeadership.isWakakursusManual ? 'Manual' : 'Otomatis'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Pilih Wakakursus (${WAKAKURSUS_REQUIREMENT_LABEL})`}
                      value={selectedLeadership.wakakursus.lecturerId}
                      onChange={(e) => {
                        const nextId = Number(e.target.value);
                        if (selectedLeadership.autoWakakursus && nextId === selectedLeadership.autoWakakursus.lecturerId) {
                          onClearLeadershipOverride(selectedProgram.id, 'wakakursus');
                        } else {
                          onSaveLeadershipOverride(selectedProgram.id, { wakakursusLecturerId: nextId });
                        }
                      }}
                      className={`flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold text-slate-900 border rounded-lg focus:outline-none focus:bg-white ${
                        selectedLeadership.wakakursus.meetsGradeRequirement === false
                          ? 'bg-red-50 border-red-400 focus:border-red-600'
                          : 'bg-slate-50 hover:bg-white border-slate-300 focus:border-blue-600'
                      }`}
                    >
                      {renderLeadershipOptions('wakakursus', selectedLeadership, teachingLecturerIdsInProgram)}
                    </select>
                    {onSelectLecturer && (
                      <button
                        type="button"
                        onClick={() => onSelectLecturer(selectedLeadership.wakakursus.lecturerId)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 cursor-pointer shrink-0"
                        title="Lihat profil Wakakursus"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {selectedLeadership.isWakakursusManual && (
                      <button
                        type="button"
                        onClick={() => onClearLeadershipOverride(selectedProgram.id, 'wakakursus')}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-blue-800 hover:bg-blue-50 border border-blue-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {selectedLeadership.wakakursus.meetsGradeRequirement === false && (
                    <div className="text-[11px] font-semibold text-red-700 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{selectedLeadership.wakakursus.gradeRequirementNote}</span>
                    </div>
                  )}

                  <div className="text-[11px] text-slate-600">
                    {selectedLeadership.wakakursus.rankTitle} · {selectedLeadership.wakakursus.location} · {selectedLeadership.wakakursus.reason}
                  </div>
                </div>
              </div>

              {(selectedLeadership.isKakursusManual || selectedLeadership.isWakakursusManual) && (
                <div className="px-4 py-2.5 bg-amber-50/50 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700 whitespace-nowrap">Catatan Penunjukan:</span>
                  <input
                    type="text"
                    value={leadershipNoteDraft}
                    onChange={(e) => setLeadershipNoteDraft(e.target.value)}
                    placeholder="Opsional: alasan penyesuaian manual Kakursus/Wakakursus..."
                    className="flex-1 min-w-52 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-amber-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onSaveLeadershipOverride(selectedProgram.id, {
                        note: leadershipNoteDraft.trim()
                      })
                    }
                    className="px-3 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Simpan Catatan
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Filter Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari kode (01_A_1 / 09_B_1_a), materi, sub-sub materi, nama WI, atau sertifikasi..."
                className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-amber-600"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter Bidang Studi"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-600"
            >
              <option value="ALL">Semua Bidang Studi</option>
              {availableGroupTypes.map(gt => (
                <option key={gt} value={gt}>
                  Bidang {gt}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Target Jenjang WI"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value as 'ALL' | 'Madya' | 'Muda' | 'Pertama')}
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-600"
            >
              <option value="ALL">Semua Target Jenjang</option>
              <option value="Madya">Target Ahli Madya</option>
              <option value="Muda">Target Ahli Muda</option>
              <option value="Pertama">Target Ahli Pertama</option>
            </select>

            <select
              aria-label="Filter Status Pemetaan"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'AUTO' | 'MANUAL' | 'HAS_BACKUP' | 'NO_BACKUP' | 'EXTERNAL' | 'PENYESUAIAN' | 'CONFLICT')
              }
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-600"
            >
              <option value="ALL">Semua Status</option>
              <option value="AUTO">Otomatis</option>
              <option value="MANUAL">Edit Manual (Utama)</option>
              <option value="HAS_BACKUP">Ada Slot Cadangan</option>
              <option value="NO_BACKUP">Belum Ada Cadangan</option>
              <option value="EXTERNAL">Pemateri Eksternal</option>
              <option value="PENYESUAIAN">Perlu Penyesuaian Jenjang</option>
              <option value="CONFLICT">Ada Benturan Jadwal</option>
            </select>

            <div className="text-[11px] text-slate-500 tabular-nums ml-auto flex items-center gap-2 whitespace-nowrap">
              <span>
                Menampilkan <strong className="text-slate-900">{filteredRows.length}</strong> / {allScopeRows.length}
              </span>
              {hasActiveMappingFilter && (
                <button
                  type="button"
                  onClick={resetMappingFilters}
                  className="text-amber-800 hover:underline font-semibold cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* 4-Level Mapping Data Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {filteredRows.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-900">Tidak ada butir materi yang cocok</p>
                <p className="text-xs text-slate-500">Ubah kata kunci pencarian atau setel ulang filter di atas.</p>
                {hasActiveMappingFilter && (
                  <button
                    type="button"
                    onClick={resetMappingFilters}
                    className="mt-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Tampilkan Semua Baris
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th className="py-2.5 px-3 w-28 whitespace-nowrap">Kode</th>
                      <th className="py-2.5 px-3 min-w-72 whitespace-nowrap">
                        Hierarki (Materi · Sub Materi · Sub-Sub Materi)
                      </th>
                      <th className="py-2.5 px-3 w-36 whitespace-nowrap">JP &amp; Target Jenjang</th>
                      <th className="py-2.5 px-3 min-w-68 whitespace-nowrap">Pemateri Utama (Edit Manual)</th>
                      <th className="py-2.5 px-3 min-w-72 whitespace-nowrap">Slot Cadangan / Tim (Multi-WI)</th>
                      <th className="py-2.5 px-3 w-48 whitespace-nowrap">Skor &amp; Faktor Utama</th>
                      <th className="py-2.5 px-3 w-20 text-right whitespace-nowrap">Rincian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleRows.map((row) => {
                      const isExpanded = Boolean(expandedRowKeys[row.key]);
                      const topCandidatesMap = new Map<number, { id: number; label: string }>();
                      topCandidatesMap.set(row.recommended.lecturerId, {
                        id: row.recommended.lecturerId,
                        label: `★ ${row.recommended.name} (${row.recommended.matchPercent}% · ${
                          row.recommended.isExternal ? 'Ekst.' : `Ahli ${row.recommended.grade}`
                        } · Rek. #1)`
                      });
                      row.alternatives.forEach((alt, idx) => {
                        if (!topCandidatesMap.has(alt.lecturerId)) {
                          topCandidatesMap.set(alt.lecturerId, {
                            id: alt.lecturerId,
                            label: `${alt.name} (${alt.matchPercent}% · ${
                              alt.isExternal ? 'Ekst.' : `Ahli ${alt.grade}`
                            } · Alt. #${idx + 2})`
                          });
                        }
                      });
                      const topCandidates = Array.from(topCandidatesMap.values());
                      const positiveReasons = row.effective.reasons.filter(r => r.points > 0).slice(0, 2);

                      const externalOptGroup = (
                        <optgroup label={`Pemateri Eksternal / Luar Satker (${externalSpeakers.length})`}>
                          {externalSpeakers.map(ext => (
                            <option key={`ext-${ext.id}`} value={ext.id}>
                              {ext.name} — {ext.institution}
                            </option>
                          ))}
                        </optgroup>
                      );

                      const usedSpeakerIds = new Set<number>([
                        row.effective.lecturerId,
                        ...row.backupSpeakers.map(b => b.candidate.lecturerId)
                      ]);
                      const nextSuggestedBackup = [...row.alternatives, row.recommended].find(
                        c => !usedSpeakerIds.has(c.lecturerId)
                      );

                      const renderBackupSelectOptions = (excludeIds: Set<number>) => {
                        const filteredTop = topCandidates.filter(tc => !excludeIds.has(tc.id));
                        const filteredExt = externalSpeakers.filter(ext => !excludeIds.has(ext.id));
                        const filteredMadya = madyaLecturers.filter(l => !excludeIds.has(l.id));
                        const filteredMuda = mudaLecturers.filter(l => !excludeIds.has(l.id));
                        const filteredPertama = pertamaLecturers.filter(l => !excludeIds.has(l.id));
                        const extGroup = filteredExt.length > 0 ? (
                          <optgroup label={`Pemateri Eksternal (${filteredExt.length})`}>
                            {filteredExt.map(ext => (
                              <option key={`bext-${ext.id}`} value={ext.id}>
                                {ext.name} — {ext.institution}
                              </option>
                            ))}
                          </optgroup>
                        ) : null;
                        return (
                          <>
                            {filteredTop.length > 0 && (
                              <optgroup label="Rekomendasi Alternatif">
                                {filteredTop.map(tc => (
                                  <option key={`btop-${tc.id}`} value={tc.id}>
                                    {tc.label}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {row.isClinicalExternalPreferred && extGroup}
                            <optgroup label={`WI Ahli Madya (${filteredMadya.length})`}>
                              {filteredMadya.map(l => (
                                <option key={`bm-${l.id}`} value={l.id}>
                                  {l.name} ({l.category})
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={`WI Ahli Muda (${filteredMuda.length})`}>
                              {filteredMuda.map(l => (
                                <option key={`bu-${l.id}`} value={l.id}>
                                  {l.name} ({l.category})
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={`WI Ahli Pertama (${filteredPertama.length})`}>
                              {filteredPertama.map(l => (
                                <option key={`bp-${l.id}`} value={l.id}>
                                  {l.name} ({l.category})
                                </option>
                              ))}
                            </optgroup>
                            {!row.isClinicalExternalPreferred && extGroup}
                          </>
                        );
                      };

                      return (
                        <React.Fragment key={row.key}>
                          <tr
                            className={`align-top transition-colors ${
                              row.isManualOverride
                                ? 'bg-amber-50/35 hover:bg-amber-50/60'
                                : 'bg-white hover:bg-slate-50/70'
                            }`}
                          >
                            {/* Composite Code */}
                            <td className="py-3 px-3 font-mono text-[11px] font-bold text-slate-800 tabular-nums whitespace-nowrap">
                              <div>{row.compositeCode}</div>
                              <div className="text-[10px] font-sans font-medium text-slate-500 mt-0.5">
                                {row.groupType}{row.hasSubSubMateri ? ' · Sub-Sub' : ''}
                              </div>
                            </td>

                            {/* Hierarchy */}
                            <td className="py-3 px-3">
                              {scopeMode === 'all' && (
                                <div className="text-[10px] font-semibold text-amber-800 mb-0.5">
                                  [{row.programCode}] {row.programName}
                                </div>
                              )}
                              <div className="font-bold text-slate-900 leading-snug">
                                {row.hasSubSubMateri ? row.subSubTitle : row.subMateriTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                <span className="font-medium text-slate-600">{row.materiTitle}</span>
                                {row.hasSubSubMateri && (
                                  <>
                                    {' › '}
                                    <span>{row.subMateriTitle}</span>
                                  </>
                                )}
                              </div>
                              {row.isClinicalExternalPreferred && (
                                <div className="text-[10px] font-semibold text-blue-800 mt-1">
                                  Prioritas praktisi klinis / eksternal terakreditasi
                                </div>
                              )}
                            </td>

                            {/* JP & Target Grade */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                                {formatJpValue(row.estimatedJp)} JP
                              </div>
                              <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
                                Ahli {row.targetGrade}
                              </div>
                              <div className="text-[10px] text-slate-500">{row.targetRanah}</div>
                            </td>

                            {/* Effective Speaker Dropdown */}
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-1.5">
                                <select
                                  aria-label={`Pemateri untuk ${row.compositeCode}`}
                                  value={row.effective.lecturerId}
                                  onChange={(e) => handleSelectSpeaker(row, Number(e.target.value))}
                                  className={`w-full min-w-56 px-2 py-1.5 text-xs font-semibold rounded-md border focus:outline-none ${
                                    row.isManualOverride
                                      ? 'bg-white border-amber-400 text-slate-900 focus:border-amber-600'
                                      : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-white focus:bg-white focus:border-slate-500'
                                  }`}
                                >
                                  <optgroup label="Rekomendasi & Alternatif Terbaik">
                                    {topCandidates.map(tc => (
                                      <option key={`top-${tc.id}`} value={tc.id}>
                                        {tc.label}
                                      </option>
                                    ))}
                                  </optgroup>
                                  {row.isClinicalExternalPreferred && externalOptGroup}
                                  <optgroup label={`WI Ahli Madya (${madyaLecturers.length})`}>
                                    {madyaLecturers.map(l => (
                                      <option key={`m-${l.id}`} value={l.id}>
                                        {l.name} ({l.category})
                                      </option>
                                    ))}
                                  </optgroup>
                                  <optgroup label={`WI Ahli Muda (${mudaLecturers.length})`}>
                                    {mudaLecturers.map(l => (
                                      <option key={`u-${l.id}`} value={l.id}>
                                        {l.name} ({l.category})
                                      </option>
                                    ))}
                                  </optgroup>
                                  <optgroup label={`WI Ahli Pertama (${pertamaLecturers.length})`}>
                                    {pertamaLecturers.map(l => (
                                      <option key={`p-${l.id}`} value={l.id}>
                                        {l.name} ({l.category})
                                      </option>
                                    ))}
                                  </optgroup>
                                  {!row.isClinicalExternalPreferred && externalOptGroup}
                                </select>
                                {row.isManualOverride && (
                                  <button
                                    type="button"
                                    onClick={() => onClearSubMateriPrimaryOverride(row.key)}
                                    className="p-1.5 rounded-md text-amber-800 hover:bg-amber-100 border border-amber-200 cursor-pointer shrink-0"
                                    title="Kembalikan pemateri utama ke rekomendasi otomatis (slot cadangan tetap tersimpan)"
                                    aria-label="Reset pemateri utama ke otomatis"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
                                <span
                                  className={
                                    row.isManualOverride
                                      ? 'font-bold text-amber-800'
                                      : 'font-medium text-slate-500'
                                  }
                                >
                                  {row.isManualOverride ? 'Manual' : 'Otomatis'}
                                </span>
                                <span className="text-slate-300" aria-hidden="true">·</span>
                                <span className="text-slate-600">
                                  {row.effective.isExternal
                                    ? row.effective.institution || 'Eksternal'
                                    : `WI Ahli ${row.effective.grade}`}
                                </span>
                                {row.effective.isActiveInProgram && (
                                  <>
                                    <span className="text-slate-300" aria-hidden="true">·</span>
                                    <span className="font-semibold text-emerald-700">Aktif di diklat</span>
                                  </>
                                )}
                                {row.effective.isChosenInForm && (
                                  <>
                                    <span className="text-slate-300" aria-hidden="true">·</span>
                                    <span className="font-semibold text-blue-700">Pilihan Form WI</span>
                                  </>
                                )}
                                {row.effective.hasDateConflict && (
                                  <>
                                    <span className="text-slate-300" aria-hidden="true">·</span>
                                    <span className="font-semibold text-red-700 inline-flex items-center gap-0.5">
                                      <AlertTriangle className="w-3 h-3" />
                                      <span>Cek jadwal</span>
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>

                            {/* Backup / Co-Teaching Speaker Slots (Multi-WI) */}
                            <td className="py-3 px-3">
                              <div className="space-y-1.5">
                                {row.backupSpeakers.length === 0 ? (
                                  <div className="flex items-center gap-1">
                                    <select
                                      aria-label={`Tambah slot cadangan 1 untuk ${row.compositeCode}`}
                                      value=""
                                      onChange={(e) => {
                                        const val = Number(e.target.value);
                                        if (val) handleAddBackupSlot(row, val, 'Cadangan');
                                      }}
                                      className="w-full min-w-48 px-2 py-1 text-[11px] rounded-md border border-dashed border-slate-300 bg-slate-50/70 text-slate-600 hover:bg-white hover:border-slate-400 focus:outline-none focus:border-amber-600 focus:bg-white"
                                    >
                                      <option value="">— Pilih Slot Cadangan 1 —</option>
                                      {renderBackupSelectOptions(new Set([row.effective.lecturerId]))}
                                    </select>
                                    {nextSuggestedBackup && (
                                      <button
                                        type="button"
                                        onClick={() => handleAddBackupSlot(row, nextSuggestedBackup.lecturerId, 'Cadangan')}
                                        className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200 text-[10px] font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                                        title={`Isi otomatis dengan ${nextSuggestedBackup.name} (${nextSuggestedBackup.matchPercent}%)`}
                                      >
                                        + Rek.
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <>
                                    {row.backupSpeakers.map((b, bIdx) => {
                                      const excludeForSlot = new Set<number>([row.effective.lecturerId]);
                                      row.backupSpeakers.forEach((other, oIdx) => {
                                        if (oIdx !== bIdx) excludeForSlot.add(other.candidate.lecturerId);
                                      });
                                      return (
                                        <div key={`${row.key}-bk-${b.candidate.lecturerId}-${bIdx}`} className="flex items-center gap-1">
                                          <select
                                            aria-label={`Slot ${b.role} ${bIdx + 1} untuk ${row.compositeCode}`}
                                            value={b.candidate.lecturerId}
                                            onChange={(e) => handleUpdateBackupSlotLecturer(row, bIdx, Number(e.target.value))}
                                            className="w-full min-w-44 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-amber-600"
                                          >
                                            {renderBackupSelectOptions(excludeForSlot)}
                                          </select>
                                          <button
                                            type="button"
                                            onClick={() => handleToggleBackupSlotRole(row, bIdx)}
                                            className={`px-1.5 py-1 rounded-md border text-[10px] font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                                              b.role === 'Pendamping'
                                                ? 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                                                : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                                            }`}
                                            title="Klik untuk ganti peran antara Cadangan (standby) dan Pendamping (co-teaching)"
                                          >
                                            {b.role}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveBackupSlot(row, bIdx)}
                                            className="p-1 rounded-md text-slate-400 hover:text-red-700 hover:bg-red-50 transition cursor-pointer shrink-0"
                                            title="Hapus slot ini"
                                            aria-label="Hapus slot pemateri cadangan"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      );
                                    })}

                                    {addingSlotKey === row.key ? (
                                      <div className="flex items-center gap-1">
                                        <select
                                          aria-label={`Pilih slot cadangan tambahan untuk ${row.compositeCode}`}
                                          value=""
                                          autoFocus
                                          onChange={(e) => {
                                            const val = Number(e.target.value);
                                            if (val) handleAddBackupSlot(row, val, 'Cadangan');
                                          }}
                                          className="w-full min-w-44 px-2 py-1 text-[11px] rounded-md border border-amber-400 bg-white text-slate-800 focus:outline-none focus:border-amber-600"
                                        >
                                          <option value="">— Pilih Slot #{row.backupSpeakers.length + 1} —</option>
                                          {renderBackupSelectOptions(usedSpeakerIds)}
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() => setAddingSlotKey(null)}
                                          className="p-1 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                                          title="Batal"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ) : row.backupSpeakers.length < 4 ? (
                                      <div className="flex items-center gap-2 pt-0.5 text-[10px]">
                                        <button
                                          type="button"
                                          onClick={() => setAddingSlotKey(row.key)}
                                          className="inline-flex items-center gap-0.5 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                                        >
                                          <Plus className="w-3 h-3" />
                                          <span>Tambah Slot</span>
                                        </button>
                                        {nextSuggestedBackup && (
                                          <>
                                            <span className="text-slate-300" aria-hidden="true">·</span>
                                            <button
                                              type="button"
                                              onClick={() => handleAddBackupSlot(row, nextSuggestedBackup.lecturerId, 'Cadangan')}
                                              className="font-semibold text-amber-800 hover:underline cursor-pointer whitespace-nowrap"
                                              title={`Tambah ${nextSuggestedBackup.name} sebagai Cadangan`}
                                            >
                                              + Rek. #{row.backupSpeakers.length + 1}
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    ) : null}
                                  </>
                                )}
                              </div>
                            </td>

                            {/* Score & Top Factors */}
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-1.5 tabular-nums">
                                <span
                                  className={`font-bold text-xs ${
                                    row.effective.matchPercent >= 75
                                      ? 'text-emerald-700'
                                      : row.effective.matchPercent >= 55
                                      ? 'text-amber-800'
                                      : 'text-slate-700'
                                  }`}
                                >
                                  {row.effective.matchPercent}%
                                </span>
                                <span className="text-slate-300" aria-hidden="true">·</span>
                                <span
                                  className={`text-[10px] font-semibold ${
                                    row.effective.gradeSuitability === 'TEPAT'
                                      ? 'text-emerald-700'
                                      : row.effective.gradeSuitability === 'KOMPATIBEL'
                                      ? 'text-slate-600'
                                      : 'text-amber-800'
                                  }`}
                                >
                                  {row.effective.gradeSuitability === 'TEPAT'
                                    ? 'Tepat Jenjang'
                                    : row.effective.gradeSuitability === 'KOMPATIBEL'
                                    ? 'Kompatibel'
                                    : 'Penyesuaian'}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                                {positiveReasons.length > 0
                                  ? positiveReasons.map(r => r.factorLabel).join(' · ')
                                  : 'Penyesuaian manual / umum'}
                              </div>
                              {row.overrideNote && (
                                <div className="text-[10px] text-amber-800 italic mt-0.5 truncate max-w-48">
                                  Catatan: {row.overrideNote}
                                </div>
                              )}
                            </td>

                            {/* Expand Button */}
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => toggleRowExpand(row)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <span>Detail</span>
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </td>
                          </tr>

                          {/* Expanded Transparent Factor Breakdown & Alternatives */}
                          {isExpanded && (
                            <tr className="bg-slate-50/80">
                              <td colSpan={7} className="px-4 py-3.5 border-t border-slate-200">
                                <div className="space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pb-2 border-b border-slate-200">
                                    <div className="font-mono text-[10px] text-slate-700 break-all">
                                      <strong className="font-sans text-slate-900">
                                        {row.hasSubSubMateri ? 'Jalur 4-Level:' : 'Jalur 3-Level:'}
                                      </strong>{' '}
                                      {row.hierarchyPath}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500">
                                      <span>
                                        Ranah target: <strong className="text-slate-700">Ahli {row.targetGrade} · {row.targetRanah}</strong>
                                      </span>
                                      {row.linkedSubjectCode && (
                                        <span className="break-words" title={row.linkedSubjectCode}>
                                          · Ref. Katalog: <strong className="text-slate-700">{row.linkedSubjectCode}</strong>
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {!row.effective.isExternal && row.effective.gradeDirection && (
                                    <div className={`text-[10px] leading-snug ${
                                      row.effective.gradeDirection === 'STEP_UP_2' || row.effective.gradeDirection === 'STEP_DOWN_2'
                                        ? 'text-red-700 font-semibold'
                                        : row.effective.gradeDirection === 'STEP_UP_1'
                                        ? 'text-amber-800 font-medium'
                                        : 'text-slate-600'
                                    }`}>
                                      <strong>Acuan Permen PANRB No. 42/2021:</strong>{' '}
                                      {row.effective.gradeDirection === 'EXACT'
                                        ? 'Setara jenjang (100% AK · Pasal 8 ayat 1).'
                                        : row.effective.gradeDirection === 'STEP_DOWN_1'
                                        ? 'Turun 1 tingkat — 100% AK butir target, wajib penugasan tertulis pimpinan unit kerja (Pasal 10 & 11 ayat 1b).'
                                        : row.effective.gradeDirection === 'STEP_UP_1'
                                        ? 'Naik 1 tingkat — 80% AK butir target, wajib penugasan tertulis pimpinan unit kerja (Pasal 10 & 11 ayat 1a).'
                                        : 'Melebihi batas maksimal ±1 tingkat Pasal 10 — tidak memperoleh AK lintas jenjang dan disarankan dialihkan.'}
                                    </div>
                                  )}

                                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    {/* Left: Scoring Factors of Effective Speaker */}
                                    <div className="lg:col-span-7 space-y-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <h4 className="text-xs font-bold text-slate-900">
                                          Analisis Faktor Pemateri Efektif:{' '}
                                          {onSelectLecturer ? (
                                            <button
                                              type="button"
                                              onClick={() => onSelectLecturer(row.effective.lecturerId)}
                                              className="text-amber-800 hover:underline cursor-pointer"
                                            >
                                              {row.effective.name}
                                            </button>
                                          ) : (
                                            row.effective.name
                                          )}
                                        </h4>
                                        <span className="text-[11px] font-mono font-bold text-slate-700 tabular-nums">
                                          Skor {row.effective.score} ({row.effective.matchPercent}%)
                                        </span>
                                      </div>

                                      {row.effective.reasons.length > 0 ? (
                                        <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200 bg-white">
                                          {row.effective.reasons.map((reason, rIdx) => (
                                            <div
                                              key={rIdx}
                                              className="px-3 py-1.5 flex items-start justify-between gap-3 text-[11px]"
                                            >
                                              <div className="min-w-0">
                                                <span className="font-semibold text-slate-800">{reason.factorLabel}: </span>
                                                <span className="text-slate-600">{reason.detail}</span>
                                              </div>
                                              <span
                                                className={`font-mono font-bold tabular-nums shrink-0 ${
                                                  reason.points > 0
                                                    ? 'text-emerald-700'
                                                    : reason.points < 0
                                                    ? 'text-red-700'
                                                    : 'text-slate-500'
                                                }`}
                                              >
                                                {reason.points > 0 ? `+${reason.points}` : reason.points}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <p className="text-[11px] text-slate-500">
                                          Tidak ada kecocokan kata kunci otomatis; dipilih sebagai penugasan umum/manual.
                                        </p>
                                      )}

                                      {(row.effective.matchedCertifications.length > 0 ||
                                        row.effective.matchedWorkHistory.length > 0 ||
                                        row.effective.matchedCompetencies.length > 0) && (
                                        <div className="text-[10px] text-slate-600 space-y-0.5 pt-1">
                                          {row.effective.matchedCertifications.length > 0 && (
                                            <div>
                                              <strong className="text-slate-800">Sertifikasi relevan:</strong>{' '}
                                              {row.effective.matchedCertifications.join('; ')}
                                            </div>
                                          )}
                                          {row.effective.matchedWorkHistory.length > 0 && (
                                            <div>
                                              <strong className="text-slate-800">Riwayat penugasan relevan:</strong>{' '}
                                              {row.effective.matchedWorkHistory.join('; ')}
                                            </div>
                                          )}
                                          {row.effective.matchedCompetencies.length > 0 && (
                                            <div>
                                              <strong className="text-slate-800">Keahlian relevan:</strong>{' '}
                                              {row.effective.matchedCompetencies.join('; ')}
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {/* Optional Override Note */}
                                      <div className="flex items-center gap-2 pt-1.5">
                                        <input
                                          type="text"
                                          value={noteDrafts[row.key] ?? row.overrideNote ?? ''}
                                          onChange={(e) =>
                                            setNoteDrafts(prev => ({ ...prev, [row.key]: e.target.value }))
                                          }
                                          placeholder="Catatan penugasan sub-sub materi ini (opsional)..."
                                          className="flex-1 px-2.5 py-1 text-[11px] bg-white border border-slate-300 rounded-md focus:outline-none focus:border-amber-600"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSaveRowNote(row)}
                                          className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                                        >
                                          Simpan Catatan
                                        </button>
                                      </div>
                                    </div>

                                    {/* Right: Recommended & Top Alternatives */}
                                    <div className="lg:col-span-5 space-y-2">
                                      <h4 className="text-xs font-bold text-slate-900">
                                        Kandidat Rekomendasi &amp; Alternatif
                                      </h4>

                                      <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200 bg-white">
                                        {[row.recommended, ...row.alternatives].map((cand, cIdx) => {
                                          const isCurrent = cand.lecturerId === row.effective.lecturerId;
                                          const topReason = cand.reasons.find(r => r.points > 0);
                                          return (
                                            <div
                                              key={`${cand.lecturerId}-${cIdx}`}
                                              className="px-3 py-2 flex items-start justify-between gap-2 text-[11px]"
                                            >
                                              <div className="min-w-0">
                                                <div className="font-bold text-slate-900 leading-snug">
                                                  <span className="text-slate-400 font-mono mr-1">#{cIdx + 1}</span>
                                                  {onSelectLecturer ? (
                                                    <button
                                                      type="button"
                                                      onClick={() => onSelectLecturer(cand.lecturerId)}
                                                      className="hover:text-amber-800 hover:underline text-left cursor-pointer"
                                                    >
                                                      {cand.name}
                                                    </button>
                                                  ) : (
                                                    cand.name
                                                  )}
                                                </div>
                                                <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                                                  {cand.isExternal ? cand.institution || 'Eksternal' : `WI Ahli ${cand.grade}`}
                                                  {' · '}
                                                  <strong className="text-slate-700">{cand.matchPercent}%</strong>
                                                  {topReason ? ` · ${topReason.factorLabel}` : ''}
                                                </div>
                                              </div>
                                              {(() => {
                                                const existingBackup = row.backupSpeakers.find(
                                                  b => b.candidate.lecturerId === cand.lecturerId
                                                );
                                                if (isCurrent) {
                                                  return (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 whitespace-nowrap shrink-0 pt-0.5">
                                                      <CheckCircle2 className="w-3 h-3" />
                                                      <span>Utama</span>
                                                    </span>
                                                  );
                                                }
                                                return (
                                                  <div className="flex items-center gap-1 shrink-0">
                                                    {existingBackup ? (
                                                      <span className="text-[10px] font-semibold text-amber-800 whitespace-nowrap pr-1">
                                                        {existingBackup.role}
                                                      </span>
                                                    ) : (
                                                      <button
                                                        type="button"
                                                        onClick={() => handleAddBackupSlot(row, cand.lecturerId, 'Cadangan')}
                                                        className="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                                                      >
                                                        + Cadangan
                                                      </button>
                                                    )}
                                                    <button
                                                      type="button"
                                                      onClick={() => handleSelectSpeaker(row, cand.lecturerId)}
                                                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-800 text-[10px] font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                                                    >
                                                      {cIdx === 0 ? 'Pakai Rek.' : 'Pilih'}
                                                    </button>
                                                  </div>
                                                );
                                              })()}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer (All 43 Programs) */}
            {filteredRows.length > PAGE_SIZE && (
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-600 tabular-nums">
                  Halaman <strong className="text-slate-900">{safePage}</strong> dari {totalPages} ({filteredRows.length} baris)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-700 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-700 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: REKAP & EDIT MANUAL KAKURSUS / WAKAKURSUS 43 DIKLAT            */}
      {/* ===================================================================== */}
      {activeSubTab === 'leadership' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
              <div className="relative flex-1 min-w-56 max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leadershipSearch}
                  onChange={(e) => setLeadershipSearch(e.target.value)}
                  placeholder="Cari diklat, kode, Kakursus, atau Wakakursus..."
                  className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-amber-600"
                />
                {leadershipSearch && (
                  <button
                    type="button"
                    onClick={() => setLeadershipSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                aria-label="Filter status penetapan pimpinan kursus"
                value={leadershipFilter}
                onChange={(e) => setLeadershipFilter(e.target.value as 'ALL' | 'MANUAL_ONLY' | 'AUTO_ONLY')}
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-amber-600"
              >
                <option value="ALL">Semua 43 Diklat</option>
                <option value="MANUAL_ONLY">Hanya Edit Manual ({totalManualLeadershipCount})</option>
                <option value="AUTO_ONLY">Hanya Otomatis ({43 - totalManualLeadershipCount})</option>
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs shrink-0">
              <span className="text-slate-600 tabular-nums flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>{kakursusEligibleLecturers.length} WI eligible Kakursus · {wakakursusEligibleLecturers.length} WI eligible Wakakursus</span>
              </span>
              {totalManualLeadershipCount > 0 && (
                <button
                  type="button"
                  onClick={() => setPendingConfirm('all-leadership')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 text-red-700 border border-red-200 font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Reset Semua ({totalManualLeadershipCount})</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                  <th className="py-2.5 px-3 w-12 text-center whitespace-nowrap">No</th>
                  <th className="py-2.5 px-3 min-w-60 whitespace-nowrap">Program Diklat TA 2027</th>
                  <th className="py-2.5 px-3 min-w-64 whitespace-nowrap">Kakursus ({KAKURSUS_REQUIREMENT_SHORT})</th>
                  <th className="py-2.5 px-3 min-w-64 whitespace-nowrap">Wakakursus ({WAKAKURSUS_REQUIREMENT_SHORT})</th>
                  <th className="py-2.5 px-3 w-28 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeadershipPrograms.map((prog) => {
                  const rec = leadershipMap.get(prog.id);
                  if (!rec) return null;
                  const anyManual = Boolean(rec.isKakursusManual || rec.isWakakursusManual);

                  return (
                    <tr
                      key={prog.id}
                      className={`align-top ${anyManual ? 'bg-amber-50/35' : 'bg-white hover:bg-slate-50/60'}`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                        {String(prog.id).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 leading-snug">{prog.name}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                          <span className="font-mono font-semibold text-amber-800">{prog.code}</span>
                          {' · '}
                          {prog.displayDate}
                          {' · '}
                          {getProgramTotalJp(prog)} JP
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Kakursus ${prog.code} (${KAKURSUS_REQUIREMENT_LABEL})`}
                          value={rec.kakursus.lecturerId}
                          onChange={(e) => {
                            const nextId = Number(e.target.value);
                            if (rec.autoKakursus && nextId === rec.autoKakursus.lecturerId) {
                              onClearLeadershipOverride(prog.id, 'kakursus');
                            } else {
                              onSaveLeadershipOverride(prog.id, { kakursusLecturerId: nextId });
                            }
                          }}
                          className={`w-full px-2 py-1.5 text-xs font-semibold rounded-md border focus:outline-none ${
                            rec.kakursus.meetsGradeRequirement === false
                              ? 'bg-red-50 border-red-400 text-red-950'
                              : rec.isKakursusManual
                              ? 'bg-white border-amber-400 text-slate-900'
                              : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-white'
                          }`}
                        >
                          {renderLeadershipOptions('kakursus', rec)}
                        </select>
                        <div className="text-[10px] mt-0.5 text-slate-500">
                          <span className={rec.kakursus.meetsGradeRequirement === false ? 'font-bold text-red-700' : rec.isKakursusManual ? 'font-bold text-amber-800' : 'text-emerald-700 font-medium'}>
                            {rec.isKakursusManual ? 'Manual' : 'Otomatis'}
                          </span>
                          {' · Ahli '}
                          {rec.kakursus.grade}
                          {' · '}
                          {rec.kakursus.location}
                        </div>
                        {rec.kakursus.meetsGradeRequirement === false && (
                          <div className="text-[10px] font-semibold text-red-700 mt-0.5">
                            {rec.kakursus.gradeRequirementNote}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Wakakursus ${prog.code} (${WAKAKURSUS_REQUIREMENT_LABEL})`}
                          value={rec.wakakursus.lecturerId}
                          onChange={(e) => {
                            const nextId = Number(e.target.value);
                            if (rec.autoWakakursus && nextId === rec.autoWakakursus.lecturerId) {
                              onClearLeadershipOverride(prog.id, 'wakakursus');
                            } else {
                              onSaveLeadershipOverride(prog.id, { wakakursusLecturerId: nextId });
                            }
                          }}
                          className={`w-full px-2 py-1.5 text-xs font-semibold rounded-md border focus:outline-none ${
                            rec.wakakursus.meetsGradeRequirement === false
                              ? 'bg-red-50 border-red-400 text-red-950'
                              : rec.isWakakursusManual
                              ? 'bg-white border-blue-400 text-slate-900'
                              : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-white'
                          }`}
                        >
                          {renderLeadershipOptions('wakakursus', rec)}
                        </select>
                        <div className="text-[10px] mt-0.5 text-slate-500">
                          <span className={rec.wakakursus.meetsGradeRequirement === false ? 'font-bold text-red-700' : rec.isWakakursusManual ? 'font-bold text-amber-800' : 'text-emerald-700 font-medium'}>
                            {rec.isWakakursusManual ? 'Manual' : 'Otomatis'}
                          </span>
                          {' · Ahli '}
                          {rec.wakakursus.grade}
                          {' · '}
                          {rec.wakakursus.location}
                        </div>
                        {rec.wakakursus.meetsGradeRequirement === false && (
                          <div className="text-[10px] font-semibold text-red-700 mt-0.5">
                            {rec.wakakursus.gradeRequirementNote}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProgramId(prog.id);
                              setScopeMode('single');
                              setActiveSubTab('mapping');
                            }}
                            className="px-2 py-1 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-800 transition cursor-pointer whitespace-nowrap"
                          >
                            Mapping
                          </button>
                          {anyManual && (
                            <button
                              type="button"
                              onClick={() => onClearLeadershipOverride(prog.id, 'both')}
                              className="p-1 rounded-md text-amber-800 hover:bg-amber-100 border border-amber-200 cursor-pointer"
                              title="Reset Kakursus & Wakakursus ke otomatis"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
