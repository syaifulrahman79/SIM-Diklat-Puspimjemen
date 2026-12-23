/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Header, ActiveTab } from './components/Header.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { CatalogView } from './components/CatalogView.tsx';
import { SubMateriMappingView } from './components/SubMateriMappingView.tsx';
import { PermenPanrbAuditView } from './components/PermenPanrbAuditView.tsx';
import { ProgramDetailModal } from './components/ProgramDetailModal.tsx';
import { EligibilityEngineView } from './components/EligibilityEngineView.tsx';
import { LecturersView } from './components/LecturersView.tsx';
import { AssignmentModal } from './components/AssignmentModal.tsx';
import { ScheduleCalendarView } from './components/ScheduleCalendarView.tsx';
import { AiAssistantView } from './components/AiAssistantView.tsx';
import { RegistrationSimView } from './components/RegistrationSimView.tsx';
import { OfficialPrintModal, PrintDocumentType } from './components/OfficialPrintModal.tsx';
import { GlobalSearchModal } from './components/GlobalSearchModal.tsx';
import { WiIdentificationFormView } from './components/WiIdentificationFormView.tsx';
import { RundownAcaraView } from './components/RundownAcaraView.tsx';
import { HanjarRepositoryView } from './components/HanjarRepositoryView.tsx';
import { HanjarDriveModal } from './components/HanjarDriveModal.tsx';
import { TrainingProgram, TRAINING_PROGRAMS } from './data/programsData.ts';
import {
  Lecturer,
  LecturerPreference,
  getStoredLecturerPreferences,
  saveLecturerPreference,
  replaceLecturerPreferencesMap,
  resetDefaultLecturerPreferences
} from './data/lecturersData.ts';
import {
  getStoredHanjarDocuments,
  HanjarDocument
} from './data/hanjarStore.ts';
import { 
  getStoredAssignments, 
  saveAssignments, 
  resetToBalancedAssignments,
  detectAllAssignmentConflicts, 
  getWorkloadDistributionSummary,
  AssignmentRecord,
  AssignmentSpeakerRole,
  ProgramLeadershipOverride,
  getStoredLeadershipOverrides,
  saveLeadershipOverride,
  clearLeadershipOverride,
  resetAllLeadershipOverrides
} from './data/assignmentStore.ts';
import {
  SubMateriOverride,
  SubMateriBackupSlot,
  SubMateriMappingRow,
  SpeakerSlotRole,
  getStoredSubMateriOverrides,
  saveSubMateriOverride,
  saveSubMateriBackupSlots,
  clearSubMateriOverride,
  clearSubMateriPrimaryOverride,
  autoFillProgramBackupSlots,
  clearProgramSubMateriOverrides,
  resetAllSubMateriOverrides
} from './data/subMateriMappingStore.ts';
import { Building, Award, Scale, CheckCircle2, X, Printer, Users, AlertTriangle } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedProgram, setSelectedProgram] = useState<TrainingProgram | null>(null);
  const [presetProgramForEligibility, setPresetProgramForEligibility] = useState<TrainingProgram | null>(null);

  // Hyperlink navigation states
  const [focusedLecturerId, setFocusedLecturerId] = useState<number | null>(null);
  const [scheduleMode, setScheduleMode] = useState<'calendar' | 'wi-timetable'>('calendar');
  const [timetableLecturerId, setTimetableLecturerId] = useState<number | null>(null);
  const [rundownProgram, setRundownProgram] = useState<TrainingProgram | null>(null);
  const [mappingProgramId, setMappingProgramId] = useState<number | null>(null);
  const [autoBalanceNotice, setAutoBalanceNotice] = useState<string | null>(null);
  const [actionErrorNotice, setActionErrorNotice] = useState<string | null>(null);

  // Bahan Ajar (Hanjar) Google Drive Repository & Modal state
  const [hanjarDocs, setHanjarDocs] = useState<HanjarDocument[]>(() => getStoredHanjarDocuments());
  const [hanjarModalTarget, setHanjarModalTarget] = useState<{
    open: boolean;
    subjectName: string;
    programId?: number;
    lecturerName?: string;
  }>({
    open: false,
    subjectName: '',
  });

  const handleOpenHanjarForSubject = (subjectName: string, programId?: number, lecturerName?: string) => {
    setHanjarModalTarget({
      open: true,
      subjectName,
      programId,
      lecturerName,
    });
  };

  // Global Omnibar Search modal state
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  // Keyboard shortcut for search (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Preferences, Assignments & Conflicts state (Single Source of Truth)
  const [preferencesMap, setPreferencesMap] = useState<Record<number, LecturerPreference>>(() =>
    getStoredLecturerPreferences()
  );
  const [assignments, setAssignments] = useState<AssignmentRecord[]>(() => getStoredAssignments());
  const [leadershipOverrides, setLeadershipOverrides] = useState<Record<number, ProgramLeadershipOverride>>(() =>
    getStoredLeadershipOverrides()
  );
  const [subMateriOverrides, setSubMateriOverrides] = useState<Record<string, SubMateriOverride>>(() =>
    getStoredSubMateriOverrides()
  );
  const conflicts = useMemo(() => detectAllAssignmentConflicts(assignments), [assignments]);

  const handleOpenSubMateriMapping = (prog?: TrainingProgram | null) => {
    setSelectedProgram(null);
    setMappingProgramId(prog ? prog.id : null);
    setActiveTab('submateri-mapping');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveLeadershipOverride = (
    programId: number,
    patch: { kakursusLecturerId?: number; wakakursusLecturerId?: number; note?: string }
  ) => {
    setLeadershipOverrides(saveLeadershipOverride(programId, patch));
  };

  const handleClearLeadershipOverride = (
    programId: number,
    role?: 'kakursus' | 'wakakursus' | 'both'
  ) => {
    setLeadershipOverrides(clearLeadershipOverride(programId, role));
  };

  const handleResetAllLeadershipOverrides = () => {
    setLeadershipOverrides(resetAllLeadershipOverrides());
  };

  const handleSaveSubMateriOverride = (entry: Omit<SubMateriOverride, 'updatedAt'>) => {
    setSubMateriOverrides(saveSubMateriOverride(entry));
  };

  const handleClearSubMateriOverride = (key: string) => {
    setSubMateriOverrides(clearSubMateriOverride(key));
  };

  const handleClearProgramSubMateriOverrides = (programId: number) => {
    setSubMateriOverrides(clearProgramSubMateriOverrides(programId));
  };

  const handleResetAllSubMateriOverrides = () => {
    setSubMateriOverrides(resetAllSubMateriOverrides());
  };

  const handleSaveSubMateriBackupSlots = (
    key: string,
    programId: number,
    backupSlots: SubMateriBackupSlot[],
    primaryLecturerId?: number
  ) => {
    setSubMateriOverrides(saveSubMateriBackupSlots(key, programId, backupSlots, primaryLecturerId));
  };

  const handleClearSubMateriPrimaryOverride = (key: string) => {
    setSubMateriOverrides(clearSubMateriPrimaryOverride(key));
  };

  const handleAutoFillProgramBackupSlots = (
    rows: SubMateriMappingRow[],
    mode: 'fill-empty' | 'overwrite' = 'fill-empty',
    defaultRole: SpeakerSlotRole = 'Cadangan'
  ) => {
    setSubMateriOverrides(autoFillProgramBackupSlots(rows, mode, defaultRole));
  };

  const handleUpdateAssignments = (nextAssignments: AssignmentRecord[], notice?: string) => {
    setAssignments(nextAssignments);
    saveAssignments(nextAssignments);
    if (notice) {
      setAutoBalanceNotice(notice);
    }
  };

  const handleSavePreference = (pref: LecturerPreference) => {
    saveLecturerPreference(pref);
    setPreferencesMap({ ...getStoredLecturerPreferences() });
  };

  const handleReplacePreferencesMap = (nextMap: Record<number, LecturerPreference>) => {
    replaceLecturerPreferencesMap(nextMap);
    setPreferencesMap({ ...nextMap });
  };

  const handleResetPreferences = (): Record<number, LecturerPreference> => {
    const defaults = resetDefaultLecturerPreferences();
    setPreferencesMap({ ...defaults });
    return defaults;
  };

  // Assignment Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<{
    lecturer?: Lecturer;
    program?: TrainingProgram;
    isExternal?: boolean;
    initialSubject?: string;
    initialRole?: AssignmentSpeakerRole;
  }>({});

  // Print modal state
  const [printModalState, setPrintModalState] = useState<{
    open: boolean;
    type: PrintDocumentType;
    program?: TrainingProgram | null;
    eligibilityData?: any;
    proposalData?: any;
    workloadData?: any;
    specificLecturer?: Lecturer | null;
  }>({
    open: false,
    type: 'syllabus'
  });

  const handleOpenAssignModal = (
    lecturer?: Lecturer,
    program?: TrainingProgram,
    isExternal?: boolean,
    initialSubject?: string,
    initialRole?: AssignmentSpeakerRole
  ) => {
    setAssignTarget({ lecturer, program, isExternal, initialSubject, initialRole });
    setAssignModalOpen(true);
  };

  // Hyperlink navigation handler for Widyaiswara or External Speaker
  const handleNavigateToLecturer = (lecturerId: number, destination: 'lecturers' | 'wi-form' = 'lecturers') => {
    setFocusedLecturerId(lecturerId);
    setActiveTab(destination);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Hyperlink navigation handler for Rundown Acara
  const handleOpenRundownForProgram = (prog: TrainingProgram) => {
    setRundownProgram(prog);
    setActiveTab('rundown');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Hyperlink navigation handler for per-WI Timetable
  const handleOpenTimetableForLecturer = (lecId?: number) => {
    setScheduleMode('wi-timetable');
    if (typeof lecId === 'number' && lecId > 0) {
      setTimetableLecturerId(lecId);
    }
    setActiveTab('schedule');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAssignment = (newRecord: AssignmentRecord) => {
    const normSubj = newRecord.subject.trim().toLowerCase();
    const sameSubject = assignments.filter(
      a => a.programId === newRecord.programId &&
           a.subject.trim().toLowerCase() === normSubj
    );

    if (sameSubject.some(a => a.lecturerId === newRecord.lecturerId)) {
      setActionErrorNotice(
        `PENUGASAN DITOLAK: ${newRecord.lecturerName} sudah terdaftar pada mata pelatihan "${newRecord.subject}" di program ini.`
      );
      return;
    }

    const nextRole: AssignmentSpeakerRole = newRecord.role || 'Utama';
    if (nextRole === 'Utama') {
      const existingPrimary = sameSubject.find(a => !a.role || a.role === 'Utama');
      if (existingPrimary) {
        setActionErrorNotice(
          `PENUGASAN DITOLAK: Slot pemateri utama "${newRecord.subject}" sudah diampu oleh ${existingPrimary.lecturerName}. Pilih peran Cadangan / Pendamping atau gunakan tombol Alihkan Slot Utama.`
        );
        return;
      }
    }

    setActionErrorNotice(null);
    const updated = [newRecord, ...assignments];
    setAssignments(updated);
    saveAssignments(updated);
  };

  const handleReassignAssignment = (existingId: string, newRecord: AssignmentRecord) => {
    const updated = assignments.map(a => a.id === existingId ? newRecord : a);
    setAssignments(updated);
    saveAssignments(updated);
  };

  const handleRemoveAssignment = (id: string) => {
    const updated = assignments.filter(a => a.id !== id);
    setAssignments(updated);
    saveAssignments(updated);
  };

  const handleCheckEligibilityForProgram = (prog: TrainingProgram) => {
    setPresetProgramForEligibility(prog);
    setActiveTab('eligibility');
  };

  const handlePrintSyllabus = (prog: TrainingProgram) => {
    setPrintModalState({
      open: true,
      type: 'syllabus',
      program: prog
    });
  };

  const handlePrintOfficialRecommendation = (profile: any, results: any) => {
    setPrintModalState({
      open: true,
      type: 'eligibility',
      eligibilityData: { profile, results }
    });
  };

  const handlePrintOfficialProposal = (letterPayload: any) => {
    setPrintModalState({
      open: true,
      type: 'proposal',
      proposalData: letterPayload
    });
  };

  const handleApplyBalancedSchedule = () => {
    const balanced = resetToBalancedAssignments(preferencesMap);
    setAssignments(balanced);
    const summary = getWorkloadDistributionSummary(balanced, preferencesMap);
    setAutoBalanceNotice(
      `Otomatis Keberimbangan Tugas & JP Berhasil Diterapkan! Seluruh ${summary.totalLecturers} Widyaiswara (${summary.totalTniLecturers} TNI & ${summary.totalSipilLecturers} PNS) + Satker Pemateri Eksternal telah didistribusikan merata: ${summary.totalAssignedJp} JP total (${summary.averageJpPerLecturer} JP/WI, ${summary.jpBalanceIndexPercent}% seimbang jam, ${summary.balanceIndexPercent}% seimbang kuota, ${summary.tniSipilSynergyRatePercent}% Sinergi TNI-Sipil di 43 Diklat, 0 Benturan Jadwal).`
    );
  };

  const handlePrintWorkloadReport = (summary: any) => {
    setPrintModalState({
      open: true,
      type: 'workload-report',
      workloadData: summary
    });
  };

  const handleOpenWiPrintModal = (type: PrintDocumentType, specificLecturer?: Lecturer, program?: TrainingProgram) => {
    setPrintModalState({
      open: true,
      type: type,
      workloadData: getWorkloadDistributionSummary(assignments, preferencesMap),
      specificLecturer: specificLecturer || null,
      program: program || null
    });
  };

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Header Bar */}
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        conflictCount={conflicts.length} 
        onOpenSearch={() => setSearchModalOpen(true)}
        onOpenPrintRecap={() => handleOpenWiPrintModal('workload-report')}
        onTriggerAutoBalance={handleApplyBalancedSchedule}
      />

      {/* Global Auto-Balance Confirmation Banner with Interactive Hyperlinks */}
      {autoBalanceNotice && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 text-white border-2 border-emerald-400 shadow-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-3 max-w-4xl">
              <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-emerald-300 text-xs sm:text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>FITUR OTOMATIS KEBERIMBANGAN TUGAS AKTIF</span>
                </div>
                <p className="text-slate-200 mt-0.5 leading-relaxed">
                  {autoBalanceNotice}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setActiveTab('lecturers');
                  setAutoBalanceNotice(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Lihat Distribusi WI</span>
              </button>
              <button
                onClick={() => {
                  handleOpenWiPrintModal('workload-report');
                  setAutoBalanceNotice(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Rekap Resmi</span>
              </button>
              <button
                onClick={() => setAutoBalanceNotice(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Tutup Notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Error Banner */}
      {actionErrorNotice && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 text-red-950 flex items-center justify-between gap-3 text-xs shadow-sm">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span className="font-semibold">{actionErrorNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionErrorNotice(null)}
              className="p-1 rounded-lg text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
              title="Tutup Peringatan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6">
        {activeTab === 'dashboard' && (
          <DashboardView 
            setActiveTab={setActiveTab} 
            onSelectProgram={setSelectedProgram}
            conflictCount={conflicts.length}
            onOpenPrintRecap={(docType) => handleOpenWiPrintModal(docType || 'workload-report')}
            onTriggerAutoBalance={handleApplyBalancedSchedule}
            assignments={assignments}
            preferencesMap={preferencesMap}
            subMateriOverrides={subMateriOverrides}
            onNavigateToLecturer={(lecId, dest) => handleNavigateToLecturer(lecId, dest || 'lecturers')}
            onOpenRundownForProgram={handleOpenRundownForProgram}
            onOpenWiTimetable={handleOpenTimetableForLecturer}
          />
        )}

        {activeTab === 'wi-form' && (
          <WiIdentificationFormView 
            assignments={assignments}
            preferencesMap={preferencesMap}
            leadershipOverrides={leadershipOverrides}
            initialLecturerId={focusedLecturerId}
            onAssignmentsUpdated={(newAsgs) => handleUpdateAssignments(newAsgs)}
            onUpdateAssignments={handleUpdateAssignments}
            onSavePreference={handleSavePreference}
            onReplacePreferencesMap={handleReplacePreferencesMap}
            onOpenPrintModal={handleOpenWiPrintModal}
            onSelectProgram={setSelectedProgram}
            onSelectLecturerProfile={(lecId) => handleNavigateToLecturer(lecId, 'lecturers')}
          />
        )}

        {activeTab === 'rundown' && (
          <RundownAcaraView 
            assignments={assignments}
            initialProgram={rundownProgram}
            onNavigateToLecturer={(lecId) => handleNavigateToLecturer(lecId, 'lecturers')}
            onSelectProgramDetail={(prog) => setSelectedProgram(prog)}
            onOpenHanjarForSubject={handleOpenHanjarForSubject}
          />
        )}

        {activeTab === 'hanjar' && (
          <HanjarRepositoryView
            onOpenHanjarModal={handleOpenHanjarForSubject}
            onSelectProgram={setSelectedProgram}
            hanjarDocs={hanjarDocs}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogView 
            assignments={assignments}
            preferencesMap={preferencesMap}
            leadershipOverrides={leadershipOverrides}
            onSelectProgram={setSelectedProgram}
            onCheckEligibilityForProgram={handleCheckEligibilityForProgram}
            onSelectLecturer={(lecId) => handleNavigateToLecturer(lecId, 'lecturers')}
            onOpenSubMateriMapping={handleOpenSubMateriMapping}
          />
        )}

        {activeTab === 'submateri-mapping' && (
          <SubMateriMappingView
            assignments={assignments}
            preferencesMap={preferencesMap}
            leadershipOverrides={leadershipOverrides}
            subMateriOverrides={subMateriOverrides}
            initialProgramId={mappingProgramId}
            onSaveLeadershipOverride={handleSaveLeadershipOverride}
            onClearLeadershipOverride={handleClearLeadershipOverride}
            onResetAllLeadershipOverrides={handleResetAllLeadershipOverrides}
            onSaveSubMateriOverride={handleSaveSubMateriOverride}
            onClearSubMateriOverride={handleClearSubMateriOverride}
            onClearSubMateriPrimaryOverride={handleClearSubMateriPrimaryOverride}
            onSaveSubMateriBackupSlots={handleSaveSubMateriBackupSlots}
            onAutoFillProgramBackupSlots={handleAutoFillProgramBackupSlots}
            onClearProgramSubMateriOverrides={handleClearProgramSubMateriOverrides}
            onResetAllSubMateriOverrides={handleResetAllSubMateriOverrides}
            onSelectLecturer={(lecId) => handleNavigateToLecturer(lecId, 'lecturers')}
            onSelectProgram={setSelectedProgram}
            onOpenPrintMapping={(prog) =>
              handleOpenWiPrintModal('submateri-mapping', undefined, prog || undefined)
            }
          />
        )}

        {activeTab === 'compliance' && (
          <PermenPanrbAuditView
            assignments={assignments}
            preferencesMap={preferencesMap}
            subMateriOverrides={subMateriOverrides}
            onNavigateToLecturer={(lecId) => handleNavigateToLecturer(lecId, 'lecturers')}
            onSelectProgram={setSelectedProgram}
            onOpenPrintAudit={() => handleOpenWiPrintModal('compliance-audit')}
            onOpenSubMateriMapping={handleOpenSubMateriMapping}
          />
        )}

        {activeTab === 'eligibility' && (
          <EligibilityEngineView 
            onSelectProgram={setSelectedProgram}
            presetProgram={presetProgramForEligibility}
            onPrintOfficialRecommendation={handlePrintOfficialRecommendation}
          />
        )}

        {activeTab === 'lecturers' && (
          <LecturersView 
            assignments={assignments}
            preferencesMap={preferencesMap}
            conflicts={conflicts}
            focusedLecturerId={focusedLecturerId}
            onClearFocusedLecturer={() => setFocusedLecturerId(null)}
            onOpenAssignModal={handleOpenAssignModal}
            onRemoveAssignment={handleRemoveAssignment}
            onUpdateAssignments={handleUpdateAssignments}
            onSavePreference={handleSavePreference}
            onReplacePreferencesMap={handleReplacePreferencesMap}
            onResetPreferences={handleResetPreferences}
            onApplyBalancedSchedule={handleApplyBalancedSchedule}
            onPrintWorkloadReport={handlePrintWorkloadReport}
            onSelectProgramById={(id) => {
              const p = TRAINING_PROGRAMS.find(prog => prog.id === id);
              if (p) setSelectedProgram(p);
            }}
            onOpenWiFormForLecturer={(lecId) => handleNavigateToLecturer(lecId, 'wi-form')}
            onOpenHanjarForSubject={handleOpenHanjarForSubject}
            onOpenComplianceAudit={() => {
              setActiveTab('compliance');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenTimetableForLecturer={handleOpenTimetableForLecturer}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleCalendarView 
            onSelectProgram={setSelectedProgram}
            assignments={assignments}
            preferencesMap={preferencesMap}
            leadershipOverrides={leadershipOverrides}
            initialMode={scheduleMode}
            focusedLecturerId={timetableLecturerId}
            onModeChange={setScheduleMode}
            onSelectLecturer={(lecId) => handleNavigateToLecturer(lecId, 'lecturers')}
            onOpenRundownForProgram={handleOpenRundownForProgram}
            onOpenHanjarForSubject={(prog, subj) => handleOpenHanjarForSubject(subj, prog.id)}
            onOpenComplianceAudit={() => {
              setActiveTab('compliance');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPrintTimetable={(lec) => handleOpenWiPrintModal('wi-timetable', lec)}
            onOpenWiFormForLecturer={(lecId) => handleNavigateToLecturer(lecId, 'wi-form')}
          />
        )}

        {activeTab === 'registration' && (
          <RegistrationSimView 
            onPrintOfficialProposal={handlePrintOfficialProposal}
          />
        )}

        {activeTab === 'ai-assistant' && (
          <AiAssistantView />
        )}
      </main>

      {/* Program Detail Modal */}
      <ProgramDetailModal 
        program={selectedProgram}
        assignments={assignments}
        preferencesMap={preferencesMap}
        onClose={() => setSelectedProgram(null)}
        onCheckEligibility={handleCheckEligibilityForProgram}
        onOpenAssignLecturer={(prog, isExt, subj, role) =>
          handleOpenAssignModal(undefined, prog, isExt, subj, role)
        }
        onRemoveAssignment={handleRemoveAssignment}
        onPrintSyllabus={handlePrintSyllabus}
        onSelectLecturer={(lecId) => handleNavigateToLecturer(lecId, 'lecturers')}
        onOpenRundownForProgram={handleOpenRundownForProgram}
        onOpenHanjarForSubject={handleOpenHanjarForSubject}
        onOpenSubMateriMapping={handleOpenSubMateriMapping}
        leadershipOverrides={leadershipOverrides}
        onSaveLeadershipOverride={handleSaveLeadershipOverride}
        onClearLeadershipOverride={handleClearLeadershipOverride}
        hanjarDocs={hanjarDocs}
      />

      {/* Google Drive Hanjar Embed & Storage Modal */}
      {hanjarModalTarget.open && (
        <HanjarDriveModal
          subjectName={hanjarModalTarget.subjectName}
          programId={hanjarModalTarget.programId}
          defaultLecturerName={hanjarModalTarget.lecturerName}
          onClose={() => setHanjarModalTarget(prev => ({ ...prev, open: false }))}
          onHanjarUpdated={(updatedDocs) => setHanjarDocs(updatedDocs)}
        />
      )}

      {/* Assignment Modal */}
      {assignModalOpen && (
        <AssignmentModal 
          assignments={assignments}
          preferencesMap={preferencesMap}
          initialLecturer={assignTarget.lecturer}
          initialProgram={assignTarget.program}
          initialIsExternal={assignTarget.isExternal}
          initialSubject={assignTarget.initialSubject}
          initialRole={assignTarget.initialRole}
          onClose={() => setAssignModalOpen(false)}
          onSaveAssignment={handleSaveAssignment}
          onReassignAssignment={handleReassignAssignment}
        />
      )}

      {/* Print Document Modal */}
      {printModalState.open && (
        <OfficialPrintModal 
          type={printModalState.type}
          program={printModalState.program}
          eligibilityData={printModalState.eligibilityData}
          proposalData={printModalState.proposalData}
          workloadData={printModalState.workloadData}
          assignments={assignments}
          preferencesMap={preferencesMap}
          leadershipOverrides={leadershipOverrides}
          subMateriOverrides={subMateriOverrides}
          specificLecturer={printModalState.specificLecturer}
          onClose={() => setPrintModalState(prev => ({ ...prev, open: false }))}
        />
      )}

      {/* Global Command / Omnibar Search Modal with Hyperlink Deep-Linking */}
      <GlobalSearchModal 
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onSelectProgram={(prog) => {
          setSelectedProgram(prog);
        }}
        onNavigateToTab={(tab, extra) => {
          if (tab === 'schedule' && extra?.mode) {
            setScheduleMode(extra.mode);
          }
          setActiveTab(tab);
        }}
        onSelectLecturer={(lecId, destination) => {
          handleNavigateToLecturer(lecId, destination || 'lecturers');
        }}
        onOpenRundownForProgram={(prog) => {
          handleOpenRundownForProgram(prog);
        }}
        onOpenTimetableForLecturer={(lecId) => {
          handleOpenTimetableForLecturer(lecId);
        }}
      />

      {/* Footer */}
      <footer className="bg-slate-900 text-white border-t border-slate-800 py-8 px-4 sm:px-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-400">
          <div className="flex items-center space-x-3.5 text-left">
            <img
              src="/assets/aistudio/download_625c72b1.jpg"
              alt="Logo Puspimjemenhan BPSDM Han Kemhan RI"
              className="w-11 h-11 rounded-full object-cover border-2 border-amber-400 bg-white shrink-0"
            />
            <div>
              <p className="font-bold text-slate-100 text-sm">
                SIM-DIKLAT PUSPIMJEMENHAN BPSDM HAN KEMHAN RI
              </p>
              <p className="text-amber-300 text-xs font-semibold flex items-center gap-1.5 mt-0.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Plt. Kapuspimjemenhan: Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px]">
            <span className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-amber-400" />
              <span>Kampus Salemba: Jl. Salemba Raya 14, Jakarta Pusat</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-amber-400" />
              <span>Kampus Pondok Labu: Jl. RS Fatmawati No. 1, Jakarta Selatan</span>
            </span>
          </div>

          <div className="text-[11px] text-slate-500 text-center md:text-right">
            © 2027 Puspimjemenhan BPSDM Han Kemhan RI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
