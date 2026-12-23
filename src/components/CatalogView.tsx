import React, { useState, useMemo } from 'react';
import {
  TRAINING_PROGRAMS,
  TrainingProgram,
  getProgramTotalJp,
  getProgramCurriculumTree,
  getSubjectHierarchyDetails
} from '../data/programsData.ts';
import { getStoredLecturerPreferences, LecturerPreference } from '../data/lecturersData.ts';
import {
  AssignmentRecord,
  getStoredAssignments,
  getProgramTniSipilBalance,
  ProgramTniSipilBalance,
  getAllProgramLeadershipRecommendations,
  ProgramLeadershipRecommendation,
  ProgramLeadershipOverride,
  KAKURSUS_REQUIREMENT_SHORT,
  WAKAKURSUS_REQUIREMENT_SHORT,
  getAllProgramSubjectCoverages,
  ProgramSubjectCoverageSummary
} from '../data/assignmentStore.ts';
import {
  Search,
  BookOpen,
  Calendar,
  Clock,
  Users,
  Shield,
  CheckCircle2,
  Download,
  ChevronRight,
  ChevronDown,
  X,
  Tag,
  AlertTriangle,
  UserCheck,
  Award,
  ListChecks,
  Table2,
  Layers
} from 'lucide-react';

interface CatalogViewProps {
  assignments?: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  leadershipOverrides?: Record<number, ProgramLeadershipOverride>;
  onSelectProgram: (prog: TrainingProgram) => void;
  onCheckEligibilityForProgram: (prog: TrainingProgram) => void;
  onSelectLecturer?: (lecturerId: number) => void;
  onOpenSubMateriMapping?: (prog: TrainingProgram) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  assignments: assignmentsProp,
  preferencesMap: preferencesMapProp,
  leadershipOverrides,
  onSelectProgram,
  onCheckEligibilityForProgram,
  onSelectLecturer,
  onOpenSubMateriMapping
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL');
  const [selectedTarget, setSelectedTarget] = useState<string>('ALL');
  const [selectedBoarding, setSelectedBoarding] = useState<string>('ALL');
  const [coverageFilter, setCoverageFilter] = useState<'ALL' | 'HAS_UNCOVERED' | 'ALL_COVERED' | 'ALL_ASSIGNED'>('ALL');
  const [subjectDisplayFilter, setSubjectDisplayFilter] = useState<'ALL' | 'UNCOVERED_ONLY' | 'ASSIGNED_ONLY'>('ALL');
  const [catalogTab, setCatalogTab] = useState<'cards' | 'leadership-table'>('cards');
  const [expandedTreeProgramIds, setExpandedTreeProgramIds] = useState<Record<number, boolean>>({});
  const [expandedSubjectKeys, setExpandedSubjectKeys] = useState<Record<string, boolean>>({});

  const categories = ['ALL', 'Kepemimpinan', 'Manajemen', 'Fungsional', 'Teknis & Siber', 'Kesehatan', 'Workshop & TOT'];
  const methods = ['ALL', 'Klasikal', 'Blended Learning', 'Daring (PJJ)'];
  const boardingOptions = ['ALL', 'Diasramakan', 'Tidak Diasramakan', 'Daring / Online (Zoom)'];

  const assignments = useMemo(() => assignmentsProp || getStoredAssignments(), [assignmentsProp]);
  const preferencesMap = useMemo(() => preferencesMapProp || getStoredLecturerPreferences(), [preferencesMapProp]);

  const programBalancesMap = useMemo(() => {
    const map = new Map<number, ProgramTniSipilBalance>();
    TRAINING_PROGRAMS.forEach(p => {
      map.set(p.id, getProgramTniSipilBalance(p.id, assignments));
    });
    return map;
  }, [assignments]);

  const leadershipMap = useMemo<Map<number, ProgramLeadershipRecommendation>>(() => {
    return getAllProgramLeadershipRecommendations(assignments, preferencesMap, leadershipOverrides);
  }, [assignments, preferencesMap, leadershipOverrides]);

  const coverageMap = useMemo<Map<number, ProgramSubjectCoverageSummary>>(() => {
    return getAllProgramSubjectCoverages(assignments, preferencesMap);
  }, [assignments, preferencesMap]);

  const globalCoverageTotals = useMemo(() => {
    let totalSubjects = 0;
    let totalAssigned = 0;
    let totalChosenOnly = 0;
    let totalUncovered = 0;
    let programsWithUncovered = 0;
    let programsFullyAssigned = 0;

    coverageMap.forEach(cov => {
      totalSubjects += cov.totalSubjects;
      totalAssigned += cov.assignedCount;
      totalChosenOnly += cov.chosenOnlyCount;
      totalUncovered += cov.uncoveredCount;
      if (cov.uncoveredCount > 0) programsWithUncovered++;
      if (cov.assignedCount === cov.totalSubjects) programsFullyAssigned++;
    });

    return {
      totalSubjects,
      totalAssigned,
      totalChosenOnly,
      totalUncovered,
      programsWithUncovered,
      programsFullyAssigned
    };
  }, [coverageMap]);

  const filteredPrograms = useMemo(() => {
    return TRAINING_PROGRAMS.filter(prog => {
      const query = searchTerm.toLowerCase();
      const lead = leadershipMap.get(prog.id);
      const matchesSearch =
        !query ||
        prog.name.toLowerCase().includes(query) ||
        prog.code.toLowerCase().includes(query) ||
        prog.shortDescription.toLowerCase().includes(query) ||
        prog.category.toLowerCase().includes(query) ||
        prog.competency.toLowerCase().includes(query) ||
        prog.curriculum.basic.some(m => m.toLowerCase().includes(query)) ||
        prog.curriculum.core.some(m => m.toLowerCase().includes(query)) ||
        prog.curriculum.supporting.some(m => m.toLowerCase().includes(query)) ||
        (lead?.kakursus?.name.toLowerCase().includes(query) ?? false) ||
        (lead?.wakakursus?.name.toLowerCase().includes(query) ?? false);

      if (!matchesSearch) return false;

      if (selectedCategory !== 'ALL' && prog.category !== selectedCategory) return false;
      if (selectedMethod !== 'ALL' && prog.method !== selectedMethod) return false;
      if (selectedTarget === 'TNI' && !prog.targetParticipants.tni) return false;
      if (selectedTarget === 'PNS' && !prog.targetParticipants.pns) return false;
      if (selectedTarget === 'PPPK' && !prog.targetParticipants.pppk) return false;

      if (selectedBoarding !== 'ALL') {
        if (selectedBoarding === 'Diasramakan' && prog.boarding !== 'Diasramakan') return false;
        if (selectedBoarding === 'Tidak Diasramakan' && prog.boarding !== 'Tidak Diasramakan') return false;
        if (selectedBoarding === 'Daring / Online (Zoom)' && !prog.boarding.includes('Daring')) return false;
      }

      const cov = coverageMap.get(prog.id);
      if (cov) {
        if (coverageFilter === 'HAS_UNCOVERED' && cov.uncoveredCount === 0) return false;
        if (coverageFilter === 'ALL_COVERED' && cov.uncoveredCount > 0) return false;
        if (coverageFilter === 'ALL_ASSIGNED' && cov.assignedCount < cov.totalSubjects) return false;
      }

      return true;
    });
  }, [
    searchTerm,
    selectedCategory,
    selectedMethod,
    selectedTarget,
    selectedBoarding,
    coverageFilter,
    leadershipMap,
    coverageMap
  ]);

  const exportAsJSON = () => {
    const payload = filteredPrograms.map(p => ({
      ...p,
      rekomendasiKakursus: leadershipMap.get(p.id)?.kakursus,
      rekomendasiWakakursus: leadershipMap.get(p.id)?.wakakursus,
      statusKeterisianMateri: coverageMap.get(p.id)
    }));
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `Katalog_Puspimjemenhan_TA2027_${filteredPrograms.length}_diklat.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const resetAllFilters = () => {
    setSearchTerm('');
    setSelectedCategory('ALL');
    setSelectedMethod('ALL');
    setSelectedTarget('ALL');
    setSelectedBoarding('ALL');
    setCoverageFilter('ALL');
    setSubjectDisplayFilter('ALL');
  };

  const hasActiveFilter = Boolean(
    searchTerm ||
    selectedCategory !== 'ALL' ||
    selectedMethod !== 'ALL' ||
    selectedTarget !== 'ALL' ||
    selectedBoarding !== 'ALL' ||
    coverageFilter !== 'ALL' ||
    subjectDisplayFilter !== 'ALL'
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Global Subject Coverage + Kakursus/Wakakursus Summary */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-800">
              <span>Dokumen Resmi</span>
              <span aria-hidden="true">·</span>
              <span>Puspimjemenhan Badiklat Kemhan RI</span>
              <span aria-hidden="true">·</span>
              <span>TA 2027</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              Katalog 43 Program Pelatihan, Keterisian Materi &amp; Rekomendasi Kakursus–Wakakursus
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl">
              Menampilkan seluruh mata pelatihan pada masing-masing diklat beserta notifikasi status keterisian pengampu/pilihan WI, serta rekomendasi <strong className="text-slate-900">Kakursus ({KAKURSUS_REQUIREMENT_SHORT})</strong> dan <strong className="text-slate-900">Wakakursus ({WAKAKURSUS_REQUIREMENT_SHORT})</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setCatalogTab('cards')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  catalogTab === 'cards' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5" />
                <span>Katalog &amp; Semua Materi</span>
              </button>
              <button
                type="button"
                onClick={() => setCatalogTab('leadership-table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  catalogTab === 'leadership-table' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Tabel Kakursus &amp; Wakakursus</span>
              </button>
            </div>

            <button
              type="button"
              onClick={exportAsJSON}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor JSON ({filteredPrograms.length})</span>
            </button>
          </div>
        </div>

        {/* Quantitative Coverage Overview Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              setCoverageFilter('ALL');
              setSubjectDisplayFilter('ALL');
            }}
            className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
              coverageFilter === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className={`text-[11px] font-medium ${coverageFilter === 'ALL' ? 'text-slate-300' : 'text-slate-500'}`}>
              Total Seluruh Materi (43 Diklat)
            </div>
            <div className="text-xl font-black tabular-nums mt-0.5">
              {globalCoverageTotals.totalSubjects} Materi
            </div>
            <div className={`text-[11px] mt-0.5 ${coverageFilter === 'ALL' ? 'text-amber-300' : 'text-slate-600'}`}>
              Kakursus ({KAKURSUS_REQUIREMENT_SHORT}) &amp; Wakakursus ({WAKAKURSUS_REQUIREMENT_SHORT})
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setCoverageFilter('ALL');
              setSubjectDisplayFilter(prev => prev === 'ASSIGNED_ONLY' ? 'ALL' : 'ASSIGNED_ONLY');
            }}
            className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
              subjectDisplayFilter === 'ASSIGNED_ONLY'
                ? 'bg-emerald-900 text-white border-emerald-900'
                : 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:border-emerald-400'
            }`}
          >
            <div className={`text-[11px] font-semibold flex items-center gap-1 ${subjectDisplayFilter === 'ASSIGNED_ONLY' ? 'text-emerald-200' : 'text-emerald-700'}`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sudah Terisi (Ada Pengampu)</span>
            </div>
            <div className="text-xl font-black tabular-nums mt-0.5">
              {globalCoverageTotals.totalAssigned} Materi
            </div>
            <div className={`text-[11px] mt-0.5 ${subjectDisplayFilter === 'ASSIGNED_ONLY' ? 'text-emerald-100' : 'text-emerald-800'}`}>
              {Math.round((globalCoverageTotals.totalAssigned / Math.max(1, globalCoverageTotals.totalSubjects)) * 100)}% terjadwal ke WI / Satker Eksternal
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setCoverageFilter('ALL_COVERED');
              setSubjectDisplayFilter('ALL');
            }}
            className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
              coverageFilter === 'ALL_COVERED'
                ? 'bg-blue-900 text-white border-blue-900'
                : 'bg-blue-50/70 text-blue-950 border-blue-200 hover:border-blue-400'
            }`}
          >
            <div className={`text-[11px] font-semibold flex items-center gap-1 ${coverageFilter === 'ALL_COVERED' ? 'text-blue-200' : 'text-blue-700'}`}>
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sudah Dipilih WI (Antrean)</span>
            </div>
            <div className="text-xl font-black tabular-nums mt-0.5">
              {globalCoverageTotals.totalChosenOnly} Materi
            </div>
            <div className={`text-[11px] mt-0.5 ${coverageFilter === 'ALL_COVERED' ? 'text-blue-100' : 'text-blue-800'}`}>
              {43 - globalCoverageTotals.programsWithUncovered} diklat bebas materi kosong
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setCoverageFilter(prev => prev === 'HAS_UNCOVERED' ? 'ALL' : 'HAS_UNCOVERED');
              setSubjectDisplayFilter(prev => prev === 'UNCOVERED_ONLY' ? 'ALL' : 'UNCOVERED_ONLY');
            }}
            className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
              coverageFilter === 'HAS_UNCOVERED'
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-amber-50/90 text-amber-950 border-amber-300 hover:border-amber-500'
            }`}
          >
            <div className={`text-[11px] font-bold flex items-center gap-1 ${coverageFilter === 'HAS_UNCOVERED' ? 'text-amber-100' : 'text-amber-800'}`}>
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Belum Terisi &amp; Belum Dipilih WI</span>
            </div>
            <div className="text-xl font-black tabular-nums mt-0.5">
              {globalCoverageTotals.totalUncovered} Materi
            </div>
            <div className={`text-[11px] mt-0.5 ${coverageFilter === 'HAS_UNCOVERED' ? 'text-amber-100' : 'text-amber-900'}`}>
              Tersebar di {globalCoverageTotals.programsWithUncovered} diklat · Klik untuk sorot
            </div>
          </button>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari diklat, materi, kode, atau nama Kakursus/Wakakursus..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-medium"
            >
              <option value="ALL">Semua Kategori</option>
              {categories.filter(c => c !== 'ALL').map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-medium"
            >
              <option value="ALL">Semua Metode</option>
              {methods.filter(m => m !== 'ALL').map(met => (
                <option key={met} value={met}>{met}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={coverageFilter}
              onChange={(e) => setCoverageFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-medium"
            >
              <option value="ALL">Semua Status Materi</option>
              <option value="HAS_UNCOVERED">Ada Materi Belum Terisi / Belum Dipilih</option>
              <option value="ALL_COVERED">Bebas Materi Kosong (Terisi / Dipilih)</option>
              <option value="ALL_ASSIGNED">100% Sudah Terisi Pengampu</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedBoarding}
              onChange={(e) => setSelectedBoarding(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-medium"
            >
              <option value="ALL">Semua Asrama &amp; Sasaran</option>
              {boardingOptions.filter(b => b !== 'ALL').map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Subject View Filter & Quick Search Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-1 text-[11px]">
              <Tag className="w-3 h-3 text-slate-400" />
              <span>Filter Tampilan Daftar Materi:</span>
            </span>
            <button
              type="button"
              onClick={() => setSubjectDisplayFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer border ${
                subjectDisplayFilter === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Tampilkan Semua Materi ({globalCoverageTotals.totalSubjects})
            </button>
            <button
              type="button"
              onClick={() => setSubjectDisplayFilter('ASSIGNED_ONLY')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer border ${
                subjectDisplayFilter === 'ASSIGNED_ONLY'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              Hanya Sudah Terisi ({globalCoverageTotals.totalAssigned})
            </button>
            <button
              type="button"
              onClick={() => setSubjectDisplayFilter('UNCOVERED_ONLY')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer border ${
                subjectDisplayFilter === 'UNCOVERED_ONLY'
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
              }`}
            >
              Sorot Belum Terisi &amp; Belum Dipilih ({globalCoverageTotals.totalUncovered})
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <select
              value={selectedTarget}
              onChange={(e) => setSelectedTarget(e.target.value)}
              className="px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-700"
            >
              <option value="ALL">Sasaran: Semua (TNI/PNS/PPPK)</option>
              <option value="TNI">Khusus Ada Alokasi TNI</option>
              <option value="PNS">Khusus Ada Alokasi PNS</option>
              <option value="PPPK">Khusus Ada Alokasi PPPK</option>
            </select>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-amber-700 hover:text-amber-900 font-semibold cursor-pointer whitespace-nowrap"
              >
                Reset Filter ({filteredPrograms.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty Search Result State */}
      {filteredPrograms.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Search className="w-6 h-6" />
          </div>
          <h4 className="font-bold text-slate-900 text-sm">
            Tidak ditemukan program diklat yang sesuai dengan filter
          </h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {searchTerm ? `Tidak ada program atau materi yang cocok dengan kata kunci "${searchTerm}".` : 'Tidak ada program yang memenuhi kriteria filter terpilih.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
          >
            Tampilkan Semua 43 Diklat
          </button>
        </div>
      )}

      {/* VIEW MODE 1: FULL PROGRAM CARDS WITH ALL SUBJECTS & KAKURSUS/WAKAKURSUS */}
      {catalogTab === 'cards' && filteredPrograms.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {filteredPrograms.map((prog) => {
            const lead = leadershipMap.get(prog.id);
            const cov = coverageMap.get(prog.id);
            const bal = programBalancesMap.get(prog.id);

            const visibleItems = (cov?.items || []).filter(item => {
              if (subjectDisplayFilter === 'ASSIGNED_ONLY') return item.status === 'ASSIGNED';
              if (subjectDisplayFilter === 'UNCOVERED_ONLY') return item.status === 'UNCOVERED';
              return true;
            });

            return (
              <div
                key={prog.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-amber-400 transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5 space-y-4">
                  {/* Top Title & Clean Metadata Line */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-800">{prog.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">{prog.method}</span>
                        <span aria-hidden="true">·</span>
                        <span>{prog.category}</span>
                      </div>
                      {bal && (
                        <span className="font-mono text-[11px] font-semibold text-emerald-800 tabular-nums">
                          {bal.tniCount} TNI · {bal.sipilCount} PNS ({bal.totalInstructors} Pengampu)
                        </span>
                      )}
                    </div>

                    <h3
                      onClick={() => onSelectProgram(prog)}
                      className="font-black text-slate-900 text-base leading-snug hover:text-amber-700 transition cursor-pointer"
                    >
                      {prog.name}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{prog.displayDate}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{prog.durationLabel}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums font-bold text-amber-800">
                        <Layers className="w-3.5 h-3.5 text-amber-600" />
                        <span>{getProgramTotalJp(prog)} JP</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{prog.capacityLabel || `${prog.capacity} Peserta`}</span>
                      </span>
                    </div>
                  </div>

                  {/* Rekomendasi Kakursus (Muda/Madya/Utama) & Wakakursus (Pertama/Muda/Madya/Utama) */}
                  {lead && (
                    <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[11px]">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Rekomendasi Kakursus</span>
                          </span>
                          <span className="font-semibold text-amber-800">WI Ahli {lead.kakursus.grade}{lead.isKakursusManual ? ' · Manual' : ''}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectLecturer?.(lead.kakursus.lecturerId)}
                          className="text-xs font-bold text-slate-900 hover:text-amber-700 hover:underline text-left block cursor-pointer"
                        >
                          {lead.kakursus.name}
                        </button>
                        <div className="text-[11px] text-slate-600">{lead.kakursus.rankTitle} · {lead.kakursus.category}</div>
                        <div className="text-[10px] text-slate-500 leading-snug">{lead.kakursus.reason}</div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[11px]">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            <Shield className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>Rekomendasi Wakakursus</span>
                          </span>
                          <span className="font-semibold text-blue-800">WI Ahli {lead.wakakursus.grade}{lead.isWakakursusManual ? ' · Manual' : ''}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectLecturer?.(lead.wakakursus.lecturerId)}
                          className="text-xs font-bold text-slate-900 hover:text-blue-700 hover:underline text-left block cursor-pointer"
                        >
                          {lead.wakakursus.name}
                        </button>
                        <div className="text-[11px] text-slate-600">{lead.wakakursus.rankTitle} · {lead.wakakursus.category}</div>
                        <div className="text-[10px] text-slate-500 leading-snug">{lead.wakakursus.reason}</div>
                      </div>
                    </div>
                  )}

                  {/* Notifikasi Status Keterisian Semua Materi */}
                  {cov && (
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <div
                        className={`px-3 py-2 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          cov.uncoveredCount > 0
                            ? 'bg-amber-50 border-amber-300 text-amber-950'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold">
                          {cov.uncoveredCount > 0 ? (
                            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          )}
                          <span>
                            {cov.uncoveredCount > 0
                              ? `Notifikasi: ${cov.uncoveredCount} dari ${cov.totalSubjects} materi belum terisi & belum dipilih WI`
                              : `Lengkap: Seluruh ${cov.totalSubjects} materi sudah terisi atau dipilih WI`}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold tabular-nums">
                          <span className="text-emerald-800">{cov.assignedCount} Terisi</span>
                          <span className="mx-1.5 text-slate-400">·</span>
                          <span className="text-blue-800">{cov.chosenOnlyCount} Dipilih WI</span>
                          <span className="mx-1.5 text-slate-400">·</span>
                          <span className={cov.uncoveredCount > 0 ? 'text-amber-800 font-bold' : 'text-slate-500'}>
                            {cov.uncoveredCount} Kosong
                          </span>
                        </div>
                      </div>

                      {/* Struktur Kurikulum (Materi · Sub Materi [· Sub-Sub Materi] & JP) */}
                      {(() => {
                        const isTreeOpen = Boolean(expandedTreeProgramIds[prog.id]);
                        const fullTree = getProgramCurriculumTree(prog);
                        const progHasSubSub = fullTree.some(g =>
                          g.subMateris.some(sm => sm.subSubMateris.length > 0)
                        );
                        const treeNodes = isTreeOpen ? fullTree : [];
                        return (
                          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/60">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTreeProgramIds(prev => ({
                                  ...prev,
                                  [prog.id]: !prev[prog.id]
                                }))
                              }
                              className="w-full px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                            >
                              <span className="flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5 text-amber-600" />
                                <span>
                                  {progHasSubSub
                                    ? 'Struktur Kurikulum (Materi · Sub Materi · Sub-Sub Materi)'
                                    : 'Struktur Kurikulum (Materi · Sub Materi)'}
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-amber-800 tabular-nums whitespace-nowrap">
                                <span>{getProgramTotalJp(prog)} JP</span>
                                {isTreeOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                              </span>
                            </button>
                            {isTreeOpen && (
                              <div className="p-3 bg-white border-t border-slate-200 space-y-2.5 max-h-72 overflow-y-auto text-[11px]">
                                {treeNodes.map((node, nIdx) => (
                                  <div key={nIdx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-slate-900">
                                        {node.materiTitle}
                                      </span>
                                      <span className="text-[10px] font-mono font-semibold text-amber-800 whitespace-nowrap tabular-nums">
                                        {node.groupType} · {node.totalJp} JP
                                      </span>
                                    </div>
                                    <div className="space-y-1 pl-2 border-l-2 border-amber-300">
                                      {node.subMateris.map((sm, smIdx) => (
                                        <div key={smIdx} className="space-y-0.5">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-semibold text-slate-800">{sm.title}</span>
                                            <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">{sm.jp} JP</span>
                                          </div>
                                          {sm.subSubMateris.length > 0 && (
                                            <ul className="pl-3 list-disc list-inside text-[10px] text-slate-600 space-y-0.5">
                                              {sm.subSubMateris.map((ssm, ssmIdx) => (
                                                <li key={ssmIdx}>{ssm}</li>
                                              ))}
                                            </ul>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Daftar Semua Materi Diklat (Dasar, Inti, Pendukung) */}
                      <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <div className="bg-slate-50 px-3 py-1.5 border-b border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-700">
                          <span className="flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                            <span>Daftar Seluruh Materi Diklat ({visibleItems.length}/{cov.totalSubjects} Mata Pelatihan)</span>
                          </span>
                          <span className="tabular-nums text-slate-500 font-medium">
                            {cov.assignedPercent}% Terisi Pengampu
                          </span>
                        </div>

                        {visibleItems.length === 0 ? (
                          <div className="p-3 text-xs text-slate-500 text-center">
                            Tidak ada materi yang sesuai filter tampilan materi saat ini.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto bg-white">
                            {visibleItems.map((item, sIdx) => {
                              const subjKey = `${prog.id}__${item.subject}`;
                              const details = getSubjectHierarchyDetails(prog.id, item.subject);
                              const isSubjExpanded = Boolean(expandedSubjectKeys[subjKey]);

                              return (
                                <div
                                  key={sIdx}
                                  className={`px-3 py-2 text-xs space-y-1.5 ${
                                    item.status === 'ASSIGNED'
                                      ? 'bg-white'
                                      : item.status === 'CHOSEN_NOT_ASSIGNED'
                                      ? 'bg-blue-50/30'
                                      : 'bg-amber-50/40'
                                  }`}
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex items-start gap-2">
                                        <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0 mt-0.5">
                                          {String(sIdx + 1).padStart(2, '0')}.
                                        </span>
                                        <span className="font-semibold text-slate-900 leading-snug">
                                          {item.subject}
                                        </span>
                                      </div>
                                      <div className="pl-6 text-[10px] text-slate-500 flex flex-wrap items-center gap-x-2">
                                        <span>Bidang {item.group}</span>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono font-semibold text-amber-800 tabular-nums">{details.jp} JP</span>
                                        <span aria-hidden="true">·</span>
                                        <span>Rekomendasi Ahli {item.recommendedGrade}</span>
                                        {item.assignedInstructors.length > 0 && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="text-emerald-800 font-semibold">
                                              Pengampu:{' '}
                                              {item.assignedInstructors
                                                .map(ai =>
                                                  ai.role && ai.role !== 'Utama'
                                                    ? `${ai.name} (${ai.role})`
                                                    : ai.name
                                                )
                                                .join(', ')}
                                            </span>
                                          </>
                                        )}
                                        {item.assignedInstructors.length === 0 && item.chosenByLecturers.length > 0 && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="text-blue-800 font-semibold">
                                              Dipilih WI: {item.chosenByLecturers.map(cl => cl.name.split(',')[0]).join(', ')}
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </div>

                                    <div className="pl-6 sm:pl-0 shrink-0 flex items-center gap-2">
                                      {details.subSubMateris.length > 0 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedSubjectKeys(prev => ({
                                              ...prev,
                                              [subjKey]: !prev[subjKey]
                                            }))
                                          }
                                          className="text-[10px] font-semibold text-slate-600 hover:text-amber-800 underline cursor-pointer whitespace-nowrap"
                                        >
                                          {isSubjExpanded ? 'Tutup Sub' : `${details.subSubMateris.length} Sub-Materi`}
                                        </button>
                                      )}
                                      {item.status === 'ASSIGNED' && (() => {
                                        const cadCount = item.assignedInstructors.filter(ai => ai.role === 'Cadangan').length;
                                        const pendCount = item.assignedInstructors.filter(ai => ai.role === 'Pendamping').length;
                                        const extraParts = [
                                          cadCount > 0 ? `+${cadCount} Cad.` : '',
                                          pendCount > 0 ? `+${pendCount} Pend.` : ''
                                        ].filter(Boolean);
                                        return (
                                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 whitespace-nowrap tabular-nums">
                                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                            <span>
                                              Sudah Terisi{extraParts.length > 0 ? ` · ${extraParts.join(' · ')}` : ''}
                                            </span>
                                          </span>
                                        );
                                      })()}
                                      {item.status === 'CHOSEN_NOT_ASSIGNED' && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 whitespace-nowrap">
                                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                                          <span>Dipilih WI ({item.chosenByLecturers.length})</span>
                                        </span>
                                      )}
                                      {item.status === 'UNCOVERED' && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 whitespace-nowrap">
                                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                          <span>Belum Terisi / Belum Dipilih</span>
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {isSubjExpanded && details.subSubMateris.length > 0 && (
                                    <div className="ml-6 p-2 rounded-lg bg-slate-50 border border-slate-200 text-[10px] text-slate-700 space-y-1">
                                      {details.materiTitle && (
                                        <div className="font-bold text-slate-800">{details.materiTitle}</div>
                                      )}
                                      <ul className="list-disc list-inside space-y-0.5">
                                        {details.subSubMateris.map((subItem, subIdx) => (
                                          <li key={subIdx}>{subItem}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-500">
                    {prog.boarding === 'Diasramakan' ? 'Diasramakan' : prog.boarding.includes('Daring') ? 'Daring (Zoom)' : 'Non-Asrama'}
                    <span aria-hidden="true"> · </span>
                    <span>{prog.location.split(',')[0]}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onOpenSubMateriMapping && (
                      <button
                        type="button"
                        onClick={() => onOpenSubMateriMapping(prog)}
                        className="py-1.5 px-3 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 transition flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Layers className="w-3.5 h-3.5 text-amber-700" />
                        <span>Mapping Pemateri</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onCheckEligibilityForProgram(prog)}
                      className="py-1.5 px-3 rounded-lg text-xs font-semibold bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 transition flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                      <span>Uji Syarat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProgram(prog)}
                      className="py-1.5 px-3.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Detail &amp; Hanjar</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW MODE 2: TABEL REKAP REKOMENDASI KAKURSUS & WAKAKURSUS (43 DIKLAT) */}
      {catalogTab === 'leadership-table' && filteredPrograms.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Rekapitulasi Rekomendasi Kakursus ({KAKURSUS_REQUIREMENT_SHORT}) &amp; Wakakursus ({WAKAKURSUS_REQUIREMENT_SHORT}) — {filteredPrograms.length} Diklat
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Disusun proporsional dengan mengutamakan pengampu aktif pada masing-masing diklat, keselarasan kompetensi/sertifikasi, sinergi TNI–PNS, dan lokasi kampus.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <th className="py-3 px-4 w-24">Kode</th>
                  <th className="py-3 px-4">Nama Program Diklat &amp; Jadwal</th>
                  <th className="py-3 px-4">Rekomendasi Kakursus ({KAKURSUS_REQUIREMENT_SHORT})</th>
                  <th className="py-3 px-4">Rekomendasi Wakakursus ({WAKAKURSUS_REQUIREMENT_SHORT})</th>
                  <th className="py-3 px-4 text-right w-44">Status Materi Diklat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPrograms.map((prog) => {
                  const lead = leadershipMap.get(prog.id);
                  const cov = coverageMap.get(prog.id);
                  return (
                    <tr key={prog.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-amber-800 whitespace-nowrap align-top">
                        {prog.code}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectProgram(prog)}
                          className="font-bold text-slate-900 hover:text-amber-700 hover:underline text-left cursor-pointer block"
                        >
                          {prog.name}
                        </button>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {prog.displayDate} · {prog.location.split(',')[0]}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        {lead && (
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectLecturer?.(lead.kakursus.lecturerId)}
                              className="font-bold text-slate-900 hover:text-amber-700 hover:underline text-left cursor-pointer"
                            >
                              {lead.kakursus.name}
                            </button>
                            <div className="text-[11px] text-slate-600">
                              {lead.kakursus.rankTitle} · {lead.kakursus.grade}{lead.isKakursusManual ? ' · Manual' : ''}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">{lead.kakursus.reason}</div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top">
                        {lead && (
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectLecturer?.(lead.wakakursus.lecturerId)}
                              className="font-bold text-slate-900 hover:text-blue-700 hover:underline text-left cursor-pointer"
                            >
                              {lead.wakakursus.name}
                            </button>
                            <div className="text-[11px] text-slate-600">
                              {lead.wakakursus.rankTitle} · {lead.wakakursus.grade}{lead.isWakakursusManual ? ' · Manual' : ''}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">{lead.wakakursus.reason}</div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right align-top tabular-nums">
                        {cov && (
                          <div className="space-y-0.5">
                            <div className="font-bold text-emerald-700">
                              {cov.assignedCount}/{cov.totalSubjects} Terisi Pengampu
                            </div>
                            <div className="text-[11px] text-blue-700 font-medium">
                              {cov.chosenOnlyCount} Dipilih WI (Antrean)
                            </div>
                            <div className={`text-[11px] font-bold ${cov.uncoveredCount > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
                              {cov.uncoveredCount > 0
                                ? `${cov.uncoveredCount} Belum Terisi/Dipilih`
                                : '0 Materi Kosong'}
                            </div>
                          </div>
                        )}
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
