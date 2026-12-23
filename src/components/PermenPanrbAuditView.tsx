import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Printer,
  Download,
  ExternalLink,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileText,
  BookOpen,
  Scale,
  Calculator,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Trash2,
  Layers,
  Info,
} from 'lucide-react';
import {
  WI_GRADE_ORDER,
  PERMEN_PANRB_42_META,
  AK_JP_RATE_DISCLAIMER,
  REGULATORY_SCOPE_NOTE,
  PERMEN42_GRADES,
  PERMEN42_GRADE_LIST,
  PERMEN42_UNSUR,
  PERMEN42_PASAL8_BUTIR,
  PERMEN42_QUICK_REFERENCE,
  evaluateCrossGradeCompliance,
  isOutOfPasal10Limit,
  getStoredWrittenOrders,
  saveWrittenOrder,
  deleteWrittenOrder,
  getStoredWiAkAdjustments,
  saveWiAkAdjustment,
  resetWiAkAdjustments,
  getStoredAkJpRates,
  saveAkJpRates,
  resetAkJpRates,
  computeWiAnnualAkSummary,
  formatAkValue,
  buildComplianceAuditCsv,
  type WiGradeKey,
  type Permen42UnsurKey,
  type CrossGradeDirection,
  type CrossGradeEvaluation,
  type AkJpRateTable,
  type WrittenCrossGradeOrder,
  type WiAkAdjustment,
  type WiAnnualAkStatus,
  type ComplianceAuditCsvRow,
} from '../data/permenPanrb42Data.ts';
import {
  getAssignmentEffectiveJp,
  type AssignmentRecord,
} from '../data/assignmentStore.ts';
import {
  LECTURERS_DATA,
  evaluateSubjectSuitabilityForGrade,
  getWiGradeStandard,
  type Lecturer,
  type LecturerPreference,
} from '../data/lecturersData.ts';
import { TRAINING_PROGRAMS, type TrainingProgram } from '../data/programsData.ts';
import {
  buildAllProgramsSubMateriMapping,
  formatJpValue,
  type SubMateriOverride,
} from '../data/subMateriMappingStore.ts';

interface PermenPanrbAuditViewProps {
  assignments: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  subMateriOverrides?: Record<string, SubMateriOverride>;
  onNavigateToLecturer: (lecturerId: number) => void;
  onSelectProgram: (prog: TrainingProgram) => void;
  onOpenPrintAudit: () => void;
  onOpenSubMateriMapping?: (prog?: TrainingProgram) => void;
}

type AuditSubTab = 'audit-lintas' | 'target-ak' | 'pasal-8' | 'naskah';
type AuditScope = 'active' | 'mapping';
type DirectionFilter =
  | 'SEMUA'
  | 'HANYA_LINTAS'
  | 'EXACT'
  | 'STEP_UP_1'
  | 'STEP_DOWN_1'
  | 'OUT_OF_LIMIT';
type OrderFilter = 'SEMUA' | 'BELUM_ADA' | 'SUDAH_ADA';
type CategoryFilter = 'SEMUA' | 'Militer' | 'Sipil (PNS)';

interface AuditRow {
  orderKey: string;
  sourceLabel: string;
  lecturer: Lecturer;
  wiGrade: WiGradeKey;
  program: TrainingProgram;
  subjectLabel: string;
  subjectMeta?: string;
  targetGrade: WiGradeKey;
  jp: number;
  evaluation: CrossGradeEvaluation;
  isManualOverride?: boolean;
}

interface OrderDraft {
  letterNumber: string;
  signedDate: string;
  assignedBy: string;
  reason: string;
}

const DEFAULT_ASSIGNED_BY = 'Plt. Kapuspimjemenhan';
const MAPPING_PAGE_SIZE = 50;

function renderDirectionBadge(direction: CrossGradeDirection, shortLabel: string) {
  if (direction === 'EXACT') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{shortLabel}</span>
      </span>
    );
  }
  if (direction === 'STEP_DOWN_1') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 whitespace-nowrap">
        <Info className="w-3.5 h-3.5 shrink-0" />
        <span>{shortLabel}</span>
      </span>
    );
  }
  if (direction === 'STEP_UP_1') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{shortLabel}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{shortLabel}</span>
    </span>
  );
}

export const PermenPanrbAuditView: React.FC<PermenPanrbAuditViewProps> = ({
  assignments,
  preferencesMap,
  subMateriOverrides,
  onNavigateToLecturer,
  onSelectProgram,
  onOpenPrintAudit,
  onOpenSubMateriMapping,
}) => {
  const [subTab, setSubTab] = useState<AuditSubTab>('audit-lintas');

  // Persisted Permen 42 records (localStorage)
  const [writtenOrders, setWrittenOrders] = useState<Record<string, WrittenCrossGradeOrder>>(
    () => getStoredWrittenOrders(),
  );
  const [wiAdjustments, setWiAdjustments] = useState<Record<string, WiAkAdjustment>>(
    () => getStoredWiAkAdjustments(),
  );
  const [akRates, setAkRates] = useState<AkJpRateTable>(() => getStoredAkJpRates());

  // Tab 1: Audit Lintas Jenjang state
  const [scope, setScope] = useState<AuditScope>('active');
  const [auditSearch, setAuditSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('SEMUA');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('SEMUA');
  const [auditCategory, setAuditCategory] = useState<CategoryFilter>('SEMUA');
  const [mappingVisibleCount, setMappingVisibleCount] = useState<number>(MAPPING_PAGE_SIZE);
  const [editingOrderKey, setEditingOrderKey] = useState<string | null>(null);
  const [orderDraft, setOrderDraft] = useState<OrderDraft>({
    letterNumber: '',
    signedDate: '',
    assignedBy: DEFAULT_ASSIGNED_BY,
    reason: '',
  });
  const [orderError, setOrderError] = useState<string | null>(null);

  // Interactive AK simulator (Pasal 10 & 11)
  const [simWiGrade, setSimWiGrade] = useState<WiGradeKey>('Muda');
  const [simTargetGrade, setSimTargetGrade] = useState<WiGradeKey>('Madya');
  const [simJp, setSimJp] = useState<string>('12');
  const [simIsAsn, setSimIsAsn] = useState<boolean>(true);

  // Tab 2: Target AK Tahunan state
  const [showRateEditor, setShowRateEditor] = useState<boolean>(false);
  const [rateDraft, setRateDraft] = useState<AkJpRateTable>(() => getStoredAkJpRates());
  const [rateSavedNotice, setRateSavedNotice] = useState<string | null>(null);
  const [akSearch, setAkSearch] = useState('');
  const [akGradeFilter, setAkGradeFilter] = useState<'SEMUA' | 'Pertama' | 'Muda' | 'Madya'>('SEMUA');
  const [akCategory, setAkCategory] = useState<CategoryFilter>('SEMUA');
  const [akStatusFilter, setAkStatusFilter] = useState<'SEMUA' | WiAnnualAkStatus>('SEMUA');
  const [nonTeachingDrafts, setNonTeachingDrafts] = useState<Record<string, string>>({});
  const [confirmResetAk, setConfirmResetAk] = useState<boolean>(false);

  // Tab 3: Pasal 8-9 state
  const [pasal8Search, setPasal8Search] = useState('');
  const [pasal8Grade, setPasal8Grade] = useState<'SEMUA' | WiGradeKey>('SEMUA');
  const [pasal8Unsur, setPasal8Unsur] = useState<'SEMUA' | Permen42UnsurKey>('SEMUA');
  const [pasal8TeachingOnly, setPasal8TeachingOnly] = useState<boolean>(false);

  // Lookup maps
  const lecturerById = useMemo(
    () => new Map<number, Lecturer>(LECTURERS_DATA.map((l) => [l.id, l])),
    [],
  );
  const programById = useMemo(
    () => new Map<number, TrainingProgram>(TRAINING_PROGRAMS.map((p) => [p.id, p])),
    [],
  );

  // Active internal assignment audit rows (always computed for KPIs & Target AK)
  const activeAuditBundle = useMemo(() => {
    const rows: AuditRow[] = [];
    let excludedExternal = 0;
    let excludedBackup = 0;

    for (const asg of assignments) {
      if (asg.role === 'Cadangan') {
        excludedBackup += 1;
        continue;
      }
      if (asg.isExternal || asg.lecturerId >= 900) {
        excludedExternal += 1;
        continue;
      }
      const lecturer = lecturerById.get(asg.lecturerId);
      const program = programById.get(asg.programId);
      if (!lecturer || !program) continue;

      const wiGrade = getWiGradeStandard(lecturer.grade).gradeKey;
      const suitability = evaluateSubjectSuitabilityForGrade(asg.subject, lecturer.grade, program);
      const targetGrade: WiGradeKey = suitability.recommendedGrade;
      const jp = getAssignmentEffectiveJp(asg);
      const evaluation = evaluateCrossGradeCompliance(wiGrade, targetGrade, jp, {
        rates: akRates,
        isAsn: true,
      });

      rows.push({
        orderKey: `asg:${asg.id}`,
        sourceLabel: 'Penugasan Aktif',
        lecturer,
        wiGrade,
        program,
        subjectLabel: asg.subject,
        subjectMeta: asg.role ? `${asg.role} · ${program.displayDate}` : program.displayDate,
        targetGrade,
        jp,
        evaluation,
      });
    }

    rows.sort((a, b) => {
      const rank = (d: CrossGradeDirection) =>
        isOutOfPasal10Limit(d) ? 0 : d === 'STEP_UP_1' ? 1 : d === 'STEP_DOWN_1' ? 2 : 3;
      const diff = rank(a.evaluation.direction) - rank(b.evaluation.direction);
      if (diff !== 0) return diff;
      return a.program.startDate.localeCompare(b.program.startDate) || a.lecturer.name.localeCompare(b.lecturer.name);
    });

    return { rows, excludedExternal, excludedBackup };
  }, [assignments, lecturerById, programById, akRates]);

  // Lazy 836 sub-sub materi mapping rows (only computed when user selects 'mapping' scope)
  const mappingAuditBundle = useMemo(() => {
    if (scope !== 'mapping') {
      return { rows: [] as AuditRow[], excludedExternal: 0, totalRaw: 0 };
    }
    const allRows = buildAllProgramsSubMateriMapping(
      assignments,
      preferencesMap ?? {},
      subMateriOverrides,
    );
    const rows: AuditRow[] = [];
    let excludedExternal = 0;

    for (const r of allRows) {
      if (r.effective.isExternal || r.effective.grade === 'Eksternal' || r.effective.lecturerId >= 900) {
        excludedExternal += 1;
        continue;
      }
      const lecturer = lecturerById.get(r.effective.lecturerId);
      const program = programById.get(r.programId);
      if (!lecturer || !program) continue;

      const wiGrade = getWiGradeStandard(lecturer.grade).gradeKey;
      const targetGrade: WiGradeKey = r.targetGrade;
      const jp = r.estimatedJp;
      const evaluation = evaluateCrossGradeCompliance(wiGrade, targetGrade, jp, {
        rates: akRates,
        isAsn: true,
      });

      rows.push({
        orderKey: `map:${r.key}`,
        sourceLabel: 'Mapping Sub-Sub Materi',
        lecturer,
        wiGrade,
        program,
        subjectLabel: r.subSubTitle,
        subjectMeta: `${r.compositeCode} · ${r.materiTitle}`,
        targetGrade,
        jp,
        evaluation,
        isManualOverride: r.isManualOverride,
      });
    }

    rows.sort((a, b) => {
      const rank = (d: CrossGradeDirection) =>
        isOutOfPasal10Limit(d) ? 0 : d === 'STEP_UP_1' ? 1 : d === 'STEP_DOWN_1' ? 2 : 3;
      const diff = rank(a.evaluation.direction) - rank(b.evaluation.direction);
      if (diff !== 0) return diff;
      return a.program.id - b.program.id || a.orderKey.localeCompare(b.orderKey);
    });

    return { rows, excludedExternal, totalRaw: allRows.length };
  }, [scope, assignments, preferencesMap, subMateriOverrides, lecturerById, programById, akRates]);

  // 65-WI annual AK summary (Pasal 24, 25, 27) based on active internal assignments
  const wiAkSummaries = useMemo(() => {
    const accum = new Map<
      number,
      {
        sessionCount: number;
        jpExact: number;
        jpStepUp1: number;
        jpStepDown1: number;
        jpOutOfLimit: number;
        teachingAk: number;
      }
    >();

    for (const row of activeAuditBundle.rows) {
      const cur = accum.get(row.lecturer.id) ?? {
        sessionCount: 0,
        jpExact: 0,
        jpStepUp1: 0,
        jpStepDown1: 0,
        jpOutOfLimit: 0,
        teachingAk: 0,
      };
      cur.sessionCount += 1;
      const dir = row.evaluation.direction;
      if (dir === 'EXACT') cur.jpExact += row.jp;
      else if (dir === 'STEP_UP_1') cur.jpStepUp1 += row.jp;
      else if (dir === 'STEP_DOWN_1') cur.jpStepDown1 += row.jp;
      else cur.jpOutOfLimit += row.jp;
      cur.teachingAk += row.evaluation.estimatedAk;
      accum.set(row.lecturer.id, cur);
    }

    return LECTURERS_DATA.map((lecturer) => {
      const idStr = String(lecturer.id);
      const grade = getWiGradeStandard(lecturer.grade).gradeKey;
      const stats = accum.get(lecturer.id) ?? {
        sessionCount: 0,
        jpExact: 0,
        jpStepUp1: 0,
        jpStepDown1: 0,
        jpOutOfLimit: 0,
        teachingAk: 0,
      };
      const summary = computeWiAnnualAkSummary({
        lecturerId: idStr,
        grade,
        ...stats,
        adjustment: wiAdjustments[idStr],
      });
      return { lecturer, summary };
    });
  }, [activeAuditBundle.rows, wiAdjustments]);

  // Top KPI metrics (based on active internal sessions so numbers remain stable across sub-tabs)
  const kpis = useMemo(() => {
    const rows = activeAuditBundle.rows;
    const total = rows.length;
    let stepUp1 = 0;
    let stepDown1 = 0;
    let outOfLimit = 0;
    let requiresOrderCount = 0;
    let recordedOrderCount = 0;

    for (const r of rows) {
      const d = r.evaluation.direction;
      if (d === 'STEP_UP_1') stepUp1 += 1;
      else if (d === 'STEP_DOWN_1') stepDown1 += 1;
      else if (isOutOfPasal10Limit(d)) outOfLimit += 1;
      if (r.evaluation.requiresWrittenOrder) {
        requiresOrderCount += 1;
        if (writtenOrders[r.orderKey]?.letterNumber) {
          recordedOrderCount += 1;
        }
      }
    }

    const compliantCount = total - outOfLimit;
    const compliantPct = total > 0 ? Math.round((compliantCount / total) * 100) : 100;
    const targetMetCount = wiAkSummaries.filter(
      (item) => item.summary.status !== 'BELUM_TERCAPAI',
    ).length;
    const totalJp = wiAkSummaries.reduce((acc, item) => acc + item.summary.totalJp, 0);
    const avgJp = LECTURERS_DATA.length > 0 ? totalJp / LECTURERS_DATA.length : 0;

    return {
      total,
      compliantCount,
      compliantPct,
      stepUp1,
      stepDown1,
      crossGradeTotal: stepUp1 + stepDown1,
      outOfLimit,
      requiresOrderCount,
      recordedOrderCount,
      missingOrderCount: Math.max(0, requiresOrderCount - recordedOrderCount),
      targetMetCount,
      avgJp,
    };
  }, [activeAuditBundle.rows, writtenOrders, wiAkSummaries]);

  // Scope stats for active table
  const currentScopeRows = scope === 'active' ? activeAuditBundle.rows : mappingAuditBundle.rows;

  const filteredAuditRows = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return currentScopeRows.filter((row) => {
      if (auditCategory !== 'SEMUA' && row.lecturer.category !== auditCategory) return false;
      const d = row.evaluation.direction;
      if (directionFilter === 'HANYA_LINTAS' && d === 'EXACT') return false;
      if (directionFilter === 'EXACT' && d !== 'EXACT') return false;
      if (directionFilter === 'STEP_UP_1' && d !== 'STEP_UP_1') return false;
      if (directionFilter === 'STEP_DOWN_1' && d !== 'STEP_DOWN_1') return false;
      if (directionFilter === 'OUT_OF_LIMIT' && !isOutOfPasal10Limit(d)) return false;

      if (orderFilter !== 'SEMUA') {
        if (!row.evaluation.requiresWrittenOrder) return false;
        const hasOrder = Boolean(writtenOrders[row.orderKey]?.letterNumber);
        if (orderFilter === 'SUDAH_ADA' && !hasOrder) return false;
        if (orderFilter === 'BELUM_ADA' && hasOrder) return false;
      }

      if (!q) return true;
      return (
        row.lecturer.name.toLowerCase().includes(q) ||
        row.program.name.toLowerCase().includes(q) ||
        row.program.code.toLowerCase().includes(q) ||
        row.subjectLabel.toLowerCase().includes(q) ||
        (row.subjectMeta ? row.subjectMeta.toLowerCase().includes(q) : false)
      );
    });
  }, [currentScopeRows, auditSearch, directionFilter, orderFilter, auditCategory, writtenOrders]);

  const displayedAuditRows = useMemo(() => {
    if (scope === 'active') return filteredAuditRows;
    return filteredAuditRows.slice(0, mappingVisibleCount);
  }, [scope, filteredAuditRows, mappingVisibleCount]);

  const simResult = useMemo(() => {
    const parsedJp = Number(simJp.replace(',', '.'));
    return evaluateCrossGradeCompliance(
      simWiGrade,
      simTargetGrade,
      Number.isFinite(parsedJp) && parsedJp >= 0 ? parsedJp : 0,
      { rates: akRates, isAsn: simIsAsn },
    );
  }, [simWiGrade, simTargetGrade, simJp, simIsAsn, akRates]);

  // Filtered 65-WI AK table
  const filteredWiAk = useMemo(() => {
    const q = akSearch.trim().toLowerCase();
    return wiAkSummaries.filter(({ lecturer, summary }) => {
      if (akGradeFilter !== 'SEMUA' && summary.grade !== akGradeFilter) return false;
      if (akCategory !== 'SEMUA' && lecturer.category !== akCategory) return false;
      if (akStatusFilter !== 'SEMUA' && summary.status !== akStatusFilter) return false;
      if (!q) return true;
      return (
        lecturer.name.toLowerCase().includes(q) ||
        lecturer.rankTitle.toLowerCase().includes(q)
      );
    });
  }, [wiAkSummaries, akSearch, akGradeFilter, akCategory, akStatusFilter]);

  // Grade-level summary for Tab 2
  const gradeSummaryCards = useMemo(() => {
    return PERMEN42_GRADE_LIST.map((spec) => {
      const members = wiAkSummaries.filter((x) => x.summary.grade === spec.grade);
      const totalJp = members.reduce((acc, x) => acc + x.summary.totalJp, 0);
      const avgJp = members.length > 0 ? totalJp / members.length : 0;
      const metCount = members.filter((x) => x.summary.status !== 'BELUM_TERCAPAI').length;
      return { spec, count: members.length, avgJp, metCount };
    });
  }, [wiAkSummaries]);

  // Filtered Pasal 8-9 items
  const filteredButir = useMemo(() => {
    const q = pasal8Search.trim().toLowerCase();
    return PERMEN42_PASAL8_BUTIR.filter((item) => {
      if (pasal8Grade !== 'SEMUA' && item.grade !== pasal8Grade) return false;
      if (pasal8Unsur !== 'SEMUA' && item.unsur !== pasal8Unsur) return false;
      if (pasal8TeachingOnly && !item.isTeachingCore) return false;
      if (!q) return true;
      return (
        item.kode.toLowerCase().includes(q) ||
        item.uraianKegiatan.toLowerCase().includes(q) ||
        item.hasilKerja.toLowerCase().includes(q) ||
        item.subUnsur.toLowerCase().includes(q)
      );
    });
  }, [pasal8Search, pasal8Grade, pasal8Unsur, pasal8TeachingOnly]);

  // Handlers: Written Order
  const handleStartEditOrder = (orderKey: string) => {
    const existing = writtenOrders[orderKey];
    setEditingOrderKey(orderKey);
    setOrderError(null);
    setOrderDraft({
      letterNumber: existing?.letterNumber ?? '',
      signedDate: existing?.signedDate ?? '',
      assignedBy: existing?.assignedBy ?? DEFAULT_ASSIGNED_BY,
      reason: existing?.reason ?? '',
    });
  };

  const handleSaveOrder = (orderKey: string) => {
    const trimmed = orderDraft.letterNumber.trim();
    if (!trimmed) {
      setOrderError('Nomor surat tugas wajib diisi.');
      return;
    }
    const next = saveWrittenOrder({
      key: orderKey,
      letterNumber: trimmed,
      signedDate: orderDraft.signedDate,
      assignedBy: orderDraft.assignedBy || DEFAULT_ASSIGNED_BY,
      reason: orderDraft.reason,
    });
    setWrittenOrders(next);
    setEditingOrderKey(null);
    setOrderError(null);
  };

  const handleDeleteOrder = (orderKey: string) => {
    const next = deleteWrittenOrder(orderKey);
    setWrittenOrders(next);
    if (editingOrderKey === orderKey) {
      setEditingOrderKey(null);
    }
  };

  // Handlers: AK/JP Rate Table
  const handleUpdateRateDraft = (grade: WiGradeKey, field: 'asn' | 'nonAsn', raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    setRateDraft((prev) => ({
      ...prev,
      [grade]: {
        ...prev[grade],
        [field]: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
      },
    }));
  };

  const handleSaveRates = () => {
    const saved = saveAkJpRates(rateDraft);
    setAkRates(saved);
    setRateDraft(saved);
    setRateSavedNotice('Koefisien AK/JP disimpan.');
    window.setTimeout(() => setRateSavedNotice(null), 2500);
  };

  const handleResetRates = () => {
    const defaults = resetAkJpRates();
    setAkRates(defaults);
    setRateDraft(defaults);
    setRateSavedNotice('Koefisien dikembalikan ke nilai awal.');
    window.setTimeout(() => setRateSavedNotice(null), 2500);
  };

  // Handlers: WI AK adjustments
  const handleCommitNonTeachingAk = (lecturerId: number, fallbackValue: number) => {
    const idStr = String(lecturerId);
    const raw = nonTeachingDrafts[idStr];
    if (raw === undefined) return;
    const normalized = raw.trim().replace(',', '.');
    const parsed = normalized === '' ? 0 : Number(normalized);
    const safe = Number.isFinite(parsed) && parsed >= 0 ? parsed : fallbackValue;
    const next = saveWiAkAdjustment(idStr, { nonTeachingAk: safe });
    setWiAdjustments(next);
    setNonTeachingDrafts((prev) => {
      const copy = { ...prev };
      delete copy[idStr];
      return copy;
    });
  };

  const handleToggleMaintenance = (lecturerId: number, checked: boolean) => {
    const next = saveWiAkAdjustment(String(lecturerId), { isMaintenanceMode: checked });
    setWiAdjustments(next);
  };

  const handleToggleHkm = (lecturerId: number, checked: boolean) => {
    const next = saveWiAkAdjustment(String(lecturerId), { hkmFulfilled: checked });
    setWiAdjustments(next);
  };

  const handleResetAllAdjustments = () => {
    const next = resetWiAkAdjustments();
    setWiAdjustments(next);
    setNonTeachingDrafts({});
    setConfirmResetAk(false);
  };

  // Export CSV (no window.open)
  const handleExportCsv = () => {
    const sourceRows =
      subTab === 'audit-lintas' && scope === 'mapping'
        ? filteredAuditRows
        : filteredAuditRows.length > 0 && subTab === 'audit-lintas'
        ? filteredAuditRows
        : activeAuditBundle.rows;

    const csvRows: ComplianceAuditCsvRow[] = sourceRows.map((r) => {
      const order = writtenOrders[r.orderKey];
      return {
        sumber: r.sourceLabel,
        namaWi: r.lecturer.name,
        kategori: r.lecturer.category,
        jenjangWi: r.wiGrade,
        diklat: `${r.program.code} - ${r.program.name}`,
        materi: r.subjectLabel,
        jenjangTarget: r.targetGrade,
        statusPasal10: r.evaluation.shortLabel,
        pengaliAkPersen: r.evaluation.akMultiplierPercent,
        jp: r.jp,
        estimasiAk: r.evaluation.estimatedAk,
        wajibSuratTugas: r.evaluation.requiresWrittenOrder
          ? 'Ya'
          : isOutOfPasal10Limit(r.evaluation.direction)
          ? 'Realokasi'
          : 'Tidak',
        nomorSuratTugas: order?.letterNumber ?? '',
        tanggalSuratTugas: order?.signedDate ?? '',
        acuanPasal: r.evaluation.pasalRef,
      };
    });

    const csvContent = buildComplianceAuditCsv(csvRows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const suffix = subTab === 'audit-lintas' && scope === 'mapping' ? 'mapping_submateri' : 'penugasan_aktif';
    link.download = `audit_permen_panrb_42_2021_${suffix}_TA2027.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const hasAnyWiAdjustment = Object.keys(wiAdjustments).length > 0;
  const teachingCoreCount = useMemo(
    () => PERMEN42_PASAL8_BUTIR.filter((b) => b.isTeachingCore).length,
    [],
  );

  return (
    <div className="space-y-5 pb-12">
      {/* Header Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
              <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                Panduan &amp; Audit Kepatuhan Permen PANRB No. 42 Tahun 2021
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              {PERMEN_PANRB_42_META.bnri} · Pasal 8 (Uraian Tugas), Pasal 10–11 (Lintas Jenjang), dan Pasal 24–27 (Target AK)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenPrintAudit}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Cetak Laporan Audit</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Ekspor CSV</span>
            </button>
            <a
              href={PERMEN_PANRB_42_META.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold whitespace-nowrap shrink-0 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Buka PDF Resmi</span>
            </a>
          </div>
        </div>
        <p className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
          {REGULATORY_SCOPE_NOTE}
        </p>
      </section>

      {/* 4 KPI Tiles */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            Kepatuhan Pasal 10 (±1)
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold font-mono tabular-nums ${
                kpis.outOfLimit === 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {kpis.compliantPct}%
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-600 tabular-nums">
            {kpis.compliantCount}/{kpis.total} sesi internal · Di luar batas: {kpis.outOfLimit}
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            Lintas Jenjang ±1
          </div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {kpis.crossGradeTotal} <span className="text-sm font-sans font-medium text-slate-500">sesi</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-600 tabular-nums">
            Naik 1 (80%): {kpis.stepUp1} · Turun 1 (100%): {kpis.stepDown1}
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            Surat Tugas Tercatat
          </div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {kpis.recordedOrderCount}
            <span className="text-base font-normal text-slate-400"> / {kpis.requiresOrderCount}</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-600 tabular-nums">
            {kpis.missingOrderCount === 0
              ? 'Seluruh sesi ±1 tercatat'
              : `Belum tercatat: ${kpis.missingOrderCount} sesi ±1`}
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            Target AK Pasal 24
          </div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {kpis.targetMetCount}
            <span className="text-base font-normal text-slate-400"> / {LECTURERS_DATA.length} WI</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-600 tabular-nums">
            Tercapai · Rata-rata JP: {formatJpValue(kpis.avgJp)} JP/WI
          </div>
        </div>
      </section>

      {/* Sub-Tabs */}
      <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {(
          [
            { id: 'audit-lintas', label: 'Audit Lintas Jenjang (Pasal 10 & 11)', icon: Scale },
            { id: 'target-ak', label: 'Target AK Tahunan (Pasal 24–27)', icon: Calculator },
            { id: 'pasal-8', label: `Matriks & ${PERMEN42_PASAL8_BUTIR.length} Butir Pasal 8–9`, icon: BookOpen },
            { id: 'naskah', label: 'Naskah Resmi & Ringkasan Pasal', icon: FileText },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================== TAB 1: AUDIT LINTAS JENJANG ==================== */}
      {subTab === 'audit-lintas' && (
        <div className="space-y-4">
          {/* Interactive Cross-Grade AK Simulator */}
          <section className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Simulasi Hitung AK Lintas Jenjang (Pasal 10 &amp; 11)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Nilai AK dihitung dari butir jenjang target × pengali Pasal 11 (80% naik 1 tingkat, 100% turun 1 tingkat).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="flex items-center gap-1.5 text-slate-700">
                  <span className="text-[11px] text-slate-500">Jenjang WI</span>
                  <select
                    value={simWiGrade}
                    onChange={(e) => setSimWiGrade(e.target.value as WiGradeKey)}
                    className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white text-slate-900"
                  >
                    {WI_GRADE_ORDER.map((g) => (
                      <option key={g} value={g}>
                        Ahli {g}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="text-slate-400">→</span>
                <label className="flex items-center gap-1.5 text-slate-700">
                  <span className="text-[11px] text-slate-500">Target</span>
                  <select
                    value={simTargetGrade}
                    onChange={(e) => setSimTargetGrade(e.target.value as WiGradeKey)}
                    className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white text-slate-900"
                  >
                    {WI_GRADE_ORDER.map((g) => (
                      <option key={g} value={g}>
                        Ahli {g}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-1.5 text-slate-700">
                  <span className="text-[11px] text-slate-500">JP</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    step="0.5"
                    value={simJp}
                    onChange={(e) => setSimJp(e.target.value)}
                    className="w-16 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white text-slate-900"
                  />
                </label>
                <select
                  value={simIsAsn ? 'asn' : 'nonAsn'}
                  onChange={(e) => setSimIsAsn(e.target.value === 'asn')}
                  aria-label="Kategori peserta pelatihan"
                  className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white text-slate-900"
                >
                  <option value="asn">Peserta ASN</option>
                  <option value="nonAsn">Peserta Non-ASN</option>
                </select>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {renderDirectionBadge(simResult.direction, simResult.shortLabel)}
                <span className="text-slate-300">·</span>
                <span className="text-slate-700">{simResult.detailNote}</span>
              </div>
              <div className="flex items-center gap-3 font-mono tabular-nums text-xs shrink-0 text-slate-900">
                <span>
                  Pengali: <strong>{simResult.akMultiplierPercent}%</strong>
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  Efektif: <strong>{formatAkValue(simResult.effectiveAkPerJp, 3)}</strong> AK/JP
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  Estimasi: <strong className="text-slate-950">{formatAkValue(simResult.estimatedAk)} AK</strong>
                </span>
              </div>
            </div>
          </section>

          {/* Controls & Audit Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Scope toggle */}
                <div className="inline-flex items-center rounded-lg border border-slate-300 p-0.5 bg-slate-50 self-start">
                  <button
                    type="button"
                    onClick={() => {
                      setScope('active');
                      setEditingOrderKey(null);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                      scope === 'active'
                        ? 'bg-slate-900 text-amber-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Penugasan Aktif ({activeAuditBundle.rows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScope('mapping');
                      setMappingVisibleCount(MAPPING_PAGE_SIZE);
                      setEditingOrderKey(null);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                      scope === 'mapping'
                        ? 'bg-slate-900 text-amber-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mapping 836 Sub-Sub Materi
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  {scope === 'active' &&
                    (activeAuditBundle.excludedExternal > 0 || activeAuditBundle.excludedBackup > 0) && (
                      <span>
                        Dikecualikan: {activeAuditBundle.excludedExternal} eksternal · {activeAuditBundle.excludedBackup} cadangan
                      </span>
                    )}
                  {scope === 'mapping' && (
                    <span>
                      Total baris: {mappingAuditBundle.totalRaw} · Internal: {mappingAuditBundle.rows.length} · Eksternal dikecualikan: {mappingAuditBundle.excludedExternal}
                    </span>
                  )}
                  {onOpenSubMateriMapping && (
                    <button
                      type="button"
                      onClick={() => onOpenSubMateriMapping()}
                      className="inline-flex items-center gap-1 text-amber-800 hover:underline font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <Layers className="w-3 h-3" />
                      <span>Buka Mapping</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Filter row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                <div className="relative lg:col-span-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => {
                      setAuditSearch(e.target.value);
                      setMappingVisibleCount(MAPPING_PAGE_SIZE);
                    }}
                    placeholder="Cari nama WI, kode/nama diklat, atau materi..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  />
                </div>
                <select
                  value={directionFilter}
                  onChange={(e) => {
                    setDirectionFilter(e.target.value as DirectionFilter);
                    setMappingVisibleCount(MAPPING_PAGE_SIZE);
                  }}
                  aria-label="Filter status lintas jenjang"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Status</option>
                  <option value="HANYA_LINTAS">Hanya Lintas Jenjang</option>
                  <option value="EXACT">Setara (100% AK)</option>
                  <option value="STEP_UP_1">Naik 1 Tingkat (80% AK)</option>
                  <option value="STEP_DOWN_1">Turun 1 Tingkat (100% AK)</option>
                  <option value="OUT_OF_LIMIT">Di Luar Batas (±2)</option>
                </select>
                <select
                  value={orderFilter}
                  onChange={(e) => {
                    setOrderFilter(e.target.value as OrderFilter);
                    setMappingVisibleCount(MAPPING_PAGE_SIZE);
                  }}
                  aria-label="Filter status surat tugas"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Surat Tugas</option>
                  <option value="BELUM_ADA">Wajib Surat — Belum Ada</option>
                  <option value="SUDAH_ADA">Wajib Surat — Sudah Ada</option>
                </select>
                <select
                  value={auditCategory}
                  onChange={(e) => {
                    setAuditCategory(e.target.value as CategoryFilter);
                    setMappingVisibleCount(MAPPING_PAGE_SIZE);
                  }}
                  aria-label="Filter kategori personel"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Unsur (TNI &amp; PNS)</option>
                  <option value="Militer">Militer (TNI)</option>
                  <option value="Sipil (PNS)">Sipil (PNS)</option>
                </select>
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                Menampilkan <strong className="text-slate-800">{displayedAuditRows.length}</strong> dari{' '}
                <strong className="text-slate-800">{filteredAuditRows.length}</strong> baris sesuai filter.
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    <th className="py-2.5 px-4">Widyaiswara</th>
                    <th className="py-2.5 px-4">Diklat &amp; Materi</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Jenjang (WI → Target)</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Status Pasal 10 &amp; 11</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">JP / Est. AK</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Surat Tugas Tertulis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {displayedAuditRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-xs text-slate-500">
                        Tidak ada baris penugasan yang cocok dengan filter saat ini.
                      </td>
                    </tr>
                  ) : (
                    displayedAuditRows.map((row) => {
                      const order = writtenOrders[row.orderKey];
                      const isEditing = editingOrderKey === row.orderKey;
                      const outOfLimit = isOutOfPasal10Limit(row.evaluation.direction);

                      return (
                        <React.Fragment key={row.orderKey}>
                          <tr className="hover:bg-slate-50/70 align-top">
                            <td className="py-2.5 px-4 min-w-[200px]">
                              <button
                                type="button"
                                onClick={() => onNavigateToLecturer(row.lecturer.id)}
                                className="font-semibold text-slate-900 hover:text-amber-800 hover:underline text-left cursor-pointer"
                              >
                                {row.lecturer.name}
                              </button>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {row.lecturer.category} · {row.lecturer.rankTitle}
                              </div>
                            </td>

                            <td className="py-2.5 px-4 min-w-[240px]">
                              <div className="font-medium text-slate-900 leading-snug">
                                {row.subjectLabel}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                <button
                                  type="button"
                                  onClick={() => onSelectProgram(row.program)}
                                  className="font-mono font-semibold text-amber-800 hover:underline cursor-pointer"
                                >
                                  {row.program.code}
                                </button>
                                <span> · {row.program.name}</span>
                                {row.subjectMeta && (
                                  <span className="text-slate-400"> · {row.subjectMeta}</span>
                                )}
                                {row.isManualOverride && (
                                  <span className="text-slate-600 font-medium"> · Edit manual</span>
                                )}
                              </div>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-slate-800">
                              Ahli {row.wiGrade} → Ahli {row.targetGrade}
                            </td>

                            <td className="py-2.5 px-3">
                              {renderDirectionBadge(row.evaluation.direction, row.evaluation.shortLabel)}
                              <div className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                                {row.evaluation.pasalRef} · {row.evaluation.akMultiplierPercent}% AK
                              </div>
                            </td>

                            <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                              <div className="font-semibold text-slate-900">
                                {formatJpValue(row.jp)} JP
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {formatAkValue(row.evaluation.estimatedAk)} AK
                              </div>
                            </td>

                            <td className="py-2.5 px-4 min-w-[190px]">
                              {row.evaluation.direction === 'EXACT' ? (
                                <span className="text-slate-400">—</span>
                              ) : outOfLimit ? (
                                <span className="text-xs font-semibold text-red-700">
                                  Realokasi
                                </span>
                              ) : order ? (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="font-mono text-[11px] font-semibold text-emerald-800 break-words">
                                      {order.letterNumber}
                                    </div>
                                    <div className="text-[10px] text-slate-500">
                                      {order.signedDate || 'Tanggal belum diisi'}
                                      {order.assignedBy ? ` · ${order.assignedBy}` : ''}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditOrder(row.orderKey)}
                                    className="text-[11px] font-semibold text-slate-700 hover:text-slate-950 underline whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] text-amber-800 font-medium">
                                    Belum dicatat
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditOrder(row.orderKey)}
                                    className="px-2 py-1 rounded border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Catat
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>

                          {isEditing && (
                            <tr className="bg-slate-50">
                              <td colSpan={6} className="px-4 py-3 border-t border-slate-200">
                                <div className="space-y-2.5">
                                  <div className="text-[11px] font-semibold text-slate-800">
                                    Catat Penugasan Tertulis Pimpinan Unit Kerja (Pasal 10) — {row.lecturer.name}
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                    <label className="space-y-1">
                                      <span className="block text-[10px] font-semibold text-slate-600">
                                        Nomor Surat Tugas *
                                      </span>
                                      <input
                                        type="text"
                                        maxLength={120}
                                        value={orderDraft.letterNumber}
                                        onChange={(e) =>
                                          setOrderDraft((p) => ({ ...p, letterNumber: e.target.value }))
                                        }
                                        placeholder="Sprin/123/II/2027"
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                                      />
                                    </label>
                                    <label className="space-y-1">
                                      <span className="block text-[10px] font-semibold text-slate-600">
                                        Tanggal Surat
                                      </span>
                                      <input
                                        type="date"
                                        value={orderDraft.signedDate}
                                        onChange={(e) =>
                                          setOrderDraft((p) => ({ ...p, signedDate: e.target.value }))
                                        }
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                                      />
                                    </label>
                                    <label className="space-y-1">
                                      <span className="block text-[10px] font-semibold text-slate-600">
                                        Pejabat Penugas
                                      </span>
                                      <input
                                        type="text"
                                        maxLength={100}
                                        value={orderDraft.assignedBy}
                                        onChange={(e) =>
                                          setOrderDraft((p) => ({ ...p, assignedBy: e.target.value }))
                                        }
                                        placeholder={DEFAULT_ASSIGNED_BY}
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                                      />
                                    </label>
                                    <label className="space-y-1">
                                      <span className="block text-[10px] font-semibold text-slate-600">
                                        Alasan (ketiadaan WI setara)
                                      </span>
                                      <input
                                        type="text"
                                        maxLength={240}
                                        value={orderDraft.reason}
                                        onChange={(e) =>
                                          setOrderDraft((p) => ({ ...p, reason: e.target.value }))
                                        }
                                        placeholder="Tidak tersedia WI Ahli setara yang bebas jadwal"
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                                      />
                                    </label>
                                  </div>
                                  {orderError && (
                                    <p className="text-[11px] font-semibold text-red-700">{orderError}</p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleSaveOrder(row.orderKey)}
                                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-semibold whitespace-nowrap cursor-pointer"
                                    >
                                      Simpan
                                    </button>
                                    {order && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteOrder(row.orderKey)}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 text-red-700 border border-red-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Hapus</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingOrderKey(null);
                                        setOrderError(null);
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold whitespace-nowrap cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {scope === 'mapping' && displayedAuditRows.length < filteredAuditRows.length && (
              <div className="p-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setMappingVisibleCount((c) => c + MAPPING_PAGE_SIZE)}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-800 whitespace-nowrap cursor-pointer"
                >
                  Tampilkan {Math.min(MAPPING_PAGE_SIZE, filteredAuditRows.length - displayedAuditRows.length)} baris berikutnya
                </button>
                <button
                  type="button"
                  onClick={() => setMappingVisibleCount(filteredAuditRows.length)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Tampilkan semua ({filteredAuditRows.length})
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 2: TARGET AK TAHUNAN ==================== */}
      {subTab === 'target-ak' && (
        <div className="space-y-4">
          {/* Lampiran I Disclaimer & Editable Rate Editor */}
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
                <p>{AK_JP_RATE_DISCLAIMER}</p>
                <p className="text-[11px] text-slate-500">
                  Audit ini mengacu penuh pada Permen PANRB No. 42/2021. Koefisien AK/JP default menggunakan tarif peserta ASN dan dapat disesuaikan bersama kolom AK Unsur Lain agar selaras dengan Lampiran I atau konversi SKP terbaru.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRateEditor((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Sesuaikan Koefisien AK/JP (Lampiran I)</span>
                {showRateEditor ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {showRateEditor && (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <th className="py-2 px-3">Jenjang Butir Kegiatan (Target)</th>
                        <th className="py-2 px-3 text-right">AK / JP (Peserta ASN)</th>
                        <th className="py-2 px-3 text-right">AK / JP (Peserta Non-ASN)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {WI_GRADE_ORDER.map((grade) => (
                        <tr key={grade}>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {PERMEN42_GRADES[grade].fullTitle}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              max={10}
                              step="0.01"
                              value={rateDraft[grade].asn}
                              onChange={(e) => handleUpdateRateDraft(grade, 'asn', e.target.value)}
                              className="w-24 px-2 py-1 text-right font-mono tabular-nums border border-slate-300 rounded text-xs"
                            />
                          </td>
                          <td className="py-2 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              max={10}
                              step="0.01"
                              value={rateDraft[grade].nonAsn}
                              onChange={(e) => handleUpdateRateDraft(grade, 'nonAsn', e.target.value)}
                              className="w-24 px-2 py-1 text-right font-mono tabular-nums border border-slate-300 rounded text-xs"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveRates}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={handleResetRates}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Default</span>
                  </button>
                  {rateSavedNotice && (
                    <span className="text-xs font-medium text-emerald-700">{rateSavedNotice}</span>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 4-Grade Summary Row */}
          <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-slate-200">
            {gradeSummaryCards.map(({ spec, count, avgJp, metCount }) => (
              <div key={spec.grade} className="p-4 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900">{spec.fullTitle}</h3>
                  <span className="text-sm font-mono font-bold tabular-nums text-amber-800">
                    {formatAkValue(spec.targetAkTahunan)} AK
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 tabular-nums space-y-0.5">
                  <div>
                    Personel: <strong className="text-slate-900">{count} WI</strong>
                    {count > 0 && ` · Tercapai: ${metCount}/${count} · Rerata ${formatJpValue(avgJp)} JP`}
                  </div>
                  <div>
                    Pemeliharaan Ps. 25: <strong>{formatAkValue(spec.targetAkPemeliharaan)}</strong> · Maks 150%:{' '}
                    <strong>{formatAkValue(spec.maxAkTahunan)}</strong>
                  </div>
                  <div className="text-slate-500">
                    Profesi Ps. 37:{' '}
                    {spec.profesiWajibNaikJenjang > 0
                      ? `Wajib ${spec.profesiWajibNaikJenjang} AK naik jenjang`
                      : 'Tidak dipersyaratkan'}
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* 65-WI Annual AK Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                <div className="relative lg:col-span-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={akSearch}
                    onChange={(e) => setAkSearch(e.target.value)}
                    placeholder="Cari nama atau pangkat Widyaiswara..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  />
                </div>
                <select
                  value={akGradeFilter}
                  onChange={(e) =>
                    setAkGradeFilter(e.target.value as 'SEMUA' | 'Pertama' | 'Muda' | 'Madya')
                  }
                  aria-label="Filter jenjang WI"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Jenjang</option>
                  <option value="Pertama">Ahli Pertama</option>
                  <option value="Muda">Ahli Muda</option>
                  <option value="Madya">Ahli Madya</option>
                </select>
                <select
                  value={akCategory}
                  onChange={(e) => setAkCategory(e.target.value as CategoryFilter)}
                  aria-label="Filter kategori personel"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Unsur (TNI &amp; PNS)</option>
                  <option value="Militer">Militer (TNI)</option>
                  <option value="Sipil (PNS)">Sipil (PNS)</option>
                </select>
                <select
                  value={akStatusFilter}
                  onChange={(e) => setAkStatusFilter(e.target.value as 'SEMUA' | WiAnnualAkStatus)}
                  aria-label="Filter status capaian AK"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Status</option>
                  <option value="BELUM_TERCAPAI">Belum Tercapai</option>
                  <option value="TERCAPAI">Target Tercapai</option>
                  <option value="MELEBIHI_BATAS_150">Di Atas Batas 150%</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="tabular-nums">
                  Menampilkan <strong className="text-slate-800">{filteredWiAk.length}</strong> dari{' '}
                  <strong className="text-slate-800">{LECTURERS_DATA.length}</strong> Widyaiswara internal.
                </span>
                {hasAnyWiAdjustment && !confirmResetAk && (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAk(true)}
                    className="text-slate-600 hover:text-red-700 underline font-medium cursor-pointer"
                  >
                    Reset input AK unsur lain &amp; mode Pasal 25
                  </button>
                )}
                {confirmResetAk && (
                  <div className="flex items-center gap-2">
                    <span className="text-red-700 font-semibold">Reset semua penyesuaian AK?</span>
                    <button
                      type="button"
                      onClick={handleResetAllAdjustments}
                      className="px-2 py-0.5 rounded bg-red-700 text-white font-semibold cursor-pointer"
                    >
                      Ya, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAk(false)}
                      className="px-2 py-0.5 rounded border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    <th className="py-2.5 px-4">Widyaiswara</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Jenjang &amp; Kategori</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Sesi &amp; JP</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">AK Mengajar (Sim.)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">AK Unsur Lain</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Mode Ps. 25 / HKM</th>
                    <th className="py-2.5 px-3 min-w-[170px]">Total / Target (150%)</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredWiAk.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 px-4 text-center text-xs text-slate-500">
                        Tidak ada Widyaiswara yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredWiAk.map(({ lecturer, summary }) => {
                      const idStr = String(lecturer.id);
                      const draftVal =
                        nonTeachingDrafts[idStr] !== undefined
                          ? nonTeachingDrafts[idStr]
                          : summary.nonTeachingAk === 0
                          ? ''
                          : String(summary.nonTeachingAk);
                      const barPct = Math.min(100, Math.max(0, summary.progressPercent));
                      const barColor =
                        summary.status === 'MELEBIHI_BATAS_150'
                          ? 'bg-amber-600'
                          : summary.status === 'TERCAPAI'
                          ? 'bg-emerald-600'
                          : 'bg-slate-400';

                      return (
                        <tr key={lecturer.id} className="hover:bg-slate-50/70 align-middle">
                          <td className="py-2.5 px-4 min-w-[200px]">
                            <button
                              type="button"
                              onClick={() => onNavigateToLecturer(lecturer.id)}
                              className="font-semibold text-slate-900 hover:text-amber-800 hover:underline text-left cursor-pointer"
                            >
                              {lecturer.name}
                            </button>
                            <div className="text-[11px] text-slate-500">{lecturer.rankTitle}</div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="font-medium text-slate-900">Ahli {summary.grade}</div>
                            <div className="text-[11px] text-slate-500">{lecturer.category}</div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <div className="font-semibold text-slate-900">
                              {summary.sessionCount} sesi · {formatJpValue(summary.totalJp)} JP
                            </div>
                            <div className="text-[10px] text-slate-500">
                              EX {formatJpValue(summary.jpExact)} / +1 {formatJpValue(summary.jpStepUp1)} / -1{' '}
                              {formatJpValue(summary.jpStepDown1)}
                            </div>
                            {summary.jpOutOfLimit > 0 && (
                              <div className="text-[10px] font-semibold text-red-700">
                                ±2: {formatJpValue(summary.jpOutOfLimit)} JP
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                            {formatAkValue(summary.teachingAk)}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <input
                              type="number"
                              min={0}
                              max={200}
                              step="0.25"
                              value={draftVal}
                              placeholder="0"
                              aria-label={`AK unsur lain untuk ${lecturer.name}`}
                              onChange={(e) =>
                                setNonTeachingDrafts((prev) => ({ ...prev, [idStr]: e.target.value }))
                              }
                              onBlur={() => handleCommitNonTeachingAk(lecturer.id, summary.nonTeachingAk)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.currentTarget.blur();
                                }
                              }}
                              className="w-20 px-2 py-1 text-right font-mono tabular-nums border border-slate-300 rounded text-xs bg-white focus:outline-none focus:border-slate-900"
                            />
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex flex-col gap-1 text-[11px] text-slate-700">
                              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={summary.isMaintenanceMode}
                                  onChange={(e) =>
                                    handleToggleMaintenance(lecturer.id, e.target.checked)
                                  }
                                  className="rounded border-slate-300 accent-slate-900"
                                />
                                <span>Pemeliharaan</span>
                              </label>
                              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={summary.hkmFulfilled}
                                  onChange={(e) => handleToggleHkm(lecturer.id, e.target.checked)}
                                  className="rounded border-slate-300 accent-emerald-700"
                                />
                                <span>HKM terpenuhi</span>
                              </label>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            <div className="flex items-baseline justify-between gap-2 text-[11px]">
                              <span className="font-bold text-slate-900">
                                {formatAkValue(summary.totalAk)} / {formatAkValue(summary.targetAk)}
                              </span>
                              <span className="text-slate-500">{summary.progressPercent}%</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${barColor}`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                            <div className="mt-0.5 text-[10px] text-slate-500">
                              Batas 150%: {formatAkValue(summary.maxCapAk)} AK
                            </div>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${
                                summary.status === 'MELEBIHI_BATAS_150'
                                  ? 'text-amber-800'
                                  : summary.status === 'TERCAPAI'
                                  ? 'text-emerald-700'
                                  : 'text-slate-600'
                              }`}
                            >
                              {summary.statusLabel}
                            </span>
                            {summary.status === 'TERCAPAI' && !summary.hkmFulfilled && (
                              <div className="text-[10px] text-slate-500">Cek HKM Ps. 24(3)</div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: MATRIKS & 111 BUTIR PASAL 8-9 ==================== */}
      {subTab === 'pasal-8' && (
        <div className="space-y-4">
          {/* 4-Grade Comparison Matrix */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Perbandingan 4 Jenjang Jabatan Fungsional Widyaiswara (Pasal 5, 8, 15, 24–27)
              </h3>
              <span className="text-[11px] text-amber-900 font-medium">
                Urutan resmi teknis/soskul: Dasar → Lanjutan → Menengah → Tinggi
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    <th className="py-2.5 px-4">Jenjang (Pasal 5)</th>
                    <th className="py-2.5 px-3">Pelatihan Manajerial</th>
                    <th className="py-2.5 px-3">Teknis / Soskul</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Butir</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Target Ps. 24</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Pemeliharaan Ps. 25</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Maks 150% Ps. 27</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Usia Maks. Ps. 15</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {PERMEN42_GRADE_LIST.map((g) => (
                    <tr key={g.grade} className="align-top hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{g.fullTitle}</div>
                        <div className="text-[11px] text-slate-500 italic">{g.englishTitle}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{g.manajerialScope}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {g.teknisSoskulLevel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {g.butirCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatAkValue(g.targetAkTahunan)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatAkValue(g.targetAkPemeliharaan)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatAkValue(g.maxAkTahunan)}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 text-[11px]">{g.maxAgePerpindahan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 111 Butir Directory */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <div className="relative lg:col-span-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pasal8Search}
                    onChange={(e) => setPasal8Search(e.target.value)}
                    placeholder="Cari kode butir, uraian kegiatan, atau hasil kerja..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  />
                </div>
                <select
                  value={pasal8Grade}
                  onChange={(e) => setPasal8Grade(e.target.value as 'SEMUA' | WiGradeKey)}
                  aria-label="Filter jenjang butir"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Jenjang (111)</option>
                  {PERMEN42_GRADE_LIST.map((g) => (
                    <option key={g.grade} value={g.grade}>
                      {g.fullTitle} ({g.butirCount})
                    </option>
                  ))}
                </select>
                <select
                  value={pasal8Unsur}
                  onChange={(e) => setPasal8Unsur(e.target.value as 'SEMUA' | Permen42UnsurKey)}
                  aria-label="Filter unsur kegiatan"
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                >
                  <option value="SEMUA">Semua Unsur (Pasal 7)</option>
                  {PERMEN42_UNSUR.map((u) => (
                    <option key={u.code} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={pasal8TeachingOnly}
                    onChange={(e) => setPasal8TeachingOnly(e.target.checked)}
                    className="rounded border-slate-300 accent-slate-900"
                  />
                  <span>Hanya butir pembelajaran tatap muka/PJJ ({teachingCoreCount})</span>
                </label>
                <span className="tabular-nums text-slate-500">
                  Menampilkan <strong className="text-slate-800">{filteredButir.length}</strong> dari{' '}
                  <strong className="text-slate-800">{PERMEN42_PASAL8_BUTIR.length}</strong> butir.
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    <th className="py-2.5 px-4 whitespace-nowrap">Kode</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Jenjang &amp; Unsur</th>
                    <th className="py-2.5 px-4">Uraian Kegiatan (Pasal 8)</th>
                    <th className="py-2.5 px-4">Hasil Kerja (Pasal 9)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredButir.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-4 text-center text-xs text-slate-500">
                        Tidak ada butir kegiatan yang sesuai kata kunci.
                      </td>
                    </tr>
                  ) : (
                    filteredButir.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70 align-top">
                        <td className="py-2.5 px-4 font-mono text-[11px] font-semibold text-slate-900 whitespace-nowrap">
                          {b.kode}
                          {b.isTeachingCore && (
                            <div className="font-sans text-[10px] font-semibold text-emerald-700 mt-0.5">
                              Pembelajaran Inti
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 min-w-[165px]">
                          <div className="font-semibold text-slate-900">Ahli {b.grade}</div>
                          <div className="text-[11px] text-slate-600">{b.unsur}</div>
                          <div className="text-[10px] text-slate-500">{b.subUnsur}</div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-800 leading-relaxed min-w-[260px]">
                          {b.uraianKegiatan}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 leading-relaxed min-w-[240px]">
                          {b.hasilKerja}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 4: NASKAH RESMI & RINGKASAN PASAL ==================== */}
      {subTab === 'naskah' && (
        <div className="space-y-4">
          {/* Metadata strip */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">{PERMEN_PANRB_42_META.fullTitle}</h3>
                <p className="text-xs text-slate-600">
                  {PERMEN_PANRB_42_META.bnri} · Ditetapkan {PERMEN_PANRB_42_META.enactedDate} ({PERMEN_PANRB_42_META.enactedBy}) · Diundangkan {PERMEN_PANRB_42_META.promulgatedDate} ({PERMEN_PANRB_42_META.promulgatedBy})
                </p>
                <p className="text-[11px] text-slate-500">
                  {PERMEN_PANRB_42_META.pdfScope} · Mencabut {PERMEN_PANRB_42_META.revokedRegulation} ({PERMEN_PANRB_42_META.revokedPasal}).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={PERMEN_PANRB_42_META.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka di Tab Baru</span>
                </a>
                <a
                  href={PERMEN_PANRB_42_META.pdfUrl}
                  download={PERMEN_PANRB_42_META.pdfFileName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF ({PERMEN_PANRB_42_META.pdfPageCount} hlm.)</span>
                </a>
              </div>
            </div>
          </section>

          {/* Quick Reference Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Ringkasan Pasal Kunci ({PERMEN42_QUICK_REFERENCE.length} Acuan)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                    <th className="py-2.5 px-4 whitespace-nowrap">Pasal</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Topik</th>
                    <th className="py-2.5 px-4">Ringkasan Ketentuan</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Hlm.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {PERMEN42_QUICK_REFERENCE.map((ref) => (
                    <tr key={ref.pasal} className="hover:bg-slate-50/70 align-top">
                      <td className="py-2.5 px-4 font-mono text-[11px] font-semibold text-slate-900 whitespace-nowrap">
                        {ref.pasal}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                        {ref.topik}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 leading-relaxed">
                        {ref.ringkasan}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {ref.halaman}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Embedded PDF Viewer */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pratinjau Naskah Resmi PDF
            </h3>
            <iframe
              src={PERMEN_PANRB_42_META.pdfUrl}
              title="Naskah Resmi Permen PANRB No. 42 Tahun 2021"
              className="w-full h-[680px] border border-slate-200 rounded-lg bg-slate-100"
            />
            <p className="text-[11px] text-slate-500">
              Jika pratinjau PDF tidak tampil pada peramban Anda, silakan{' '}
              <a
                href={PERMEN_PANRB_42_META.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-800 font-semibold hover:underline"
              >
                buka berkas PDF resmi secara langsung
              </a>
              .
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
