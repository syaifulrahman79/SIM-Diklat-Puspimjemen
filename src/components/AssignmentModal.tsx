import React, { useState, useMemo, useEffect } from 'react';
import {
  TrainingProgram,
  TRAINING_PROGRAMS,
  getSubjectHierarchyDetails,
  getSubjectJpFromHierarchy
} from '../data/programsData.ts';
import { 
  Lecturer, 
  LecturerPreference,
  LECTURERS_DATA, 
  ExternalSpeaker, 
  getStoredExternalSpeakers, 
  saveExternalSpeaker,
  getStoredLecturerPreferences,
  getWiGradeStandard,
  evaluateSubjectSuitabilityForGrade,
  evaluateWiAssignmentProfileFit,
  classifySubjectForWiGrade
} from '../data/lecturersData.ts';
import { 
  AssignmentRecord, 
  AssignmentSpeakerRole,
  buildAssignmentRecordFromInput,
  checkProgramDateOverlap, 
  checkSubjectTaken,
  getProgramAssignedSubjects,
  getProgramSubjectAssignmentsList,
  getStoredAssignments
} from '../data/assignmentStore.ts';
import { 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  UserCheck, 
  Building2, 
  Clock, 
  Ban, 
  XCircle, 
  Info,
  Star,
  Globe,
  Plus,
  Shield
} from 'lucide-react';

interface AssignmentModalProps {
  assignments?: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  initialProgram?: TrainingProgram | null;
  initialLecturer?: Lecturer | null;
  initialIsExternal?: boolean;
  initialSubject?: string;
  initialRole?: AssignmentSpeakerRole;
  onClose: () => void;
  onSaveAssignment: (newRecord: AssignmentRecord) => void;
  onReassignAssignment?: (existingAssignmentId: string, newRecord: AssignmentRecord) => void;
}

export const AssignmentModal: React.FC<AssignmentModalProps> = ({
  assignments: assignmentsProp,
  preferencesMap: preferencesMapProp,
  initialProgram,
  initialLecturer,
  initialIsExternal = false,
  initialSubject,
  initialRole,
  onClose,
  onSaveAssignment,
  onReassignAssignment
}) => {
  const [speakerMode, setSpeakerMode] = useState<'internal' | 'external'>(
    initialIsExternal ? 'external' : 'internal'
  );
  const [speakerRole, setSpeakerRole] = useState<AssignmentSpeakerRole>(
    initialRole || 'Utama'
  );

  const [selectedProgramId, setSelectedProgramId] = useState<number>(
    initialProgram ? initialProgram.id : TRAINING_PROGRAMS[0].id
  );
  const [selectedLecturerId, setSelectedLecturerId] = useState<number>(
    initialLecturer ? initialLecturer.id : LECTURERS_DATA[0].id
  );

  // External Speakers state
  const [externalSpeakers, setExternalSpeakers] = useState<ExternalSpeaker[]>(() => getStoredExternalSpeakers());
  const [selectedExternalId, setSelectedExternalId] = useState<number>(
    externalSpeakers[0]?.id || 901
  );
  const [showAddExternalForm, setShowAddExternalForm] = useState(false);
  const [newExtName, setNewExtName] = useState('');
  const [newExtRankTitle, setNewExtRankTitle] = useState('');
  const [newExtInstitution, setNewExtInstitution] = useState('');
  const [newExtExpertise, setNewExtExpertise] = useState('');

  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubject || '');
  const [hoursJp, setHoursJp] = useState<number>(() =>
    getSubjectJpFromHierarchy(
      initialProgram ? initialProgram.id : TRAINING_PROGRAMS[0].id,
      initialSubject || initialProgram?.curriculum.core[0] || TRAINING_PROGRAMS[0].curriculum.core[0] || ''
    )
  );
  const [isHoursCustom, setIsHoursCustom] = useState<boolean>(false);
  const [room, setRoom] = useState<string>('Ruang Kelas Puspimjemenhan');
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [extFormError, setExtFormError] = useState<string | null>(null);
  const [confirmTakeover, setConfirmTakeover] = useState<boolean>(false);

  const currentProgram = TRAINING_PROGRAMS.find(p => p.id === selectedProgramId) || TRAINING_PROGRAMS[0];
  const currentLecturer = LECTURERS_DATA.find(l => l.id === selectedLecturerId) || LECTURERS_DATA[0];
  const currentExternal = externalSpeakers.find(e => e.id === selectedExternalId) || externalSpeakers[0];

  const activeSpeakerId = speakerMode === 'internal' ? currentLecturer.id : (currentExternal?.id || 901);
  const activeSpeakerName = speakerMode === 'internal' ? currentLecturer.name : (currentExternal?.name || 'Pemateri Eksternal');

  // All existing assignments
  const existingAssignments = useMemo(
    () => assignmentsProp || getStoredAssignments(),
    [assignmentsProp]
  );

  // All combined candidate subjects: program's coded curriculum + speaker's competencies
  const candidateSubjects = useMemo(() => {
    const list: string[] = [];
    const seen = new Set<string>();

    const addSubj = (s?: string) => {
      if (!s) return;
      const clean = s.trim();
      const norm = clean.toLowerCase();
      if (!seen.has(norm)) {
        seen.add(norm);
        list.push(clean);
      }
    };

    // Prioritize program's official coded matrix subjects (XX_YY)
    currentProgram.curriculum.basic?.forEach(addSubj);
    currentProgram.curriculum.core?.forEach(addSubj);
    currentProgram.curriculum.supporting?.forEach(addSubj);

    // Also include lecturer/external qualified subjects
    if (speakerMode === 'internal') {
      currentLecturer.subjects?.forEach(addSubj);
    } else if (currentExternal) {
      currentExternal.subjects?.forEach(addSubj);
    }

    return list;
  }, [currentProgram, currentLecturer, currentExternal, speakerMode]);

  // Set default subject if empty
  const activeSubject = selectedSubject || candidateSubjects[0] || "01_01 - Membangun Creative Mindset";

  const subjectDetails = useMemo(
    () => getSubjectHierarchyDetails(currentProgram.id, activeSubject),
    [currentProgram.id, activeSubject]
  );

  useEffect(() => {
    setConfirmTakeover(false);
    setFormError(null);
    if (!isHoursCustom) {
      setHoursJp(subjectDetails.jp);
    }
  }, [currentProgram.id, activeSubject, activeSpeakerId, speakerRole, subjectDetails.jp, isHoursCustom]);

  // Map of taken subjects for the selected program (prefers Utama > Pendamping > Cadangan)
  const programAssignedMap = useMemo(() => {
    return getProgramAssignedSubjects(currentProgram.id, existingAssignments);
  }, [currentProgram.id, existingAssignments]);

  // Full list of assigned speakers (primary + backups + co-teachers) per subject
  const programSubjectListsMap = useMemo(() => {
    return getProgramSubjectAssignmentsList(currentProgram.id, existingAssignments);
  }, [currentProgram.id, existingAssignments]);

  // Check 1: Duplicate Subject Overlap Check
  const subjectTakenStatus = useMemo(() => {
    return checkSubjectTaken(
      currentProgram.id, 
      activeSubject, 
      existingAssignments, 
      activeSpeakerId
    );
  }, [currentProgram.id, activeSubject, existingAssignments, activeSpeakerId]);

  const isBlocked = Boolean(
    subjectTakenStatus.isSameLecturerAlreadyAssigned ||
      (subjectTakenStatus.isTaken && speakerRole === 'Utama')
  );

  // Check 2: Date Overlap Conflict Check (skip Cadangan standby entries)
  const conflictingAssignment = existingAssignments.find(asg => {
    if (asg.lecturerId !== activeSpeakerId) return false;
    if (asg.programId === currentProgram.id) return false;
    if (asg.role === 'Cadangan') return false;

    const otherProgram = TRAINING_PROGRAMS.find(p => p.id === asg.programId);
    if (!otherProgram) return false;

    return checkProgramDateOverlap(currentProgram, otherProgram);
  });

  // Vacant subjects in this program (no primary speaker yet)
  const vacantSubjects = candidateSubjects.filter(s => {
    const list = programSubjectListsMap.get(s.trim().toLowerCase()) || [];
    return !list.some(r => !r.role || r.role === 'Utama');
  });

  const preferencesMap = useMemo(
    () => preferencesMapProp || getStoredLecturerPreferences(),
    [preferencesMapProp]
  );
  const currentPref = speakerMode === 'internal' ? preferencesMap[currentLecturer.id] : undefined;

  const topRecommendedLecturers = useMemo(() => {
    if (speakerMode !== 'internal') return [];
    const targetSubject = activeSubject || currentProgram.name;
    const programById = new Map(TRAINING_PROGRAMS.map(p => [p.id, p]));
    return LECTURERS_DATA.map(lec => {
      const fit = evaluateWiAssignmentProfileFit(targetSubject, currentProgram, lec, preferencesMap[lec.id]);
      const std = getWiGradeStandard(lec.grade);
      const hasConflict = existingAssignments.some(asg => {
        if (asg.lecturerId !== lec.id || asg.programId === currentProgram.id || asg.role === 'Cadangan') {
          return false;
        }
        const otherProgram = programById.get(asg.programId);
        return otherProgram ? checkProgramDateOverlap(currentProgram, otherProgram) : false;
      });
      return { lec, fit, gradeKey: std.gradeKey, hasConflict };
    })
      .sort((a, b) => {
        if (a.hasConflict !== b.hasConflict) return a.hasConflict ? 1 : -1;
        if (a.fit.isDomainMismatch !== b.fit.isDomainMismatch) return a.fit.isDomainMismatch ? 1 : -1;
        if (b.fit.rawProfileScore !== a.fit.rawProfileScore) return b.fit.rawProfileScore - a.fit.rawProfileScore;
        return a.lec.id - b.lec.id;
      })
      .slice(0, 5);
  }, [speakerMode, activeSubject, currentProgram, preferencesMap, existingAssignments]);

  const handleCreateNewExternalSpeaker = () => {
    const satkerInput = (newExtInstitution.trim() || newExtName.trim());
    if (!satkerInput) {
      setExtFormError('Mohon isi Nama Satker / Instansi Pemateri Eksternal terlebih dahulu.');
      return;
    }
    setExtFormError(null);
    const nextId = Math.max(900, ...externalSpeakers.map(s => s.id)) + 1;
    const formattedSatkerName = satkerInput.toLowerCase().startsWith('pemateri')
      ? satkerInput
      : `Pemateri Satker ${satkerInput}`;
    const newSpeaker: ExternalSpeaker = {
      id: nextId,
      name: formattedSatkerName,
      rankTitle: newExtRankTitle.trim() || `Tim Pengajar / Narasumber Satker ${satkerInput}`,
      institution: satkerInput,
      specialization: newExtExpertise.trim() || 'Keahlian Spesialis Satker Eksternal',
      subjects: [activeSubject],
      phone: `Satker ${satkerInput}`,
      email: `info@satker-mitra.go.id`
    };
    saveExternalSpeaker(newSpeaker);
    setExternalSpeakers(getStoredExternalSpeakers());
    setSelectedExternalId(nextId);
    setShowAddExternalForm(false);
    setNewExtName('');
    setNewExtRankTitle('');
    setNewExtInstitution('');
    setNewExtExpertise('');
  };

  const handleSave = () => {
    if (subjectTakenStatus.isSameLecturerAlreadyAssigned) {
      setFormError(
        `PENUGASAN DITOLAK: ${activeSpeakerName} sudah terdaftar pada mata pelatihan "${activeSubject}" di program "${currentProgram.name}". Pilih pemateri lain atau materi lain.`
      );
      return;
    }
    if (subjectTakenStatus.isTaken && speakerRole === 'Utama') {
      setFormError(
        `SLOT UTAMA TERISI: Mata pelatihan "${activeSubject}" pada "${currentProgram.name}" sudah diampu oleh ${subjectTakenStatus.assignedRecord?.lecturerName}. Pilih peran Cadangan / Pendamping, atau gunakan tombol Alihkan Slot Utama.`
      );
      return;
    }
    setFormError(null);

    const effectiveJp = Math.max(1, Number(hoursJp) || subjectDetails.jp || 4);
    const idSuffix = `${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 10)}`;

    if (speakerMode === 'internal') {
      const built = buildAssignmentRecordFromInput(
        {
          id: `ASG-${idSuffix}`,
          lecturerId: currentLecturer.id,
          programId: currentProgram.id,
          subject: activeSubject,
          role: speakerRole,
          hoursJp: effectiveJp,
          subMateriList: subjectDetails.subSubMateris,
          room,
          sessionNotes: notes,
          isHoursManuallyEdited: isHoursCustom
        },
        preferencesMap
      );
      if (built) {
        onSaveAssignment(built);
      }
    } else {
      const newRecord: AssignmentRecord = {
        id: `ASG-EXT-${idSuffix}`,
        lecturerId: currentExternal.id,
        lecturerName: currentExternal.name,
        programId: currentProgram.id,
        programName: currentProgram.name,
        subject: activeSubject,
        role: speakerRole,
        dateAssigned: currentProgram.startDate,
        room,
        sessionNotes: notes || `Alokasi Pemateri Eksternal (${currentExternal.institution}) di luar Satker Puspimjemenhan BPSDM Han Kemhan RI`,
        hoursJp: effectiveJp,
        curriculumJp: subjectDetails.jp,
        subMateriList: subjectDetails.subSubMateris,
        isHoursManuallyEdited: isHoursCustom,
        preferenceRank: 'Narasumber Eksternal',
        isPreferenceMatch: true,
        isExternal: true,
        externalInstitution: currentExternal.institution,
        externalRankTitle: currentExternal.rankTitle
      };

      onSaveAssignment(newRecord);
    }
    onClose();
  };

  const handleTakeover = () => {
    if (!subjectTakenStatus.assignedRecord) return;
    if (!confirmTakeover) {
      setConfirmTakeover(true);
      return;
    }

    const effectiveJp = Math.max(1, Number(hoursJp) || subjectDetails.jp || 4);

    if (speakerMode === 'internal') {
      const built = buildAssignmentRecordFromInput(
        {
          id: subjectTakenStatus.assignedRecord.id,
          lecturerId: currentLecturer.id,
          programId: currentProgram.id,
          subject: activeSubject,
          role: 'Utama',
          hoursJp: effectiveJp,
          subMateriList: subjectDetails.subSubMateris,
          room,
          sessionNotes: notes || `Pengalihan tugas materi dari ${subjectTakenStatus.assignedRecord.lecturerName}`,
          isHoursManuallyEdited: isHoursCustom
        },
        preferencesMap
      );
      if (built) {
        if (onReassignAssignment) {
          onReassignAssignment(subjectTakenStatus.assignedRecord.id, built);
        } else {
          onSaveAssignment(built);
        }
      }
      onClose();
      return;
    }

    const newRecord: AssignmentRecord = {
      id: subjectTakenStatus.assignedRecord.id,
      lecturerId: activeSpeakerId,
      lecturerName: activeSpeakerName,
      programId: currentProgram.id,
      programName: currentProgram.name,
      subject: activeSubject,
      role: 'Utama',
      dateAssigned: currentProgram.startDate,
      room,
      sessionNotes: notes || `Pengalihan tugas materi dari ${subjectTakenStatus.assignedRecord.lecturerName}`,
      hoursJp: effectiveJp,
      curriculumJp: subjectDetails.jp,
      subMateriList: subjectDetails.subSubMateris,
      isHoursManuallyEdited: isHoursCustom,
      preferenceRank: 'Narasumber Eksternal',
      isPreferenceMatch: true,
      isExternal: true,
      externalInstitution: currentExternal?.institution,
      externalRankTitle: currentExternal?.rankTitle
    };

    if (onReassignAssignment) {
      onReassignAssignment(subjectTakenStatus.assignedRecord.id, newRecord);
    } else {
      onSaveAssignment(newRecord);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div 
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/download_625c72b1.jpg"
              alt="Logo Puspimjemenhan"
              className="w-10 h-10 rounded-full object-cover border border-amber-400"
            />
            <div>
              <h3 className="font-bold text-base text-white">
                Form Penugasan Pengampu Materi Diklat TA 2027
              </h3>
              <p className="text-xs text-slate-400">
                Puspimjemenhan BPSDM Han Kemhan RI • WI Internal &amp; Alokasi Pemateri Eksternal
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs sm:text-sm overflow-y-auto flex-1">
          {/* Speaker Type Mode Switcher: Internal WI vs External Speaker */}
          <div className="p-1.5 rounded-xl bg-slate-100 border border-slate-200 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setSpeakerMode('internal')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                speakerMode === 'internal'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4 text-amber-400" />
              <span>Widyaiswara Internal ({LECTURERS_DATA.length} WI)</span>
            </button>
            <button
              type="button"
              onClick={() => setSpeakerMode('external')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                speakerMode === 'external'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Pemateri Eksternal (Luar Satker)</span>
            </button>
          </div>

          {/* Speaker Role Selector (Utama / Cadangan / Pendamping) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Peran Pemateri (Multi-WI / Slot Cadangan):
            </label>
            <div className="p-1 rounded-xl bg-slate-100 border border-slate-200 grid grid-cols-3 gap-1">
              {(
                [
                  { value: 'Utama', label: 'Pemateri Utama' },
                  { value: 'Cadangan', label: 'Cadangan (Standby)' },
                  { value: 'Pendamping', label: 'Pendamping (Tim)' }
                ] as const
              ).map(opt => {
                const active = speakerRole === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSpeakerRole(opt.value)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? opt.value === 'Cadangan'
                          ? 'bg-amber-600 text-white'
                          : opt.value === 'Pendamping'
                          ? 'bg-blue-700 text-white'
                          : 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500">
              Cadangan bersifat standby (tidak menambah beban JP aktif &amp; tidak memicu benturan jadwal). Pendamping mengajar bersama (co-teaching).
            </p>
          </div>

          {/* SUBJECT SLOT STATUS BANNER */}
          {subjectTakenStatus.isSameLecturerAlreadyAssigned ? (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-950 flex items-start gap-2.5">
              <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold text-xs text-red-900">
                  Pemateri Sudah Terdaftar pada Materi Ini
                </div>
                <p className="text-xs text-red-800 leading-relaxed">
                  <strong>{activeSpeakerName}</strong> sudah tercatat sebagai pengampu pada mata pelatihan{' '}
                  <strong>&ldquo;{activeSubject}&rdquo;</strong> di <strong>{currentProgram.code}</strong>. Pilih pemateri lain atau mata pelatihan lain.
                </p>
              </div>
            </div>
          ) : subjectTakenStatus.isTaken && speakerRole === 'Utama' ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-amber-950">
                    Slot Pemateri Utama Sudah Terisi oleh {subjectTakenStatus.assignedRecord?.lecturerName}
                  </div>
                  <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                    Mata pelatihan <strong>&ldquo;{activeSubject}&rdquo;</strong> pada <strong>{currentProgram.code}</strong> sudah memiliki pemateri utama
                    {subjectTakenStatus.assignedRecord?.isExternal && subjectTakenStatus.assignedRecord.externalInstitution
                      ? ` (${subjectTakenStatus.assignedRecord.externalInstitution})`
                      : ''}. Anda tetap dapat menambahkan <strong>{activeSpeakerName.split(',')[0]}</strong> sebagai Cadangan atau Pendamping, atau mengalihkan slot utama.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setSpeakerRole('Cadangan')}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Jadikan Cadangan (Standby)
                </button>
                <button
                  type="button"
                  onClick={() => setSpeakerRole('Pendamping')}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold text-[11px] transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Jadikan Pendamping (Tim)
                </button>
                {confirmTakeover ? (
                  <>
                    <button
                      type="button"
                      onClick={handleTakeover}
                      className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Konfirmasi Alihkan ke {activeSpeakerName.split(',')[0]}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTakeover(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-[11px] transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleTakeover}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-bold text-[11px] transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Alihkan Slot Utama
                  </button>
                )}
              </div>

              {(subjectTakenStatus.allRecords?.length || 0) > 0 && (
                <div className="pt-1.5 border-t border-amber-200 text-[11px] text-amber-900">
                  <span className="font-semibold">Tim terdaftar saat ini: </span>
                  {subjectTakenStatus.allRecords!
                    .map(r => `${r.lecturerName.split(',')[0]} (${r.role || 'Utama'})`)
                    .join(' · ')}
                </div>
              )}

              {/* Vacant subjects suggestions */}
              {vacantSubjects.length > 0 && (
                <div className="pt-1">
                  <span className="text-[11px] font-bold text-slate-700 block mb-1.5">
                    Atau pilih materi yang slot utamanya masih kosong di diklat ini:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {vacantSubjects.slice(0, 8).map((vs, vidx) => (
                      <button
                        key={vidx}
                        type="button"
                        onClick={() => setSelectedSubject(vs)}
                        className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-[11px] font-medium transition cursor-pointer flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate max-w-[240px]">{vs}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (subjectTakenStatus.allRecords?.length || 0) > 0 ? (
            <div className="p-3 rounded-xl bg-slate-50 border border-blue-200 text-slate-800 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                {subjectTakenStatus.isTaken ? (
                  <div>
                    Menambahkan sebagai <strong className="text-blue-900">{speakerRole}</strong> — Pemateri Utama tetap:{' '}
                    <strong>{subjectTakenStatus.assignedRecord?.lecturerName}</strong>.
                  </div>
                ) : (
                  <div>
                    Slot pemateri utama masih kosong. Anda menambahkan sebagai <strong>{speakerRole}</strong>.
                  </div>
                )}
                <div className="text-[11px] text-slate-600">
                  Tim terdaftar: {subjectTakenStatus.allRecords!
                    .map(r => `${r.lecturerName.split(',')[0]} (${r.role || 'Utama'})`)
                    .join(' · ')}
                </div>
              </div>
            </div>
          ) : null}

          {/* Date Conflict Alert */}
          {conflictingAssignment && (
            <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${
              speakerRole === 'Cadangan'
                ? 'bg-slate-50 border-slate-300 text-slate-800'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}>
              <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${
                speakerRole === 'Cadangan' ? 'text-slate-500' : 'text-amber-600'
              }`} />
              <div>
                <h4 className="font-bold text-xs">
                  {speakerRole === 'Cadangan'
                    ? 'Catatan: Irisan Tanggal (Mode Cadangan / Standby)'
                    : 'Peringatan Irisan Tanggal Kegiatan (Schedule Date Overlap)'}
                </h4>
                <p className="text-xs mt-1">
                  <strong>{activeSpeakerName}</strong> sudah tercatat mengajar aktif pada program:{' '}
                  <strong>{conflictingAssignment.programName}</strong> pada rentang tanggal yang berdekatan/beririsan.
                  {speakerRole === 'Cadangan' && ' Karena peran Cadangan bersifat standby, entri ini tidak dihitung sebagai konflik jadwal.'}
                </p>
              </div>
            </div>
          )}

          {/* Select Internal Lecturer OR External Speaker */}
          {speakerMode === 'internal' ? (
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Pilih Widyaiswara Internal (Satker: Puspimjemenhan BPSDM Han Kemhan RI):
              </label>
              <select
                value={selectedLecturerId}
                onChange={(e) => {
                  const id = parseInt(e.target.value);
                  setSelectedLecturerId(id);
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                {LECTURERS_DATA.map(lec => (
                  <option key={lec.id} value={lec.id}>
                    No. {lec.id} - {lec.name} ({lec.rankTitle} • {lec.grade} • {lec.department})
                  </option>
                ))}
              </select>
              {topRecommendedLecturers.length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="text-[10px] font-semibold text-slate-600">
                    Rekomendasi WI Paling Sesuai:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {topRecommendedLecturers.map(({ lec, fit, gradeKey, hasConflict }) => {
                      const isSelected = lec.id === selectedLecturerId;
                      return (
                        <button
                          key={lec.id}
                          type="button"
                          onClick={() => setSelectedLecturerId(lec.id)}
                          title={`${lec.name} · Ahli ${gradeKey} · ${fit.summaryLine}`}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] transition cursor-pointer whitespace-nowrap shrink-0 ${
                            isSelected
                              ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                              : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                          }`}
                        >
                          <span className="truncate max-w-[160px]">{lec.name}</span>
                          <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                            · Ahli {gradeKey}
                          </span>
                          <span className={`font-semibold tabular-nums ${
                            isSelected
                              ? 'text-amber-300'
                              : fit.fitPercent >= 70
                              ? 'text-emerald-700'
                              : fit.fitPercent >= 50
                              ? 'text-blue-700'
                              : 'text-amber-700'
                          }`}>
                            · {fit.fitPercent}%
                          </span>
                          {hasConflict && (
                            <span className={`font-semibold ${isSelected ? 'text-amber-300' : 'text-amber-700'}`}>
                              · Konflik
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-300 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-amber-600" />
                    <span>Alokasi Pemateri Eksternal (Di Luar Satker Puspimjemenhan BPSDM Han Kemhan RI)</span>
                  </span>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Untuk mata diklat khusus yang memerlukan narasumber pakar dari BSSN, LAN RI, LKPP, Kemenkeu, BPKP, RSPAD, Lemhannas, dll.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddExternalForm(!showAddExternalForm)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>{showAddExternalForm ? 'Tutup Form' : '+ Pemateri Eksternal Baru'}</span>
                </button>
              </div>

              {showAddExternalForm ? (
                <div className="p-3 rounded-xl bg-white border border-amber-300 space-y-2.5">
                  <div className="text-xs font-bold text-slate-900">Tambah Satker Pemateri Eksternal Baru (Tanpa Nama Simulasi):</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Nama Satker / Instansi Asal (Mis: BSSN RI / LAN RI / Pusdatin) *"
                      value={newExtInstitution}
                      onChange={(e) => {
                        setNewExtInstitution(e.target.value);
                        setNewExtName(`Pemateri Satker ${e.target.value}`);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Unit / Direktorat Satker (Opsional)"
                      value={newExtRankTitle}
                      onChange={(e) => setNewExtRankTitle(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Bidang Substansi / Spesialisasi"
                      value={newExtExpertise}
                      onChange={(e) => setNewExtExpertise(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  {extFormError && (
                    <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 font-medium">
                      {extFormError}
                    </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddExternalForm(false);
                        setExtFormError(null);
                      }}
                      className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateNewExternalSpeaker}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Simpan &amp; Pilih Satker Eksternal
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-[11px] font-bold text-amber-950 block mb-1">
                    Pilih Satker Pemateri Eksternal Terdaftar ({externalSpeakers.length} Satker/Instansi):
                  </label>
                  <select
                    value={selectedExternalId}
                    onChange={(e) => setSelectedExternalId(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-amber-300 bg-white font-bold text-slate-900"
                  >
                    {externalSpeakers.map(ext => (
                      <option key={ext.id} value={ext.id}>
                        {ext.name} — ({ext.specialization})
                      </option>
                    ))}
                  </select>
                  {currentExternal && (
                    <div className="mt-2 p-2.5 rounded-lg bg-white border border-amber-200 text-[11px] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900">{currentExternal.name}</span>
                        <span className="text-slate-500 block">{currentExternal.rankTitle} • Satker Asal: <strong className="text-amber-900">{currentExternal.institution}</strong></span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                        Substansi: {currentExternal.specialization}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Lecturer Stated Preference & Ketentuan Jenjang JF WI Card (Only for Internal WI) */}
          {speakerMode === 'internal' && (() => {
            const jfStandard = getWiGradeStandard(currentLecturer.grade);
            const fit = evaluateWiAssignmentProfileFit(activeSubject, currentProgram, currentLecturer, currentPref);
            const suitability = fit.suitability;
            const pillarColor = (status: 'kuat' | 'cukup' | 'kurang') =>
              status === 'kuat' ? 'text-emerald-700' : status === 'cukup' ? 'text-blue-700' : 'text-amber-700';
            return (
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-amber-950 flex items-center gap-1.5 text-xs">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                    Identifikasi Pilihan Materi &amp; Ketentuan Jenjang JF WI:
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded font-bold bg-slate-900 text-amber-300">
                      {jfStandard.fullTitle}
                    </span>
                    <span className={`font-bold tabular-nums ${
                      fit.isDomainMismatch
                        ? 'text-red-700'
                        : fit.fitPercent >= 70
                        ? 'text-emerald-700'
                        : fit.fitPercent >= 50
                        ? 'text-blue-700'
                        : 'text-amber-800'
                    }`}>
                      {fit.fitPercent}% · {fit.fitTier}
                    </span>
                    <span className={`font-semibold ${
                      suitability.matchLevel === 'EXACT'
                        ? 'text-emerald-700'
                        : suitability.matchLevel === 'COMPATIBLE'
                        ? 'text-blue-700'
                        : 'text-amber-800'
                    }`}>
                      · {suitability.suitabilityBadge}
                    </span>
                  </div>
                </div>
                <p className={`text-[10px] leading-snug ${
                  !suitability.isPasal10Allowed
                    ? 'text-red-700 font-semibold'
                    : suitability.requiresWrittenOrder
                    ? 'text-amber-900'
                    : 'text-emerald-800'
                }`}>
                  {suitability.gradeGapNote}
                </p>
                <div className="rounded-lg bg-white border border-slate-200 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 text-[10px]">
                  <div className="p-2 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-800">Riwayat Tugas</span>
                      <span className={`font-bold tabular-nums ${pillarColor(fit.pillars.workHistory.status)}`}>
                        {fit.pillars.workHistory.score}/25
                      </span>
                    </div>
                    <p className="text-slate-600 leading-snug line-clamp-2">
                      {fit.pillars.workHistory.matched.slice(0, 2).join('; ') || 'Belum tercatat'}
                    </p>
                  </div>
                  <div className="p-2 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-800">Sertifikasi</span>
                      <span className={`font-bold tabular-nums ${pillarColor(fit.pillars.certification.status)}`}>
                        {fit.pillars.certification.score}/25
                      </span>
                    </div>
                    <p className="text-slate-600 leading-snug line-clamp-2">
                      {fit.pillars.certification.matched.slice(0, 2).join('; ') || 'Belum tercatat'}
                    </p>
                  </div>
                  <div className="p-2 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-800">Keahlian</span>
                      <span className={`font-bold tabular-nums ${pillarColor(fit.pillars.competency.status)}`}>
                        {fit.pillars.competency.score}/25
                      </span>
                    </div>
                    <p className="text-slate-600 leading-snug line-clamp-2">
                      {fit.pillars.competency.matched.slice(0, 2).join('; ') || 'Belum tercatat'}
                    </p>
                  </div>
                  <div className="p-2 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-800">Ranah JF WI</span>
                      <span className={`font-bold tabular-nums ${pillarColor(fit.pillars.gradeRanah.status)}`}>
                        {fit.pillars.gradeRanah.score}/25
                      </span>
                    </div>
                    <p className="text-slate-600 leading-snug line-clamp-2">
                      Target Ahli {fit.pillars.gradeRanah.targetGrade} · {fit.pillars.gradeRanah.targetRanahLabel}
                    </p>
                  </div>
                </div>
                {(suitability.gradeGapNote || fit.isDomainMismatch) && (
                  <p className={`text-[10px] leading-snug ${
                    fit.isDomainMismatch
                      ? 'text-red-700 font-semibold'
                      : suitability.matchLevel === 'MISMATCH'
                      ? 'text-amber-900 font-medium'
                      : 'text-slate-600'
                  }`}>
                    {fit.isDomainMismatch
                      ? `Materi klinis/spesialis medis disarankan diampu Satker RSPAD/Kemenkes. ${suitability.gradeGapNote}`
                      : suitability.gradeGapNote}
                  </p>
                )}
                {currentPref && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white/90 p-2 rounded-lg border border-amber-200">
                      <span className="text-[10px] text-amber-900 font-bold flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                        Pilihan Utama (Prioritas 1):
                      </span>
                      <span className="text-slate-900 font-semibold block mt-0.5">{currentPref.primarySubject}</span>
                    </div>
                    <div className="bg-white/90 p-2 rounded-lg border border-blue-200">
                      <span className="text-[10px] text-blue-900 font-bold flex items-center gap-1">
                        <Star className="w-3 h-3 text-blue-500 fill-blue-400" />
                        Pilihan Pendukung (Prioritas 2):
                      </span>
                      <span className="text-slate-900 font-semibold block mt-0.5">{currentPref.secondarySubject}</span>
                    </div>
                  </div>
                )}
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
                  <div>
                    <span className="font-bold text-amber-900 block">Ranah Substansi &amp; Kompleksitas:</span>
                    <p className="text-slate-600 mt-0.5 leading-snug">{jfStandard.ranahSubstansi}</p>
                  </div>
                  <div>
                    <span className="font-bold text-blue-900 block">Fokus Peran Pembelajaran:</span>
                    <p className="text-slate-600 mt-0.5 leading-snug">{jfStandard.fokusPeran}</p>
                  </div>
                  <div>
                    <span className="font-bold text-emerald-900 block">Luaran / Output Khas Jenjang:</span>
                    <p className="text-slate-600 mt-0.5 leading-snug">{jfStandard.luaranOutput}</p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Select Program */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Program Pelatihan Puspimjemenhan TA 2027 (43 Diklat):
            </label>
            <select
              value={selectedProgramId}
              onChange={(e) => {
                const newProgId = parseInt(e.target.value);
                setSelectedProgramId(newProgId);
                setIsHoursCustom(false);
                const prog = TRAINING_PROGRAMS.find(p => p.id === newProgId);
                if (prog && prog.curriculum.core[0]) {
                  setSelectedSubject(prog.curriculum.core[0]);
                }
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 font-medium"
            >
              {TRAINING_PROGRAMS.map(prog => (
                <option key={prog.id} value={prog.id}>
                  {prog.code} - {prog.name} ({prog.displayDate})
                </option>
              ))}
            </select>
          </div>

          {/* Select Subject, Editable JP Hours, & Room */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Mata Pelatihan &amp; Kode Materi:
                </label>
                <span className="text-[10px] text-slate-500 font-medium tabular-nums">
                  {candidateSubjects.length} Materi
                </span>
              </div>

              <select
                value={activeSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setIsHoursCustom(false);
                }}
                className={`w-full px-3 py-2 text-xs rounded-xl border font-medium transition ${
                  isBlocked
                    ? 'border-amber-500 bg-amber-50/50 text-amber-950 focus:ring-amber-500'
                    : 'border-slate-200 bg-slate-50 focus:border-amber-500'
                }`}
              >
                {candidateSubjects.map((s, i) => {
                  const normKey = s.trim().toLowerCase();
                  const subjList = programSubjectListsMap.get(normKey) || [];
                  const primaryRec = subjList.find(r => !r.role || r.role === 'Utama');
                  const extraCount = subjList.filter(r => r.role && r.role !== 'Utama').length;
                  const takenRec = primaryRec || programAssignedMap.get(normKey);
                  const cls = classifySubjectForWiGrade(s, currentProgram);
                  const wiGradeKey = speakerMode === 'internal' ? getWiGradeStandard(currentLecturer.grade).gradeKey : null;
                  const isMatch = wiGradeKey === cls.recommendedGrade;
                  const sJp = getSubjectJpFromHierarchy(currentProgram.id, s);
                  const extraTag = extraCount > 0 ? ` · +${extraCount} Tim` : '';
                  const labelPrefix = primaryRec
                    ? `[UTAMA: ${primaryRec.lecturerName.split(',')[0]}${primaryRec.isExternal ? ' (Ekst.)' : ''}${extraTag}]`
                    : takenRec
                    ? `[${(takenRec.role || 'CADANGAN').toUpperCase()}: ${takenRec.lecturerName.split(',')[0]} · Utama Kosong]`
                    : isMatch
                    ? `[TERSEDIA · ★ ${cls.recommendedGrade} · ${sJp} JP]`
                    : `[TERSEDIA · ${cls.recommendedGrade} · ${sJp} JP]`;

                  return (
                    <option key={i} value={s}>
                      {labelPrefix} {s}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Jam (JP):
                </label>
                {isHoursCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsHoursCustom(false);
                      setHoursJp(subjectDetails.jp);
                    }}
                    className="text-[10px] text-amber-700 hover:underline font-semibold cursor-pointer"
                  >
                    Default ({subjectDetails.jp})
                  </button>
                )}
              </div>
              <input
                type="number"
                min={1}
                max={120}
                value={hoursJp}
                onChange={(e) => {
                  setHoursJp(Math.max(1, Number(e.target.value) || 1));
                  setIsHoursCustom(true);
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold tabular-nums"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Ruang Kelas / Kampus:
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          </div>

          {/* Curriculum 4-Level Sub-Materi Preview */}
          <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 text-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-blue-950">
                Rincian Kurikulum: {subjectDetails.materiTitle || 'Materi Kurikulum'}
              </span>
              <span className="font-mono font-bold text-blue-800 tabular-nums">
                Standar Kurikulum: {subjectDetails.jp} JP
                {subjectDetails.subSubMateris.length > 0
                  ? ` · ${subjectDetails.subSubMateris.length} Sub-Sub Materi`
                  : ''}
              </span>
            </div>
            {subjectDetails.subSubMateris.length > 0 && (
              <p className="text-[11px] text-slate-700 leading-relaxed">
                {subjectDetails.subSubMateris.join(' · ')}
              </p>
            )}
          </div>

          {/* Status Mapping Matrix Pills in this Program */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <span className="font-bold text-slate-700 text-[11px] block">
              Status Ketersediaan Kode Materi &amp; Ranah JF WI pada {currentProgram.code}:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] max-h-40 overflow-y-auto pr-1">
              {candidateSubjects.map((subj, idx) => {
                const normKey = subj.trim().toLowerCase();
                const subjList = programSubjectListsMap.get(normKey) || [];
                const primaryRec = subjList.find(r => !r.role || r.role === 'Utama');
                const extraCount = subjList.filter(r => r.role && r.role !== 'Utama').length;
                const taken = primaryRec || programAssignedMap.get(normKey);
                const isSelected = activeSubject.trim().toLowerCase() === normKey;
                const cls = classifySubjectForWiGrade(subj, currentProgram);

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedSubject(subj)}
                    className={`p-2 rounded-lg border text-left flex items-start justify-between gap-1.5 transition cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-amber-500 bg-amber-50 border-amber-300'
                        : primaryRec
                        ? speakerRole === 'Utama'
                          ? 'bg-amber-50/40 border-amber-200 text-slate-900'
                          : 'bg-white border-slate-200 hover:border-blue-300 text-slate-900'
                        : 'bg-white border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-semibold block truncate">{subj}</span>
                      <span className="text-[10px] text-slate-500 block truncate">
                        {taken
                          ? `${taken.role && taken.role !== 'Utama' ? `${taken.role}: ` : 'Utama: '}${taken.lecturerName}${taken.isExternal ? ` (${taken.externalInstitution})` : ''}`
                          : `Ranah Ahli ${cls.recommendedGrade} (${cls.ranahLabel.split(',')[0]})`}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0 text-[10px] font-bold tabular-nums whitespace-nowrap">
                      {primaryRec ? (
                        <span className={speakerRole === 'Utama' ? 'text-amber-800' : 'text-emerald-700'}>
                          Terisi{extraCount > 0 ? ` · +${extraCount}` : ''}
                        </span>
                      ) : extraCount > 0 ? (
                        <span className="text-blue-700">
                          Kosong · +{extraCount} Cad.
                        </span>
                      ) : (
                        <span className="text-emerald-700">
                          Kosong · {cls.recommendedGrade}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Catatan / Arahan Penugasan Sesi:
            </label>
            <textarea
              rows={2}
              placeholder="Contoh: Pembekalan materi inti kode matriks, kolaborasi narasumber..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>

          {/* Info pill */}
          <div className="p-3 rounded-xl bg-slate-100 text-slate-700 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Jadwal Pelatihan: <strong>{currentProgram.displayDate}</strong> ({currentProgram.durationLabel})</span>
            </div>
            <span className="text-[11px] font-semibold text-amber-800">
              Plt. Kapuspimjemenhan: Laksma TNI Anis Rusdiyono, S.T., M.M.
            </span>
          </div>
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-medium">
              {formError}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-700 hover:bg-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            Batal
          </button>

          {isBlocked ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-amber-800 font-bold hidden sm:inline">
                {subjectTakenStatus.isSameLecturerAlreadyAssigned
                  ? 'Pemateri sudah terdaftar pada materi ini'
                  : 'Slot utama terisi — pilih Cadangan/Pendamping atau Alihkan'}
              </span>
              <button
                disabled={true}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-500 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed border border-slate-300 whitespace-nowrap shrink-0"
              >
                <Ban className="w-4 h-4" />
                <span>
                  {subjectTakenStatus.isSameLecturerAlreadyAssigned ? 'Sudah Terdaftar' : 'Slot Utama Terisi'}
                </span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              <span>
                {speakerRole === 'Cadangan'
                  ? 'Simpan sebagai Pemateri Cadangan'
                  : speakerRole === 'Pendamping'
                  ? 'Simpan sebagai Pemateri Pendamping'
                  : speakerMode === 'external'
                  ? 'Simpan Alokasi Pemateri Eksternal'
                  : 'Simpan Surat Penugasan WI'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
