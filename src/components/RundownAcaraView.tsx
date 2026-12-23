import React, { useState, useEffect, useMemo } from 'react';
import {
  TRAINING_PROGRAMS,
  TrainingProgram,
  areCanonicalSubjectsEqual,
  expandSubjectToCanonical
} from '../data/programsData.ts';
import { 
  LECTURERS_DATA, 
  Lecturer, 
  ExternalSpeaker, 
  getStoredExternalSpeakers, 
  getProgramSubjects 
} from '../data/lecturersData.ts';
import { AssignmentRecord } from '../data/assignmentStore.ts';
import {
  Calendar,
  Clock,
  Sparkles,
  Plus,
  Trash2,
  Printer,
  RotateCcw,
  Save,
  CheckCircle2,
  Building2,
  UserCheck,
  Globe,
  BookOpen,
  ChevronRight,
  Edit3,
  Layers,
  Award,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  FolderOpen
} from 'lucide-react';

export interface RundownSession {
  id: string;
  timeSlot: string;
  sessionType: 'JAM_PIMPINAN' | 'MATERI_POKOK' | 'PRAKTIK_DISKUSI' | 'ISTIRAHAT' | 'EVALUASI_PENUTUPAN';
  subjectCode?: string;
  activityTitle: string;
  jp: number;
  instructorType: 'INTERNAL_WI' | 'EXTERNAL' | 'PANITIA';
  instructorId?: number;
  instructorName: string;
  instructorInstitution: string;
  room: string;
  notes?: string;
}

export interface RundownDay {
  dayNumber: number;
  dateStr: string;
  displayDate: string;
  themeTitle: string;
  sessions: RundownSession[];
}

export interface ProgramRundownData {
  programId: number;
  programCode: string;
  programName: string;
  customDurationDays: number;
  updatedAt: string;
  days: RundownDay[];
}

interface RundownAcaraViewProps {
  initialProgram?: TrainingProgram | null;
  assignments: AssignmentRecord[];
  onNavigateToLecturer?: (lecturerId: number) => void;
  onSelectProgramDetail?: (program: TrainingProgram) => void;
  onOpenHanjarForSubject?: (subjectName: string, programId?: number, lecturerName?: string) => void;
}

const STORAGE_KEY_RUNDOWNS = 'sim_diklat_program_rundowns_v3_katalog2027_split';

// Helper to add working days (skipping Saturday & Sunday if duration > 5)
function addWorkingDays(startIso: string, dayOffset: number): { iso: string; display: string } {
  const base = new Date(startIso + 'T08:00:00');
  if (isNaN(base.getTime())) {
    return { iso: startIso, display: `Hari ke-${dayOffset + 1}` };
  }
  let added = 0;
  const curr = new Date(base);
  while (added < dayOffset) {
    curr.setDate(curr.getDate() + 1);
    const dow = curr.getDay();
    if (dow !== 0 && dow !== 6) {
      added++;
    }
  }
  const iso = curr.toISOString().split('T')[0];
  const display = curr.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  return { iso, display };
}

export function generateAutomaticRundown(
  program: TrainingProgram,
  durationDays: number,
  assignments: AssignmentRecord[],
  externalSpeakers: ExternalSpeaker[]
): ProgramRundownData {
  const totalDays = Math.max(1, Math.min(60, durationDays || program.durationDays || 5));
  const subjects = getProgramSubjects(program);
  const progAssignments = assignments.filter(a => a.programId === program.id);
  const defaultRoom = program.location.includes('Pondok Labu')
    ? 'Gedung Soedirman Kampus Pondok Labu'
    : 'Graha Yudha Kampus Puspimjemenhan Salemba';

  // Helper to resolve instructor for a given subject
  const resolveInstructorForSubject = (subj: string, slotIndex: number): {
    type: 'INTERNAL_WI' | 'EXTERNAL';
    id?: number;
    name: string;
    institution: string;
  } => {
    const normSubj = subj.trim().toLowerCase();
    // 1. Check existing assignments for exact/canonical subject match
    const exactAsg =
      progAssignments.find(a => a.subject.trim().toLowerCase() === normSubj) ||
      progAssignments.find(a => areCanonicalSubjectsEqual(a.subject, subj));

    if (exactAsg) {
      if (exactAsg.isExternal || exactAsg.lecturerId >= 900) {
        return {
          type: 'EXTERNAL',
          id: exactAsg.lecturerId,
          name: exactAsg.lecturerName,
          institution: exactAsg.externalInstitution || 'Instansi Eksternal (Luar Satker Puspimjemenhan)'
        };
      }
      return {
        type: 'INTERNAL_WI',
        id: exactAsg.lecturerId,
        name: exactAsg.lecturerName,
        institution: 'Puspimjemenhan BPSDM Han Kemhan RI'
      };
    }

    // 2. Check if any external speaker specializes in this coded subject
    const matchingExt = externalSpeakers.find(ext =>
      ext.subjects.some(es => areCanonicalSubjectsEqual(subj, es))
    );
    if (matchingExt) {
      return {
        type: 'EXTERNAL',
        id: matchingExt.id,
        name: matchingExt.name,
        institution: matchingExt.institution
      };
    }

    // 3. Fallback to any lecturer assigned to this program or round-robin from LECTURERS_DATA
    if (progAssignments.length > 0) {
      const pick = progAssignments[slotIndex % progAssignments.length];
      if (pick.isExternal || pick.lecturerId >= 900) {
        return {
          type: 'EXTERNAL',
          id: pick.lecturerId,
          name: pick.lecturerName,
          institution: pick.externalInstitution || 'Instansi Eksternal'
        };
      }
      return {
        type: 'INTERNAL_WI',
        id: pick.lecturerId,
        name: pick.lecturerName,
        institution: 'Puspimjemenhan BPSDM Han Kemhan RI'
      };
    }

    const fallbackWi = LECTURERS_DATA[(program.id * 3 + slotIndex) % LECTURERS_DATA.length];
    return {
      type: 'INTERNAL_WI',
      id: fallbackWi.id,
      name: fallbackWi.name,
      institution: 'Puspimjemenhan BPSDM Han Kemhan RI'
    };
  };

  const days: RundownDay[] = [];
  let subjCursor = 0;

  for (let d = 0; d < totalDays; d++) {
    const dayNum = d + 1;
    const isFirstDay = dayNum === 1;
    const isLastDay = dayNum === totalDays;
    const dateObj = addWorkingDays(program.startDate, d);
    const sessions: RundownSession[] = [];

    // 07:30 - 08:00 Apel Pagi & Registrasi
    sessions.push({
      id: `D${dayNum}-S1`,
      timeSlot: '07.30 - 08.00',
      sessionType: 'PANITIA' as any,
      activityTitle: isFirstDay
        ? 'Registrasi Peserta, Pemeriksaan Kelengkapan & Apel Pembukaan'
        : 'Apel Pagi Peserta, Pengecekan Kehadiran & Senam Kesegaran',
      jp: 0,
      instructorType: 'PANITIA',
      instructorName: 'Panitia Penyelenggara & Piket Kelas',
      instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI',
      room: defaultRoom
    });

    // First Morning Slot (08:00 - 10:15)
    if (isFirstDay) {
      sessions.push({
        id: `D${dayNum}-S2`,
        timeSlot: '08.00 - 09.30',
        sessionType: 'JAM_PIMPINAN',
        activityTitle: `Upacara Pembukaan, Pengarahan Program & Jam Pimpinan (${program.name})`,
        jp: 2,
        instructorType: 'INTERNAL_WI',
        instructorName: 'Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.',
        instructorInstitution: 'Plt. Kapuspimjemenhan BPSDM Han Kemhan RI',
        room: defaultRoom,
        notes: 'Pembukaan Resmi & Ceramah Kebijakan Puspimjemenhan TA 2027'
      });
    } else {
      const subj = subjects[subjCursor % subjects.length];
      const codeMatch = subj.match(/^(\d{2}_\d{2})/);
      const inst = resolveInstructorForSubject(subj, subjCursor);
      subjCursor++;
      sessions.push({
        id: `D${dayNum}-S2`,
        timeSlot: '08.00 - 10.15',
        sessionType: 'MATERI_POKOK',
        subjectCode: codeMatch ? codeMatch[1] : undefined,
        activityTitle: subj,
        jp: 3,
        instructorType: inst.type,
        instructorId: inst.id,
        instructorName: inst.name,
        instructorInstitution: inst.institution,
        room: defaultRoom
      });
    }

    // Coffee Break Pagi
    sessions.push({
      id: `D${dayNum}-S3`,
      timeSlot: isFirstDay ? '09.30 - 09.45' : '10.15 - 10.30',
      sessionType: 'ISTIRAHAT',
      activityTitle: 'Rehat Kopi Pagi (Morning Coffee Break)',
      jp: 0,
      instructorType: 'PANITIA',
      instructorName: 'Subbag Yanma / Konsumsi',
      instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI',
      room: 'Lobby / Ruang Makan'
    });

    // Second Morning Slot (09:45/10:30 - 12:00)
    {
      const subj = subjects[subjCursor % subjects.length];
      const codeMatch = subj.match(/^(\d{2}_\d{2})/);
      const inst = resolveInstructorForSubject(subj, subjCursor);
      subjCursor++;
      sessions.push({
        id: `D${dayNum}-S4`,
        timeSlot: isFirstDay ? '09.45 - 12.00' : '10.30 - 12.00',
        sessionType: 'MATERI_POKOK',
        subjectCode: codeMatch ? codeMatch[1] : undefined,
        activityTitle: subj,
        jp: isFirstDay ? 3 : 2,
        instructorType: inst.type,
        instructorId: inst.id,
        instructorName: inst.name,
        instructorInstitution: inst.institution,
        room: defaultRoom
      });
    }

    // ISHOMA (12:00 - 13:00)
    sessions.push({
      id: `D${dayNum}-S5`,
      timeSlot: '12.00 - 13.00',
      sessionType: 'ISTIRAHAT',
      activityTitle: 'ISHOMA (Istirahat, Sholat, dan Makan Siang)',
      jp: 0,
      instructorType: 'PANITIA',
      instructorName: 'Panitia Penyelenggara',
      instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI',
      room: 'Masjid & Ruang Makan Kampus'
    });

    // Afternoon Slot 1 (13:00 - 15:15)
    {
      const subj = subjects[subjCursor % subjects.length];
      const codeMatch = subj.match(/^(\d{2}_\d{2})/);
      const inst = resolveInstructorForSubject(subj, subjCursor);
      subjCursor++;
      sessions.push({
        id: `D${dayNum}-S6`,
        timeSlot: '13.00 - 15.15',
        sessionType: 'MATERI_POKOK',
        subjectCode: codeMatch ? codeMatch[1] : undefined,
        activityTitle: subj,
        jp: 3,
        instructorType: inst.type,
        instructorId: inst.id,
        instructorName: inst.name,
        instructorInstitution: inst.institution,
        room: defaultRoom
      });
    }

    // Coffee Break Sore (15:15 - 15:30)
    sessions.push({
      id: `D${dayNum}-S7`,
      timeSlot: '15.15 - 15.30',
      sessionType: 'ISTIRAHAT',
      activityTitle: 'Rehat Kopi Sore & Sholat Ashar',
      jp: 0,
      instructorType: 'PANITIA',
      instructorName: 'Panitia Penyelenggara',
      instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI',
      room: 'Lobby / Masjid Kampus'
    });

    // Afternoon Slot 2 (15:30 - 17:00)
    if (isLastDay && totalDays > 1) {
      sessions.push({
        id: `D${dayNum}-S8`,
        timeSlot: '15.30 - 17.00',
        sessionType: 'EVALUASI_PENUTUPAN',
        activityTitle: 'Evaluasi Komprehensif, Rencana Tindak Lanjut (RTL) & Upacara Penutupan Diklat',
        jp: 2,
        instructorType: 'INTERNAL_WI',
        instructorName: 'Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.',
        instructorInstitution: 'Plt. Kapuspimjemenhan BPSDM Han Kemhan RI',
        room: defaultRoom,
        notes: 'Penyerahan Sertifikat & Penutupan Resmi Diklat'
      });
    } else {
      const hasRemainingUniqueSubj = subjCursor < subjects.length;
      const subj = subjects[subjCursor % subjects.length];
      const codeMatch = subj.match(/^(\d{2}_\d{2})/);
      const inst = resolveInstructorForSubject(subj, subjCursor);
      if (hasRemainingUniqueSubj) subjCursor++;

      sessions.push({
        id: `D${dayNum}-S8`,
        timeSlot: '15.30 - 17.00',
        sessionType: hasRemainingUniqueSubj ? 'MATERI_POKOK' : 'PRAKTIK_DISKUSI',
        subjectCode: codeMatch ? codeMatch[1] : undefined,
        activityTitle: hasRemainingUniqueSubj
          ? subj
          : `Pendalaman Studi Kasus & Praktik Terpadu: ${subj}`,
        jp: 2,
        instructorType: inst.type,
        instructorId: inst.id,
        instructorName: inst.name,
        instructorInstitution: inst.institution,
        room: defaultRoom
      });
    }

    const themeTitle = isFirstDay
      ? 'Pembukaan, Pengarahan Pimpinan & Fondasi Dasar Kurikulum'
      : isLastDay
      ? 'Integrasi Materi Inti, Simulasi Akhir, Evaluasi & Penutupan'
      : `Pendalaman Materi Inti & Praktik Aplikasi (Hari Ke-${dayNum})`;

    days.push({
      dayNumber: dayNum,
      dateStr: dateObj.iso,
      displayDate: dateObj.display,
      themeTitle,
      sessions
    });
  }

  return {
    programId: program.id,
    programCode: program.code,
    programName: program.name,
    customDurationDays: totalDays,
    updatedAt: new Date().toISOString().split('T')[0],
    days
  };
}

export const RundownAcaraView: React.FC<RundownAcaraViewProps> = ({
  initialProgram,
  assignments,
  onNavigateToLecturer,
  onSelectProgramDetail,
  onOpenHanjarForSubject
}) => {
  const [selectedProgramId, setSelectedProgramId] = useState<number>(
    initialProgram ? initialProgram.id : TRAINING_PROGRAMS[0].id
  );
  const [externalSpeakers] = useState<ExternalSpeaker[]>(() => getStoredExternalSpeakers());

  // Sync if initialProgram prop changes
  useEffect(() => {
    if (initialProgram) {
      setSelectedProgramId(initialProgram.id);
    }
  }, [initialProgram]);

  const currentProgram = useMemo(
    () => TRAINING_PROGRAMS.find(p => p.id === selectedProgramId) || TRAINING_PROGRAMS[0],
    [selectedProgramId]
  );

  const [storedRundowns, setStoredRundowns] = useState<Record<number, ProgramRundownData>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY_RUNDOWNS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return {};

      const PRACTICE_PREFIX = 'Pendalaman Studi Kasus & Praktik Terpadu: ';
      let changed = false;
      const healedMap: Record<number, ProgramRundownData> = {};

      for (const [k, val] of Object.entries(parsed as Record<string, ProgramRundownData>)) {
        const pid = Number(val?.programId ?? k);
        if (!val || !Array.isArray(val.days) || !Number.isFinite(pid) || pid < 1) {
          healedMap[Number(k)] = val;
          continue;
        }
        const existingTitles = new Set<string>();
        val.days.forEach(day =>
          (day.sessions || []).forEach(s => {
            if (s?.activityTitle) existingTitles.add(s.activityTitle.trim().toLowerCase());
          })
        );
        let progChanged = false;
        const nextDays = val.days.map(day => {
          if (!Array.isArray(day.sessions)) return day;
          const nextSessions: RundownSession[] = [];
          let dayChanged = false;
          for (const s of day.sessions) {
            if (
              !s ||
              !s.activityTitle ||
              (s.sessionType !== 'MATERI_POKOK' && s.sessionType !== 'PRAKTIK_DISKUSI')
            ) {
              nextSessions.push(s);
              continue;
            }
            const hasPracticePrefix = s.activityTitle.startsWith(PRACTICE_PREFIX);
            const rawTitle = hasPracticePrefix
              ? s.activityTitle.slice(PRACTICE_PREFIX.length).trim()
              : s.activityTitle.trim();
            const expanded = expandSubjectToCanonical(pid, rawTitle, false);
            if (expanded.length === 0) {
              nextSessions.push(s);
              continue;
            }
            const firstTitle = hasPracticePrefix ? `${PRACTICE_PREFIX}${expanded[0]}` : expanded[0];
            const firstCode = expanded[0].match(/^(\d{2}_\d{2})/)?.[1] || s.subjectCode;
            if (expanded.length === 1) {
              if (firstTitle !== s.activityTitle || firstCode !== s.subjectCode) {
                dayChanged = true;
                nextSessions.push({ ...s, activityTitle: firstTitle, subjectCode: firstCode });
              } else {
                nextSessions.push(s);
              }
            } else {
              dayChanged = true;
              const splitJp = Math.max(1, Math.round((s.jp || 2) / expanded.length));
              nextSessions.push({
                ...s,
                activityTitle: firstTitle,
                subjectCode: firstCode,
                jp: splitJp
              });
              existingTitles.add(firstTitle.toLowerCase());
              expanded.slice(1).forEach((extraSubj, idx) => {
                const extraTitle = hasPracticePrefix ? `${PRACTICE_PREFIX}${extraSubj}` : extraSubj;
                if (existingTitles.has(extraTitle.toLowerCase())) return;
                existingTitles.add(extraTitle.toLowerCase());
                nextSessions.push({
                  ...s,
                  id: `${s.id}_split_${idx + 1}`,
                  timeSlot: 'Sesuaikan Slot',
                  subjectCode: extraSubj.match(/^(\d{2}_\d{2})/)?.[1] || s.subjectCode,
                  activityTitle: extraTitle,
                  jp: splitJp,
                  notes: s.notes
                    ? `${s.notes} · Dipisahkan otomatis dari materi gabungan lama`
                    : 'Dipisahkan otomatis dari materi gabungan lama'
                });
              });
            }
          }
          if (dayChanged) {
            progChanged = true;
            return { ...day, sessions: nextSessions };
          }
          return day;
        });
        if (progChanged) {
          changed = true;
          healedMap[pid] = { ...val, days: nextDays };
        } else {
          healedMap[pid] = val;
        }
      }

      if (changed) {
        localStorage.setItem(STORAGE_KEY_RUNDOWNS, JSON.stringify(healedMap));
      }
      return healedMap;
    } catch {
      return {};
    }
  });

  const currentRundown = useMemo(() => {
    if (storedRundowns[currentProgram.id]) {
      return storedRundowns[currentProgram.id];
    }
    return generateAutomaticRundown(
      currentProgram,
      currentProgram.durationDays,
      assignments,
      externalSpeakers
    );
  }, [storedRundowns, currentProgram, assignments, externalSpeakers]);

  const [durationInput, setDurationInput] = useState<number>(currentRundown.customDurationDays);
  const [activeDayNumber, setActiveDayNumber] = useState<number>(1);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState<boolean>(false);

  useEffect(() => {
    setDurationInput(currentRundown.customDurationDays);
    setActiveDayNumber(1);
    setEditingSessionId(null);
  }, [currentProgram.id, currentRundown.customDurationDays]);

  const saveRundownToStorage = (updated: ProgramRundownData, message?: string) => {
    const next = {
      ...storedRundowns,
      [updated.programId]: {
        ...updated,
        updatedAt: new Date().toISOString().split('T')[0]
      }
    };
    setStoredRundowns(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_RUNDOWNS, JSON.stringify(next));
    }
    if (message) {
      setSaveToast(message);
      setTimeout(() => setSaveToast(null), 3500);
    }
  };

  const handleRegenerateByDuration = (newDuration: number) => {
    const clamped = Math.max(1, Math.min(60, newDuration || currentProgram.durationDays));
    setDurationInput(clamped);
    const generated = generateAutomaticRundown(currentProgram, clamped, assignments, externalSpeakers);
    saveRundownToStorage(
      generated,
      `Rundown otomatis ${currentProgram.code} berhasil disusun ulang untuk durasi ${clamped} Hari!`
    );
    setActiveDayNumber(1);
  };

  const handleUpdateSession = (dayNumber: number, sessionId: string, patch: Partial<RundownSession>) => {
    const nextDays = currentRundown.days.map(day => {
      if (day.dayNumber !== dayNumber) return day;
      return {
        ...day,
        sessions: day.sessions.map(s => (s.id === sessionId ? { ...s, ...patch } : s))
      };
    });
    saveRundownToStorage({ ...currentRundown, days: nextDays });
  };

  const handleAddSession = (dayNumber: number) => {
    const allSubjs = getProgramSubjects(currentProgram);
    const defaultSubj = allSubjs[0] || 'Materi Tambahan / Diskusi Kelompok';
    const newSession: RundownSession = {
      id: `D${dayNumber}-S${Date.now().toString().slice(-4)}`,
      timeSlot: '17.00 - 18.00',
      sessionType: 'PRAKTIK_DISKUSI',
      subjectCode: defaultSubj.match(/^(\d{2}_\d{2})/)?.[1],
      activityTitle: defaultSubj,
      jp: 2,
      instructorType: 'INTERNAL_WI',
      instructorId: LECTURERS_DATA[0].id,
      instructorName: LECTURERS_DATA[0].name,
      instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI',
      room: currentProgram.location.includes('Pondok Labu')
        ? 'Gedung Soedirman Kampus Pondok Labu'
        : 'Graha Yudha Kampus Puspimjemenhan Salemba'
    };

    const nextDays = currentRundown.days.map(day => {
      if (day.dayNumber !== dayNumber) return day;
      return {
        ...day,
        sessions: [...day.sessions, newSession]
      };
    });
    saveRundownToStorage({ ...currentRundown, days: nextDays }, 'Sesi baru berhasil ditambahkan ke Rundown.');
    setEditingSessionId(newSession.id);
  };

  const handleDeleteSession = (dayNumber: number, sessionId: string) => {
    const nextDays = currentRundown.days.map(day => {
      if (day.dayNumber !== dayNumber) return day;
      return {
        ...day,
        sessions: day.sessions.filter(s => s.id !== sessionId)
      };
    });
    saveRundownToStorage({ ...currentRundown, days: nextDays }, 'Sesi berhasil dihapus dari Rundown.');
  };

  const handleMoveSession = (dayNumber: number, idx: number, direction: 'UP' | 'DOWN') => {
    const nextDays = currentRundown.days.map(day => {
      if (day.dayNumber !== dayNumber) return day;
      const arr = [...day.sessions];
      const targetIdx = direction === 'UP' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= arr.length) return day;
      const temp = arr[idx];
      arr[idx] = arr[targetIdx];
      arr[targetIdx] = temp;
      return { ...day, sessions: arr };
    });
    saveRundownToStorage({ ...currentRundown, days: nextDays });
  };

  // Summary metrics for current rundown
  const totalJp = useMemo(() => {
    return currentRundown.days.reduce(
      (sum, d) => sum + d.sessions.reduce((sSum, s) => sSum + (Number(s.jp) || 0), 0),
      0
    );
  }, [currentRundown]);

  const internalSessionsCount = useMemo(() => {
    return currentRundown.days.reduce(
      (sum, d) => sum + d.sessions.filter(s => s.instructorType === 'INTERNAL_WI' && s.jp > 0).length,
      0
    );
  }, [currentRundown]);

  const externalSessionsCount = useMemo(() => {
    return currentRundown.days.reduce(
      (sum, d) => sum + d.sessions.filter(s => s.instructorType === 'EXTERNAL').length,
      0
    );
  }, [currentRundown]);

  const availableSubjects = useMemo(() => getProgramSubjects(currentProgram), [currentProgram]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner with Official Puspimjemenhan Logo */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 border border-slate-800 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/assets/aistudio/download_625c72b1.jpg"
              alt="Logo Puspimjemenhan BPSDM Han Kemhan RI"
              className="w-16 h-16 rounded-full object-cover border-2 border-amber-400 shadow-lg shrink-0 bg-slate-950"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  PENYUSUN RUNDOWN OTOMATIS &amp; INTERAKTIF TA 2027
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Satker: Puspimjemenhan BPSDM Han Kemhan RI
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                Penyusunan Rundown Acara Diklat Otomatis &amp; Alokasi Pengampu
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Menyusun jadwal sesi harian secara otomatis sesuai lama waktu pelatihan, terintegrasi dengan kode materi (<span className="font-mono text-amber-300">No Diklat_No Materi</span>), Widyaiswara Internal, serta Pemateri Eksternal.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowPrintPreview(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Rundown Resmi</span>
            </button>
            <button
              onClick={() => handleRegenerateByDuration(currentProgram.durationDays)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              title="Reset ke Durasi Standar Katalog"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset Standar ({currentProgram.durationDays} Hari)</span>
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {saveToast && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{saveToast}</span>
          </div>
        )}
      </div>

      {/* Controls Bar: Select Program & Adjust Duration Days */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Program Selector */}
          <div className="lg:col-span-6">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Pilih Program Diklat / Kursus / Workshop (43 Program TA 2027)
            </label>
            <select
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
            >
              {TRAINING_PROGRAMS.map((prog) => (
                <option key={prog.id} value={prog.id}>
                  [{prog.code}] {prog.name} — ({prog.durationLabel} • {prog.method})
                </option>
              ))}
            </select>
          </div>

          {/* Adjustable Training Duration (Lama Waktu Pelatihan) */}
          <div className="lg:col-span-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Lama Waktu Pelatihan (Hari)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={60}
                value={durationInput}
                onChange={(e) => setDurationInput(Number(e.target.value))}
                className="w-24 px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-black text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-xs text-slate-500 font-medium">
                Hari Kerja (Standar: <strong>{currentProgram.durationDays} Hari</strong>)
              </span>
            </div>
          </div>

          {/* Generate Button */}
          <div className="lg:col-span-3">
            <button
              onClick={() => handleRegenerateByDuration(durationInput)}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Susun Otomatis ({durationInput} Hari)</span>
            </button>
          </div>
        </div>

        {/* Program Quick Metadata & Hyperlink */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
              <Calendar className="w-3.5 h-3.5 text-amber-600" />
              Jadwal Katalog: {currentProgram.displayDate}
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              {currentProgram.location}
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <Layers className="w-3.5 h-3.5" />
              {availableSubjects.length} Kode Materi ({String(currentProgram.id).padStart(2, '0')}_01 s.d. {String(currentProgram.id).padStart(2, '0')}_{String(availableSubjects.length).padStart(2, '0')})
            </span>
          </div>

          {onSelectProgramDetail && (
            <button
              onClick={() => onSelectProgramDetail(currentProgram)}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Lihat Silabus &amp; Detail {currentProgram.code}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-500 block">Durasi Rundown</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">
            {currentRundown.customDurationDays} Hari
          </span>
          <span className="text-[11px] text-slate-500">{currentRundown.days.length} Hari Terjadwal</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-500 block">Total Jam Pelajaran</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">{totalJp} JP</span>
          <span className="text-[11px] text-slate-500">@ 45 Menit Tatap Muka / Praktik</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-500 block">Sesi WI Internal</span>
          <span className="text-2xl font-black text-blue-700 mt-1 block">{internalSessionsCount} Sesi</span>
          <span className="text-[11px] text-slate-500">Puspimjemenhan BPSDM Han Kemhan RI</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase text-slate-500 block">Sesi Pemateri Eksternal</span>
          <span className="text-2xl font-black text-purple-700 mt-1 block">{externalSessionsCount} Sesi</span>
          <span className="text-[11px] text-slate-500">Narasumber Luar Satker Puspimjemenhan</span>
        </div>
      </div>

      {/* Day Selector Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveDayNumber(0)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                activeDayNumber === 0
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Tampilkan Semua Hari (1 s.d. {currentRundown.days.length})
            </button>
            {currentRundown.days.map((day) => (
              <button
                key={day.dayNumber}
                onClick={() => setActiveDayNumber(day.dayNumber)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  activeDayNumber === day.dayNumber
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Hari Ke-{day.dayNumber} ({day.dateStr.slice(5)})
              </button>
            ))}
          </div>
        </div>

        {/* Days Schedule List */}
        <div className="p-5 space-y-8">
          {currentRundown.days
            .filter(d => activeDayNumber === 0 || d.dayNumber === activeDayNumber)
            .map((day) => (
              <div key={day.dayNumber} className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                {/* Day Header */}
                <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-amber-400 font-black text-xs">
                        HARI KE-{day.dayNumber}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">{day.displayDate}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">{day.themeTitle}</p>
                  </div>

                  <button
                    onClick={() => handleAddSession(day.dayNumber)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Sesi Hari Ke-{day.dayNumber}</span>
                  </button>
                </div>

                {/* Sessions Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-bold">
                        <th className="p-3 w-32">Waktu (WIB)</th>
                        <th className="p-3 w-24">Kode / Jenis</th>
                        <th className="p-3">Mata Pelatihan / Kegiatan Acara</th>
                        <th className="p-3 w-16 text-center">JP</th>
                        <th className="p-3 w-72">Pengampu (WI Internal / Pemateri Eksternal)</th>
                        <th className="p-3 w-44">Ruangan</th>
                        <th className="p-3 w-28 text-right">Aksi Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {day.sessions.map((session, sIdx) => {
                        const isEditing = editingSessionId === session.id;
                        const isBreak = session.sessionType === 'ISTIRAHAT';

                        return (
                          <tr
                            key={session.id}
                            className={`${
                              isBreak
                                ? 'bg-slate-50/70 text-slate-500'
                                : isEditing
                                ? 'bg-amber-50/60'
                                : 'hover:bg-slate-50/80'
                            } transition`}
                          >
                            {/* Time Slot */}
                            <td className="p-3 font-mono font-bold text-slate-800 align-top">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={session.timeSlot}
                                  onChange={(e) =>
                                    handleUpdateSession(day.dayNumber, session.id, { timeSlot: e.target.value })
                                  }
                                  className="w-28 px-2 py-1 rounded border border-slate-300 bg-white text-xs font-mono"
                                />
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>{session.timeSlot}</span>
                                </div>
                              )}
                            </td>

                            {/* Code / Session Type Badge */}
                            <td className="p-3 align-top">
                              {session.subjectCode ? (
                                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-mono font-bold text-[11px] inline-block">
                                  {session.subjectCode}
                                </span>
                              ) : (
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold inline-block ${
                                    session.sessionType === 'JAM_PIMPINAN'
                                      ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                                      : session.sessionType === 'ISTIRAHAT'
                                      ? 'bg-slate-200 text-slate-700'
                                      : session.sessionType === 'EVALUASI_PENUTUPAN'
                                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                      : 'bg-blue-100 text-blue-900'
                                  }`}
                                >
                                  {session.sessionType.replace('_', ' ')}
                                </span>
                              )}
                            </td>

                            {/* Activity / Subject Title */}
                            <td className="p-3 align-top">
                              {isEditing ? (
                                <div className="space-y-2">
                                  <select
                                    value={session.activityTitle}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      const codeMatch = val.match(/^(\d{2}_\d{2})/);
                                      handleUpdateSession(day.dayNumber, session.id, {
                                        activityTitle: val,
                                        subjectCode: codeMatch ? codeMatch[1] : undefined
                                      });
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-semibold"
                                  >
                                    <option value={session.activityTitle}>{session.activityTitle}</option>
                                    <optgroup label={`Materi Kurikulum ${currentProgram.code}`}>
                                      {availableSubjects.map((subj, idx) => (
                                        <option key={idx} value={subj}>
                                          {subj}
                                        </option>
                                      ))}
                                    </optgroup>
                                  </select>
                                  <input
                                    type="text"
                                    value={session.activityTitle}
                                    onChange={(e) =>
                                      handleUpdateSession(day.dayNumber, session.id, { activityTitle: e.target.value })
                                    }
                                    placeholder="Atau ketik judul kegiatan/materi kustom..."
                                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                                  />
                                </div>
                              ) : (
                                <div>
                                  <div className="font-bold text-slate-900 leading-snug">
                                    {session.activityTitle}
                                  </div>
                                  {session.notes && (
                                    <div className="text-[11px] text-slate-500 mt-0.5 italic">{session.notes}</div>
                                  )}
                                  {!isBreak && session.jp > 0 && onOpenHanjarForSubject && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onOpenHanjarForSubject(
                                          session.activityTitle,
                                          currentProgram.id,
                                          session.instructorName
                                        )
                                      }
                                      className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold transition cursor-pointer"
                                      title="Buka atau sematkan Bahan Ajar (Hanjar) Google Drive untuk sesi materi ini"
                                    >
                                      <FolderOpen className="w-3 h-3 text-emerald-700" />
                                      <span>Bahan Ajar (Hanjar) Google Drive &amp; Embed</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* JP */}
                            <td className="p-3 text-center font-mono font-bold align-top">
                              {isEditing ? (
                                <input
                                  type="number"
                                  min={0}
                                  max={12}
                                  value={session.jp}
                                  onChange={(e) =>
                                    handleUpdateSession(day.dayNumber, session.id, { jp: Number(e.target.value) })
                                  }
                                  className="w-14 px-2 py-1 rounded border border-slate-300 bg-white text-center text-xs"
                                />
                              ) : session.jp > 0 ? (
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                                  {session.jp} JP
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>

                            {/* Instructor / Speaker with Hyperlink & Internal/External Switcher */}
                            <td className="p-3 align-top">
                              {isEditing ? (
                                <div className="space-y-2">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const firstWi = LECTURERS_DATA[0];
                                        handleUpdateSession(day.dayNumber, session.id, {
                                          instructorType: 'INTERNAL_WI',
                                          instructorId: firstWi.id,
                                          instructorName: firstWi.name,
                                          instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI'
                                        });
                                      }}
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                        session.instructorType === 'INTERNAL_WI'
                                          ? 'bg-blue-600 text-white'
                                          : 'bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      WI Internal (60)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const firstExt = externalSpeakers[0];
                                        handleUpdateSession(day.dayNumber, session.id, {
                                          instructorType: 'EXTERNAL',
                                          instructorId: firstExt.id,
                                          instructorName: firstExt.name,
                                          instructorInstitution: firstExt.institution
                                        });
                                      }}
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                        session.instructorType === 'EXTERNAL'
                                          ? 'bg-purple-600 text-white'
                                          : 'bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      Pemateri Eksternal
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateSession(day.dayNumber, session.id, {
                                          instructorType: 'PANITIA',
                                          instructorId: undefined,
                                          instructorName: 'Panitia Penyelenggara',
                                          instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI'
                                        })
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                        session.instructorType === 'PANITIA'
                                          ? 'bg-slate-800 text-white'
                                          : 'bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      Panitia/Pimpinan
                                    </button>
                                  </div>

                                  {session.instructorType === 'INTERNAL_WI' && (
                                    <select
                                      value={session.instructorId || LECTURERS_DATA[0].id}
                                      onChange={(e) => {
                                        const id = Number(e.target.value);
                                        const wi = LECTURERS_DATA.find(l => l.id === id);
                                        if (wi) {
                                          handleUpdateSession(day.dayNumber, session.id, {
                                            instructorId: wi.id,
                                            instructorName: wi.name,
                                            instructorInstitution: 'Puspimjemenhan BPSDM Han Kemhan RI'
                                          });
                                        }
                                      }}
                                      className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs font-semibold"
                                    >
                                      {LECTURERS_DATA.map(wi => (
                                        <option key={wi.id} value={wi.id}>
                                          No. {wi.id} • {wi.name} ({wi.rankTitle})
                                        </option>
                                      ))}
                                    </select>
                                  )}

                                  {session.instructorType === 'EXTERNAL' && (
                                    <div className="space-y-1.5">
                                      <select
                                        value={session.instructorId || externalSpeakers[0]?.id}
                                        onChange={(e) => {
                                          const id = Number(e.target.value);
                                          const ext = externalSpeakers.find(x => x.id === id);
                                          if (ext) {
                                            handleUpdateSession(day.dayNumber, session.id, {
                                              instructorId: ext.id,
                                              instructorName: ext.name,
                                              instructorInstitution: ext.institution
                                            });
                                          }
                                        }}
                                        className="w-full px-2 py-1.5 rounded border border-purple-300 bg-purple-50 text-xs font-semibold"
                                      >
                                        {externalSpeakers.map(ext => (
                                          <option key={ext.id} value={ext.id}>
                                            [EKSTERNAL] {ext.name} — {ext.institution}
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        type="text"
                                        value={session.instructorName}
                                        onChange={(e) =>
                                          handleUpdateSession(day.dayNumber, session.id, {
                                            instructorName: e.target.value
                                          })
                                        }
                                        placeholder="Nama Pemateri Eksternal..."
                                        className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs"
                                      />
                                      <input
                                        type="text"
                                        value={session.instructorInstitution}
                                        onChange={(e) =>
                                          handleUpdateSession(day.dayNumber, session.id, {
                                            instructorInstitution: e.target.value
                                          })
                                        }
                                        placeholder="Satker / Instansi Asal Eksternal..."
                                        className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs"
                                      />
                                    </div>
                                  )}

                                  {session.instructorType === 'PANITIA' && (
                                    <input
                                      type="text"
                                      value={session.instructorName}
                                      onChange={(e) =>
                                        handleUpdateSession(day.dayNumber, session.id, {
                                          instructorName: e.target.value
                                        })
                                      }
                                      className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs"
                                    />
                                  )}
                                </div>
                              ) : (
                                <div>
                                  {session.instructorId && onNavigateToLecturer ? (
                                    <button
                                      type="button"
                                      onClick={() => onNavigateToLecturer(session.instructorId!)}
                                      className="font-bold text-blue-700 hover:text-amber-700 hover:underline flex items-center gap-1 text-left cursor-pointer group"
                                      title="Klik untuk membuka profil & data Widyaiswara / Pemateri ini"
                                    >
                                      <span>{session.instructorName}</span>
                                      <ExternalLink className="w-3 h-3 opacity-75 group-hover:opacity-100 shrink-0" />
                                    </button>
                                  ) : (
                                    <div className="font-bold text-slate-800">{session.instructorName}</div>
                                  )}

                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    {session.instructorType === 'EXTERNAL' ? (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-900 border border-purple-300">
                                        PEMATERI EKSTERNAL
                                      </span>
                                    ) : session.instructorType === 'INTERNAL_WI' ? (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                                        WI PUSPIMJEMENHAN
                                      </span>
                                    ) : null}
                                    <span className="text-[10px] text-slate-500 truncate">
                                      {session.instructorInstitution}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Room */}
                            <td className="p-3 text-slate-600 align-top">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={session.room}
                                  onChange={(e) =>
                                    handleUpdateSession(day.dayNumber, session.id, { room: e.target.value })
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs"
                                />
                              ) : (
                                <span className="text-[11px]">{session.room}</span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="p-3 text-right align-top">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleMoveSession(day.dayNumber, sIdx, 'UP')}
                                  disabled={sIdx === 0}
                                  className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                                  title="Geser Naik"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveSession(day.dayNumber, sIdx, 'DOWN')}
                                  disabled={sIdx === day.sessions.length - 1}
                                  className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                                  title="Geser Turun"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingSessionId(isEditing ? null : session.id)}
                                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer flex items-center gap-1 ${
                                    isEditing
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-100 hover:bg-amber-100 text-slate-700 border border-slate-300'
                                  }`}
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>{isEditing ? 'Selesai' : 'Edit'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSession(day.dayNumber, session.id)}
                                  className="p-1 rounded hover:bg-red-100 text-red-600 cursor-pointer"
                                  title="Hapus Sesi"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Official Print Rundown Modal */}
      {showPrintPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-300 overflow-hidden my-8 max-h-[92vh] flex flex-col">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0 print:hidden">
              <div className="flex items-center gap-3">
                <Printer className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-sm">
                    Pratinjau Cetak Rundown Acara Resmi — {currentProgram.code}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Pengesahan: Plt. Kapuspimjemenhan Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  onClick={() => setShowPrintPreview(false)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div className="p-8 overflow-y-auto flex-1 space-y-6 text-slate-900">
              {/* Official Kop Dinas with Logo Puspimjemenhan */}
              <div className="border-b-4 border-double border-slate-900 pb-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src="/assets/aistudio/download_625c72b1.jpg"
                    alt="Logo Puspimjemenhan"
                    className="w-20 h-20 rounded-full object-cover border border-slate-300"
                  />
                  <div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                      KEMENTERIAN PERTAHANAN REPUBLIK INDONESIA
                    </h4>
                    <h3 className="font-black text-sm uppercase tracking-wide text-slate-900">
                      BADAN PENGEMBANGAN SUMBER DAYA MANUSIA PERTAHANAN
                    </h3>
                    <h4 className="font-extrabold text-xs uppercase text-amber-800">
                      PUSAT KEPEMIMPINAN DAN MANAJEMEN PERTAHANAN (PUSPIMJEMENHAN)
                    </h4>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      Kampus Salemba: Jl. Salemba Raya No. 14 Jakarta Pusat • Kampus Pondok Labu: Jl. RS. Fatmawati Jakarta Selatan
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono text-[10px] text-slate-600">
                  <div>KODE: {currentProgram.code}</div>
                  <div>DURASI: {currentRundown.customDurationDays} HARI ({totalJp} JP)</div>
                  <div>TAHUN ANGGARAN 2027</div>
                </div>
              </div>

              <div className="text-center space-y-1">
                <h2 className="font-black text-base uppercase underline">
                  RUNDOWN ACARA &amp; JADWAL JAM PELAJARAN DIKLAT
                </h2>
                <h3 className="font-bold text-sm uppercase text-slate-800">
                  {currentProgram.name}
                </h3>
                <p className="text-xs text-slate-600">
                  Metode: {currentProgram.method} • Lama Waktu Pelatihan: {currentRundown.customDurationDays} Hari Kerja • Lokasi: {currentProgram.location}
                </p>
              </div>

              {currentRundown.days.map((day) => (
                <div key={day.dayNumber} className="space-y-2">
                  <div className="bg-slate-100 px-3 py-1.5 border border-slate-300 font-bold text-xs flex items-center justify-between">
                    <span>
                      HARI KE-{day.dayNumber} — {day.displayDate}
                    </span>
                    <span className="text-[11px] font-normal text-slate-600">{day.themeTitle}</span>
                  </div>
                  <table className="w-full border border-slate-300 text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-300">
                        <th className="p-1.5 border-r border-slate-300 w-28 text-center">Waktu (WIB)</th>
                        <th className="p-1.5 border-r border-slate-300 w-16 text-center">Kode</th>
                        <th className="p-1.5 border-r border-slate-300 text-left">Mata Pelatihan / Kegiatan</th>
                        <th className="p-1.5 border-r border-slate-300 w-12 text-center">JP</th>
                        <th className="p-1.5 border-r border-slate-300 w-64 text-left">Widyaiswara / Pemateri &amp; Satker</th>
                        <th className="p-1.5 w-36 text-left">Ruangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {day.sessions.map((s) => (
                        <tr key={s.id} className="border-b border-slate-200">
                          <td className="p-1.5 border-r border-slate-200 text-center font-mono">{s.timeSlot}</td>
                          <td className="p-1.5 border-r border-slate-200 text-center font-mono font-bold">
                            {s.subjectCode || '-'}
                          </td>
                          <td className="p-1.5 border-r border-slate-200 font-semibold">{s.activityTitle}</td>
                          <td className="p-1.5 border-r border-slate-200 text-center font-mono">
                            {s.jp > 0 ? s.jp : '-'}
                          </td>
                          <td className="p-1.5 border-r border-slate-200">
                            <div className="font-bold">{s.instructorName}</div>
                            <div className="text-[10px] text-slate-600">
                              {s.instructorType === 'EXTERNAL' ? `[Eksternal] ${s.instructorInstitution}` : s.instructorInstitution}
                            </div>
                          </td>
                          <td className="p-1.5 text-[10px]">{s.room}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}

              {/* Signature Block */}
              <div className="pt-6 flex justify-end text-xs">
                <div className="text-center w-80">
                  <p>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p className="font-bold mt-1">Plt. Kepala Pusat Kepemimpinan dan Manajemen Pertahanan</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.</p>
                  <p className="text-[10px] text-slate-600">Plt. Kapuspimjemenhan BPSDM Han Kemhan RI</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
