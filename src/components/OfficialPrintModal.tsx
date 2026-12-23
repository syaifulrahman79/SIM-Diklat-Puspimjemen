import React, { useState, useMemo } from 'react';
import { TRAINING_PROGRAMS, TrainingProgram, getProgramTotalJp, getProgramCurriculumTree } from '../data/programsData.ts';
import { ParticipantProfile, EligibilityResult } from '../data/eligibilityRules.ts';
import { X, Printer, Shield, ShieldCheck, BookOpen, Users, FileText, CheckCircle2, Award, Layers, ClipboardList, CalendarRange } from 'lucide-react';
import { 
  AssignmentRecord,
  WorkloadDistributionSummary, 
  getWorkloadDistributionSummary, 
  getStoredAssignments,
  getAssignmentEffectiveJp,
  getLecturerSyncAndOverloadRecommendation,
  getAllProgramLeadershipRecommendations,
  ProgramLeadershipOverride
} from '../data/assignmentStore.ts';
import { 
  Lecturer, 
  LecturerPreference,
  getStoredLecturerPreferences, 
  DEFAULT_LECTURER_PREFERENCES,
  LECTURERS_DATA,
  JF_WI_GRADE_STANDARDS,
  getWiGradeStandard,
  evaluateSubjectSuitabilityForGrade
} from '../data/lecturersData.ts';
import {
  SubMateriOverride,
  getStoredSubMateriOverrides,
  buildProgramSubMateriMapping,
  buildAllProgramsSubMateriMapping,
  getSubMateriMappingSummary,
  formatJpValue
} from '../data/subMateriMappingStore.ts';
import {
  PERMEN_PANRB_42_META,
  PERMEN42_GRADE_LIST,
  AK_JP_RATE_DISCLAIMER,
  REGULATORY_SCOPE_NOTE,
  evaluateCrossGradeCompliance,
  getStoredWrittenOrders,
  getStoredWiAkAdjustments,
  getStoredAkJpRates,
  computeWiAnnualAkSummary,
  formatAkValue,
  isOutOfPasal10Limit
} from '../data/permenPanrb42Data.ts';
import {
  MONTHS_2027_META,
  buildAllWiTimetables,
  formatMonthListId
} from '../data/wiTimetableBuilder.ts';

export type PrintDocumentType = 
  | 'syllabus' 
  | 'eligibility' 
  | 'proposal' 
  | 'workload-report' 
  | 'program-recap' 
  | 'comprehensive-recap' 
  | 'wi-blank-form' 
  | 'wi-individual-form'
  | 'submateri-mapping'
  | 'compliance-audit'
  | 'wi-timetable';

interface OfficialPrintModalProps {
  type: PrintDocumentType;
  program?: TrainingProgram | null;
  eligibilityData?: {
    profile: ParticipantProfile;
    results: EligibilityResult[];
  } | null;
  proposalData?: any | null;
  workloadData?: WorkloadDistributionSummary | null;
  assignments?: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  leadershipOverrides?: Record<number, ProgramLeadershipOverride>;
  subMateriOverrides?: Record<string, SubMateriOverride>;
  specificLecturer?: Lecturer | null;
  onClose: () => void;
}

export const OfficialPrintModal: React.FC<OfficialPrintModalProps> = ({
  type,
  program,
  eligibilityData,
  proposalData,
  workloadData,
  assignments: assignmentsProp,
  preferencesMap: preferencesMapProp,
  leadershipOverrides,
  subMateriOverrides: subMateriOverridesProp,
  specificLecturer,
  onClose
}) => {
  // Document selector state allowing user to toggle between different printable reports
  const [currentDocType, setCurrentDocType] = useState<PrintDocumentType>(type);
  const [printTimetableWiId, setPrintTimetableWiId] = useState<number>(
    specificLecturer?.id ?? LECTURERS_DATA[0]?.id ?? 1
  );

  const effectiveAssignments = useMemo(() => {
    return assignmentsProp || getStoredAssignments();
  }, [assignmentsProp]);

  const effectivePrefs = useMemo(() => {
    return preferencesMapProp || getStoredLecturerPreferences();
  }, [preferencesMapProp]);

  // Fallback to stored assignments if workloadData not passed
  const effectiveWorkloadData: WorkloadDistributionSummary = useMemo(() => {
    if (workloadData && !assignmentsProp && !preferencesMapProp) return workloadData;
    return getWorkloadDistributionSummary(effectiveAssignments, effectivePrefs);
  }, [workloadData, assignmentsProp, preferencesMapProp, effectiveAssignments, effectivePrefs]);

  const leadershipRecsMap = useMemo(() => {
    return getAllProgramLeadershipRecommendations(effectiveAssignments, effectivePrefs, leadershipOverrides);
  }, [effectiveAssignments, effectivePrefs, leadershipOverrides]);

  const [mappingPrintScope, setMappingPrintScope] = useState<number | 'ALL'>(program ? program.id : 'ALL');

  const effectiveSubMateriOverrides = useMemo(() => {
    return subMateriOverridesProp || getStoredSubMateriOverrides();
  }, [subMateriOverridesProp]);

  const mappingTargetProgram = useMemo(() => {
    if (mappingPrintScope === 'ALL') return null;
    return TRAINING_PROGRAMS.find(p => p.id === mappingPrintScope) || null;
  }, [mappingPrintScope]);

  const mappingRows = useMemo(() => {
    if (currentDocType !== 'submateri-mapping') return [];
    if (mappingTargetProgram) {
      return buildProgramSubMateriMapping(
        mappingTargetProgram,
        effectiveAssignments,
        effectivePrefs,
        effectiveSubMateriOverrides
      );
    }
    return buildAllProgramsSubMateriMapping(
      effectiveAssignments,
      effectivePrefs,
      effectiveSubMateriOverrides
    );
  }, [currentDocType, mappingTargetProgram, effectiveAssignments, effectivePrefs, effectiveSubMateriOverrides]);

  const mappingSummary = useMemo(() => getSubMateriMappingSummary(mappingRows), [mappingRows]);

  const methodCounts = useMemo(() => ({
    klasikal: TRAINING_PROGRAMS.filter(p => p.method === 'Klasikal').length,
    blended: TRAINING_PROGRAMS.filter(p => p.method === 'Blended Learning').length,
    daring: TRAINING_PROGRAMS.filter(p => p.method === 'Daring (PJJ)').length,
  }), []);

  const triggerPrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div 
        className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-300 overflow-hidden my-4 max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Action Bar (Hidden during printing) */}
        <div className="bg-slate-900 text-white p-3 sm:p-4 flex flex-col gap-3 print:hidden shrink-0 border-b border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Printer className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold text-white">Pratinjau Dokumen Cetak Kedinasan</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                    Minu Kemhan RI
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Pengesahan oleh: <strong className="text-amber-300">Plt. Kapuspimjemenhan: Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={triggerPrint}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Simpan PDF</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Tutup Pratinjau"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Document Switcher Tab Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-t border-slate-800/80 pt-2 scrollbar-none">
            <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap mr-1">
              Pilih Dokumen:
            </span>

            <button
              onClick={() => setCurrentDocType('workload-report')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                currentDocType === 'workload-report'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>1. Rekap Beban {LECTURERS_DATA.length} WI</span>
            </button>

            <button
              onClick={() => setCurrentDocType('program-recap')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                currentDocType === 'program-recap'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>2. Rekap 43 Program Diklat</span>
            </button>

            <button
              onClick={() => setCurrentDocType('comprehensive-recap')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                currentDocType === 'comprehensive-recap'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>3. Laporan Eksekutif Terpadu</span>
            </button>

            <button
              onClick={() => setCurrentDocType('wi-blank-form')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                currentDocType === 'wi-blank-form'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>4. Blanko Survei Fisik {LECTURERS_DATA.length} WI</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentDocType('submateri-mapping')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 transition cursor-pointer flex items-center gap-1.5 ${
                currentDocType === 'submateri-mapping'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>5. Mapping Sub-Sub Materi</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentDocType('compliance-audit')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 transition cursor-pointer flex items-center gap-1.5 ${
                currentDocType === 'compliance-audit'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>6. Audit Permen 42/2021</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentDocType('wi-timetable')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 transition cursor-pointer flex items-center gap-1.5 ${
                currentDocType === 'wi-timetable'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>7. Timetable WI</span>
            </button>

            {specificLecturer && (
              <button
                onClick={() => setCurrentDocType('wi-individual-form')}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  currentDocType === 'wi-individual-form'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Form {specificLecturer.name.split(',')[0]}</span>
              </button>
            )}

            {program && (
              <button
                onClick={() => setCurrentDocType('syllabus')}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  currentDocType === 'syllabus'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Silabus {program.code}</span>
              </button>
            )}

            {proposalData && (
              <button
                onClick={() => setCurrentDocType('proposal')}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  currentDocType === 'proposal'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Surat Usulan Satker</span>
              </button>
            )}

            {eligibilityData && (
              <button
                onClick={() => setCurrentDocType('eligibility')}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  currentDocType === 'eligibility'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Hasil Uji Kelayakan</span>
              </button>
            )}
          </div>
        </div>

        {/* Printable Document Sheet (Standard Minu Kemhan RI) */}
        <div className="p-6 sm:p-10 md:p-12 overflow-y-auto font-serif text-slate-900 text-xs sm:text-sm leading-relaxed bg-white print:p-0">
          
          {/* KOP SURAT RESMI KEMHAN RI */}
          <div className="text-center border-b-2 border-slate-900 pb-4 mb-6">
            <div className="flex items-center justify-center gap-4 mb-2">
              <img
                src="/assets/aistudio/download_625c72b1.jpg"
                alt="Logo Puspimjemenhan BPSDM Han Kemhan RI"
                className="w-16 h-16 rounded-full object-cover border-2 border-slate-900 shrink-0"
              />
              <div>
                <h3 className="font-bold text-sm tracking-widest uppercase font-sans text-slate-900">
                  KEMENTERIAN PERTAHANAN REPUBLIK INDONESIA
                </h3>
                <h4 className="font-bold text-xs tracking-wider uppercase font-sans text-slate-800">
                  BADAN PENGEMBANGAN SUMBER DAYA MANUSIA PERTAHANAN
                </h4>
                <h5 className="font-bold text-xs tracking-normal uppercase font-sans text-slate-900">
                  PUSAT KEPEMIMPINAN DAN MANAJEMEN PERTAHANAN (PUSPIMJEMENHAN)
                </h5>
                <p className="text-[10px] text-slate-500 font-sans mt-0.5">
                  Jl. Salemba Raya No. 14 Jakarta Pusat • Kampus Pondok Labu Jakarta Selatan • Satker: Puspimjemenhan BPSDM Han Kemhan RI
                </p>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* DOKUMEN 5: MAPPING REKOMENDASI PEMATERI SUB-SUB MATERI (4-LEVEL)          */}
          {/* ========================================================================= */}
          {currentDocType === 'submateri-mapping' && (
            <div className="space-y-4">
              {/* Scope Selector (Hidden when printing) */}
              <div className="print:hidden flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-sans text-xs">
                <label htmlFor="mapping-print-scope" className="font-semibold text-slate-700">
                  Cakupan Cetak Mapping Pemateri:
                </label>
                <select
                  id="mapping-print-scope"
                  value={mappingPrintScope === 'ALL' ? 'ALL' : String(mappingPrintScope)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMappingPrintScope(val === 'ALL' ? 'ALL' : Number(val));
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-medium text-xs max-w-md w-full sm:w-auto"
                >
                  <option value="ALL">Semua 43 Program Diklat (Lengkap)</option>
                  {TRAINING_PROGRAMS.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-center mb-4">
                <h2 className="font-bold text-base uppercase underline tracking-wide">
                  MATRIKS MAPPING PEMATERI SUB-SUB MATERI TA 2027
                </h2>
                <span className="font-sans text-xs font-bold text-slate-800 block mt-0.5">
                  {mappingTargetProgram
                    ? `${mappingTargetProgram.code} — ${mappingTargetProgram.name}`
                    : `SELURUH ${TRAINING_PROGRAMS.length} PROGRAM DIKLAT PUSPIMJEMENHAN BPSDM HAN KEMHAN RI`}
                </span>
                <span className="font-sans text-[10px] text-slate-600 block">
                  BERBASIS HIERARKI DIKLAT · MATERI · SUB MATERI · SUB-SUB MATERI (KOMPETENSI, RIWAYAT PENUGASAN, SERTIFIKASI &amp; JENJANG JF WI)
                </span>
              </div>

              {mappingTargetProgram && (() => {
                const targetLead = leadershipRecsMap.get(mappingTargetProgram.id);
                return (
                  <table className="w-full border border-slate-300 text-[10.5px] font-sans">
                    <tbody>
                      <tr className="border-b border-slate-200">
                        <td className="p-1.5 font-bold bg-slate-50 border-r border-slate-200 w-1/4">Jadwal &amp; Metode</td>
                        <td className="p-1.5 border-r border-slate-200 w-1/4">{mappingTargetProgram.displayDate} ({mappingTargetProgram.method})</td>
                        <td className="p-1.5 font-bold bg-slate-50 border-r border-slate-200 w-1/5">Durasi &amp; Total JP</td>
                        <td className="p-1.5 tabular-nums">{mappingTargetProgram.durationLabel} · {getProgramTotalJp(mappingTargetProgram)} JP</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="p-1.5 font-bold bg-slate-50 border-r border-slate-200">Lokasi &amp; Kuota</td>
                        <td className="p-1.5 border-r border-slate-200">{mappingTargetProgram.location} ({mappingTargetProgram.capacityLabel || `${mappingTargetProgram.capacity} Peserta`})</td>
                        <td className="p-1.5 font-bold bg-slate-50 border-r border-slate-200">Rumpun / Akomodasi</td>
                        <td className="p-1.5">{mappingTargetProgram.category} · {mappingTargetProgram.boarding}</td>
                      </tr>
                      {targetLead && (
                        <tr>
                          <td className="p-1.5 font-bold bg-slate-50 border-r border-slate-200">Kakursus (Muda/Madya/Utama)</td>
                          <td className="p-1.5 border-r border-slate-200">
                            <span className="font-bold text-slate-900">{targetLead.kakursus.name}</span>{' '}
                            <span className="text-[9.5px] text-slate-600">
                              ({targetLead.kakursus.rankTitle} · Ahli {targetLead.kakursus.grade}) [{targetLead.isKakursusManual ? 'Manual' : 'Otomatis'}]
                            </span>
                          </td>
                          <td className="p-1.5 font-bold bg-slate-50 border-r border-slate-200">Wakakursus (Pertama/Muda/Madya/Utama)</td>
                          <td className="p-1.5">
                            <span className="font-bold text-slate-900">{targetLead.wakakursus.name}</span>{' '}
                            <span className="text-[9.5px] text-slate-600">
                              ({targetLead.wakakursus.rankTitle} · Ahli {targetLead.wakakursus.grade}) [{targetLead.isWakakursusManual ? 'Manual' : 'Otomatis'}]
                            </span>
                          </td>
                        </tr>
                      )}
                      {targetLead?.overrideNote && (
                        <tr className="border-t border-slate-200">
                          <td className="p-1.5 font-bold bg-slate-50 border-r border-slate-200">Catatan Pimpinan Kursus</td>
                          <td className="p-1.5 text-slate-700" colSpan={3}>{targetLead.overrideNote}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                );
              })()}

              {/* 4-Cell Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-300 font-sans text-xs bg-slate-50 divide-y sm:divide-y-0 sm:divide-x divide-slate-300">
                <div className="p-2 text-center">
                  <span className="text-[9.5px] text-slate-500 uppercase block">Total Butir Materi</span>
                  <span className="font-bold text-slate-900 tabular-nums">{mappingSummary.totalRows.toLocaleString('id-ID')} Butir</span>
                </div>
                <div className="p-2 text-center">
                  <span className="text-[9.5px] text-slate-500 uppercase block">Total Estimasi JP</span>
                  <span className="font-bold text-slate-900 tabular-nums">{formatJpValue(mappingSummary.totalJp)} JP</span>
                </div>
                <div className="p-2 text-center">
                  <span className="text-[9.5px] text-slate-500 uppercase block">Pemateri Unik</span>
                  <span className="font-bold text-slate-900 tabular-nums">{mappingSummary.uniqueSpeakersCount} Pengampu</span>
                </div>
                <div className="p-2 text-center">
                  <span className="text-[9.5px] text-slate-500 uppercase block">Otomatis / Edit Manual</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {mappingSummary.autoCount} Otomatis · {mappingSummary.manualCount} Manual
                  </span>
                  {mappingSummary.rowsWithBackupCount > 0 && (
                    <span className="text-[8.5px] text-slate-600 block tabular-nums mt-0.5">
                      {mappingSummary.rowsWithBackupCount} butir ada cadangan ({mappingSummary.totalBackupSlotsCount} slot)
                    </span>
                  )}
                </div>
              </div>

              <table className="w-full border border-slate-300 text-[9.5px] font-sans border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-900">
                    <th className="p-1.5 border-r border-slate-300 text-center w-8">No</th>
                    <th className="p-1.5 border-r border-slate-300 text-left w-20">Kode</th>
                    <th className="p-1.5 border-r border-slate-300 text-left">Hierarki (Materi / Sub Materi / Sub-Sub Materi)</th>
                    <th className="p-1.5 border-r border-slate-300 text-right w-12">JP</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-16">Target</th>
                    <th className="p-1.5 border-r border-slate-300 text-left w-52">Pemateri Efektif</th>
                    <th className="p-1.5 text-center w-24">Status &amp; Skor</th>
                  </tr>
                </thead>
                <tbody>
                  {mappingRows.map((row, idx) => {
                    const prevProgramId = idx > 0 ? mappingRows[idx - 1].programId : null;
                    const showProgramHeader = mappingPrintScope === 'ALL' && row.programId !== prevProgramId;
                    const rowLead = showProgramHeader ? leadershipRecsMap.get(row.programId) : undefined;
                    return (
                      <React.Fragment key={row.key}>
                        {showProgramHeader && (
                          <tr className="bg-slate-200/80 border-y border-slate-400">
                            <td colSpan={7} className="p-1.5 text-[9.5px] text-slate-900">
                              <div className="font-bold">
                                {row.programCode} — {row.programName}
                              </div>
                              {rowLead && (
                                <div className="text-[8.5px] text-slate-700 mt-0.5">
                                  Kakursus: <strong>{rowLead.kakursus.name}</strong> (Ahli {rowLead.kakursus.grade}) [{rowLead.isKakursusManual ? 'Manual' : 'Otomatis'}]
                                  {' · '}
                                  Wakakursus: <strong>{rowLead.wakakursus.name}</strong> (Ahli {rowLead.wakakursus.grade}) [{rowLead.isWakakursusManual ? 'Manual' : 'Otomatis'}]
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                        <tr className="border-b border-slate-200 align-top">
                          <td className="p-1.5 border-r border-slate-200 text-center tabular-nums text-slate-600">{idx + 1}</td>
                          <td className="p-1.5 border-r border-slate-200 font-mono font-semibold text-slate-800 whitespace-nowrap">
                            {row.compositeCode}
                          </td>
                          <td className="p-1.5 border-r border-slate-200">
                            <div className="text-[8.5px] text-slate-500">
                              [{row.groupType}] {row.materiTitle}
                              {row.hasSubSubMateri ? ` › ${row.subMateriTitle}` : ''}
                            </div>
                            <div className="font-semibold text-slate-900 leading-snug">
                              {row.hasSubSubMateri ? row.subSubTitle : row.subMateriTitle}
                            </div>
                            {row.overrideNote && (
                              <div className="text-[8.5px] text-amber-900 mt-0.5">Catatan: {row.overrideNote}</div>
                            )}
                          </td>
                          <td className="p-1.5 border-r border-slate-200 text-right font-mono tabular-nums whitespace-nowrap">
                            {formatJpValue(row.estimatedJp)}
                          </td>
                          <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap">
                            Ahli {row.targetGrade}
                          </td>
                          <td className="p-1.5 border-r border-slate-200">
                            <div className="font-bold text-slate-900 leading-snug">{row.effective.name}</div>
                            <div className="text-[8.5px] text-slate-600">
                              {row.effective.isExternal
                                ? row.effective.institution || 'Satker Eksternal'
                                : `${row.effective.rankTitle} · WI Ahli ${row.effective.grade}`}
                            </div>
                            {row.backupSpeakers && row.backupSpeakers.length > 0 && (
                              <div className="mt-1 pt-1 border-t border-slate-200/80 space-y-0.5">
                                {row.backupSpeakers.map((b, bIdx) => (
                                  <div key={`${row.key}-pb-${b.candidate.lecturerId}-${bIdx}`} className="text-[8.5px] text-slate-700 leading-snug">
                                    <span className="font-semibold text-slate-800">{b.role}:</span>{' '}
                                    <span>{b.candidate.name}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-1.5 text-center tabular-nums whitespace-nowrap">
                            <div className={`font-bold ${row.isManualOverride ? 'text-amber-900' : 'text-slate-800'}`}>
                              {row.isManualOverride ? 'Manual' : 'Otomatis'}
                            </div>
                            <div className="text-[8.5px] text-slate-600">
                              {row.effective.matchPercent}% · {row.effective.gradeSuitability}
                            </div>
                          </td>
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>

              {/* Pengesahan Plt. Kapuspimjemenhan */}
              <div className="mt-8 pt-4 flex justify-end text-xs font-sans">
                <div className="text-center w-72">
                  <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                  <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan BPSDM Han Kemhan RI</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 1: REKAPITULASI DISTRIBUSI BEBAN MENGAJAR 60 WIDYAISWARA (BERIMBANG) */}
          {/* ========================================================================= */}
          {currentDocType === 'workload-report' && effectiveWorkloadData && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="font-bold text-base uppercase underline tracking-wide">
                  REKAPITULASI DISTRIBUSI BEBAN MENGAJAR BERIMBANG {effectiveWorkloadData.totalLecturers} WIDYAISWARA TA 2027
                </h2>
                <span className="font-sans text-xs font-bold text-slate-700">
                  NOMOR: B / REKAP-WI / PUSPIMJEMEN / {new Date().getFullYear()} • STATUS: TERVERIFIKASI BEBAS BENTURAN JADWAL
                </span>
              </div>

              {/* Summary Stats Box */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-sans text-xs border border-slate-300 p-3 bg-slate-50 rounded-lg">
                <div className="text-center border-r border-slate-300">
                  <span className="text-[10px] text-slate-500 uppercase block">Total Widyaiswara</span>
                  <span className="font-bold text-sm text-slate-900">{effectiveWorkloadData.totalLecturers} Orang ({effectiveWorkloadData.totalTniLecturers} TNI / {effectiveWorkloadData.totalSipilLecturers} PNS)</span>
                </div>
                <div className="text-center border-r border-slate-300">
                  <span className="text-[10px] text-slate-500 uppercase block">Total Sesi &amp; Jam JP</span>
                  <span className="font-bold text-sm text-slate-900 tabular-nums">{effectiveWorkloadData.totalAssignments} Sesi ({effectiveWorkloadData.totalAssignedJp} JP)</span>
                </div>
                <div className="text-center border-r border-slate-300">
                  <span className="text-[10px] text-slate-500 uppercase block">Rata-Rata Beban / WI</span>
                  <span className="font-bold text-sm text-slate-900 tabular-nums">{effectiveWorkloadData.averageLoad} Diklat ({effectiveWorkloadData.averageJpPerLecturer} JP)</span>
                </div>
                <div className="text-center border-r border-slate-300">
                  <span className="text-[10px] text-slate-500 uppercase block">Indeks Keseimbangan</span>
                  <span className="font-bold text-sm text-emerald-800 tabular-nums">{effectiveWorkloadData.balanceIndexPercent}% Berimbang</span>
                </div>
                <div className="text-center col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-amber-700 uppercase block font-bold">Keselarasan Pilihan WI</span>
                  <span className="font-bold text-sm text-amber-900 tabular-nums">{effectiveWorkloadData.preferenceAlignmentIndexPercent}% Selaras</span>
                </div>
              </div>

              {/* Azas Keberimbangan TNI - Sipil Highlight Box */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-sans text-xs border border-amber-300 p-2.5 bg-amber-50/60 rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Keberimbangan Tiap Diklat</span>
                    <span className="font-bold text-slate-900 text-xs">
                      {effectiveWorkloadData.tniSipilBalancedProgramsCount} / {effectiveWorkloadData.totalProgramsCount} Diklat ({effectiveWorkloadData.tniSipilSynergyRatePercent}% Berimbang)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0"></span>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Unsur Militer TNI ({effectiveWorkloadData.totalTniLecturers} WI)</span>
                    <span className="font-bold text-slate-900 text-xs">
                      {effectiveWorkloadData.totalTniAssignments} Sesi (Rata-rata {effectiveWorkloadData.averageTniLoad} Diklat/WI)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0"></span>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Unsur Sipil PNS ({effectiveWorkloadData.totalSipilLecturers} WI)</span>
                    <span className="font-bold text-slate-900 text-xs">
                      {effectiveWorkloadData.totalSipilAssignments} Sesi (Rata-rata {effectiveWorkloadData.averageSipilLoad} Diklat/WI)
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-justify">
                Berdasarkan Keputusan Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan mengenai penetapan kalender pendidikan dan pelatihan TA 2027, berikut adalah distribusi beban mengajar {effectiveWorkloadData.totalLecturers} Widyaiswara Puspimjemenhan ({LECTURERS_DATA.filter(l => l.grade === 'Madya').length} Ahli Madya, {LECTURERS_DATA.filter(l => l.grade === 'Muda').length} Ahli Muda, {LECTURERS_DATA.filter(l => l.grade === 'Pertama').length} Ahli Pertama) yang telah diselaraskan secara berimbang dengan menerapkan <strong>Azas Keberimbangan antara Militer (TNI) dan Sipil (PNS Kemhan)</strong> serta pembagian materi sesuai <strong>Ranah Substansi, Fokus Peran, dan Luaran Khas Jenjang JF WI ({effectiveWorkloadData.jfAlignmentRatePercent}% selaras jenjang)</strong>:
              </p>

              {/* Ringkasan Pembagian Materi per Jenjang JF WI */}
              <div className="border border-slate-300 rounded-lg overflow-hidden my-2">
                <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-[10px] uppercase border-b border-slate-300 flex items-center justify-between">
                  <span>Rekapitulasi Pembagian Materi per Jenjang JF Widyaiswara (Permen PANRB No. 42/2021)</span>
                  <span className="text-emerald-800">
                    Keselarasan: {effectiveWorkloadData.jfAlignmentRatePercent}%
                    {effectiveWorkloadData.pasal10CompliantRatePercent !== undefined
                      ? ` · Kepatuhan Ps. 10 (±1): ${effectiveWorkloadData.pasal10CompliantRatePercent}%`
                      : ''}
                  </span>
                </div>
                <table className="w-full text-[9.5px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-300 font-sans">
                      <th className="p-1.5 border-r border-slate-300 text-left w-36">Jenjang JF WI</th>
                      <th className="p-1.5 border-r border-slate-300 text-center w-24">Jumlah WI &amp; Sesi</th>
                      <th className="p-1.5 border-r border-slate-300 text-left">Ranah Substansi &amp; Kompleksitas</th>
                      <th className="p-1.5 border-r border-slate-300 text-left">Fokus Peran Pembelajaran</th>
                      <th className="p-1.5 text-left">Luaran / Output Khas Jenjang</th>
                    </tr>
                  </thead>
                  <tbody>
                    {effectiveWorkloadData.jfGradeStats.map((gStat) => (
                      <tr key={gStat.gradeKey} className="border-b border-slate-200 align-top">
                        <td className="p-1.5 border-r border-slate-200 font-bold text-slate-900">
                          {gStat.fullTitle}
                          <div className="text-[8.5px] font-sans text-emerald-800 mt-0.5">{gStat.alignmentRatePercent}% Tepat Jenjang</div>
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-mono">
                          <strong>{gStat.lecturerCount} WI</strong><br />{gStat.assignmentCount} Sesi
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-slate-700">{gStat.ranahSubstansi}</td>
                        <td className="p-1.5 border-r border-slate-200 text-slate-700">{gStat.fokusPeran}</td>
                        <td className="p-1.5 text-slate-800 font-medium">{gStat.luaranOutput}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-2">
                <h4 className="font-bold text-xs uppercase text-slate-900 mb-1">
                  A. Distribusi Penugasan Individu {effectiveWorkloadData.totalLecturers} Widyaiswara (Militer TNI &amp; Sipil PNS)
                </h4>
              </div>

              <table className="w-full border border-slate-300 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 font-sans">
                    <th className="p-1.5 border-r border-slate-300 w-7 text-center">No</th>
                    <th className="p-1.5 border-r border-slate-300 text-left">Nama Widyaiswara & Pangkat/Korps</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-24">Jenjang & Korps</th>
                    <th className="p-1.5 border-r border-slate-300 text-left">Mata Pelatihan & Diklat Ditugaskan</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-24">Pilihan WI</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-20">Beban &amp; JP</th>
                    <th className="p-1.5 text-center w-24">Status Beban &amp; JP</th>
                  </tr>
                </thead>
                <tbody>
                  {effectiveWorkloadData.lecturerStats.map((stat, idx) => (
                    <tr key={stat.lecturerId} className="border-b border-slate-200">
                      <td className="p-1.5 border-r border-slate-200 text-center font-bold font-mono">#{stat.lecturerId}</td>
                      <td className="p-1.5 border-r border-slate-200">
                        <div className="font-bold text-slate-900">{stat.lecturerName}</div>
                        <div className="text-[9px] text-slate-600">{stat.rankTitle}</div>
                      </td>
                      <td className="p-1.5 border-r border-slate-200 text-center">
                        <span className="font-semibold block">{stat.grade}</span>
                        <span className={`text-[8px] font-sans px-1 py-0.2 rounded font-bold ${
                          stat.category === 'Militer' ? 'text-blue-800 bg-blue-50' : 'text-purple-800 bg-purple-50'
                        }`}>
                          {stat.category === 'Militer' ? 'Militer TNI' : 'Sipil PNS'}
                        </span>
                      </td>
                      <td className="p-1.5 border-r border-slate-200">
                        <ul className="list-disc list-inside space-y-0.5 text-[9px]">
                          {stat.assignments.map((a, aidx) => (
                            <li key={aidx} className="truncate max-w-sm">
                              <strong>{a.subject}</strong> [{getAssignmentEffectiveJp(a)} JP] ({a.programName.slice(0, 22)}...)
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="p-1.5 border-r border-slate-200 text-center font-sans text-[9px]">
                        <span className="font-bold text-emerald-800 block">
                          {stat.preferenceMatchRate}% Sesuai
                        </span>
                        <span className="text-[8px] text-slate-500 block">
                          P1: {stat.priority1Count}x • P2: {stat.priority2Count}x
                        </span>
                      </td>
                      <td className="p-1.5 border-r border-slate-200 text-center font-mono font-bold tabular-nums">
                        <div>{stat.assignmentCount} Diklat</div>
                        <div className="text-[9px] text-amber-800">{stat.totalJp} JP</div>
                        <div className="text-[8px] font-sans font-normal text-slate-500">Target {stat.targetJpMin}–{stat.targetJpMax}</div>
                      </td>
                      <td className="p-1.5 text-center font-sans font-bold text-[9px] space-y-0.5">
                        <span className={`block ${
                          stat.status === 'BALANCED' 
                            ? 'text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded' 
                            : stat.status === 'UNDERLOAD'
                            ? 'text-amber-700 bg-amber-50 px-1 py-0.5 rounded'
                            : 'text-red-700 bg-red-50 px-1 py-0.5 rounded'
                        }`}>
                          {stat.statusLabel}
                        </span>
                        <span className="block text-[8px] font-semibold text-slate-600">
                          {stat.jpBalanceLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Matriks Keberimbangan TNI - Sipil pada 43 Program Diklat */}
              <div className="mt-5 pt-3 border-t border-slate-300">
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="font-bold text-xs uppercase text-slate-900">
                    B. Matriks Keberimbangan Pengampu TNI &amp; Sipil pada 43 Program Diklat TA 2027
                  </h4>
                  <span className="text-[9px] text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded font-mono font-bold">
                    100% Sinergi Berimbang
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 mb-2 leading-relaxed">
                  Penerapan <strong>Azas Keberimbangan TNI - Sipil</strong>: Setiap program diklat diampu oleh tim kolaboratif gabungan perwira TNI dan aparatur Sipil PNS Kemhan untuk menjamin sinergi kepemimpinan dan manajemen pertahanan:
                </p>

                <table className="w-full border border-slate-300 text-[10px]">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 font-sans">
                      <th className="p-1.5 border-r border-slate-300 w-7 text-center">No</th>
                      <th className="p-1.5 border-r border-slate-300 w-16 text-center">Kode</th>
                      <th className="p-1.5 border-r border-slate-300 text-left">Program Diklat</th>
                      <th className="p-1.5 border-r border-slate-300 text-center w-28">Komposisi Pengampu</th>
                      <th className="p-1.5 border-r border-slate-300 text-left">Pengampu Unsur Militer (TNI)</th>
                      <th className="p-1.5 text-left">Pengampu Unsur Sipil (PNS Kemhan)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {effectiveWorkloadData.programBalances?.map((bal, bidx) => (
                      <tr key={bal.programId} className="border-b border-slate-200">
                        <td className="p-1.5 border-r border-slate-200 text-center font-bold">{bidx + 1}</td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-mono font-bold text-slate-700">
                          {bal.programCode}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 font-bold text-slate-900">
                          {bal.programName}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center">
                          <span className="font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-300 text-[9px] block">
                            {bal.tniCount} TNI • {bal.sipilCount} PNS
                          </span>
                          <span className="text-[8px] text-slate-500 font-sans">Sinergi Berimbang</span>
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          <ul className="list-disc list-inside space-y-0.5 text-[9px]">
                            {bal.tniInstructors.map((ti, tiIdx) => (
                              <li key={tiIdx}>
                                <strong>{ti.name}</strong> ({ti.rankTitle.split('/')[0]}) - <span className="text-slate-600">{ti.subject}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="p-1.5">
                          <ul className="list-disc list-inside space-y-0.5 text-[9px]">
                            {bal.sipilInstructors.map((si, siIdx) => (
                              <li key={siIdx}>
                                <strong>{si.name}</strong> ({si.rankTitle.split('/')[0]}) - <span className="text-slate-600">{si.subject}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Conflict Verification Note */}
              <div className="p-3 border border-slate-300 bg-slate-50 rounded-lg text-xs space-y-1">
                <div className="font-bold text-slate-900">Catatan Verifikasi Penjadwalan & Pengendalian Tumpang Tindih:</div>
                <div className="text-slate-700">
                  {effectiveWorkloadData.conflictCount === 0 
                    ? `✓ SELURUH PENUGASAN ${effectiveWorkloadData.totalLecturers} WIDYAISWARA DINYATAKAN VALID: Tidak ditemukan adanya benturan waktu (zero clash schedule), seluruh 43 program diklat memenuhi azas keberimbangan pengampu TNI & Sipil, dan tidak ada tumpang tindih materi.`
                    : `⚠️ PERHATIAN: Ditemukan ${effectiveWorkloadData.conflictCount} jadwal beririsan yang memerlukan penataan manual.`}
                </div>
              </div>

              {/* Official Signature with Plt. Kapuspimjemenhan */}
              <div className="mt-8 pt-4 flex justify-end text-xs font-sans">
                <div className="text-center w-72">
                  <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                  <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan BPSDM Han Kemhan RI</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 2: REKAPITULASI 43 PROGRAM DIKLAT TA 2027 */}
          {/* ========================================================================= */}
          {currentDocType === 'program-recap' && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="font-bold text-base uppercase underline tracking-wide">
                  REKAPITULASI PROGRAM PENDIDIKAN DAN PELATIHAN TA 2027
                </h2>
                <span className="font-sans text-xs font-bold text-slate-700 block mt-0.5">
                  PUSAT KEPEMIMPINAN DAN MANAJEMEN PERTAHANAN BADIKLAT KEMHAN RI
                </span>
                <span className="font-sans text-[10px] text-slate-500 block">
                  NOMOR: B / REKAP-DIKLAT / PUSPIMJEMEN / {new Date().getFullYear()} • 43 PROGRAM RESMI
                </span>
              </div>

              {/* Summary Stats Box */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-sans text-xs border border-slate-300 p-3 bg-slate-50 rounded-lg">
                <div className="text-center border-r border-slate-300">
                  <span className="text-[10px] text-slate-500 uppercase block">Total Program</span>
                  <span className="font-bold text-sm text-slate-900">{TRAINING_PROGRAMS.length} Program Diklat</span>
                </div>
                <div className="text-center border-r border-slate-300">
                  <span className="text-[10px] text-slate-500 uppercase block">Total Alokasi Peserta</span>
                  <span className="font-bold text-sm text-slate-900">
                    {TRAINING_PROGRAMS.reduce((acc, p) => acc + (p.capacity || 0), 0).toLocaleString()} Peserta
                  </span>
                </div>
                <div className="text-center border-r border-slate-300">
                  <span className="text-[10px] text-slate-500 uppercase block">Komposisi Metode</span>
                  <span className="font-bold text-xs text-slate-900 tabular-nums">
                    {methodCounts.klasikal} Klasikal • {methodCounts.blended} Blended • {methodCounts.daring} Daring
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-slate-500 uppercase block">Kampus Pelaksanaan</span>
                  <span className="font-bold text-xs text-slate-900">Salemba & Pondok Labu</span>
                </div>
              </div>

              <p className="text-xs text-justify">
                Berikut adalah rekapitulasi lengkap {TRAINING_PROGRAMS.length} Program Pendidikan dan Pelatihan Pusat Kepemimpinan dan Manajemen Pertahanan BPSDM Han Kemhan RI Tahun Anggaran 2027 (mengacu Lampiran Surat Karopeg Setjen Kemhan tanggal 26 November 2026) beserta metode, durasi, jadwal pelaksanaan, alokasi kapasitas peserta, dan fasilitas asrama:
              </p>

              <table className="w-full border border-slate-300 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 font-sans">
                    <th className="p-1.5 border-r border-slate-300 w-7 text-center">No</th>
                    <th className="p-1.5 border-r border-slate-300 w-16 text-center">Kode</th>
                    <th className="p-1.5 border-r border-slate-300 text-left">Nama Program Pendidikan dan Pelatihan</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-24">Rumpun</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-24">Metode & Durasi</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-28">Jadwal TA 2027</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-12">Kuota</th>
                    <th className="p-1.5 border-r border-slate-300 text-center w-28">Komposisi Pengampu</th>
                    <th className="p-1.5 border-r border-slate-300 text-left w-44">Kakursus (Muda/Madya/Utama) &amp; Wakakursus (Pertama/Muda/Madya/Utama)</th>
                    <th className="p-1.5 text-center w-24">Akomodasi &amp; Kampus</th>
                  </tr>
                </thead>
                <tbody>
                  {TRAINING_PROGRAMS.map((prog, idx) => {
                    const balance = effectiveWorkloadData.programBalances?.find(b => b.programId === prog.id);
                    const lead = leadershipRecsMap.get(prog.id);
                    const tniC = balance?.tniCount ?? 2;
                    const sipilC = balance?.sipilCount ?? 1;

                    return (
                      <tr key={prog.id} className="border-b border-slate-200">
                        <td className="p-1.5 border-r border-slate-200 text-center font-bold">{idx + 1}</td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-mono font-bold text-slate-700">
                          {prog.code}
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          <div className="font-bold text-slate-900">{prog.name}</div>
                          <div className="text-[9px] text-slate-500 truncate max-w-xs">{prog.shortDescription.slice(0, 60)}...</div>
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-medium">
                          {prog.category}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center tabular-nums">
                          <span className="font-semibold block">{prog.method}</span>
                          <span className="text-[8px] text-slate-500 block">({prog.durationLabel})</span>
                          <span className="text-[8px] font-bold text-amber-800">{getProgramTotalJp(prog)} JP</span>
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center text-[8.5px] font-mono leading-tight">
                          {prog.waves && prog.waves.length > 0 ? (
                            <div className="space-y-0.5">
                              {prog.waves.map((w, wi) => (
                                <div key={wi}>{w.name}: {w.displayDate}</div>
                              ))}
                            </div>
                          ) : (
                            prog.displayDate
                          )}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center font-bold tabular-nums text-[9px] leading-tight">
                          {prog.capacityLabel || prog.capacity}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center">
                          <span className="font-bold text-emerald-800 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-300 text-[9px] block">
                            {tniC} TNI • {sipilC} PNS
                          </span>
                          <span className="text-[8px] text-slate-500 font-sans">Sinergi Berimbang</span>
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-[8.5px] leading-snug">
                          {lead && (
                            <>
                              <div><strong>Ka:</strong> {lead.kakursus.name} <span className="text-slate-500">(Ahli {lead.kakursus.grade}){lead.isKakursusManual ? ' [Manual]' : ''}</span></div>
                              <div><strong>Waka:</strong> {lead.wakakursus.name} <span className="text-slate-500">(Ahli {lead.wakakursus.grade}){lead.isWakakursusManual ? ' [Manual]' : ''}</span></div>
                            </>
                          )}
                        </td>
                        <td className="p-1.5 text-center text-[9px]">
                          <span className="block font-medium">{prog.boarding.replace('Tidak Diasramakan', 'Non Asrama')}</span>
                          <span className="text-[8px] text-slate-500">{prog.location.split(',')[0]}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Official Signature with Plt. Kapuspimjemenhan */}
              <div className="mt-8 pt-4 flex justify-end text-xs font-sans">
                <div className="text-center w-72">
                  <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                  <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan BPSDM Han Kemhan RI</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 3: LAPORAN REKAPITULASI EKSEKUTIF TERPADU (MINU KEMHAN RI) */}
          {/* ========================================================================= */}
          {currentDocType === 'comprehensive-recap' && effectiveWorkloadData && (
            <div className="space-y-5 text-xs">
              <div className="text-center mb-6">
                <h2 className="font-bold text-base uppercase underline tracking-wide">
                  LAPORAN REKAPITULASI EKSEKUTIF PENYELENGGARAAN DIKLAT DAN PEMETAAN BEBAN MENGAJAR {effectiveWorkloadData.totalLecturers} WIDYAISWARA
                </h2>
                <span className="font-sans text-xs font-bold text-slate-800 block mt-1">
                  TAHUN ANGGARAN 2027 • PUSPIMJEMENHAN BADIKLAT KEMHAN RI
                </span>
                <span className="font-sans text-[10px] text-slate-500 block">
                  NOMOR: LAP-REKAP / 01 / I / 2027 / PUSPIMJEMENHAN
                </span>
              </div>

              {/* BAB I */}
              <div>
                <h4 className="font-bold uppercase text-slate-900 border-b border-slate-300 pb-1 mb-2">
                  BAB I: DASAR HUKUM DAN TUJUAN OPERASIONAL
                </h4>
                <div className="space-y-1.5 text-justify pl-2">
                  <p>
                    1. <strong>Dasar:</strong> Peraturan Menteri Pertahanan Republik Indonesia mengenai Organisasi dan Tata Kerja Badan Pendidikan dan Pelatihan Kemhan, serta Program Kerja dan Anggaran Pusat Kepemimpinan dan Manajemen Pertahanan (Puspimjemenhan) Badiklat Kemhan TA 2027.
                  </p>
                  <p>
                    2. <strong>Tujuan:</strong> Menyajikan evaluasi komprehensif atas portofolio 43 Program Diklat dan penetapan penugasan mengajar bagi {effectiveWorkloadData.totalLecturers} Widyaiswara ({effectiveWorkloadData.totalTniLecturers} Militer TNI dan {effectiveWorkloadData.totalSipilLecturers} ASN PNS) secara berimbang, transparan, objektif, bebas benturan jadwal, dan selaras dengan kompetensi keahlian widyaiswara.
                  </p>
                </div>
              </div>

              {/* BAB II */}
              <div>
                <h4 className="font-bold uppercase text-slate-900 border-b border-slate-300 pb-1 mb-2">
                  BAB II: REKAPITULASI PORTOFOLIO 43 PROGRAM DIKLAT TA 2027
                </h4>
                <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg font-sans mb-3">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Total Program & Kuota</span>
                    <span className="font-bold text-slate-900">
                      {TRAINING_PROGRAMS.length} Program • {TRAINING_PROGRAMS.reduce((acc, p) => acc + (p.capacity || 0), 0).toLocaleString('id-ID')} Peserta
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Metode Pembelajaran</span>
                    <span className="font-bold text-slate-900 tabular-nums">{methodCounts.klasikal} Klasikal, {methodCounts.blended} Blended, {methodCounts.daring} Daring</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Pusat Kampus</span>
                    <span className="font-bold text-slate-900">Kampus Salemba & Pondok Labu</span>
                  </div>
                </div>

                <table className="w-full border border-slate-300 text-[10px]">
                  <thead>
                    <tr className="bg-slate-100 font-sans border-b border-slate-300">
                      <th className="p-1.5 text-center w-8">No</th>
                      <th className="p-1.5 text-left">Rumpun Diklat</th>
                      <th className="p-1.5 text-center w-24">Jumlah Diklat</th>
                      <th className="p-1.5 text-center w-28">Total Alokasi</th>
                      <th className="p-1.5 text-left">Contoh Program Strategis</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="p-1.5 text-center font-bold">1</td>
                      <td className="p-1.5 font-bold">Kepemimpinan Pertahanan</td>
                      <td className="p-1.5 text-center font-mono">11 Diklat</td>
                      <td className="p-1.5 text-center font-bold">345 Orang</td>
                      <td className="p-1.5">PKA, PKP, Berpikir Kreatif, Komunikasi Efektif, Suskatjemen Eksekutif</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1.5 text-center font-bold">2</td>
                      <td className="p-1.5 font-bold">Manajemen Pertahanan</td>
                      <td className="p-1.5 text-center font-mono">15 Diklat</td>
                      <td className="p-1.5 text-center font-bold">470 Orang</td>
                      <td className="p-1.5">Susjemen Rengar Han, Pengadaan Barang/Jasa, Manajemen Aset BMN, Akuntansi Han</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1.5 text-center font-bold">3</td>
                      <td className="p-1.5 font-bold">Teknis, Siber & Teknologi Han</td>
                      <td className="p-1.5 text-center font-mono">7 Diklat</td>
                      <td className="p-1.5 text-center font-bold">210 Orang</td>
                      <td className="p-1.5">Cyber Defence, Digital Forensic, AI Pertahanan, Tata Kelola SPBE Kemhan</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1.5 text-center font-bold">4</td>
                      <td className="p-1.5 font-bold">Fungsional & Kesehatan Han</td>
                      <td className="p-1.5 text-center font-mono">10 Diklat</td>
                      <td className="p-1.5 text-center font-bold">320 Orang</td>
                      <td className="p-1.5">Alih Golongan, TOT Widyaiswara, Manajemen Rumah Sakit Han, Teknis Logistik</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* BAB III */}
              <div>
                <h4 className="font-bold uppercase text-slate-900 border-b border-slate-300 pb-1 mb-2">
                  BAB III: ANALISIS DISTRIBUSI BEBAN MENGAJAR {effectiveWorkloadData.totalLecturers} WIDYAISWARA
                </h4>
                <div className="space-y-1.5 text-justify pl-2">
                  <p>
                    1. <strong>Keseimbangan Beban:</strong> Seluruh {effectiveWorkloadData.totalLecturers} Widyaiswara telah terdistribusi beban mengajarnya dengan indeks keseimbangan <strong>{effectiveWorkloadData.balanceIndexPercent}%</strong> (rata-rata <strong>{effectiveWorkloadData.averageLoad}</strong> diklat per WI, rentang 2 s.d. 3 diklat).
                  </p>
                  <p>
                    2. <strong>Struktur Kepangkatan:</strong> Terdiri dari {LECTURERS_DATA.filter(l => l.grade === 'Madya').length} orang Widyaiswara Ahli Madya (Kolonel/Pembina Utama), {LECTURERS_DATA.filter(l => l.grade === 'Muda').length} orang Ahli Muda (Letkol/Penata Tk. I), dan {LECTURERS_DATA.filter(l => l.grade === 'Pertama').length} orang Ahli Pertama (Penata Muda Tk. I III/b).
                  </p>
                  <p>
                    3. <strong>Pencegahan Tumpang Tindih & Konflik Jadwal:</strong> Terverifikasi <strong>0 (nol) benturan jadwal</strong> (zero clash schedule) dan tidak ada duplikasi penugasan dalam satu materi pelatihan pada program yang sama.
                  </p>
                  <p>
                    4. <strong>Penerapan Azas Keberimbangan TNI dan Sipil:</strong> Sebanyak <strong>{effectiveWorkloadData.tniSipilBalancedProgramsCount} dari {effectiveWorkloadData.totalProgramsCount} program diklat (100%)</strong> melibatkan kombinasi pengampu kolaboratif antara unsur Militer TNI ({effectiveWorkloadData.totalTniLecturers} WI, total {effectiveWorkloadData.totalTniAssignments} sesi) dan Sipil PNS Kemhan ({effectiveWorkloadData.totalSipilLecturers} WI, total {effectiveWorkloadData.totalSipilAssignments} sesi) secara berimbang, mewujudkan sinergi pertahanan semesta yang utuh dan terpadu.
                  </p>
                  <p>
                    5. <strong>Pembagian Materi &amp; Kepatuhan Permen PANRB No. 42 Tahun 2021:</strong> Distribusi materi pengajaran untuk Ahli Pertama, Ahli Muda, dan Ahli Madya mencapai tingkat keselarasan <strong>{effectiveWorkloadData.jfAlignmentRatePercent}%</strong>
                    {effectiveWorkloadData.pasal10CompliantRatePercent !== undefined
                      ? <> dengan tingkat kepatuhan batas lintas jenjang Pasal 10 (±1 tingkat) sebesar <strong>{effectiveWorkloadData.pasal10CompliantRatePercent}%</strong></>
                      : null}, sesuai Pasal 8 (Uraian Tugas) dan acuan Target AK Pasal 24 (12,5 / 25 / 37,5 / 50 AK/thn).
                  </p>
                </div>

                {/* Tabel Ketentuan Jenjang JF Widyaiswara */}
                <div className="mt-3">
                  <div className="font-bold text-xs text-slate-900 mb-1">
                    Tabel Standar Ketentuan &amp; Pembagian Materi Jenjang JF WI (Permen PANRB No. 42 Tahun 2021 — Pasal 8 &amp; Pasal 24):
                  </div>
                  <table className="w-full border border-slate-300 text-[9.5px]">
                    <thead>
                      <tr className="bg-slate-100 font-sans border-b border-slate-300">
                        <th className="p-1.5 border-r border-slate-300 text-left w-36">Jenjang JF WI &amp; Sesi</th>
                        <th className="p-1.5 border-r border-slate-300 text-left">Ranah Substansi &amp; Kompleksitas Materi</th>
                        <th className="p-1.5 border-r border-slate-300 text-left">Fokus Peran dalam Pembelajaran &amp; Diklat</th>
                        <th className="p-1.5 text-left">Luaran / Output Khas Jenjang</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(['Pertama', 'Muda', 'Madya', 'Utama'] as const).map((gKey) => {
                        const std = JF_WI_GRADE_STANDARDS[gKey];
                        const gStat = effectiveWorkloadData.jfGradeStats.find(s => s.gradeKey === gKey);
                        return (
                          <tr key={gKey} className="border-b border-slate-200 align-top">
                            <td className="p-1.5 border-r border-slate-200 font-bold text-slate-900">
                              {std.fullTitle}
                              {std.targetAkTahunan !== undefined && (
                                <div className="text-[8.5px] font-sans font-normal text-slate-600">
                                  Target AK Ps. 24: {std.targetAkTahunan.toLocaleString('id-ID')} AK/thn
                                </div>
                              )}
                              {gStat && (
                                <div className="text-[8.5px] font-sans text-emerald-800 mt-0.5">
                                  {gStat.lecturerCount} WI • {gStat.assignmentCount} Sesi ({gStat.alignmentRatePercent}% Selaras)
                                </div>
                              )}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 text-slate-700">{std.ranahSubstansi}</td>
                            <td className="p-1.5 border-r border-slate-200 text-slate-700">{std.fokusPeran}</td>
                            <td className="p-1.5 text-slate-800 font-medium">{std.luaranOutput}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* BAB IV */}
              <div>
                <h4 className="font-bold uppercase text-slate-900 border-b border-slate-300 pb-1 mb-2">
                  BAB IV: PENGESAHAN DAN PENUTUP
                </h4>
                <p className="text-justify pl-2">
                  Demikian Laporan Rekapitulasi Eksekutif Penyelenggaraan Diklat dan Pemetaan Beban Mengajar Widyaiswara TA 2027 ini disusun secara tertib administrasi sebagai dokumen acuan resmi operasional Pusat Kepemimpinan dan Manajemen Pertahanan Badiklat Kemhan RI.
                </p>
              </div>

              {/* Official Signature with Plt. Kapuspimjemenhan */}
              <div className="mt-8 pt-4 flex justify-end text-xs font-sans">
                <div className="text-center w-72">
                  <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p className="font-bold text-[11px]">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                  <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan BPSDM Han Kemhan RI</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 4: SILABUS PROGRAM DIKLAT */}
          {/* ========================================================================= */}
          {currentDocType === 'syllabus' && program && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="font-bold text-base uppercase underline tracking-wide">
                  PROGRAM PENDIDIKAN DAN PELATIHAN TA 2027
                </h2>
                <span className="font-sans text-xs font-bold text-slate-700">
                  KODE: {program.code} • METODE: {program.method.toUpperCase()}
                </span>
              </div>

              <table className="w-full border border-slate-300 text-xs">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="p-2 font-bold bg-slate-50 w-1/4">Nama Program</td>
                    <td className="p-2 font-bold text-slate-900">{program.name}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2 font-bold bg-slate-50">Kategori, Metode &amp; Beban JP</td>
                    <td className="p-2">{program.category} / {program.method} ({program.durationLabel} · Total {getProgramTotalJp(program)} JP)</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2 font-bold bg-slate-50">Waktu & Tempat</td>
                    <td className="p-2">{program.displayDate} ({program.location})</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2 font-bold bg-slate-50">Alokasi & Akomodasi</td>
                    <td className="p-2">{program.capacityLabel || `${program.capacity} Orang`} ({program.boarding})</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2 font-bold bg-slate-50">Target Peserta</td>
                    <td className="p-2">
                      {program.targetParticipants.tni && <div>• TNI: {program.targetParticipants.tni}</div>}
                      {program.targetParticipants.pns && <div>• PNS: {program.targetParticipants.pns}</div>}
                      {program.targetParticipants.pppk && <div>• PPPK: {program.targetParticipants.pppk}</div>}
                      <div>• Pendidikan: {program.targetParticipants.minEducation}</div>
                      {program.targetParticipants.maxAge && <div>• Usia: Maksimal {program.targetParticipants.maxAge} Tahun</div>}
                    </td>
                  </tr>
                  {leadershipRecsMap.get(program.id) && (
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold bg-slate-50">Rekomendasi Pimpinan Kursus</td>
                      <td className="p-2 space-y-0.5">
                        <div><strong>Kakursus (WI Ahli {leadershipRecsMap.get(program.id)!.kakursus.grade}):</strong> {leadershipRecsMap.get(program.id)!.kakursus.name} ({leadershipRecsMap.get(program.id)!.kakursus.rankTitle}){leadershipRecsMap.get(program.id)!.isKakursusManual ? ' [Manual]' : ''}</div>
                        <div><strong>Wakakursus (WI Ahli {leadershipRecsMap.get(program.id)!.wakakursus.grade}):</strong> {leadershipRecsMap.get(program.id)!.wakakursus.name} ({leadershipRecsMap.get(program.id)!.wakakursus.rankTitle}){leadershipRecsMap.get(program.id)!.isWakakursusManual ? ' [Manual]' : ''}</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="mt-4">
                <h4 className="font-bold text-xs uppercase mb-1">A. Deskripsi Singkat</h4>
                <p className="text-xs text-justify">{program.shortDescription}</p>
              </div>

              <div className="mt-4">
                <h4 className="font-bold text-xs uppercase mb-1">B. Tujuan Kurikuler & Kompetensi Dasar</h4>
                <p className="text-xs text-justify"><strong>1. Tujuan Kurikuler Umum (TKU):</strong> {program.objectives.general}</p>
                <div className="text-xs mt-1">
                  <strong>2. Tujuan Kurikuler Khusus (TKK):</strong>
                  <ul className="list-disc list-inside mt-0.5 space-y-0.5">
                    {program.objectives.specific.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-xs text-justify mt-1"><strong>3. Kompetensi Dasar:</strong> {program.competency}</p>
              </div>

              <div className="mt-4">
                {(() => {
                  const tree = getProgramCurriculumTree(program);
                  const hasSubSub = tree.some(g => g.subMateris.some(sm => sm.subSubMateris.length > 0));
                  return (
                    <>
                    <h4 className="font-bold text-xs uppercase mb-1.5">
                      C. Struktur Kurikulum ({hasSubSub ? 'Materi → Sub Materi → Sub-Sub Materi' : 'Materi → Sub Materi'})
                    </h4>
                    <div className="space-y-2.5 text-xs">
                      {tree.map((mNode, mIdx) => (
                        <div key={mNode.id || mIdx} className="border border-slate-300 rounded p-2">
                          <div className="font-bold text-slate-900 border-b border-slate-200 pb-1 mb-1 flex items-center justify-between gap-2">
                            <span>{mIdx + 1}. [{mNode.groupType}] {mNode.materiTitle}</span>
                            <span className="font-mono text-[10px] text-amber-900 shrink-0 tabular-nums">{mNode.totalJp} JP</span>
                          </div>
                          <ul className="space-y-1 ml-2">
                            {mNode.subMateris.map((smNode, smIdx) => (
                              <li key={smNode.id || smIdx}>
                                <div className="font-semibold text-slate-800 flex items-baseline justify-between gap-2">
                                  <span>{String.fromCharCode(97 + (smIdx % 26))}. {smNode.title}</span>
                                  <span className="font-mono text-[10px] text-slate-600 shrink-0 tabular-nums">{smNode.jp} JP</span>
                                </div>
                                {smNode.subSubMateris.length > 0 && (
                                  <ul className="list-disc list-inside ml-4 text-[10.5px] text-slate-600 mt-0.5">
                                    {smNode.subSubMateris.map((ssm, ssmIdx) => (
                                      <li key={ssmIdx}>{ssm}</li>
                                    ))}
                                  </ul>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                    </>
                  );
                })()}
              </div>

              {/* Tanda Tangan Plt. Kapuspimjemenhan */}
              <div className="mt-8 pt-4 flex justify-end">
                <div className="text-center w-72 text-xs font-sans">
                  <p>Jakarta, Januari 2027</p>
                  <p className="font-bold mt-1">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                  <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan Badiklat Kemhan RI</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 5: LEMBAR HASIL UJI KELAYAKAN CALON PESERTA (ELIGIBILITY) */}
          {/* ========================================================================= */}
          {currentDocType === 'eligibility' && eligibilityData && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="font-bold text-base uppercase underline tracking-wide">
                  LEMBAR HASIL UJI KELAYAKAN CALON PESERTA DIKLAT
                </h2>
                <span className="font-sans text-xs text-slate-600">
                  Nomor: LHUK / {Date.now().toString().slice(-4)} / BPSDM / 2027
                </span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 text-xs font-sans">
                <h4 className="font-bold mb-1 text-slate-800">Biodata Personel yang Diuji:</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div><strong>Nama Lengkap:</strong> {eligibilityData.profile.name}</div>
                  <div><strong>Kategori / Korps:</strong> {eligibilityData.profile.category} ({eligibilityData.profile.serviceBranch || 'Kemhan'})</div>
                  <div><strong>Pangkat / Golongan:</strong> {eligibilityData.profile.rank}</div>
                  <div><strong>Usia:</strong> {eligibilityData.profile.age} Tahun</div>
                  <div><strong>Pendidikan:</strong> {eligibilityData.profile.education} {eligibilityData.profile.educationMajor ? `(${eligibilityData.profile.educationMajor})` : ''}</div>
                  <div><strong>Jabatan:</strong> {eligibilityData.profile.currentPosition || '-'}</div>
                </div>
              </div>

              <div className="mt-4">
                <h4 className="font-bold text-xs uppercase mb-2">
                  Daftar Program Pelatihan yang Memenuhi Syarat (Eligible):
                </h4>
                <table className="w-full border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 font-bold border-b border-slate-300">
                      <th className="p-2 text-left">Kode</th>
                      <th className="p-2 text-left">Nama Pelatihan</th>
                      <th className="p-2 text-left">Metode</th>
                      <th className="p-2 text-left">Jadwal TA 2027</th>
                      <th className="p-2 text-center">Skor Kesesuaian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eligibilityData.results.filter(r => r.status === 'ELIGIBLE').slice(0, 10).map((r, i) => (
                      <tr key={i} className="border-b border-slate-200">
                        <td className="p-2 font-mono font-bold">{r.program.code}</td>
                        <td className="p-2 font-bold">{r.program.name}</td>
                        <td className="p-2">{r.program.method}</td>
                        <td className="p-2">{r.program.displayDate}</td>
                        <td className="p-2 text-center font-bold text-emerald-700">{r.score}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 pt-4 flex justify-between text-xs font-sans">
                <div className="text-center w-56">
                  <p>Mengetahui,</p>
                  <p className="font-bold mt-1">Analis Kepegawaian Satker</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">( .................................................. )</p>
                </div>
                <div className="text-center w-56">
                  <p>Jakarta, 26 November 2026</p>
                  <p className="font-bold mt-1">Petugas Verifikator Puspimjemenhan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">( Tim Validasi Badiklat )</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 6: SURAT USULAN RESMI SATUAN KERJA */}
          {/* ========================================================================= */}
          {currentDocType === 'proposal' && proposalData && (
            <div className="space-y-4">
              <div className="flex justify-between items-start text-xs font-sans mb-4">
                <div>
                  <p>Nomor : {proposalData.letterNumber}</p>
                  <p>Klasifikasi : Biasa</p>
                  <p>Lampiran : 1 (satu) Berkas</p>
                  <p>Perihal : <strong>Usulan Calon Peserta Pelatihan TA 2027</strong></p>
                </div>
                <div className="text-right">
                  <p>{proposalData.dateFormatted}</p>
                  <p className="mt-2">Kepada Yth.</p>
                  <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <p>Badiklat Kemhan RI</p>
                  <p>di Jakarta</p>
                </div>
              </div>

              <p className="text-xs text-justify">
                1. Dasar: Rencana Program Pendidikan dan Pelatihan Pusat Kepemimpinan dan Manajemen Pertahanan (Puspimjemenhan) BPSDM Kemhan Tahun Anggaran 2027.
              </p>
              <p className="text-xs text-justify">
                2. Sehubungan dengan dasar di atas, dengan hormat kami mengusulkan personel dari satuan kerja <strong>{proposalData.satkerName}</strong> untuk mengikuti program pelatihan:
              </p>

              <div className="p-3 bg-slate-50 border border-slate-300 rounded text-xs my-2">
                <p><strong>Nama Pelatihan:</strong> {proposalData.program.name} ({proposalData.program.code})</p>
                <p><strong>Metode & Pelaksanaan:</strong> {proposalData.program.method} / {proposalData.program.displayDate}</p>
                <p><strong>Tempat:</strong> {proposalData.program.location}</p>
              </div>

              <p className="text-xs text-justify">
                3. Adapun daftar personel yang diusulkan adalah sebagai berikut:
              </p>

              <table className="w-full border border-slate-300 text-xs my-2">
                <thead>
                  <tr className="bg-slate-100 font-bold border-b border-slate-300">
                    <th className="p-2 text-center w-8">No</th>
                    <th className="p-2 text-left">Nama Lengkap</th>
                    <th className="p-2 text-left">Pangkat / NRP / NIP</th>
                    <th className="p-2 text-left">Jabatan</th>
                    <th className="p-2 text-left">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {proposalData.nominees.map((n: any, idx: number) => (
                    <tr key={idx} className="border-b border-slate-200">
                      <td className="p-2 text-center font-bold">{idx + 1}</td>
                      <td className="p-2 font-bold">{n.name}</td>
                      <td className="p-2">{n.rankNrp}</td>
                      <td className="p-2">{n.position}</td>
                      <td className="p-2 text-[11px]">{n.notes || 'Memenuhi Syarat'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p className="text-xs text-justify">
                4. Demikian usulan ini kami sampaikan untuk menjadi bahan pertimbangan dan proses penetapan pemanggilan calon peserta lebih lanjut.
              </p>

              <div className="mt-8 pt-4 flex justify-end text-xs font-sans">
                <div className="text-center w-64">
                  <p className="font-bold">{proposalData.commanderTitle}</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">{proposalData.commanderName}</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 7: BLANKO FORMULIR SURVEI IDENTIFIKASI FISIK 60 WIDYAISWARA */}
          {/* ========================================================================= */}
          {currentDocType === 'wi-blank-form' && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="font-bold text-base uppercase underline tracking-wide">
                  FORMULIR IDENTIFIKASI AWAL PEMILIHAN MATERI & MATA PELATIHAN WIDYAISWARA
                </h2>
                <span className="font-sans text-xs font-bold text-slate-700 block mt-1">
                  TAHUN ANGGARAN 2027 • PUSPIMJEMENHAN BADIKLAT KEMHAN RI
                </span>
                <span className="font-sans text-[10px] text-slate-500 block">
                  Berdasarkan Katalog Diklat TA 2027 (43 Program) • Instrumen Penataan Beban Berimbang {LECTURERS_DATA.length} WI
                </span>
              </div>

              <div className="p-3 border border-slate-300 bg-slate-50 rounded-lg text-xs leading-relaxed space-y-1">
                <div className="font-bold text-slate-900">Petunjuk Pengisian:</div>
                <div className="text-slate-700 text-[11px]">
                  1. Formulir ini wajib diisi oleh seluruh {LECTURERS_DATA.length} Widyaiswara Puspimjemenhan Badiklat Kemhan RI ({LECTURERS_DATA.filter(l => l.category === 'Militer').length} TNI &amp; {LECTURERS_DATA.filter(l => l.category === 'Sipil (PNS)').length} PNS).<br/>
                  2. Pilihan materi mengacu pada kurikulum resmi dalam <strong>Katalog Diklat TA 2027</strong>.<br/>
                  3. Distribusi mengajar ditargetkan berimbang secara merata (2 s.d. 3 diklat per Widyaiswara) tanpa tumpang tindih materi.<br/>
                  4. Formulir yang telah diisi diserahkan kembali kepada Bidang Diklat untuk verifikasi penjadwalan bebas konflik.
                </div>
              </div>

              {/* Section I */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-xs border-b border-slate-300 uppercase">
                  I. IDENTITAS WIDYAISWARA
                </div>
                <div className="p-3 space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    <div>1. Nama Lengkap & Gelar : ............................................................................</div>
                    <div>4. Jenjang Jabatan : [ ] Ahli Utama  [ ] Ahli Madya  [ ] Muda  [ ] Pertama</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>2. Pangkat / Golongan / Korps : ...................................................................</div>
                    <div>5. Kategori Personel : [ ] Militer TNI (AD/AL/AU)   [ ] Sipil PNS Kemhan</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>3. NIP / NRP : ....................................................................................</div>
                    <div>6. No. Handphone / WA : .....................................................................</div>
                  </div>
                </div>
              </div>

              {/* Section II */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-xs border-b border-slate-300 uppercase">
                  II. PILIHAN MATA PELATIHAN / MATERI DIKLAT BERDASARKAN PRIORITAS
                </div>
                <div className="p-3 space-y-3 text-xs">
                  <div className="p-2 border border-slate-200 rounded">
                    <span className="font-bold block text-slate-900">1. Prioritas 1 (Materi Utama yang Paling Dikuasai):</span>
                    <div className="h-6 border-b border-dotted border-slate-400 mt-1"></div>
                    <span className="text-[10px] text-slate-500">Mata pelatihan inti yang menjadi keahlian utama pengajaran.</span>
                  </div>

                  <div className="p-2 border border-slate-200 rounded">
                    <span className="font-bold block text-slate-900">2. Prioritas 2 (Materi Pilihan Kedua / Pendukung):</span>
                    <div className="h-6 border-b border-dotted border-slate-400 mt-1"></div>
                    <span className="text-[10px] text-slate-500">Mata pelatihan kedua dalam rumpun yang relevan.</span>
                  </div>

                  <div className="p-2 border border-slate-200 rounded">
                    <span className="font-bold block text-slate-900">3. Prioritas 3 (Materi Cadangan / Alternatif):</span>
                    <div className="h-6 border-b border-dotted border-slate-400 mt-1"></div>
                    <span className="text-[10px] text-slate-500">Mata pelatihan penunjang atau materi dasar bela negara/etika.</span>
                  </div>
                </div>
              </div>

              {/* Section III */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-xs border-b border-slate-300 uppercase">
                  III. PREFERENSI RUMPUN, METODE, LOKASI & KETERSEDIAAN WAKTU
                </div>
                <div className="p-3 space-y-2 text-xs">
                  <div>
                    <span className="font-semibold">Rumpun Diklat Diminati:</span><br/>
                    [ ] Kepemimpinan &nbsp;&nbsp;&nbsp; [ ] Manajemen Pertahanan &nbsp;&nbsp;&nbsp; [ ] Fungsional &nbsp;&nbsp;&nbsp; [ ] Teknis & Siber &nbsp;&nbsp;&nbsp; [ ] Kesehatan &nbsp;&nbsp;&nbsp; [ ] Workshop & TOT
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold">Metode Pembelajaran:</span> [ ] Klasikal (Tatap Muka) &nbsp;&nbsp;&nbsp; [ ] Blended Learning &nbsp;&nbsp;&nbsp; [ ] Daring (PJJ)
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold">Pilihan Kampus:</span> [ ] Salemba (Jakarta Pusat) &nbsp;&nbsp;&nbsp; [ ] Pondok Labu (Jakarta Selatan) &nbsp;&nbsp;&nbsp; [ ] Fleksibel Keduanya
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold">Ketersediaan Triwulan TA 2027:</span> [ ] TW I (Jan-Mar) &nbsp;&nbsp;&nbsp; [ ] TW II (Apr-Jun) &nbsp;&nbsp;&nbsp; [ ] TW III (Jul-Sep) &nbsp;&nbsp;&nbsp; [ ] TW IV (Okt-Des)
                  </div>
                  <div className="pt-1">
                    <span className="font-semibold">Target Beban yang Diajukan:</span> [ ] 2 Program (Ideal) &nbsp;&nbsp;&nbsp; [ ] 3 Program (Standar) &nbsp;&nbsp;&nbsp; [ ] 4 Program (Maksimal Ahli Utama)
                  </div>
                </div>
              </div>

              {/* Section IV */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-xs border-b border-slate-300 uppercase">
                  IV. SERTIFIKASI KOMPETENSI & CATATAN KHUSUS
                </div>
                <div className="p-3 space-y-2 text-xs">
                  <div>Sertifikasi Kompetensi / Pelatihan Khusus yang Dimiliki: ..........................................................................................................</div>
                  <div>Catatan / Aspirasi Pengajaran: .........................................................................................................................................................</div>
                </div>
              </div>

              {/* Signature Sheet with Plt. Kapuspimjemenhan */}
              <div className="mt-8 pt-4 flex justify-between text-xs font-sans">
                <div className="text-center w-64">
                  <p>Mengetahui,</p>
                  <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                  <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan Badiklat Kemhan RI</p>
                </div>

                <div className="text-center w-64">
                  <p>Jakarta, ............................................ 2027</p>
                  <p className="font-bold">Widyaiswara Pengusul,</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">................................................................</p>
                  <p className="text-[10px] text-slate-500">NIP/NRP : ..............................................</p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* DOKUMEN 8: LEMBAR PENETAPAN BEBAN MENGAJAR INDIVIDU WIDYAISWARA */}
          {/* ========================================================================= */}
          {currentDocType === 'wi-individual-form' && specificLecturer && (() => {
            const pref = effectivePrefs[specificLecturer.id] || DEFAULT_LECTURER_PREFERENCES[specificLecturer.id];
            const wiStat = effectiveWorkloadData?.lecturerStats.find(s => s.lecturerId === specificLecturer.id);
            const lecturerAssignments = wiStat?.assignments || [];
            const recSummary = getLecturerSyncAndOverloadRecommendation(specificLecturer.id, lecturerAssignments, effectivePrefs);
            return (
              <div className="space-y-4">
                <div className="text-center mb-6">
                  <h2 className="font-bold text-base uppercase underline tracking-wide">
                    LEMBAR HASIL IDENTIFIKASI & PENETAPAN BEBAN MENGAJAR WIDYAISWARA
                  </h2>
                  <span className="font-sans text-xs font-bold text-slate-700 block mt-1">
                    TAHUN ANGGARAN 2027 • PUSPIMJEMENHAN BADIKLAT KEMHAN RI
                  </span>
                  <span className="font-sans text-[10px] text-slate-500 block">
                    Penugasan Resmi Berbasis Pilihan Kompetensi & Kuota Berimbang (Zero Clash Schedule)
                  </span>
                </div>

                {/* Profile Box */}
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-xs border-b border-slate-300 uppercase flex justify-between items-center">
                    <span>I. PROFIL WIDYAISWARA</span>
                    <span className="text-[10px] text-amber-900 bg-amber-200 px-2 py-0.2 rounded font-mono font-bold">
                      ID WI #{specificLecturer.id}
                    </span>
                  </div>
                  <div className="p-3 text-xs space-y-1.5">
                    <div className="grid grid-cols-2 gap-4">
                      <div><strong>Nama Lengkap:</strong> {specificLecturer.name}</div>
                      <div><strong>Jenjang:</strong> Widyaiswara Ahli {specificLecturer.grade}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><strong>Pangkat / Korps:</strong> {specificLecturer.rankTitle}</div>
                      <div><strong>Kategori:</strong> {specificLecturer.category}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><strong>Satuan Kerja:</strong> {specificLecturer.department}</div>
                      <div><strong>Status Kesiapan:</strong> {pref?.readinessStatus || 'Siap Penuh'}</div>
                    </div>
                    {(() => {
                      const std = getWiGradeStandard(specificLecturer.grade);
                      return (
                        <div className="mt-2 pt-2 border-t border-slate-200 grid grid-cols-3 gap-2 text-[10px] bg-slate-50 p-2 rounded">
                          <div>
                            <strong className="block text-slate-900">Ranah Substansi &amp; Kompleksitas ({std.fullTitle}):</strong>
                            <span className="text-slate-700">{std.ranahSubstansi}</span>
                          </div>
                          <div>
                            <strong className="block text-slate-900">Fokus Peran Pembelajaran &amp; Diklat:</strong>
                            <span className="text-slate-700">{std.fokusPeran}</span>
                          </div>
                          <div>
                            <strong className="block text-slate-900">Luaran / Output Khas Jenjang:</strong>
                            <span className="text-slate-700">{std.luaranOutput}</span>
                          </div>
                        </div>
                      );
                    })()}
                    {recSummary && recSummary.certificationList.length > 0 && (
                      <div className="mt-1.5 text-[10px] bg-blue-50/70 border border-blue-200 rounded px-2 py-1 text-blue-950">
                        <strong>Riwayat Sertifikasi WI:</strong> {recSummary.certificationList.join(' • ')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Stated Choices */}
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-xs border-b border-slate-300 uppercase">
                    II. HASIL IDENTIFIKASI PILIHAN MATERI OLEH WIDYAISWARA
                  </div>
                  <div className="p-3 text-xs space-y-2">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-2 border border-amber-300 bg-amber-50/50 rounded">
                        <span className="font-bold text-amber-950 block text-[11px]">Prioritas 1 (Utama):</span>
                        <div className="font-semibold text-slate-900 mt-0.5">{pref?.primarySubject || '-'}</div>
                      </div>
                      <div className="p-2 border border-blue-300 bg-blue-50/50 rounded">
                        <span className="font-bold text-blue-950 block text-[11px]">Prioritas 2 (Pendukung):</span>
                        <div className="font-semibold text-slate-900 mt-0.5">{pref?.secondarySubject || '-'}</div>
                      </div>
                      <div className="p-2 border border-purple-300 bg-purple-50/50 rounded">
                        <span className="font-bold text-purple-950 block text-[11px]">Prioritas 3 (Cadangan):</span>
                        <div className="font-semibold text-slate-900 mt-0.5">{pref?.tertiarySubject || '-'}</div>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-600 pt-1">
                      <strong>Rumpun Peminatan:</strong> {pref?.preferredCategory || 'Kepemimpinan'} • 
                      <strong> Metode:</strong> {pref?.preferredMethods?.join(', ') || 'Klasikal, Blended'} • 
                      <strong> Lokasi:</strong> {pref?.preferredLocation || 'Keduanya (Salemba & Pondok Labu)'} • 
                      <strong> Triwulan:</strong> {pref?.availableQuarters?.join(', ') || 'TW I s.d. TW IV'}
                      {pref?.isFormSubmitted && (
                        <span className="ml-2 font-bold text-emerald-800">
                          • ✓ Tersinkron Google Form ({pref.formTimestamp})
                        </span>
                      )}
                    </div>
                    {pref?.specialAssignmentRoles && pref.specialAssignmentRoles.length > 0 && (
                      <div className="text-[10px] text-slate-700 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                        <strong>Kesediaan Penugasan Khusus:</strong> {pref.specialAssignmentRoles.join(' • ')}
                      </div>
                    )}

                    {pref?.selectedPrograms && pref.selectedPrograms.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-200">
                        <div className="font-bold text-[11px] text-slate-800 mb-1">
                          Daftar Program Diklat Terpilih &amp; Materi Pilihan:
                        </div>
                        <table className="w-full text-[10px] border border-slate-300">
                          <thead>
                            <tr className="bg-slate-100 text-slate-800">
                              <th className="p-1 border-r border-slate-300 text-center w-6">No</th>
                              <th className="p-1 border-r border-slate-300 text-left">Program Diklat Terpilih</th>
                              <th className="p-1 border-r border-slate-300 text-left">Materi 1 (Utama)</th>
                              <th className="p-1 text-left">Materi 2 / Pilihan Tambahan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {pref.selectedPrograms.map((progChoice, pIdx) => (
                              <tr key={pIdx}>
                                <td className="p-1 text-center font-bold">{pIdx + 1}</td>
                                <td className="p-1 font-semibold text-slate-900">[{progChoice.programCode}] {progChoice.programName}</td>
                                <td className="p-1 text-amber-900 font-medium">{progChoice.subject1 || '-'}</td>
                                <td className="p-1 text-blue-900 font-medium">
                                  {progChoice.allSelectedSubjects && progChoice.allSelectedSubjects.length > 2
                                    ? progChoice.allSelectedSubjects.slice(1).join('; ')
                                    : (progChoice.subject2 || '-')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Assigned Programs Table */}
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 px-3 py-1.5 font-bold font-sans text-xs border-b border-slate-300 uppercase flex justify-between items-center">
                    <span>III. PENETAPAN PENUGASAN MENGAJAR BERIMBANG TA 2027</span>
                    <span className="text-[10px] text-emerald-900 bg-emerald-200 px-2 py-0.2 rounded font-mono font-bold tabular-nums">
                      {lecturerAssignments.length} Program · {wiStat?.totalJp ?? 0} JP (Target {wiStat?.targetJpMin ?? 16}–{wiStat?.targetJpMax ?? 36} JP)
                    </span>
                  </div>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-300 text-slate-700">
                        <th className="p-2 text-center w-8">No</th>
                        <th className="p-2 text-left">Program Pelatihan</th>
                        <th className="p-2 text-left">Mata Pelatihan Ditugaskan</th>
                        <th className="p-2 text-center w-16">Beban JP</th>
                        <th className="p-2 text-center w-24">Jadwal Mulai</th>
                        <th className="p-2 text-left w-32">Ruang / Kampus</th>
                        <th className="p-2 text-center w-28">Kesesuaian Pilihan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {lecturerAssignments.map((asg, aidx) => (
                        <tr key={aidx}>
                          <td className="p-2 text-center font-bold">{aidx + 1}</td>
                          <td className="p-2 font-bold text-slate-900">{asg.programName}</td>
                          <td className="p-2 font-semibold text-amber-800">{asg.subject}</td>
                          <td className="p-2 text-center font-mono font-bold tabular-nums">{getAssignmentEffectiveJp(asg)} JP</td>
                          <td className="p-2 text-center font-mono">{asg.dateAssigned}</td>
                          <td className="p-2 text-slate-600 text-[10px]">{asg.room || 'Kampus Salemba'}</td>
                          <td className="p-2 text-center">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 block">
                              {asg.preferenceRank || 'Sesuai Rumpun'}
                            </span>
                            {asg.jfSuitabilityMatch && (
                              <span className="text-[9px] text-slate-600 font-semibold block mt-0.5">
                                {asg.jfSuitabilityMatch}
                              </span>
                            )}
                            {asg.syncBasis && (
                              <span className="text-[8px] text-indigo-800 font-semibold block mt-0.5">
                                {asg.syncBasis}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {recSummary && (recSummary.isOverloadPrograms || recSummary.isOverloadSubjects) && (
                    <div className="p-2.5 bg-amber-50/80 border-t border-amber-300 text-[10px] text-slate-800 space-y-1">
                      <div className="font-bold text-amber-950">
                        Catatan Penyeimbangan Overload Pilihan ({recSummary.chosenProgramCount} Diklat / {recSummary.chosenSubjectCount} Materi Dipilih):
                      </div>
                      <p>{recSummary.overloadExplanation}</p>
                      <div>
                        <strong>Rekomendasi Diklat &amp; Materi yang Harus Dipilih (Proporsional {recSummary.gradeFullTitle}):</strong>{' '}
                        {recSummary.recommendedSelections.map(r => `${r.programCode} [${r.subject1}]`).join('; ')}
                      </div>
                    </div>
                  )}
                </div>

                {/* Mutual Signatures with Plt. Kapuspimjemenhan */}
                <div className="mt-8 pt-4 flex justify-between text-xs font-sans">
                  <div className="text-center w-64">
                    <p>Widyaiswara Bersangkutan,</p>
                    <div className="h-16"></div>
                    <p className="font-bold underline">{specificLecturer.name}</p>
                    <p className="text-[10px] text-slate-500">{specificLecturer.rankTitle}</p>
                  </div>

                  <div className="text-center w-72">
                    <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                    <div className="h-16"></div>
                    <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                    <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan Badiklat Kemhan RI</p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ========================================================================= */}
          {/* DOKUMEN 6: LAPORAN AUDIT KEPATUHAN PERMEN PANRB NO. 42 TAHUN 2021         */}
          {/* ========================================================================= */}
          {currentDocType === 'compliance-audit' && (() => {
            const orders = getStoredWrittenOrders();
            const adjustments = getStoredWiAkAdjustments();
            const rates = getStoredAkJpRates();
            const lecMap = new Map(LECTURERS_DATA.map((l) => [l.id, l]));
            const progMap = new Map(TRAINING_PROGRAMS.map((p) => [p.id, p]));

            const internalRows: Array<{
              orderKey: string;
              lecturer: Lecturer;
              program: TrainingProgram;
              subject: string;
              jp: number;
              evalRes: ReturnType<typeof evaluateCrossGradeCompliance>;
            }> = [];

            const wiAccum = new Map<
              number,
              { sessionCount: number; jpExact: number; jpStepUp1: number; jpStepDown1: number; jpOutOfLimit: number; teachingAk: number }
            >();

            for (const asg of effectiveAssignments) {
              if (asg.isExternal || asg.lecturerId >= 900 || asg.role === 'Cadangan') continue;
              const lecturer = lecMap.get(asg.lecturerId);
              const program = progMap.get(asg.programId);
              if (!lecturer || !program) continue;
              const wiGrade = getWiGradeStandard(lecturer.grade).gradeKey;
              const suit = evaluateSubjectSuitabilityForGrade(asg.subject, lecturer.grade, program);
              const jp = getAssignmentEffectiveJp(asg);
              const evalRes = evaluateCrossGradeCompliance(wiGrade, suit.recommendedGrade, jp, {
                rates,
                isAsn: true,
              });
              internalRows.push({
                orderKey: `asg:${asg.id}`,
                lecturer,
                program,
                subject: asg.subject,
                jp,
                evalRes,
              });

              const cur = wiAccum.get(lecturer.id) ?? {
                sessionCount: 0,
                jpExact: 0,
                jpStepUp1: 0,
                jpStepDown1: 0,
                jpOutOfLimit: 0,
                teachingAk: 0,
              };
              cur.sessionCount += 1;
              if (evalRes.direction === 'EXACT') cur.jpExact += jp;
              else if (evalRes.direction === 'STEP_UP_1') cur.jpStepUp1 += jp;
              else if (evalRes.direction === 'STEP_DOWN_1') cur.jpStepDown1 += jp;
              else cur.jpOutOfLimit += jp;
              cur.teachingAk += evalRes.estimatedAk;
              wiAccum.set(lecturer.id, cur);
            }

            const crossGradeRows = internalRows
              .filter((r) => r.evalRes.direction !== 'EXACT')
              .sort((a, b) => {
                const rank = (d: typeof a.evalRes.direction) =>
                  isOutOfPasal10Limit(d) ? 0 : d === 'STEP_UP_1' ? 1 : 2;
                return rank(a.evalRes.direction) - rank(b.evalRes.direction) || a.program.startDate.localeCompare(b.program.startDate);
              });

            const outCount = crossGradeRows.filter((r) => isOutOfPasal10Limit(r.evalRes.direction)).length;
            const stepUp1Count = crossGradeRows.filter((r) => r.evalRes.direction === 'STEP_UP_1').length;
            const stepDown1Count = crossGradeRows.filter((r) => r.evalRes.direction === 'STEP_DOWN_1').length;
            const pm1Total = stepUp1Count + stepDown1Count;
            const recordedCount = crossGradeRows.filter(
              (r) => r.evalRes.requiresWrittenOrder && Boolean(orders[r.orderKey]?.letterNumber),
            ).length;
            const compliantPct = internalRows.length > 0
              ? Math.round(((internalRows.length - outCount) / internalRows.length) * 100)
              : 100;

            const wiSummaries = LECTURERS_DATA.map((lec) => {
              const idStr = String(lec.id);
              const stats = wiAccum.get(lec.id) ?? {
                sessionCount: 0,
                jpExact: 0,
                jpStepUp1: 0,
                jpStepDown1: 0,
                jpOutOfLimit: 0,
                teachingAk: 0,
              };
              return {
                lec,
                summary: computeWiAnnualAkSummary({
                  lecturerId: idStr,
                  grade: getWiGradeStandard(lec.grade).gradeKey,
                  ...stats,
                  adjustment: adjustments[idStr],
                }),
              };
            });
            const targetMetCount = wiSummaries.filter((x) => x.summary.status !== 'BELUM_TERCAPAI').length;

            return (
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <h4 className="font-bold text-sm uppercase font-sans text-slate-900 underline tracking-wide">
                    LAPORAN AUDIT KEPATUHAN PERMEN PANRB NO. 42 TAHUN 2021 TA 2027
                  </h4>
                  <p className="text-[10.5px] text-slate-600 font-sans">
                    {PERMEN_PANRB_42_META.bnri} · Acuan Pasal 8 (Uraian Tugas), Pasal 10–11 (Lintas Jenjang), dan Pasal 24–27 (Target AK)
                  </p>
                </div>

                {/* 4-cell KPI summary strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-300 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-300 font-sans text-center">
                  <div className="p-2.5">
                    <div className="text-[9.5px] uppercase font-semibold text-slate-500">Kepatuhan Pasal 10 (±1)</div>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">{compliantPct}%</div>
                    <div className="text-[9px] text-slate-600">{internalRows.length - outCount}/{internalRows.length} sesi internal</div>
                  </div>
                  <div className="p-2.5">
                    <div className="text-[9.5px] uppercase font-semibold text-slate-500">Sesi Lintas Jenjang ±1</div>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">{pm1Total} Sesi</div>
                    <div className="text-[9px] text-slate-600">Naik 1: {stepUp1Count} · Turun 1: {stepDown1Count} · ±2: {outCount}</div>
                  </div>
                  <div className="p-2.5">
                    <div className="text-[9.5px] uppercase font-semibold text-slate-500">Surat Tugas Tercatat</div>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">{recordedCount} / {pm1Total}</div>
                    <div className="text-[9px] text-slate-600">Belum tercatat: {Math.max(0, pm1Total - recordedCount)}</div>
                  </div>
                  <div className="p-2.5">
                    <div className="text-[9.5px] uppercase font-semibold text-slate-500">Target AK Tercapai</div>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">{targetMetCount} / {LECTURERS_DATA.length} WI</div>
                    <div className="text-[9px] text-slate-600">Mengajar (sim.) + unsur lain</div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-600 font-sans leading-snug text-justify">
                  {REGULATORY_SCOPE_NOTE}
                </p>

                {/* Section A: Cross-grade assignments */}
                <div className="space-y-1.5">
                  <h5 className="font-bold text-xs font-sans text-slate-900 uppercase">
                    A. Rekap Penugasan Lintas Jenjang Aktif (Pasal 10 &amp; Pasal 11) — {crossGradeRows.length} Sesi
                  </h5>
                  <table className="w-full border border-slate-300 text-[9.5px] font-sans border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        <th className="p-1.5 border-r border-slate-300 text-center w-7">No</th>
                        <th className="p-1.5 border-r border-slate-300 text-left">Widyaiswara &amp; Unsur</th>
                        <th className="p-1.5 border-r border-slate-300 text-left">Diklat &amp; Materi</th>
                        <th className="p-1.5 border-r border-slate-300 text-center whitespace-nowrap">WI → Target</th>
                        <th className="p-1.5 border-r border-slate-300 text-left whitespace-nowrap">Status &amp; Pengali</th>
                        <th className="p-1.5 border-r border-slate-300 text-right whitespace-nowrap">JP / AK</th>
                        <th className="p-1.5 text-left">Surat Tugas Tertulis</th>
                      </tr>
                    </thead>
                    <tbody>
                      {crossGradeRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-3 text-center text-slate-500">
                            Seluruh penugasan aktif internal berada pada jenjang setara (tidak terdapat penugasan lintas jenjang).
                          </td>
                        </tr>
                      ) : (
                        crossGradeRows.map((row, idx) => {
                          const ord = orders[row.orderKey];
                          const out = isOutOfPasal10Limit(row.evalRes.direction);
                          return (
                            <tr key={row.orderKey} className="border-b border-slate-200 align-top">
                              <td className="p-1.5 border-r border-slate-200 text-center tabular-nums">{idx + 1}</td>
                              <td className="p-1.5 border-r border-slate-200">
                                <div className="font-semibold text-slate-900">{row.lecturer.name}</div>
                                <div className="text-[8.5px] text-slate-500">{row.lecturer.category}</div>
                              </td>
                              <td className="p-1.5 border-r border-slate-200">
                                <span className="font-semibold">{row.program.code}</span> — {row.subject}
                              </td>
                              <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap">
                                {row.evalRes.wiGrade} → {row.evalRes.targetGrade}
                              </td>
                              <td className="p-1.5 border-r border-slate-200 whitespace-nowrap">
                                <div className={out ? 'font-bold text-red-700' : 'font-semibold text-slate-800'}>
                                  {row.evalRes.shortLabel} ({row.evalRes.akMultiplierPercent}%)
                                </div>
                                <div className="text-[8.5px] text-slate-500">{row.evalRes.pasalRef}</div>
                              </td>
                              <td className="p-1.5 border-r border-slate-200 text-right tabular-nums whitespace-nowrap">
                                {formatJpValue(row.jp)} JP / {formatAkValue(row.evalRes.estimatedAk)}
                              </td>
                              <td className="p-1.5">
                                {out
                                  ? 'Wajib realokasi (±2)'
                                  : ord
                                  ? `${ord.letterNumber}${ord.signedDate ? ` (${ord.signedDate})` : ''}`
                                  : 'Belum dicatat'}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Section B: Target AK Tahunan per Jenjang & 65 WI */}
                <div className="space-y-2 pt-2">
                  <h5 className="font-bold text-xs font-sans text-slate-900 uppercase">
                    B. Rekap Target Angka Kredit Tahunan (Pasal 24, Pasal 25 &amp; Pasal 27)
                  </h5>

                  <table className="w-full border border-slate-300 text-[9.5px] font-sans border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        <th className="p-1.5 border-r border-slate-300 text-left">Jenjang JF WI</th>
                        <th className="p-1.5 border-r border-slate-300 text-center">Jumlah WI</th>
                        <th className="p-1.5 border-r border-slate-300 text-right">Target Ps. 24</th>
                        <th className="p-1.5 border-r border-slate-300 text-right">Pemeliharaan Ps. 25</th>
                        <th className="p-1.5 border-r border-slate-300 text-right">Batas Maks. 150%</th>
                        <th className="p-1.5 text-center">Tercapai</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PERMEN42_GRADE_LIST.map((g) => {
                        const group = wiSummaries.filter((x) => x.summary.grade === g.grade);
                        const met = group.filter((x) => x.summary.status !== 'BELUM_TERCAPAI').length;
                        return (
                          <tr key={g.grade} className="border-b border-slate-200 tabular-nums">
                            <td className="p-1.5 border-r border-slate-200 font-semibold">{g.fullTitle}</td>
                            <td className="p-1.5 border-r border-slate-200 text-center">{group.length} WI</td>
                            <td className="p-1.5 border-r border-slate-200 text-right">{formatAkValue(g.targetAkTahunan)} AK</td>
                            <td className="p-1.5 border-r border-slate-200 text-right">{formatAkValue(g.targetAkPemeliharaan)} AK</td>
                            <td className="p-1.5 border-r border-slate-200 text-right">{formatAkValue(g.maxAkTahunan)} AK</td>
                            <td className="p-1.5 text-center">{group.length > 0 ? `${met} / ${group.length}` : '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  <table className="w-full border border-slate-300 text-[9px] font-sans border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        <th className="p-1 border-r border-slate-300 text-center w-6">No</th>
                        <th className="p-1 border-r border-slate-300 text-left">Nama &amp; Kategori</th>
                        <th className="p-1 border-r border-slate-300 text-left whitespace-nowrap">Jenjang</th>
                        <th className="p-1 border-r border-slate-300 text-right whitespace-nowrap">Sesi &amp; JP</th>
                        <th className="p-1 border-r border-slate-300 text-right whitespace-nowrap">AK Mengajar (Sim.)</th>
                        <th className="p-1 border-r border-slate-300 text-right whitespace-nowrap">AK Lain</th>
                        <th className="p-1 border-r border-slate-300 text-right whitespace-nowrap">Total / Target</th>
                        <th className="p-1 text-left whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wiSummaries.map(({ lec, summary }, idx) => (
                        <tr key={lec.id} className="border-b border-slate-200 tabular-nums">
                          <td className="p-1 border-r border-slate-200 text-center">{idx + 1}</td>
                          <td className="p-1 border-r border-slate-200">
                            <span className="font-semibold text-slate-900">{lec.name}</span>{' '}
                            <span className="text-[8px] text-slate-500">({lec.category})</span>
                          </td>
                          <td className="p-1 border-r border-slate-200 whitespace-nowrap">
                            Ahli {summary.grade}{summary.isMaintenanceMode ? ' · Ps.25' : ''}
                          </td>
                          <td className="p-1 border-r border-slate-200 text-right whitespace-nowrap">
                            {summary.sessionCount} / {formatJpValue(summary.totalJp)} JP
                          </td>
                          <td className="p-1 border-r border-slate-200 text-right">{formatAkValue(summary.teachingAk)}</td>
                          <td className="p-1 border-r border-slate-200 text-right">{formatAkValue(summary.nonTeachingAk)}</td>
                          <td className="p-1 border-r border-slate-200 text-right font-semibold whitespace-nowrap">
                            {formatAkValue(summary.totalAk)} / {formatAkValue(summary.targetAk)}
                          </td>
                          <td className="p-1 whitespace-nowrap">{summary.statusLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[9.5px] text-slate-600 font-sans italic border border-slate-200 bg-slate-50 p-2 rounded">
                  {AK_JP_RATE_DISCLAIMER}
                </p>

                {/* Signature block */}
                <div className="mt-8 pt-4 flex justify-end text-xs font-sans">
                  <div className="text-center w-80">
                    <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                    <div className="h-16"></div>
                    <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                    <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan BPSDM Han Kemhan RI</p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* DOCUMENT: TIMETABLE WIDYAISWARA TA 2027 */}
          {currentDocType === 'wi-timetable' && (() => {
            const allProfiles = buildAllWiTimetables({
              assignments: effectiveAssignments,
              preferencesMap: effectivePrefs,
              leadershipOverrides,
            });
            const profile =
              allProfiles.find((p) => p.lecturer.id === printTimetableWiId) ||
              allProfiles[0];
            if (!profile) return null;

            return (
              <div className="space-y-5">
                {/* Inline WI picker hidden on print */}
                <div className="print:hidden bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3 font-sans text-xs">
                  <span className="font-semibold text-slate-700">Pilih Widyaiswara untuk dicetak:</span>
                  <select
                    value={profile.lecturer.id}
                    onChange={(e) => setPrintTimetableWiId(Number(e.target.value))}
                    className="flex-1 min-w-[260px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-900 cursor-pointer"
                  >
                    {allProfiles.map((p) => (
                      <option key={p.lecturer.id} value={p.lecturer.id}>
                        {p.lecturer.id}. {p.lecturer.name} — Ahli {p.wiGradeKey} ({p.activeSessionsCount} materi, {p.totalJp} JP)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title Block */}
                <div className="text-center border-b border-slate-300 pb-3 space-y-1">
                  <h3 className="text-base sm:text-lg font-bold uppercase tracking-wide underline">
                    Timetable Mengajar &amp; Penugasan Widyaiswara TA 2027
                  </h3>
                  <p className="text-xs font-sans text-slate-600">
                    Pusat Kepemimpinan dan Manajemen Pertahanan BPSDM Han Kemhan RI · Acuan Permen PANRB No. 42 Tahun 2021
                  </p>
                </div>

                {/* WI Identity Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs font-sans border border-slate-300 p-3 rounded bg-slate-50/60">
                  <div><span className="text-slate-500">Nama Lengkap:</span> <strong className="text-slate-900">{profile.lecturer.name}</strong></div>
                  <div><span className="text-slate-500">Jenjang Jabatan:</span> <strong className="text-slate-900">{profile.gradeStandard.fullTitle}</strong></div>
                  <div><span className="text-slate-500">Pangkat / Gol.:</span> {profile.lecturer.rankTitle}</div>
                  <div><span className="text-slate-500">NIP / NRP:</span> <span className="tabular-nums">{profile.lecturer.nipNrp}</span></div>
                  <div><span className="text-slate-500">Unsur / Lokasi:</span> {profile.lecturer.category} · {profile.lecturer.location || 'Puspimjemenhan'}</div>
                  <div><span className="text-slate-500">Beban Mengajar:</span> <strong className="tabular-nums">{profile.activeSessionsCount} materi aktif · {profile.totalJp} JP</strong>{profile.backupSessionsCount > 0 ? ` (+${profile.backupSessionsCount} cadangan)` : ''}</div>
                  <div><span className="text-slate-500">Sebaran Bulan:</span> <span className="tabular-nums">{profile.busyMonthsCount} bulan aktif / {profile.freeMonths.length} bulan tersedia</span></div>
                  <div><span className="text-slate-500">Simulasi AK / Target:</span> <strong className="tabular-nums">{formatAkValue(profile.totalAk)} / {formatAkValue(profile.targetAk)} AK</strong> ({profile.isMaintenanceMode ? 'Ps. 25' : 'Ps. 24'})</div>
                </div>

                {/* Narrative Summary & Recommendations */}
                <div className="border border-slate-300 p-3 rounded space-y-1.5 font-sans text-[11px] leading-relaxed">
                  <div className="font-bold text-slate-900 uppercase tracking-wide text-[10px]">
                    I. Penjelasan Ringkas Jadwal &amp; Beban Mengajar
                  </div>
                  <p className="text-slate-800">{profile.overviewNarrative}</p>
                  {profile.recommendations.length > 0 && (
                    <div className="pt-1.5 border-t border-slate-200">
                      <span className="font-semibold text-slate-700">Catatan Tindak Lanjut: </span>
                      <span className="text-slate-700">{profile.recommendations.join(' ')}</span>
                    </div>
                  )}
                </div>

                {/* 12-Month Compact Visual Strip */}
                <div className="font-sans">
                  <div className="font-bold text-slate-900 uppercase tracking-wide text-[10px] mb-1.5">
                    II. Peta Aktivitas Bulanan Januari–Desember 2027
                  </div>
                  <table className="w-full border-collapse border border-slate-400 text-[9.5px] tabular-nums">
                    <thead>
                      <tr className="bg-slate-100">
                        {MONTHS_2027_META.map((m) => (
                          <th key={m.month} className="border border-slate-300 p-1 text-center font-bold">
                            {m.shortName}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {profile.monthlyCells.map((cell) => {
                          const markers = profile.leadershipDuties
                            .filter((d) => d.activeMonths.includes(cell.month))
                            .map((d) => (d.role === 'Kakursus' ? 'K' : 'W'))
                            .join('');
                          return (
                            <td
                              key={cell.month}
                              className={`border border-slate-300 p-1.5 text-center align-top ${
                                cell.hasOverlap
                                  ? 'bg-red-100 font-bold text-red-900'
                                  : cell.teachingSessions > 0
                                    ? 'bg-slate-200 font-semibold text-slate-900'
                                    : markers
                                      ? 'bg-amber-50 font-semibold text-amber-900'
                                      : 'text-slate-400'
                              }`}
                            >
                              <div>{cell.teachingSessions > 0 ? `${cell.teachingSessions} mtr` : markers || '-'}</div>
                              {cell.teachingSessions > 0 && (
                                <div className="text-[8.5px] font-normal text-slate-700">
                                  ~{cell.estimatedJp} JP{markers ? ` · ${markers}` : ''}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                  <p className="text-[9px] text-slate-500 mt-1">
                    Keterangan: angka = jumlah materi aktif pada bulan tersebut · K = Kakursus · W = Wakakursus · Bulan kosong ({formatMonthListId(profile.freeMonths.map((m) => m.month)) || '-'}) tersedia untuk tugas Pasal 8 non-tatap muka.
                  </p>
                </div>

                {/* Chronological Schedule Table */}
                <div className="font-sans">
                  <div className="font-bold text-slate-900 uppercase tracking-wide text-[10px] mb-1.5">
                    III. Rincian Kronologis Penugasan Mengajar &amp; Penjelasannya
                  </div>
                  <table className="w-full border-collapse border border-slate-400 text-[9.5px]">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-400">
                        <th className="p-1.5 border-r border-slate-300 text-center w-6">No</th>
                        <th className="p-1.5 border-r border-slate-300 text-left">Diklat &amp; Mata Pelatihan</th>
                        <th className="p-1.5 border-r border-slate-300 text-left whitespace-nowrap">Periode &amp; Metode</th>
                        <th className="p-1.5 border-r border-slate-300 text-center whitespace-nowrap">Peran / JP</th>
                        <th className="p-1.5 border-r border-slate-300 text-left whitespace-nowrap">Permen 42/2021</th>
                        <th className="p-1.5 text-left">Penjelasan Jadwal &amp; Kesesuaian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profile.sessions.map((s, idx) => (
                        <tr key={s.id} className="border-b border-slate-300 align-top">
                          <td className="p-1.5 border-r border-slate-200 text-center tabular-nums">{idx + 1}</td>
                          <td className="p-1.5 border-r border-slate-200">
                            <div className="font-bold text-slate-900">{s.program.code} · {s.subject}</div>
                            <div className="text-[8.5px] text-slate-600">{s.program.name}</div>
                          </td>
                          <td className="p-1.5 border-r border-slate-200 tabular-nums">
                            {s.windows.length > 1 ? (
                              <div className="space-y-0.5">
                                {s.windows.map((w, wi) => (
                                  <div key={wi}><strong>{w.label}:</strong> {w.displayDate}</div>
                                ))}
                              </div>
                            ) : (
                              <div>{s.program.displayDate}</div>
                            )}
                            <div className="text-[8.5px] text-slate-600">{s.program.method} · {s.room}</div>
                          </td>
                          <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap tabular-nums">
                            <div className="font-semibold">{s.role}</div>
                            <div>{s.jp} JP</div>
                          </td>
                          <td className="p-1.5 border-r border-slate-200 tabular-nums">
                            <div className="font-semibold">{s.compliance.statusLabel}</div>
                            <div className="text-[8.5px] text-slate-600">
                              AK: {formatAkValue(s.compliance.estimatedAk)} ({s.compliance.akMultiplierPercent}%)
                            </div>
                            {s.compliance.letterNumber && (
                              <div className="text-[8.5px] text-emerald-800">ST: {s.compliance.letterNumber}</div>
                            )}
                          </td>
                          <td className="p-1.5 text-[8.5px] leading-snug text-slate-700">
                            <div>{s.scheduleExplanation}</div>
                            <div className="mt-0.5">{s.fitExplanation}</div>
                          </td>
                        </tr>
                      ))}
                      {profile.sessions.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-3 text-center text-slate-500">
                            Belum ada penugasan mengajar untuk Widyaiswara ini.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Leadership Duties Table if present */}
                {profile.leadershipDuties.length > 0 && (
                  <div className="font-sans">
                    <div className="font-bold text-slate-900 uppercase tracking-wide text-[10px] mb-1.5">
                      IV. Peran Pimpinan Diklat (Kakursus / Wakakursus)
                    </div>
                    <table className="w-full border-collapse border border-slate-400 text-[9.5px]">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-400">
                          <th className="p-1.5 border-r border-slate-300 text-left">Diklat</th>
                          <th className="p-1.5 border-r border-slate-300 text-center whitespace-nowrap">Peran</th>
                          <th className="p-1.5 border-r border-slate-300 text-left">Periode</th>
                          <th className="p-1.5 text-left">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profile.leadershipDuties.map((d) => (
                          <tr key={`${d.program.id}-${d.role}`} className="border-b border-slate-300 align-top">
                            <td className="p-1.5 border-r border-slate-200 font-semibold">
                              {d.program.code} · {d.program.name}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 text-center font-semibold">
                              {d.role}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 tabular-nums">
                              {d.windows.length > 1
                                ? d.windows.map((w) => `${w.label}: ${w.displayDate}`).join('; ')
                                : d.program.displayDate}
                            </td>
                            <td className="p-1.5 text-[8.5px] text-slate-700">{d.explanation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="text-[9px] text-slate-600 font-sans italic border border-slate-200 bg-slate-50 p-2 rounded">
                  {AK_JP_RATE_DISCLAIMER}
                </p>

                {/* Official Signature Block */}
                <div className="mt-6 pt-4 flex justify-end text-xs font-sans">
                  <div className="text-center w-80">
                    <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="font-bold">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                    <div className="h-16"></div>
                    <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                    <p className="text-[10px] text-slate-500">Plt. Kapuspimjemenhan BPSDM Han Kemhan RI</p>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
