import React, { useState, useEffect } from 'react';
import {
  TrainingProgram,
  getProgramTotalJp,
  getProgramCurriculumTree,
  getSubjectHierarchyDetails
} from '../data/programsData.ts';
import {
  LECTURERS_DATA,
  LecturerPreference,
  classifySubjectForWiGrade,
  evaluateWiAssignmentProfileFit,
  getWiGradeStandard,
  getStoredLecturerPreferences
} from '../data/lecturersData.ts';
import { 
  X, 
  Printer, 
  CheckCircle2, 
  Clock, 
  Users, 
  BookOpen, 
  Target, 
  GraduationCap, 
  FileCheck,
  Shield,
  FolderOpen,
  Eye,
  AlertTriangle,
  UserCheck,
  Award,
  Layers,
  ChevronDown,
  ChevronRight,
  Pencil,
  RotateCcw,
  Plus
} from 'lucide-react';
import { 
  AssignmentRecord,
  AssignmentSpeakerRole,
  ProgramLeadershipOverride,
  KAKURSUS_REQUIREMENT_LABEL,
  KAKURSUS_REQUIREMENT_SHORT,
  WAKAKURSUS_REQUIREMENT_LABEL,
  WAKAKURSUS_REQUIREMENT_SHORT,
  isEligibleForKakursus,
  isEligibleForWakakursus,
  getStoredAssignments, 
  getProgramTniSipilBalance,
  getAllProgramLeadershipRecommendations,
  getProgramSubjectCoverage
} from '../data/assignmentStore.ts';
import {
  HanjarDocument,
  getHanjarForSubject
} from '../data/hanjarStore.ts';

interface ProgramDetailModalProps {
  program: TrainingProgram | null;
  assignments?: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  onClose: () => void;
  onCheckEligibility: (program: TrainingProgram) => void;
  onOpenAssignLecturer: (
    program: TrainingProgram,
    isExternal?: boolean,
    initialSubject?: string,
    initialRole?: AssignmentSpeakerRole
  ) => void;
  onRemoveAssignment?: (id: string) => void;
  onPrintSyllabus: (program: TrainingProgram) => void;
  onSelectLecturer?: (lecturerId: number) => void;
  onOpenRundownForProgram?: (program: TrainingProgram) => void;
  onOpenHanjarForSubject?: (subjectName: string, programId?: number, lecturerName?: string) => void;
  onOpenSubMateriMapping?: (program: TrainingProgram) => void;
  leadershipOverrides?: Record<number, ProgramLeadershipOverride>;
  onSaveLeadershipOverride?: (
    programId: number,
    patch: { kakursusLecturerId?: number; wakakursusLecturerId?: number; note?: string }
  ) => void;
  onClearLeadershipOverride?: (programId: number, role?: 'kakursus' | 'wakakursus' | 'both') => void;
  hanjarDocs?: HanjarDocument[];
}

export const ProgramDetailModal: React.FC<ProgramDetailModalProps> = ({
  program,
  assignments: assignmentsProp,
  preferencesMap: preferencesMapProp,
  onClose,
  onCheckEligibility,
  onOpenAssignLecturer,
  onRemoveAssignment,
  onPrintSyllabus,
  onSelectLecturer,
  onOpenRundownForProgram,
  onOpenHanjarForSubject,
  onOpenSubMateriMapping,
  leadershipOverrides,
  onSaveLeadershipOverride,
  onClearLeadershipOverride,
  hanjarDocs
}) => {
  const [showHierarchyTree, setShowHierarchyTree] = useState(true);
  const [editingLeadership, setEditingLeadership] = useState(false);

  useEffect(() => {
    setEditingLeadership(false);
  }, [program?.id]);

  if (!program) return null;

  const storedAssignments = assignmentsProp || getStoredAssignments();
  const prefs = preferencesMapProp || getStoredLecturerPreferences();
  const totalProgramJp = getProgramTotalJp(program);
  const curriculumTree = getProgramCurriculumTree(program);
  const subjectCoverage = getProgramSubjectCoverage(program, storedAssignments, prefs);
  const subjectCoverageMap = new Map(subjectCoverage.items.map(it => [it.subject.trim().toLowerCase(), it]));
  const leadershipRec = getAllProgramLeadershipRecommendations(storedAssignments, prefs, leadershipOverrides).get(program.id);
  const utamaLecturers = LECTURERS_DATA.filter(l => l.grade === 'Utama');
  const madyaLecturers = LECTURERS_DATA.filter(l => l.grade === 'Madya');
  const mudaLecturers = LECTURERS_DATA.filter(l => l.grade === 'Muda');
  const pertamaLecturers = LECTURERS_DATA.filter(l => l.grade === 'Pertama');

  const renderSubjectWithHanjarButton = (subjectTitle: string, isCore?: boolean) => {
    const attachedHanjars = getHanjarForSubject(subjectTitle, program.id, hanjarDocs);
    const subjCls = classifySubjectForWiGrade(subjectTitle, program);
    const details = getSubjectHierarchyDetails(program.id, subjectTitle);
    const covItem = subjectCoverageMap.get(subjectTitle.trim().toLowerCase());
    return (
      <div
        className={`p-2.5 rounded-xl border flex items-start justify-between gap-2 transition ${
          attachedHanjars.length > 0
            ? 'bg-emerald-50/70 border-emerald-300'
            : covItem?.status === 'UNCOVERED'
            ? 'bg-amber-50/60 border-amber-300 hover:border-amber-400'
            : isCore
            ? 'bg-slate-50 border-slate-200 hover:border-amber-400'
            : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-start gap-2 min-w-0">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenHanjarForSubject?.(subjectTitle, program.id)}
              className="font-semibold text-slate-800 hover:text-amber-700 hover:underline text-left text-xs leading-snug cursor-pointer block"
              title="Klik untuk membuka/menyematkan Bahan Ajar (Hanjar) Google Drive materi ini"
            >
              {subjectTitle}
            </button>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[10px]">
              <span className="font-mono font-bold text-amber-800 tabular-nums">
                {details.jp} JP
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-600">
                Ahli {subjCls.recommendedGrade} · {subjCls.recommendedGrade === 'Pertama' ? 'Dasar/Operasional' : subjCls.recommendedGrade === 'Muda' ? 'Aplikatif/Analitis' : 'Strategis/Manajerial'}
              </span>
              {covItem?.status === 'ASSIGNED' && (
                <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 font-bold text-emerald-700">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Sudah Terisi:</span>
                  {covItem.assignedInstructors.map((ai, idx) => {
                    const isExtra = Boolean(ai.role && ai.role !== 'Utama');
                    return (
                      <span
                        key={ai.assignmentId || `${ai.id}-${idx}`}
                        className={`inline-flex items-center gap-0.5 ${
                          ai.role === 'Cadangan'
                            ? 'text-amber-800'
                            : ai.role === 'Pendamping'
                            ? 'text-blue-800'
                            : 'text-emerald-800'
                        }`}
                      >
                        <span>
                          {ai.name.split(',')[0]}
                          {isExtra ? ` (${ai.role})` : ''}
                        </span>
                        {isExtra && ai.assignmentId && onRemoveAssignment && (
                          <button
                            type="button"
                            onClick={() => onRemoveAssignment(ai.assignmentId!)}
                            className="inline-flex items-center justify-center w-3.5 h-3.5 rounded hover:bg-red-100 text-slate-400 hover:text-red-700 cursor-pointer"
                            title={`Hapus slot ${ai.role} (${ai.name})`}
                            aria-label={`Hapus slot ${ai.role} ${ai.name}`}
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                        {idx < covItem.assignedInstructors.length - 1 && (
                          <span className="text-slate-400 font-normal" aria-hidden="true">·</span>
                        )}
                      </span>
                    );
                  })}
                </span>
              )}
              {covItem?.status === 'CHOSEN_NOT_ASSIGNED' && (
                <span className="inline-flex items-center gap-1 font-bold text-blue-700">
                  <UserCheck className="w-3 h-3" />
                  <span>Dipilih WI ({covItem.chosenByLecturers.map(c => c.name.split(',')[0]).join(', ')})</span>
                </span>
              )}
              {covItem?.status === 'UNCOVERED' && (
                <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Belum Terisi / Belum Dipilih WI</span>
                </span>
              )}
              {attachedHanjars.length > 0 && (
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <Eye className="w-3 h-3" />
                  <span>{attachedHanjars.length} Hanjar Tersemat</span>
                </span>
              )}
            </div>
            {details.subSubMateris.length > 0 && (
              <div className="mt-1.5 pl-2 border-l-2 border-amber-300 text-[10px] text-slate-600 space-y-0.5">
                {details.subSubMateris.map((ssm, idx) => (
                  <div key={idx}>• {ssm}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onOpenAssignLecturer(
                program,
                false,
                subjectTitle,
                covItem?.status === 'ASSIGNED' ? 'Cadangan' : 'Utama'
              )
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 whitespace-nowrap transition cursor-pointer bg-white hover:bg-amber-50 text-amber-900 border border-amber-300"
            title={
              covItem?.status === 'ASSIGNED'
                ? 'Tambah pemateri cadangan atau pendamping untuk materi ini'
                : 'Tugaskan pemateri utama untuk materi ini'
            }
          >
            <Plus className="w-3 h-3" />
            <span>{covItem?.status === 'ASSIGNED' ? 'Cadangan' : 'Pengampu'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenHanjarForSubject?.(subjectTitle, program.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 whitespace-nowrap transition cursor-pointer ${
              attachedHanjars.length > 0
                ? 'bg-emerald-700 hover:bg-emerald-600 text-white shadow-2xs'
                : 'bg-white hover:bg-amber-100 text-slate-700 hover:text-amber-900 border border-slate-300'
            }`}
            title="Simpan atau lihat Embed Bahan Ajar (Hanjar) dari Google Drive"
          >
            <FolderOpen className="w-3 h-3" />
            <span>{attachedHanjars.length > 0 ? 'Lihat Embed Hanjar' : '+ Hanjar Drive'}</span>
          </button>
        </div>
      </div>
    );
  };

  // Rank additional relevant Widyaiswara for this program using 4-pillar profile fit
  const activeInternalIdsForProgram = new Set(
    storedAssignments
      .filter(a => a.programId === program.id && !a.isExternal && a.role !== 'Cadangan')
      .map(a => a.lecturerId)
  );
  const referenceSubject = program.curriculum.core[0] || program.curriculum.basic[0] || program.name;
  const relevantLecturers = LECTURERS_DATA
    .filter(lecturer => !activeInternalIdsForProgram.has(lecturer.id))
    .map(lecturer => ({
      lecturer,
      fit: evaluateWiAssignmentProfileFit(referenceSubject, program, lecturer, prefs[lecturer.id])
    }))
    .filter(item => !item.fit.isDomainMismatch)
    .sort((a, b) => {
      if (b.fit.rawProfileScore !== a.fit.rawProfileScore) {
        return b.fit.rawProfileScore - a.fit.rawProfileScore;
      }
      return a.lecturer.id - b.lecturer.id;
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                {program.code}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                {program.category}
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                program.method === 'Klasikal' 
                  ? 'bg-blue-600 text-white' 
                  : program.method === 'Blended Learning' 
                  ? 'bg-amber-600 text-white' 
                  : 'bg-emerald-600 text-white'
              }`}>
                {program.method}
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
              {program.name}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Pusat Kepemimpinan dan Manajemen Pertahanan • Tahun Anggaran 2027
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Scrollable */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto text-slate-800 text-xs sm:text-sm">
          {/* Quick Summary Pill Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Pelaksanaan &amp; Jam</span>
              <span className="font-bold text-slate-900 text-xs mt-0.5 block tabular-nums">
                {program.durationLabel} · Total {totalProgramJp} JP
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Tanggal</span>
              <span className="font-bold text-slate-900 text-xs mt-0.5 block">{program.displayDate}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Alokasi Kuota</span>
              <span className="font-bold text-slate-900 text-xs mt-0.5 block tabular-nums">{program.capacityLabel || `${program.capacity} Peserta`}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Akomodasi</span>
              <span className="font-bold text-amber-800 text-xs mt-0.5 block">{program.boarding}</span>
            </div>
          </div>

          {/* Deskripsi Singkat */}
          <div>
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 uppercase tracking-wider text-slate-700 mb-1.5">
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>Deskripsi Singkat Program</span>
            </h4>
            <p className="text-slate-600 leading-relaxed text-xs sm:text-sm bg-slate-50/50 p-3.5 rounded-xl border border-slate-200/80">
              {program.shortDescription}
            </p>
          </div>

          {/* Kompetensi & Tujuan */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200">
              <h4 className="font-bold text-blue-950 text-xs sm:text-sm flex items-center gap-1.5 mb-2">
                <Target className="w-4 h-4 text-blue-700" />
                <span>Tujuan Kurikuler Umum (TKU)</span>
              </h4>
              <p className="text-xs text-blue-900 leading-relaxed">
                {program.objectives.general}
              </p>
              
              <h5 className="font-bold text-blue-950 text-xs mt-3 mb-1.5">Kompetensi Dasar Lulusan:</h5>
              <p className="text-xs text-blue-800/90 leading-relaxed italic">
                "{program.competency}"
              </p>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200">
              <h4 className="font-bold text-amber-950 text-xs sm:text-sm flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-4 h-4 text-amber-700" />
                <span>Tujuan Kurikuler Khusus (TKK)</span>
              </h4>
              <ul className="text-xs text-amber-950 space-y-1.5 list-disc list-inside leading-relaxed">
                {program.objectives.specific.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Silabus Kurikulum Lengkap + Bahan Ajar (Hanjar) Google Drive */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 uppercase tracking-wider">
                <GraduationCap className="w-4 h-4 text-amber-600" />
                <span>Struktur Kurikulum, Status Keterisian &amp; Hanjar Google Drive</span>
              </h4>
              <span className="text-[11px] font-medium text-emerald-800">
                Klik "+ Hanjar Drive" pada setiap materi untuk simpan &amp; embed dokumen Google Drive
              </span>
            </div>

            <div className={`px-3.5 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
              subjectCoverage.uncoveredCount > 0
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}>
              <div className="flex items-center gap-2 font-bold">
                {subjectCoverage.uncoveredCount > 0 ? (
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                <span>
                  {subjectCoverage.uncoveredCount > 0
                    ? `Notifikasi Katalog: ${subjectCoverage.uncoveredCount} dari ${subjectCoverage.totalSubjects} materi belum terisi pengampu & belum dipilih WI`
                    : `Lengkap: Seluruh ${subjectCoverage.totalSubjects} materi diklat ini sudah terisi atau dipilih oleh WI`}
                </span>
              </div>
              <div className="text-[11px] font-semibold tabular-nums">
                {subjectCoverage.assignedCount} Terisi · {subjectCoverage.chosenOnlyCount} Dipilih WI · {subjectCoverage.uncoveredCount} Belum Terisi
              </div>
            </div>

            <div className="space-y-3">
              {/* Bidang Studi Dasar */}
              {program.curriculum.basic.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-3.5 py-1.5 font-bold text-xs text-slate-800">
                    A. Bidang Studi Dasar
                  </div>
                  <div className="p-3 bg-white grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {program.curriculum.basic.map((m, i) => (
                      <React.Fragment key={i}>
                        {renderSubjectWithHanjarButton(m, false)}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Bidang Studi Inti */}
              <div className="border border-amber-300 rounded-xl overflow-hidden">
                <div className="bg-amber-100/70 px-3.5 py-1.5 font-bold text-xs text-amber-900">
                  B. Bidang Studi Inti (Substansi Utama)
                </div>
                <div className="p-3 bg-white grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {program.curriculum.core.map((m, i) => (
                    <React.Fragment key={i}>
                      {renderSubjectWithHanjarButton(m, true)}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Bidang Studi Pendukung */}
              {program.curriculum.supporting.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-3.5 py-1.5 font-bold text-xs text-slate-800">
                    C. Bidang Studi Pendukung / Lain-lain
                  </div>
                  <div className="p-3 bg-white grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {program.curriculum.supporting.map((m, i) => (
                      <React.Fragment key={i}>
                        {renderSubjectWithHanjarButton(m, false)}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Struktur Kurikulum 4-Level Lengkap (Diklat · Materi · Sub Materi · Sub-Sub Materi & JP) */}
              {curriculumTree.length > 0 && (
                <div className="border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setShowHierarchyTree(prev => !prev)}
                    className="w-full px-3.5 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2 text-xs font-bold cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-amber-400" />
                      <span>
                        {curriculumTree.some(g => g.subMateris.some(sm => sm.subSubMateris.length > 0))
                          ? 'Matriks Rinci: Materi · Sub Materi · Sub-Sub Materi & Alokasi JP'
                          : 'Matriks Rinci: Materi · Sub Materi & Alokasi JP'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-amber-300 tabular-nums whitespace-nowrap">
                      <span>Total {totalProgramJp} JP</span>
                      {showHierarchyTree ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </span>
                  </button>
                  {showHierarchyTree && (
                    <div className="p-3.5 bg-white space-y-3">
                      {curriculumTree.map((node, nIdx) => (
                        <div key={nIdx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                            <span className="font-bold text-slate-900 text-xs">{node.materiTitle}</span>
                            <span className="text-[11px] font-mono font-bold text-amber-800 tabular-nums">
                              Bidang {node.groupType} · {node.totalJp} JP
                            </span>
                          </div>
                          <div className="space-y-2 pl-2.5 border-l-2 border-amber-400">
                            {node.subMateris.map((sm, smIdx) => (
                              <div key={smIdx} className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-semibold text-slate-800">{sm.title}</span>
                                  <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums shrink-0">{sm.jp} JP</span>
                                </div>
                                {sm.subSubMateris.length > 0 && (
                                  <ul className="pl-4 list-disc text-[11px] text-slate-600 space-y-0.5">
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
              )}
            </div>
          </div>

          {/* Persyaratan Peserta */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 uppercase tracking-wider text-slate-700">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              <span>Persyaratan Peserta Pelatihan</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="font-bold text-slate-700 block mb-1">Sasaran Pangkat / Golongan:</span>
                {program.targetParticipants.tni && (
                  <p className="text-slate-600"><strong>TNI:</strong> {program.targetParticipants.tni}</p>
                )}
                {program.targetParticipants.pns && (
                  <p className="text-slate-600"><strong>PNS:</strong> {program.targetParticipants.pns}</p>
                )}
                {program.targetParticipants.pppk && (
                  <p className="text-slate-600"><strong>PPPK:</strong> {program.targetParticipants.pppk}</p>
                )}
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-1">Pendidikan Minimal:</span>
                <p className="text-slate-600">{program.targetParticipants.minEducation}</p>
                {program.targetParticipants.maxAge && (
                  <p className="text-slate-600 mt-1"><strong>Batas Usia:</strong> Maksimal {program.targetParticipants.maxAge} Tahun</p>
                )}
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-1">Syarat Tambahan / Khusus:</span>
                {program.targetParticipants.specialRequirements?.map((r, i) => (
                  <p key={i} className="text-slate-600 leading-snug mb-1">• {r}</p>
                )) || <p className="text-slate-500">Sesuai penugasan resmi Kasatker</p>}
              </div>
            </div>
          </div>

          {/* Widyaiswara Pengampu (Matching Matrix) */}
          {/* Tim Widyaiswara Pengampu Resmi TA 2027 (Azas Keberimbangan TNI - Sipil) */}
          {(() => {
            const bal = getProgramTniSipilBalance(program.id, storedAssignments);

            return (
              <div className="p-4 sm:p-5 rounded-xl bg-slate-900 text-white space-y-4 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
                      <Users className="w-4 h-4 text-amber-400" />
                      <span>Tim Pengampu &amp; Rekomendasi Pimpinan Kursus TA 2027</span>
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Kolaborasi instruktur Militer (TNI), Sipil (PNS), &amp; Pemateri Eksternal • Plt. Kapuspimjemenhan: Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      <Shield className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{bal.statusLabel}</span>
                    </span>
                    <button
                      onClick={() => onOpenAssignLecturer(program, false)}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition cursor-pointer"
                    >
                      + Penugasan WI
                    </button>
                    <button
                      onClick={() => onOpenAssignLecturer(program, true)}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-xs transition cursor-pointer"
                    >
                      + Pemateri Eksternal
                    </button>
                  </div>
                </div>

                {/* Rekomendasi Kakursus (Muda/Madya/Utama) & Wakakursus (Pertama/Muda/Madya/Utama) — Bisa Edit Manual */}
                {leadershipRec && (
                  <div className="space-y-2.5">
                    {onSaveLeadershipOverride && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-300 font-medium">
                          Penetapan Pimpinan Kursus: Kakursus ({KAKURSUS_REQUIREMENT_SHORT}) &amp; Wakakursus ({WAKAKURSUS_REQUIREMENT_SHORT})
                        </span>
                        <div className="flex items-center gap-2">
                          {(leadershipRec.isKakursusManual || leadershipRec.isWakakursusManual) && onClearLeadershipOverride && (
                            <button
                              type="button"
                              onClick={() => onClearLeadershipOverride(program.id, 'both')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Kembalikan Otomatis</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingLeadership(prev => !prev)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                              editingLeadership
                                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                : 'bg-slate-800 text-white border border-slate-700 hover:bg-slate-700'
                            }`}
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{editingLeadership ? 'Selesai Edit Manual' : 'Edit Manual Kakursus/Waka'}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className={`p-3.5 rounded-xl bg-slate-800/90 border space-y-1.5 ${
                        leadershipRec.kakursus.meetsGradeRequirement === false ? 'border-red-500/70' : 'border-amber-500/40'
                      }`}>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-amber-300 flex items-center gap-1.5">
                            <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>Rekomendasi Kakursus</span>
                          </span>
                          <span className="font-semibold text-amber-200 whitespace-nowrap">
                            WI Ahli {leadershipRec.kakursus.grade} · {leadershipRec.isKakursusManual ? 'Manual' : 'Otomatis'}
                          </span>
                        </div>
                        {editingLeadership && onSaveLeadershipOverride ? (
                          <div className="space-y-1.5 pt-0.5">
                            <select
                              aria-label={`Pilih Kakursus (${KAKURSUS_REQUIREMENT_LABEL})`}
                              value={leadershipRec.kakursus.lecturerId}
                              onChange={(e) =>
                                onSaveLeadershipOverride(program.id, {
                                  kakursusLecturerId: Number(e.target.value)
                                })
                              }
                              className={`w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border text-xs text-white font-semibold focus:outline-none ${
                                leadershipRec.kakursus.meetsGradeRequirement === false
                                  ? 'border-red-500 focus:border-red-400'
                                  : 'border-slate-600 focus:border-amber-400'
                              }`}
                            >
                              {!isEligibleForKakursus(leadershipRec.kakursus.grade) && (
                                <optgroup label="Tidak Memenuhi Syarat Jenjang (Perlu Diganti)">
                                  <option value={leadershipRec.kakursus.lecturerId}>
                                    {leadershipRec.kakursus.name} · Ahli {leadershipRec.kakursus.grade} (Tidak Sesuai)
                                  </option>
                                </optgroup>
                              )}
                              {utamaLecturers.length > 0 && (
                                <optgroup label="WI Ahli Utama">
                                  {utamaLecturers.map(l => (
                                    <option key={l.id} value={l.id}>
                                      {l.name} ({l.category})
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              <optgroup label="WI Ahli Madya">
                                {madyaLecturers.map(l => (
                                  <option key={l.id} value={l.id}>
                                    {l.name} ({l.category})
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="WI Ahli Muda">
                                {mudaLecturers.map(l => (
                                  <option key={l.id} value={l.id}>
                                    {l.name} ({l.category})
                                  </option>
                                ))}
                              </optgroup>
                            </select>
                            {leadershipRec.isKakursusManual && leadershipRec.autoKakursus && (
                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                                <span className="truncate">Rekomendasi awal: {leadershipRec.autoKakursus.name}</span>
                                {onClearLeadershipOverride && (
                                  <button
                                    type="button"
                                    onClick={() => onClearLeadershipOverride(program.id, 'kakursus')}
                                    className="text-amber-300 hover:underline font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Reset
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectLecturer?.(leadershipRec.kakursus.lecturerId);
                            }}
                            className="font-bold text-sm text-white hover:text-amber-300 hover:underline text-left block cursor-pointer"
                          >
                            {leadershipRec.kakursus.name}
                          </button>
                        )}
                        {leadershipRec.kakursus.meetsGradeRequirement === false && (
                          <div className="text-[10px] font-semibold text-red-300 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{leadershipRec.kakursus.gradeRequirementNote}</span>
                          </div>
                        )}
                        <div className="text-[11px] text-slate-300">
                          {leadershipRec.kakursus.rankTitle} · {leadershipRec.kakursus.category}
                        </div>
                        <div className="text-[10px] text-slate-400">{leadershipRec.kakursus.reason}</div>
                      </div>

                      <div className={`p-3.5 rounded-xl bg-slate-800/90 border space-y-1.5 ${
                        leadershipRec.wakakursus.meetsGradeRequirement === false ? 'border-red-500/70' : 'border-blue-500/40'
                      }`}>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-blue-300 flex items-center gap-1.5">
                            <Shield className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            <span>Rekomendasi Wakakursus</span>
                          </span>
                          <span className="font-semibold text-blue-200 whitespace-nowrap">
                            WI Ahli {leadershipRec.wakakursus.grade} · {leadershipRec.isWakakursusManual ? 'Manual' : 'Otomatis'}
                          </span>
                        </div>
                        {editingLeadership && onSaveLeadershipOverride ? (
                          <div className="space-y-1.5 pt-0.5">
                            <select
                              aria-label={`Pilih Wakakursus (${WAKAKURSUS_REQUIREMENT_LABEL})`}
                              value={leadershipRec.wakakursus.lecturerId}
                              onChange={(e) =>
                                onSaveLeadershipOverride(program.id, {
                                  wakakursusLecturerId: Number(e.target.value)
                                })
                              }
                              className={`w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border text-xs text-white font-semibold focus:outline-none ${
                                leadershipRec.wakakursus.meetsGradeRequirement === false
                                  ? 'border-red-500 focus:border-red-400'
                                  : 'border-slate-600 focus:border-blue-400'
                              }`}
                            >
                              {!isEligibleForWakakursus(leadershipRec.wakakursus.grade) && (
                                <optgroup label="Tidak Memenuhi Syarat Jenjang (Perlu Diganti)">
                                  <option value={leadershipRec.wakakursus.lecturerId}>
                                    {leadershipRec.wakakursus.name} · Ahli {leadershipRec.wakakursus.grade} (Tidak Sesuai)
                                  </option>
                                </optgroup>
                              )}
                              <optgroup label="WI Ahli Pertama">
                                {pertamaLecturers.map(l => (
                                  <option key={l.id} value={l.id}>
                                    {l.name} ({l.category})
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="WI Ahli Muda">
                                {mudaLecturers.map(l => (
                                  <option key={l.id} value={l.id}>
                                    {l.name} ({l.category})
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="WI Ahli Madya">
                                {madyaLecturers.map(l => (
                                  <option key={l.id} value={l.id}>
                                    {l.name} ({l.category})
                                  </option>
                                ))}
                              </optgroup>
                              {utamaLecturers.length > 0 && (
                                <optgroup label="WI Ahli Utama">
                                  {utamaLecturers.map(l => (
                                    <option key={l.id} value={l.id}>
                                      {l.name} ({l.category})
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                            {leadershipRec.isWakakursusManual && leadershipRec.autoWakakursus && (
                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                                <span className="truncate">Rekomendasi awal: {leadershipRec.autoWakakursus.name}</span>
                                {onClearLeadershipOverride && (
                                  <button
                                    type="button"
                                    onClick={() => onClearLeadershipOverride(program.id, 'wakakursus')}
                                    className="text-blue-300 hover:underline font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Reset
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectLecturer?.(leadershipRec.wakakursus.lecturerId);
                            }}
                            className="font-bold text-sm text-white hover:text-blue-300 hover:underline text-left block cursor-pointer"
                          >
                            {leadershipRec.wakakursus.name}
                          </button>
                        )}
                        {leadershipRec.wakakursus.meetsGradeRequirement === false && (
                          <div className="text-[10px] font-semibold text-red-300 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{leadershipRec.wakakursus.gradeRequirementNote}</span>
                          </div>
                        )}
                        <div className="text-[11px] text-slate-300">
                          {leadershipRec.wakakursus.rankTitle} · {leadershipRec.wakakursus.category}
                        </div>
                        <div className="text-[10px] text-slate-400">{leadershipRec.wakakursus.reason}</div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Kolom Pengampu TNI */}
                  <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-700/80">
                      <span className="text-xs font-bold text-blue-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                        Unsur Militer (TNI): {bal.tniCount} Orang
                        {bal.tniInstructors.filter(i => i.role === 'Cadangan').length > 0 && (
                          <span className="text-[10px] text-amber-300 font-semibold tabular-nums">
                            (+{bal.tniInstructors.filter(i => i.role === 'Cadangan').length} Cadangan)
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] text-blue-200/70 font-mono">Satker: Puspimjemenhan</span>
                    </div>

                    {bal.tniInstructors.length > 0 ? (
                      <div className="space-y-2">
                        {bal.tniInstructors.map((ins, idx) => {
                          const lecObj = LECTURERS_DATA.find(l => l.id === ins.id);
                          const std = getWiGradeStandard(lecObj?.grade || 'Madya');
                          return (
                            <div key={idx} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-700 text-xs space-y-1">
                              <div className="flex items-start justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onSelectLecturer?.(ins.id);
                                  }}
                                  className="font-bold text-amber-300 hover:text-amber-200 hover:underline leading-tight text-left cursor-pointer"
                                  title="Klik Hyperlink untuk membuka profil data Widyaiswara ini"
                                >
                                  {ins.name}
                                </button>
                                <div className="flex items-center gap-1 shrink-0">
                                  {ins.role && ins.role !== 'Utama' && (
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${
                                      ins.role === 'Cadangan'
                                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                                        : 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                                    }`}>
                                      {ins.role}
                                    </span>
                                  )}
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                    Ahli {std.gradeKey}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-900/50 text-blue-300 border border-blue-700/50 font-medium">TNI</span>
                                  {ins.assignmentId && onRemoveAssignment && (
                                    <button
                                      type="button"
                                      onClick={() => onRemoveAssignment(ins.assignmentId!)}
                                      className="p-0.5 rounded text-slate-400 hover:text-red-300 hover:bg-red-950/60 transition cursor-pointer"
                                      title="Hapus penugasan ini"
                                      aria-label={`Hapus penugasan ${ins.name}`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-400">{ins.rankTitle} • Puspimjemenhan BPSDM Han Kemhan RI</div>
                              <div className="text-[10px] text-slate-300 bg-slate-950/60 px-2 py-1 rounded border border-slate-800 leading-snug">
                                <span className="text-amber-300 font-semibold">Luaran Khas:</span> {std.luaranOutput}
                              </div>
                              <div className="text-[11px] text-amber-300 font-medium pt-1 border-t border-slate-800/80 mt-1 flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenHanjarForSubject?.(ins.subject, program.id, ins.name)}
                                  className="flex items-center gap-1 hover:underline text-left cursor-pointer truncate"
                                  title="Klik untuk membuka/embed Bahan Ajar (Hanjar) Google Drive materi ini"
                                >
                                  <BookOpen className="w-3 h-3 text-amber-400 shrink-0" />
                                  <span className="truncate">{ins.subject}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenHanjarForSubject?.(ins.subject, program.id, ins.name)}
                                  className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                                >
                                  <FolderOpen className="w-2.5 h-2.5" />
                                  <span>Hanjar Drive</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-amber-400 italic py-2">Belum ada pengampu unsur TNI.</p>
                    )}
                  </div>

                  {/* Kolom Pengampu Sipil (PNS Kemhan) */}
                  <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-700/80">
                      <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                        Unsur Sipil (PNS Kemhan): {bal.sipilCount} Orang
                        {bal.sipilInstructors.filter(i => i.role === 'Cadangan').length > 0 && (
                          <span className="text-[10px] text-amber-300 font-semibold tabular-nums">
                            (+{bal.sipilInstructors.filter(i => i.role === 'Cadangan').length} Cadangan)
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] text-emerald-200/70 font-mono">Satker: Puspimjemenhan</span>
                    </div>

                    {bal.sipilInstructors.length > 0 ? (
                      <div className="space-y-2">
                        {bal.sipilInstructors.map((ins, idx) => {
                          const lecObj = LECTURERS_DATA.find(l => l.id === ins.id);
                          const std = getWiGradeStandard(lecObj?.grade || 'Muda');
                          return (
                            <div key={idx} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-700 text-xs space-y-1">
                              <div className="flex items-start justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onSelectLecturer?.(ins.id);
                                  }}
                                  className="font-bold text-emerald-300 hover:text-emerald-200 hover:underline leading-tight text-left cursor-pointer"
                                  title="Klik Hyperlink untuk membuka profil data Widyaiswara ini"
                                >
                                  {ins.name}
                                </button>
                                <div className="flex items-center gap-1 shrink-0">
                                  {ins.role && ins.role !== 'Utama' && (
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${
                                      ins.role === 'Cadangan'
                                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                                        : 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                                    }`}>
                                      {ins.role}
                                    </span>
                                  )}
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                    Ahli {std.gradeKey}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-900/50 text-emerald-300 border border-emerald-700/50 font-medium">PNS</span>
                                  {ins.assignmentId && onRemoveAssignment && (
                                    <button
                                      type="button"
                                      onClick={() => onRemoveAssignment(ins.assignmentId!)}
                                      className="p-0.5 rounded text-slate-400 hover:text-red-300 hover:bg-red-950/60 transition cursor-pointer"
                                      title="Hapus penugasan ini"
                                      aria-label={`Hapus penugasan ${ins.name}`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-400">{ins.rankTitle} • Puspimjemenhan BPSDM Han Kemhan RI</div>
                              <div className="text-[10px] text-slate-300 bg-slate-950/60 px-2 py-1 rounded border border-slate-800 leading-snug">
                                <span className="text-emerald-300 font-semibold">Luaran Khas:</span> {std.luaranOutput}
                              </div>
                              <div className="text-[11px] text-emerald-300 font-medium pt-1 border-t border-slate-800/80 mt-1 flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenHanjarForSubject?.(ins.subject, program.id, ins.name)}
                                  className="flex items-center gap-1 hover:underline text-left cursor-pointer truncate"
                                  title="Klik untuk membuka/embed Bahan Ajar (Hanjar) Google Drive materi ini"
                                >
                                  <BookOpen className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span className="truncate">{ins.subject}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenHanjarForSubject?.(ins.subject, program.id, ins.name)}
                                  className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                                >
                                  <FolderOpen className="w-2.5 h-2.5" />
                                  <span>Hanjar Drive</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-amber-400 italic py-2">Belum ada pengampu unsur Sipil PNS.</p>
                    )}
                  </div>
                </div>

                {/* Alokasi Pemateri Eksternal (Luar Satker) */}
                {bal.externalInstructors && bal.externalInstructors.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-300">
                        Alokasi Pemateri Eksternal (Di Luar Satker Puspimjemenhan BPSDM Han Kemhan RI): {bal.externalCount} Narasumber
                        {bal.externalInstructors.filter(i => i.role === 'Cadangan').length > 0 && (
                          <span className="ml-1.5 text-[10px] text-amber-200 font-semibold tabular-nums">
                            (+{bal.externalInstructors.filter(i => i.role === 'Cadangan').length} Cadangan)
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {bal.externalInstructors.map((ext, eIdx) => (
                        <div key={ext.assignmentId || eIdx} className="p-2.5 rounded-lg bg-slate-900 border border-amber-500/30 text-xs">
                          <div className="flex items-start justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectLecturer?.(ext.id);
                              }}
                              className="font-bold text-amber-300 hover:underline text-left cursor-pointer"
                            >
                              {ext.name}
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              {ext.role && ext.role !== 'Utama' && (
                                <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${
                                  ext.role === 'Cadangan'
                                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                                    : 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                                }`}>
                                  {ext.role}
                                </span>
                              )}
                              {ext.assignmentId && onRemoveAssignment && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveAssignment(ext.assignmentId!)}
                                  className="p-0.5 rounded text-slate-400 hover:text-red-300 hover:bg-red-950/60 transition cursor-pointer"
                                  title="Hapus penugasan ini"
                                  aria-label={`Hapus penugasan ${ext.name}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="text-[10px] text-slate-300">Instansi: <strong>{ext.institution}</strong> ({ext.rankTitle})</div>
                          <div className="text-[11px] text-white font-medium mt-1">Materi: {ext.subject}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Additional relevant candidates */}
                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                  <span className="tabular-nums">
                    Widyaiswara cadangan/kompeten lainnya:{' '}
                    {relevantLecturers.length > 0
                      ? relevantLecturers.slice(0, 3).map(w => `${w.lecturer.name} (${w.fit.fitPercent}%)`).join(' · ')
                      : 'Disarankan narasumber Satker eksternal untuk materi inti ini'}
                  </span>
                  <span className="text-slate-500 font-mono">Satker: Puspimjemenhan BPSDM Han Kemhan RI</span>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onPrintSyllabus(program)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-300 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Silabus Resmi</span>
            </button>
            {onOpenSubMateriMapping && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSubMateriMapping(program);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold border border-amber-300 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Layers className="w-4 h-4 text-amber-700" />
                <span>Mapping Sub-Sub Materi</span>
              </button>
            )}
            {onOpenRundownForProgram && (
              <button
                onClick={() => {
                  onClose();
                  onOpenRundownForProgram(program);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold border border-slate-700 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Susun Rundown Otomatis Diklat Ini</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onCheckEligibility(program);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-xs cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Cek Kelayakan Saya untuk Diklat Ini</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs transition cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
