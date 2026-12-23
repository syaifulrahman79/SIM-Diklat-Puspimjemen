import React, { useMemo } from 'react';
import { 
  TRAINING_PROGRAMS, 
  CATALOG_CURRICULUM_STATS,
  TrainingProgram 
} from '../data/programsData.ts';
import { LECTURERS_DATA, LecturerPreference, getStoredExternalSpeakers } from '../data/lecturersData.ts';
import { AssignmentRecord, getWorkloadDistributionSummary } from '../data/assignmentStore.ts';
import { SubMateriOverride } from '../data/subMateriMappingStore.ts';
import { AnalyticsChartsPanel } from './AnalyticsChartsPanel.tsx';
import { 
  Shield, 
  BookOpen, 
  Users, 
  Calendar, 
  Award, 
  TrendingUp, 
  Clock, 
  AlertTriangle,
  ArrowRight, 
  CheckCircle,
  Target,
  ClipboardList,
  Printer,
  Scale,
  Globe,
  ExternalLink,
  Sparkles,
  Layers,
  ShieldCheck
} from 'lucide-react';
import { ActiveTab } from './Header.tsx';

interface DashboardViewProps {
  setActiveTab: (tab: ActiveTab) => void;
  onSelectProgram: (prog: TrainingProgram) => void;
  conflictCount: number;
  onOpenPrintRecap?: (docType?: 'workload-report' | 'program-recap' | 'comprehensive-recap' | 'compliance-audit') => void;
  onTriggerAutoBalance?: () => void;
  assignments?: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  subMateriOverrides?: Record<string, SubMateriOverride>;
  onNavigateToLecturer?: (lecturerId: number, destination?: 'lecturers' | 'wi-form') => void;
  onOpenRundownForProgram?: (prog: TrainingProgram) => void;
  onOpenWiTimetable?: (lecturerId?: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ 
  setActiveTab, 
  onSelectProgram,
  conflictCount,
  onOpenPrintRecap,
  onTriggerAutoBalance,
  assignments = [],
  preferencesMap,
  subMateriOverrides,
  onNavigateToLecturer,
  onOpenRundownForProgram,
  onOpenWiTimetable
}) => {
  // Compute analytics
  const totalPrograms = TRAINING_PROGRAMS.length;
  const totalLecturers = LECTURERS_DATA.length;
  const totalCapacity = TRAINING_PROGRAMS.reduce((acc, curr) => acc + (curr.capacity || 0), 0);

  const workloadSummary = useMemo(
    () => getWorkloadDistributionSummary(assignments, preferencesMap),
    [assignments, preferencesMap]
  );
  const externalSpeakers = useMemo(() => getStoredExternalSpeakers(), []);

  // Upcoming in Q1 (Jan - Mar 2027), sorted chronologically
  const q1Programs = TRAINING_PROGRAMS.filter(p => {
    const month = parseInt(p.startDate.split('-')[1], 10);
    return month >= 1 && month <= 3;
  }).sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id - b.id);

  return (
    <div className="space-y-6 pb-12">
      {/* Official Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white p-6 sm:p-8 border border-slate-700/60 shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent pointer-events-none"></div>
        
        <div className="relative z-10 max-w-4xl">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <img
              src="/assets/aistudio/download_625c72b1.jpg"
              alt="Logo Puspimjemenhan"
              className="w-14 h-14 rounded-full object-cover border-2 border-amber-400 shadow-lg bg-white shrink-0"
            />
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold border border-amber-500/40">
                <Shield className="w-3.5 h-3.5" />
                <span>Matriks Program Diklat &amp; Kode Materi TA 2027 • Satker: Puspimjemenhan BPSDM Han Kemhan RI</span>
              </div>
              <div className="text-xs text-amber-200 font-semibold mt-1">
                Plt. Kapuspimjemenhan: Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.
              </div>
            </div>
          </div>
          
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
            Sistem Informasi Manajemen Diklat <br />
            <span className="text-amber-400 font-serif">PUSPIMJEMENHAN BPSDM HAN KEMHAN RI</span>
          </h2>
          
          <p className="mt-3 text-slate-300 text-sm sm:text-base leading-relaxed">
            Pusat Kepemimpinan dan Manajemen Pertahanan BPSDM Han Kemhan RI menyelenggarakan {CATALOG_CURRICULUM_STATS.totalPrograms} Program Diklat strategis ({CATALOG_CURRICULUM_STATS.totalSubjects} Kode Materi <code>{CATALOG_CURRICULUM_STATS.firstCode}</code> s.d. <code>{CATALOG_CURRICULUM_STATS.lastCode}</code>) yang diampu oleh {totalLecturers} Widyaiswara Internal (Satker Puspimjemenhan BPSDM Han Kemhan RI) serta Alokasi Satker Pemateri Eksternal.
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {onTriggerAutoBalance && (
              <button
                onClick={onTriggerAutoBalance}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                <Scale className="w-4 h-4 text-slate-950" />
                <span>⚡ Otomatis Keberimbangan Tugas</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('wi-form')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-400 transition shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              <ClipboardList className="w-4 h-4 text-slate-950" />
              <span>Form Identifikasi {totalLecturers} WI</span>
            </button>
            <button
              onClick={() => setActiveTab('rundown')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 font-bold text-sm transition cursor-pointer"
            >
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Susun Rundown Otomatis</span>
            </button>
            {onOpenPrintRecap && (
              <button
                onClick={() => onOpenPrintRecap('workload-report')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm transition shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-950" />
                <span>Cetak Rekap Laporan TA 2027</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('lecturers')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-semibold text-sm transition cursor-pointer"
            >
              <Users className="w-4 h-4 text-amber-400" />
              <span>{totalLecturers} WI &amp; Satker Eksternal</span>
            </button>
            <button
              onClick={() => setActiveTab('catalog')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-semibold text-sm transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Jelajahi 43 Katalog Diklat</span>
            </button>
            <button
              onClick={() => setActiveTab('submateri-mapping')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-500/40 font-semibold text-sm transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4 text-amber-400" />
              <span>Mapping Sub-Sub Materi</span>
            </button>
            <button
              onClick={() => setActiveTab('compliance')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-500/40 font-semibold text-sm transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Audit Permen 42/2021</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenWiTimetable ? onOpenWiTimetable() : setActiveTab('schedule'))}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-semibold text-sm transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Timetable 65 WI</span>
            </button>
          </div>
        </div>

        {/* Badges strip on bottom */}
        <div className="mt-8 pt-4 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">Lokasi Diklat:</span>
            <span>Kampus Salemba (Jakarta Pusat) &amp; Kampus Pondok Labu (Jakarta Selatan)</span>
          </div>
          <div className="flex items-center gap-4 text-amber-300 font-medium">
            <button onClick={() => setActiveTab('wi-form')} className="hover:underline cursor-pointer">• Ketentuan 4 Jenjang JF WI</button>
            <button onClick={() => setActiveTab('lecturers')} className="hover:underline cursor-pointer">• 100% Sinergi TNI-Sipil</button>
            <button onClick={() => setActiveTab('compliance')} className="hover:underline cursor-pointer whitespace-nowrap">• Audit Permen PANRB 42/2021</button>
          </div>
        </div>
      </div>

      {/* Conflicts Banner Alert if exists */}
      {conflictCount > 0 && (
        <div className="bg-red-950/60 border border-red-700/60 rounded-xl p-4 text-red-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-900/60 text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-red-300">Terdeteksi {conflictCount} Potensi Benturan Jadwal Widyaiswara</h4>
              <p className="text-xs text-red-300/80 mt-0.5">
                Terdapat Widyaiswara yang ditugaskan pada program klasikal dengan tanggal pelaksanaan yang beririsan.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onTriggerAutoBalance && (
              <button
                onClick={onTriggerAutoBalance}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition cursor-pointer"
              >
                ⚡ Seimbangkan Otomatis
              </button>
            )}
            <button
              onClick={() => setActiveTab('lecturers')}
              className="px-3.5 py-1.5 bg-red-800 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
            >
              Tinjau &amp; Resolusi
            </button>
          </div>
        </div>
      )}

      {/* Clickable Connected Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className="bg-white rounded-xl p-5 border border-slate-200 hover:border-blue-400 hover:shadow-md shadow-sm text-left transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-blue-700">Program Diklat</span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-slate-900">{totalPrograms}</span>
            <span className="text-xs text-slate-500 ml-1.5 font-medium">Program</span>
          </div>
          <div className="mt-2 text-xs text-blue-700 font-semibold flex items-center justify-between">
            <span>{CATALOG_CURRICULUM_STATS.totalSubjects} Kode Materi ({CATALOG_CURRICULUM_STATS.firstCode}–{CATALOG_CURRICULUM_STATS.lastCode})</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('lecturers')}
          className="bg-white rounded-xl p-5 border border-slate-200 hover:border-amber-400 hover:shadow-md shadow-sm text-left transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-amber-700">Widyaiswara Puspimjemen</span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-slate-950 transition">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-slate-900">{totalLecturers}</span>
            <span className="text-xs text-slate-500 ml-1.5 font-medium">WI + {externalSpeakers.length} Satker Eksternal</span>
          </div>
          <div className="mt-2 text-xs text-amber-800 font-semibold flex items-center justify-between">
            <span>{workloadSummary.totalTniLecturers} Militer (TNI) • {workloadSummary.totalSipilLecturers} Sipil (PNS)</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('schedule')}
          className="bg-white rounded-xl p-5 border border-slate-200 hover:border-emerald-400 hover:shadow-md shadow-sm text-left transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-emerald-700">Total Alokasi Peserta</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-slate-900">{totalCapacity.toLocaleString()}</span>
            <span className="text-xs text-slate-500 ml-1.5 font-medium">Peserta</span>
          </div>
          <div className="mt-2 text-xs text-emerald-700 font-semibold flex items-center justify-between">
            <span>Lihat Jadwal &amp; Kalender 2027</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('rundown')}
          className="bg-white rounded-xl p-5 border border-slate-200 hover:border-purple-400 hover:shadow-md shadow-sm text-left transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-purple-700">Rundown &amp; Metode Diklat</span>
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-slate-900">43</span>
            <span className="text-xs text-slate-500 ml-1.5 font-medium">Rundown Otomatis</span>
          </div>
          <div className="mt-2 text-xs text-purple-700 font-semibold flex items-center justify-between">
            <span>Susun &amp; Edit Rundown Acara</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100" />
          </div>
        </button>
      </div>

      {/* Interactive Automatic Task Balancing & Hyperlink Directory Spotlight Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white border border-slate-700/80 shadow-lg space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30 tabular-nums">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Otomatis Keberimbangan Tugas &amp; JP ({workloadSummary.balanceIndexPercent}% Berimbang · {workloadSummary.totalAssignedJp} JP / {workloadSummary.averageJpPerLecturer} JP per WI · {workloadSummary.tniSipilSynergyRatePercent}% Sinergi TNI-Sipil)</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30">
                <Award className="w-3.5 h-3.5" />
                <span>Plt. Kapuspimjemenhan: Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</span>
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white">
              Fitur Otomatis Keberimbangan Tugas {totalLecturers} Widyaiswara ({workloadSummary.totalAssignedJp} JP) &amp; Alokasi Satker Eksternal
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sistem menyeimbangkan penugasan dan total jam mengajar (<strong>{workloadSummary.totalAssignedJp} JP</strong> · rata-rata <strong>{workloadSummary.averageJpPerLecturer} JP/WI</strong> · target proporsional <strong>{workloadSummary.targetJpBandMin}–{workloadSummary.targetJpBandMax} JP</strong>) bagi seluruh {totalLecturers} Widyaiswara Satker <strong>Puspimjemenhan BPSDM Han Kemhan RI</strong> ({LECTURERS_DATA.filter(l => l.grade === 'Madya').length} Ahli Madya, {LECTURERS_DATA.filter(l => l.grade === 'Muda').length} Ahli Muda, {LECTURERS_DATA.filter(l => l.grade === 'Pertama').length} Ahli Pertama · {workloadSummary.totalTniLecturers} Militer TNI &amp; {workloadSummary.totalSipilLecturers} Sipil PNS) dengan <strong>Azas Keberimbangan TNI dan Sipil</strong> serta edit langsung beban JP per WI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onTriggerAutoBalance && (
              <button
                onClick={onTriggerAutoBalance}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>⚡ Jalankan Otomatis Keberimbangan Tugas</span>
              </button>
            )}
            {onOpenPrintRecap && (
              <button
                onClick={() => onOpenPrintRecap('workload-report')}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition shadow-md shadow-amber-500/20 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-950" />
                <span>Cetak Rekap Beban {totalLecturers} WI</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('wi-form')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 border border-slate-600 transition cursor-pointer"
            >
              <span>Form Identifikasi {totalLecturers} WI</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Hyperlink Strip: Click any Widyaiswara or External Satker to jump directly */}
        <div className="pt-4 border-t border-slate-800/90 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-amber-300 text-[11px] uppercase tracking-wider">
                Akses Cepat Hyperlink {totalLecturers} Widyaiswara (Klik Nama untuk Detail WI):
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('lecturers')}
                className="text-[11px] text-amber-400 hover:underline font-semibold cursor-pointer"
              >
                Lihat Semua {totalLecturers} WI →
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LECTURERS_DATA.slice(0, 10).map((lec) => (
                <button
                  key={lec.id}
                  type="button"
                  onClick={() => onNavigateToLecturer ? onNavigateToLecturer(lec.id, 'lecturers') : setActiveTab('lecturers')}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-amber-500 text-slate-200 hover:text-slate-950 border border-slate-700 hover:border-amber-400 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
                >
                  <span className="font-mono text-[10px] opacity-75">#{lec.id}</span>
                  <span>{lec.name.split(',')[0]}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setActiveTab('lecturers')}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 text-[11px] font-bold transition cursor-pointer"
              >
                + {Math.max(0, LECTURERS_DATA.length - 10)} Widyaiswara Lainnya
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-emerald-300 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span>Akses Cepat Hyperlink Satker Pemateri Eksternal (Klik Satker):</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('lecturers')}
                className="text-[11px] text-emerald-400 hover:underline font-semibold cursor-pointer"
              >
                Kelola Satker Eksternal →
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {externalSpeakers.slice(0, 8).map((ext) => (
                <button
                  key={ext.id}
                  type="button"
                  onClick={() => onNavigateToLecturer ? onNavigateToLecturer(ext.id, 'lecturers') : setActiveTab('lecturers')}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-emerald-500 text-amber-200 hover:text-slate-950 border border-slate-700 hover:border-emerald-400 text-[11px] font-semibold transition cursor-pointer"
                >
                  {ext.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Data Visualization Charts */}
      <AnalyticsChartsPanel
        assignments={assignments}
        workloadSummary={workloadSummary}
        subMateriOverrides={subMateriOverrides}
        onNavigateTab={setActiveTab}
      />

      {/* Upcoming Programs Highlights (Q1 2027) with Multi-Feature Hyperlinks */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Program Diklat Mendatang: Triwulan I (Januari - Maret 2027)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Terdapat {q1Programs.length} program pelatihan prioritas pada awal TA 2027. Klik kartu untuk detail silabus atau tombol Rundown untuk menyusun jadwal acara.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('schedule')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
          >
            <span>Lihat Semua Kalender 2027</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {q1Programs.slice(0, 6).map((prog) => (
            <div
              key={prog.id}
              onClick={() => onSelectProgram(prog)}
              className="group p-4 rounded-xl border border-slate-200 hover:border-amber-400/80 bg-white hover:bg-amber-50/20 transition cursor-pointer shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-100 text-slate-700 border border-slate-200">
                    {prog.code}
                  </span>
                  <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                    prog.method === 'Klasikal' 
                      ? 'bg-blue-100 text-blue-800' 
                      : prog.method === 'Blended Learning' 
                      ? 'bg-amber-100 text-amber-800' 
                      : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {prog.method}
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 text-sm line-clamp-2 group-hover:text-amber-700 transition">
                  {prog.name}
                </h4>

                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {prog.shortDescription}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between gap-2">
                <span className="flex items-start gap-1 text-[11px] font-medium text-slate-500 leading-snug min-w-0">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{prog.displayDate}</span>
                </span>
                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {onOpenRundownForProgram && (
                    <button
                      type="button"
                      onClick={() => onOpenRundownForProgram(prog)}
                      className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold cursor-pointer"
                    >
                      Rundown
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectProgram(prog)}
                    className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold cursor-pointer"
                  >
                    Detail ({prog.capacityLabel ? 'Zoom' : `${prog.capacity} Org`})
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
