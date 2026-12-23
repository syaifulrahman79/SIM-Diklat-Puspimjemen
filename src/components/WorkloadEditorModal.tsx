import React, { useState, useMemo } from 'react';
import {
  TRAINING_PROGRAMS,
  getSubjectHierarchyDetails,
  getSubjectJpFromHierarchy
} from '../data/programsData.ts';
import {
  Lecturer,
  LecturerPreference,
  getProgramSubjects,
  getWiGradeStandard
} from '../data/lecturersData.ts';
import {
  AssignmentRecord,
  applyRecommendedJpBalanceForLecturer,
  buildAssignmentRecordFromInput,
  checkProgramDateOverlap,
  checkSubjectTaken,
  getAssignmentEffectiveJp,
  getAssignmentSubMateriList,
  getWorkloadDistributionSummary
} from '../data/assignmentStore.ts';
import {
  X,
  Plus,
  Trash2,
  Scale,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronDown,
  ChevronUp,
  Save,
  Sparkles,
  BookOpen
} from 'lucide-react';

interface WorkloadEditorModalProps {
  lecturer: Lecturer;
  assignments: AssignmentRecord[];
  preferencesMap: Record<number, LecturerPreference>;
  onClose: () => void;
  onUpdateAssignments: (next: AssignmentRecord[], notice?: string) => void;
}

export const WorkloadEditorModal: React.FC<WorkloadEditorModalProps> = ({
  lecturer,
  assignments,
  preferencesMap,
  onClose,
  onUpdateAssignments
}) => {
  const [localAssignments, setLocalAssignments] = useState<AssignmentRecord[]>(() => [...assignments]);
  const [expandedSubMateriId, setExpandedSubMateriId] = useState<string | null>(null);
  const [balanceMessage, setBalanceMessage] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const summary = useMemo(
    () => getWorkloadDistributionSummary(localAssignments, preferencesMap),
    [localAssignments, preferencesMap]
  );

  const stat = useMemo(
    () => summary.lecturerStats.find(s => s.lecturerId === lecturer.id),
    [summary, lecturer.id]
  );

  const wiAssignments = useMemo(
    () => localAssignments.filter(a => a.lecturerId === lecturer.id),
    [localAssignments, lecturer.id]
  );

  const std = getWiGradeStandard(lecturer.grade);

  const handleApplyAutoRebalance = () => {
    setLocalError(null);
    const { updatedAssignments, summaryNote } = applyRecommendedJpBalanceForLecturer(
      lecturer.id,
      localAssignments,
      preferencesMap
    );
    setLocalAssignments(updatedAssignments);
    setBalanceMessage(summaryNote);
  };

  const handleProgramChange = (asgId: string, newProgId: number) => {
    setLocalError(null);
    const prog = TRAINING_PROGRAMS.find(p => p.id === newProgId);
    if (!prog) return;
    const subjects = getProgramSubjects(prog);
    const defaultSubject =
      subjects.find(
        s => !localAssignments.some(a => a.id !== asgId && a.programId === prog.id && a.subject.trim().toLowerCase() === s.trim().toLowerCase())
      ) ||
      subjects[0] ||
      prog.name;
    const details = getSubjectHierarchyDetails(prog.id, defaultSubject);
    const existing = localAssignments.find(a => a.id === asgId);
    const rebuilt = buildAssignmentRecordFromInput(
      {
        id: asgId,
        lecturerId: lecturer.id,
        programId: prog.id,
        subject: defaultSubject,
        hoursJp: details.jp,
        subMateriList: details.subSubMateris,
        room: existing?.room,
        isHoursManuallyEdited: false
      },
      preferencesMap
    );
    if (!rebuilt) return;
    setLocalAssignments(prev => prev.map(a => (a.id === asgId ? rebuilt : a)));
  };

  const handleSubjectChange = (asgId: string, progId: number, newSubject: string) => {
    setLocalError(null);
    const existing = localAssignments.find(a => a.id === asgId);
    const details = getSubjectHierarchyDetails(progId, newSubject);
    const keepManualJp = existing?.isHoursManuallyEdited ? existing.hoursJp : details.jp;
    const rebuilt = buildAssignmentRecordFromInput(
      {
        id: asgId,
        lecturerId: lecturer.id,
        programId: progId,
        subject: newSubject,
        hoursJp: keepManualJp,
        subMateriList: details.subSubMateris,
        room: existing?.room,
        isHoursManuallyEdited: existing?.isHoursManuallyEdited
      },
      preferencesMap
    );
    if (!rebuilt) return;
    setLocalAssignments(prev => prev.map(a => (a.id === asgId ? rebuilt : a)));
  };

  const handleHoursChange = (asgId: string, rawVal: string) => {
    setLocalError(null);
    const parsed = parseInt(rawVal, 10);
    const validJp = Number.isFinite(parsed) ? Math.max(1, Math.min(120, parsed)) : 1;
    setLocalAssignments(prev =>
      prev.map(a =>
        a.id === asgId
          ? {
              ...a,
              hoursJp: validJp,
              isHoursManuallyEdited: true
            }
          : a
      )
    );
  };

  const handleRoomChange = (asgId: string, newRoom: string) => {
    setLocalAssignments(prev =>
      prev.map(a => (a.id === asgId ? { ...a, room: newRoom } : a))
    );
  };

  const handleToggleSubMateri = (asgId: string, subItem: string, allAvailable: string[]) => {
    setLocalAssignments(prev =>
      prev.map(a => {
        if (a.id !== asgId) return a;
        const current = a.subMateriList && a.subMateriList.length > 0 ? a.subMateriList : allAvailable;
        const exists = current.includes(subItem);
        const nextList = exists ? current.filter(x => x !== subItem) : [...current, subItem];
        return {
          ...a,
          subMateriList: nextList
        };
      })
    );
  };

  const handleRemoveSession = (asgId: string) => {
    setLocalError(null);
    setLocalAssignments(prev => prev.filter(a => a.id !== asgId));
  };

  const handleAddSession = () => {
    setLocalError(null);
    const wiProgs = wiAssignments
      .map(a => TRAINING_PROGRAMS.find(p => p.id === a.programId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    const pref = preferencesMap[lecturer.id];
    const preferredIds = new Set((pref?.selectedPrograms || []).map(sp => sp.programId));

    // Find first conflict-free program with a vacant subject, prioritizing preferred programs
    const orderedProgs = [...TRAINING_PROGRAMS].sort((a, b) => {
      const aPref = preferredIds.has(a.id) ? 0 : 1;
      const bPref = preferredIds.has(b.id) ? 0 : 1;
      return aPref - bPref || a.id - b.id;
    });

    let pickedProg = orderedProgs.find(p => {
      const hasOverlap = wiProgs.some(wp => wp.id !== p.id && checkProgramDateOverlap(wp, p));
      if (hasOverlap) return false;
      const vacant = getProgramSubjects(p).some(
        s => !localAssignments.some(a => a.programId === p.id && a.subject.trim().toLowerCase() === s.trim().toLowerCase())
      );
      return vacant;
    });

    if (!pickedProg) {
      pickedProg = orderedProgs.find(p =>
        getProgramSubjects(p).some(
          s => !localAssignments.some(a => a.programId === p.id && a.subject.trim().toLowerCase() === s.trim().toLowerCase())
        )
      ) || TRAINING_PROGRAMS[0];
    }

    const pickedSubject =
      getProgramSubjects(pickedProg).find(
        s => !localAssignments.some(a => a.programId === pickedProg!.id && a.subject.trim().toLowerCase() === s.trim().toLowerCase())
      ) ||
      getProgramSubjects(pickedProg)[0] ||
      pickedProg.name;

    const details = getSubjectHierarchyDetails(pickedProg.id, pickedSubject);
    const newRec = buildAssignmentRecordFromInput(
      {
        lecturerId: lecturer.id,
        programId: pickedProg.id,
        subject: pickedSubject,
        hoursJp: details.jp,
        subMateriList: details.subSubMateris
      },
      preferencesMap
    );

    if (newRec) {
      setLocalAssignments(prev => [...prev, newRec]);
      setBalanceMessage(`Menambahkan sesi baru: ${pickedProg.code} · ${pickedSubject.split(' - ')[0]} (${newRec.hoursJp} JP).`);
    }
  };

  const handleSaveChanges = () => {
    // Check for duplicate subjects with other lecturers in localAssignments
    for (const asg of wiAssignments) {
      const otherConflict = checkSubjectTaken(
        asg.programId,
        asg.subject,
        localAssignments.filter(a => a.id !== asg.id),
        lecturer.id
      );
      if (otherConflict.isTaken) {
        setLocalError(
          `Materi "${asg.subject}" pada ${asg.programName} sudah diampu oleh ${otherConflict.assignedRecord?.lecturerName} atau terduplikasi. Harap pilih materi lain yang tersedia.`
        );
        return;
      }
    }

    const totalJp = stat?.totalJp ?? wiAssignments.reduce((acc, a) => acc + getAssignmentEffectiveJp(a), 0);
    onUpdateAssignments(
      localAssignments,
      `Pembaruan beban ajar & JP untuk ${lecturer.name} berhasil disimpan (${wiAssignments.length} Diklat · ${totalJp} JP · ${stat?.jpBalanceLabel || 'Diperbarui'}).`
    );
    onClose();
  };

  const statusTone =
    stat?.jpBalanceStatus === 'SEIMBANG'
      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
      : stat?.jpBalanceStatus === 'KELEBIHAN_JP'
      ? 'bg-rose-500/20 text-rose-200 border-rose-400/50'
      : 'bg-amber-500/20 text-amber-200 border-amber-400/50';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-4 max-h-[92vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 border-b border-slate-800 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-300 font-semibold">
                <span>Editor Beban Ajar, Jam Pelajaran (JP) &amp; Sub-Materi</span>
                <span aria-hidden="true">·</span>
                <span>{std.fullTitle}</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white">
                {lecturer.name}
              </h3>
              <p className="text-xs text-slate-300">
                {lecturer.rankTitle} · {lecturer.department} · {lecturer.location || 'Wilayah Salemba'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Tutup Editor"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live JP & Balance KPI Bar */}
          {stat && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Jam Pelajaran</div>
                <div className="text-base font-black text-amber-300 tabular-nums mt-0.5">
                  {stat.totalJp} JP
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums">
                  Target Berimbang: {stat.targetJpMin}–{stat.targetJpMax} JP
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Diklat &amp; Sub-Materi</div>
                <div className="text-base font-black text-white tabular-nums mt-0.5">
                  {stat.assignmentCount} Diklat · {stat.subMateriCount} Sub
                </div>
                <div className="text-[10px] text-slate-400">Kuota: {stat.targetQuota}</div>
              </div>

              <div className="col-span-2 p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${statusTone}`}>
                    {stat.jpBalanceLabel}
                  </span>
                  <button
                    type="button"
                    onClick={handleApplyAutoRebalance}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>⚡ Terapkan Rekomendasi Seimbang JP</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-200 mt-1.5 leading-snug">
                  {stat.jpRecommendation}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs bg-slate-50">
          {balanceMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{balanceMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setBalanceMessage(null)}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {localError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{localError}</span>
              </div>
              <button
                type="button"
                onClick={() => setLocalError(null)}
                className="text-red-700 hover:text-red-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>Daftar Penugasan Mengajar &amp; Alokasi JP ({wiAssignments.length} Sesi)</span>
            </h4>
            <button
              type="button"
              onClick={handleAddSession}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Tambah Sesi Diklat &amp; JP</span>
            </button>
          </div>

          {wiAssignments.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
              <p className="font-bold text-slate-700">Belum ada sesi penugasan mengajar untuk Widyaiswara ini.</p>
              <p className="text-slate-500">
                Klik tombol <strong>Tambah Sesi Diklat &amp; JP</strong> atau <strong>Terapkan Rekomendasi Seimbang JP</strong> untuk menyusun beban ajar proporsional.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {wiAssignments.map((asg, idx) => {
                const currentProg = TRAINING_PROGRAMS.find(p => p.id === asg.programId) || TRAINING_PROGRAMS[0];
                const progSubjects = getProgramSubjects(currentProg);
                const hierarchyDetails = getSubjectHierarchyDetails(asg.programId, asg.subject);
                const refJp = getSubjectJpFromHierarchy(asg.programId, asg.subject);
                const effectiveJp = getAssignmentEffectiveJp(asg);
                const selectedSubs = getAssignmentSubMateriList(asg);
                const allSubSub = hierarchyDetails.subSubMateris;

                const subjectCollision = checkSubjectTaken(
                  asg.programId,
                  asg.subject,
                  localAssignments.filter(x => x.id !== asg.id),
                  lecturer.id
                );

                const dateOverlapProg = wiAssignments.find(other => {
                  if (other.id === asg.id || other.programId === asg.programId) return false;
                  const otherProg = TRAINING_PROGRAMS.find(p => p.id === other.programId);
                  return otherProg ? checkProgramDateOverlap(currentProg, otherProg) : false;
                });

                const isSubExpanded = expandedSubMateriId === asg.id;

                return (
                  <div
                    key={asg.id}
                    className={`p-4 rounded-xl bg-white border space-y-3 shadow-2xs ${
                      subjectCollision.isTaken
                        ? 'border-red-400 bg-red-50/30'
                        : dateOverlapProg
                        ? 'border-amber-400 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-500 text-[11px] tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="font-mono font-bold text-amber-800 text-[11px]">
                          {currentProg.code}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {currentProg.displayDate}
                        </span>
                        {asg.isHoursManuallyEdited && (
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                            JP Diedit Manual
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 tabular-nums text-xs flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>{effectiveJp} JP</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSession(asg.id)}
                          className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer transition"
                          title="Hapus sesi ini dari beban WI"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>

                    {(subjectCollision.isTaken || dateOverlapProg) && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px] space-y-1">
                        {subjectCollision.isTaken && (
                          <div className="font-bold text-red-700 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Bentrok Pengampu: Materi ini sudah diampu oleh {subjectCollision.assignedRecord?.lecturerName}. Pilih mata pelatihan lain.
                            </span>
                          </div>
                        )}
                        {dateOverlapProg && (
                          <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Catatan Jadwal: Tanggal {currentProg.code} beririsan dengan {dateOverlapProg.programName}.
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      {/* Program Dropdown */}
                      <div className="md:col-span-5">
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">
                          Program Diklat (1–43):
                        </label>
                        <select
                          value={asg.programId}
                          onChange={e => handleProgramChange(asg.id, parseInt(e.target.value, 10))}
                          className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 font-medium"
                        >
                          {TRAINING_PROGRAMS.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.code} - {p.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Subject Dropdown */}
                      <div className="md:col-span-5">
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">
                          Mata Pelatihan / Sub-Materi Inti:
                        </label>
                        <select
                          value={progSubjects.includes(asg.subject) ? asg.subject : ''}
                          onChange={e => handleSubjectChange(asg.id, asg.programId, e.target.value)}
                          className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 font-medium"
                        >
                          {!progSubjects.includes(asg.subject) && (
                            <option value="">{asg.subject}</option>
                          )}
                          {progSubjects.map((s, sIdx) => {
                            const taken = checkSubjectTaken(
                              asg.programId,
                              s,
                              localAssignments.filter(x => x.id !== asg.id),
                              lecturer.id
                            );
                            const jpItem = getSubjectJpFromHierarchy(asg.programId, s);
                            return (
                              <option key={sIdx} value={s}>
                                {taken.isTaken ? `[Terisi: ${taken.assignedRecord?.lecturerName.split(',')[0]}] ` : `[${jpItem} JP] `}
                                {s}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Numeric JP Input */}
                      <div className="md:col-span-2">
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">
                          Jumlah JP (Jam):
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={effectiveJp}
                          onChange={e => handleHoursChange(asg.id, e.target.value)}
                          className="w-full px-2.5 py-2 text-xs rounded-xl border border-amber-300 bg-amber-50/40 font-black text-slate-900 tabular-nums"
                        />
                        <span className="text-[10px] text-slate-500 mt-0.5 block tabular-nums">
                          Acuan Kurikulum: {refJp} JP
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-1">
                      <div className="md:col-span-6">
                        <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                          Lokasi / Ruang Pelaksanaan:
                        </label>
                        <input
                          type="text"
                          value={asg.room || ''}
                          onChange={e => handleRoomChange(asg.id, e.target.value)}
                          placeholder="Lokasi Kampus / Ruang Kelas"
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50"
                        />
                      </div>

                      <div className="md:col-span-6 flex items-end justify-between gap-2 pt-2 md:pt-4">
                        <div className="text-[11px] text-slate-600 truncate">
                          {hierarchyDetails.materiTitle && (
                            <span>Materi Induk: <strong>{hierarchyDetails.materiTitle}</strong></span>
                          )}
                        </div>
                        {allSubSub.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedSubMateriId(isSubExpanded ? null : asg.id)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>Fokus Sub-Sub Materi ({selectedSubs.length}/{allSubSub.length})</span>
                            {isSubExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Sub-Sub Materi Checkboxes */}
                    {isSubExpanded && allSubSub.length > 0 && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="text-[11px] font-bold text-slate-800">
                          Pilih Sub-Sub Materi yang Diampu pada Sesi Ini:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {allSubSub.map((subItem, subIdx) => {
                            const checked = selectedSubs.includes(subItem);
                            return (
                              <label
                                key={subIdx}
                                className={`flex items-start gap-2 p-2 rounded-lg border cursor-pointer text-[11px] transition ${
                                  checked
                                    ? 'bg-amber-50 border-amber-300 text-slate-900 font-medium'
                                    : 'bg-white border-slate-200 text-slate-500'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => handleToggleSubMateri(asg.id, subItem, allSubSub)}
                                  className="mt-0.5 accent-amber-600 cursor-pointer"
                                />
                                <span className="leading-snug">{subItem}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Scale className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Total Beban Setelah Edit:{' '}
              <strong className="text-slate-900 tabular-nums">
                {wiAssignments.length} Diklat · {stat?.totalJp ?? 0} JP
              </strong>{' '}
              ({stat?.jpBalanceLabel})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveChanges}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-xs"
            >
              <Save className="w-4 h-4 text-amber-400" />
              <span>Simpan Perubahan Beban &amp; JP</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
