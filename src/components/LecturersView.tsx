import React, { useState, useMemo, useEffect } from 'react';
import { 
  LECTURERS_DATA, 
  Lecturer, 
  SUBJECT_MATRICES,
  LecturerPreference,
  getStoredLecturerPreferences,
  saveLecturerPreference,
  resetDefaultLecturerPreferences,
  ExternalSpeaker,
  getStoredExternalSpeakers,
  saveExternalSpeaker
} from '../data/lecturersData.ts';
import { 
  AssignmentRecord, 
  ConflictAlert,
  getWorkloadDistributionSummary,
  WorkloadDistributionSummary,
  LecturerWorkloadStats,
  evaluateAssignmentPreference
} from '../data/assignmentStore.ts';
import { TrainingProgram, TRAINING_PROGRAMS } from '../data/programsData.ts';
import { 
  Users, 
  Search, 
  Award, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Plus, 
  Trash2, 
  Shield, 
  BookOpen, 
  Mail, 
  Phone, 
  Building2,
  Calendar,
  FileCheck,
  Scale,
  Sparkles,
  Printer,
  RotateCcw,
  Sliders,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  X,
  Star,
  Pencil,
  Compass,
  Check,
  Globe,
  ExternalLink
} from 'lucide-react';

interface LecturersViewProps {
  assignments: AssignmentRecord[];
  conflicts: ConflictAlert[];
  focusedLecturerId?: number | null;
  onClearFocusedLecturer?: () => void;
  onOpenAssignModal: (lecturer?: Lecturer, program?: TrainingProgram, isExternal?: boolean) => void;
  onRemoveAssignment: (id: string) => void;
  onApplyBalancedSchedule?: () => void;
  onPrintWorkloadReport?: (summary: WorkloadDistributionSummary) => void;
  onSelectProgramById?: (programId: number) => void;
  onOpenWiFormForLecturer?: (lecturerId: number) => void;
}

interface PreferenceEditModalProps {
  lecturer: Lecturer;
  initialPreference: LecturerPreference;
  onClose: () => void;
  onSave: (pref: LecturerPreference) => void;
}

const PreferenceEditModal: React.FC<PreferenceEditModalProps> = ({
  lecturer,
  initialPreference,
  onClose,
  onSave
}) => {
  const [primarySubject, setPrimarySubject] = useState(initialPreference.primarySubject || '');
  const [secondarySubject, setSecondarySubject] = useState(initialPreference.secondarySubject || '');
  const [tertiarySubject, setTertiarySubject] = useState(initialPreference.tertiarySubject || '');
  const [preferredCategory, setPreferredCategory] = useState(initialPreference.preferredCategory || 'Semua Kategori');
  const [targetQuota, setTargetQuota] = useState(initialPreference.targetQuota || 3);
  const [readinessStatus, setReadinessStatus] = useState(initialPreference.readinessStatus || 'Siap Penuh');
  const [notes, setNotes] = useState(initialPreference.notes || '');

  const verifiedSubjects = lecturer.subjects || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!primarySubject.trim()) {
      alert('Mata pelatihan pilihan Prioritas 1 wajib diisi!');
      return;
    }
    onSave({
      ...initialPreference,
      lecturerId: lecturer.id,
      primarySubject: primarySubject.trim(),
      secondarySubject: secondarySubject.trim(),
      tertiarySubject: tertiarySubject.trim() || undefined,
      preferredCategory: preferredCategory as any,
      targetQuota: Number(targetQuota),
      readinessStatus: readinessStatus as any,
      notes: notes.trim(),
      updatedAt: new Date().toISOString().split('T')[0]
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400">
              <Star className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">
                Identifikasi Pilihan Materi Widyaiswara
              </h3>
              <p className="text-xs text-slate-400">
                Pendaftaran & penyesuaian materi minat dan kompetensi TA 2027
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

        {/* Identity preview */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs flex items-center justify-between">
          <div>
            <div className="font-bold text-slate-900">{lecturer.name}</div>
            <div className="text-slate-500">{lecturer.rankTitle} • {lecturer.nipNrp}</div>
          </div>
          <span className="px-2.5 py-1 rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300">
            {lecturer.grade} ({lecturer.category})
          </span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Quick pick chips from verified competencies */}
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Rekomendasi dari Matriks Kompetensi Resmi Salemba:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {verifiedSubjects.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (!primarySubject) setPrimarySubject(s);
                    else if (!secondarySubject) setSecondarySubject(s);
                    else setTertiarySubject(s);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-800 hover:text-amber-900 border border-slate-200 text-[11px] font-medium transition cursor-pointer flex items-center gap-1"
                >
                  <Award className="w-3 h-3 text-amber-600" />
                  <span>{s}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Priority 1 */}
          <div>
            <label className="font-bold text-amber-950 flex items-center gap-1.5 mb-1">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>Pilihan Prioritas 1 (Keahlian Utama yang Paling Diminati):</span>
            </label>
            <input
              type="text"
              required
              value={primarySubject}
              onChange={(e) => setPrimarySubject(e.target.value)}
              placeholder="Contoh: Dasar-dasar Kepemimpinan, Bela Negara, Anti Korupsi..."
              className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/40 text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 font-semibold"
            />
          </div>

          {/* Priority 2 */}
          <div>
            <label className="font-bold text-blue-950 flex items-center gap-1.5 mb-1">
              <Star className="w-3.5 h-3.5 text-blue-500 fill-blue-400" />
              <span>Pilihan Prioritas 2 (Keahlian Pendukung):</span>
            </label>
            <input
              type="text"
              required
              value={secondarySubject}
              onChange={(e) => setSecondarySubject(e.target.value)}
              placeholder="Contoh: Komunikasi dalam Organisasi, Pemanfaatan TI..."
              className="w-full px-3 py-2 rounded-xl border border-blue-300 bg-blue-50/40 text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 font-semibold"
            />
          </div>

          {/* Priority 3 */}
          <div>
            <label className="font-bold text-purple-950 flex items-center gap-1.5 mb-1">
              <Star className="w-3.5 h-3.5 text-purple-500 fill-purple-400" />
              <span>Pilihan Prioritas 3 (Materi Tambahan / Alternatif):</span>
            </label>
            <input
              type="text"
              value={tertiarySubject}
              onChange={(e) => setTertiarySubject(e.target.value)}
              placeholder="Opsional / Materi pendukung ketiga..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 font-medium"
            />
          </div>

          {/* Category & Quota */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Rumpun Diklat Peminatan:
              </label>
              <select
                value={preferredCategory}
                onChange={(e) => setPreferredCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="Semua Kategori">Semua Kategori / Fleksibel</option>
                <option value="Kepemimpinan">Kepemimpinan & Kejuangan</option>
                <option value="Manajemen">Manajemen & Tata Kelola</option>
                <option value="Teknis & Siber">Teknis & Siber Han</option>
                <option value="Fungsional">Fungsional & Administrasi</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Target Kuota Mengajar (Berimbang):
              </label>
              <select
                value={targetQuota}
                onChange={(e) => setTargetQuota(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value={3}>3 Diklat (Standar Berimbang Puspimjemen)</option>
                <option value={4}>4 Diklat (Batas Maksimum Kuota Ideal)</option>
              </select>
            </div>
          </div>

          {/* Readiness & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Status Kesiapan Mengajar:
              </label>
              <select
                value={readinessStatus}
                onChange={(e) => setReadinessStatus(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="Siap Penuh">Siap Penuh (Jadwal Normal)</option>
                <option value="Penugasan Khusus">Penugasan Khusus / Prioritas</option>
                <option value="Pendampingan">Pendampingan Pengampu Baru</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Catatan / Spesialisasi Tambahan:
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Sertifikasi KPK, TOT Bela Negara..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4 text-amber-400" />
              <span>Simpan Pilihan Materi WI</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const LecturersView: React.FC<LecturersViewProps> = ({
  assignments,
  conflicts,
  focusedLecturerId,
  onClearFocusedLecturer,
  onOpenAssignModal,
  onRemoveAssignment,
  onApplyBalancedSchedule,
  onPrintWorkloadReport,
  onSelectProgramById,
  onOpenWiFormForLecturer
}) => {
  const [subTab, setSubTab] = useState<'workload' | 'preferences' | 'directory' | 'external' | 'matrix' | 'assignments'>('workload');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedWorkloadFilter, setSelectedWorkloadFilter] = useState<string>('ALL');
  const [selectedMatrixSubject, setSelectedMatrixSubject] = useState<string>(Object.keys(SUBJECT_MATRICES)[0]);
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);

  // External Speakers state
  const [externalSpeakers, setExternalSpeakers] = useState<ExternalSpeaker[]>(() => getStoredExternalSpeakers());
  const [newExtName, setNewExtName] = useState('');
  const [newExtRankTitle, setNewExtRankTitle] = useState('');
  const [newExtInstitution, setNewExtInstitution] = useState('');
  const [newExtExpertise, setNewExtExpertise] = useState('');
  const [newExtSubject, setNewExtSubject] = useState('');

  // Local selected lecturer for hyperlink inspection
  const [activeSelectedLecturerId, setActiveSelectedLecturerId] = useState<number | null>(focusedLecturerId || null);

  useEffect(() => {
    if (focusedLecturerId) {
      setActiveSelectedLecturerId(focusedLecturerId);
      if (focusedLecturerId >= 900) {
        setSubTab('external');
      }
    }
  }, [focusedLecturerId]);

  // Preference management states
  const [preferencesMap, setPreferencesMap] = useState<Record<number, LecturerPreference>>(() => getStoredLecturerPreferences());
  const [editingPrefLecturer, setEditingPrefLecturer] = useState<Lecturer | null>(null);
  const [prefCategoryFilter, setPrefCategoryFilter] = useState<string>('ALL');
  const [prefAlignmentFilter, setPrefAlignmentFilter] = useState<string>('ALL');

  // Compute live workload distribution summary
  const workloadSummary: WorkloadDistributionSummary = useMemo(() => {
    return getWorkloadDistributionSummary(assignments);
  }, [assignments]);

  // Focused Lecturer or External Speaker object
  const focusedInternalLecturer = useMemo(() => {
    if (!activeSelectedLecturerId || activeSelectedLecturerId >= 900) return null;
    return LECTURERS_DATA.find(l => l.id === activeSelectedLecturerId) || null;
  }, [activeSelectedLecturerId]);

  const focusedExternalSpeaker = useMemo(() => {
    if (!activeSelectedLecturerId || activeSelectedLecturerId < 900) return null;
    return externalSpeakers.find(e => e.id === activeSelectedLecturerId) || null;
  }, [activeSelectedLecturerId, externalSpeakers]);

  const focusedAssignments = useMemo(() => {
    if (!activeSelectedLecturerId) return [];
    return assignments.filter(a => a.lecturerId === activeSelectedLecturerId);
  }, [activeSelectedLecturerId, assignments]);

  const handleAddExternalSpeakerDirectory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExtName.trim() || !newExtInstitution.trim()) {
      alert('Mohon lengkapi Nama Pemateri Eksternal dan Instansi Asal!');
      return;
    }
    const nextId = Math.max(900, ...externalSpeakers.map(s => s.id)) + 1;
    const created: ExternalSpeaker = {
      id: nextId,
      name: newExtName.trim(),
      rankTitle: newExtRankTitle.trim() || 'Narasumber Ahli / Praktisi',
      institution: newExtInstitution.trim(),
      specialization: newExtExpertise.trim() || 'Spesialis Materi Khusus',
      subjects: [newExtSubject.trim() || 'Materi Spesialis Eksternal'],
      phone: `0811-9001-${nextId}`,
      email: `narasumber.${nextId}@mitra.go.id`
    };
    saveExternalSpeaker(created);
    setExternalSpeakers(getStoredExternalSpeakers());
    setNewExtName('');
    setNewExtRankTitle('');
    setNewExtInstitution('');
    setNewExtExpertise('');
    setNewExtSubject('');
    setActionSuccessNotice(`Pemateri Eksternal "${created.name}" (${created.institution}) berhasil ditambahkan ke direktori alokasi eksternal!`);
    setTimeout(() => setActionSuccessNotice(null), 5000);
  };

  // Filter lecturers for directory & workload view
  const filteredLecturerStats = useMemo(() => {
    return workloadSummary.lecturerStats.filter(stat => {
      const q = searchTerm.toLowerCase();
      const rawLecturer = LECTURERS_DATA.find(l => l.id === stat.lecturerId);
      const matchSearch = 
        stat.lecturerName.toLowerCase().includes(q) ||
        stat.rankTitle.toLowerCase().includes(q) ||
        stat.department.toLowerCase().includes(q) ||
        (rawLecturer && rawLecturer.subjects.some(s => s.toLowerCase().includes(q))) ||
        stat.assignments.some(a => a.subject.toLowerCase().includes(q) || a.programName.toLowerCase().includes(q));

      if (!matchSearch) return false;
      if (selectedGrade !== 'ALL' && stat.grade !== selectedGrade) return false;
      if (selectedCategory !== 'ALL' && stat.category !== selectedCategory) return false;
      if (selectedWorkloadFilter !== 'ALL' && stat.status !== selectedWorkloadFilter) return false;

      return true;
    });
  }, [workloadSummary, searchTerm, selectedGrade, selectedCategory, selectedWorkloadFilter]);

  // Filter lecturers for preference identification view
  const filteredPreferenceStats = useMemo(() => {
    return workloadSummary.lecturerStats.filter(stat => {
      const q = searchTerm.toLowerCase();
      const pref = preferencesMap[stat.lecturerId] || stat.preferences;
      const rawLecturer = LECTURERS_DATA.find(l => l.id === stat.lecturerId);

      const matchSearch =
        stat.lecturerName.toLowerCase().includes(q) ||
        stat.rankTitle.toLowerCase().includes(q) ||
        (rawLecturer && rawLecturer.subjects.some(s => s.toLowerCase().includes(q))) ||
        (pref && (
          pref.primarySubject.toLowerCase().includes(q) ||
          pref.secondarySubject.toLowerCase().includes(q) ||
          (pref.tertiarySubject && pref.tertiarySubject.toLowerCase().includes(q)) ||
          pref.preferredCategory.toLowerCase().includes(q) ||
          (pref.notes && pref.notes.toLowerCase().includes(q))
        ));

      if (!matchSearch) return false;
      if (prefCategoryFilter !== 'ALL' && pref && pref.preferredCategory !== prefCategoryFilter) return false;
      if (prefAlignmentFilter === 'P1' && stat.priority1Count === 0) return false;
      if (prefAlignmentFilter === 'P2' && stat.priority2Count === 0) return false;
      if (prefAlignmentFilter === 'BALANCED' && stat.status !== 'BALANCED') return false;

      return true;
    });
  }, [workloadSummary, searchTerm, preferencesMap, prefCategoryFilter, prefAlignmentFilter]);

  const handleTriggerAutoBalance = () => {
    if (onApplyBalancedSchedule) {
      onApplyBalancedSchedule();
      setPreferencesMap(getStoredLecturerPreferences());
      setActionSuccessNotice(
        `Distribusi Penugasan Berimbang Berbasis Pilihan WI berhasil dioptimasi! Seluruh 60 Widyaiswara (Satker Puspimjemenhan BPSDM Han Kemhan RI) + Alokasi Pemateri Eksternal mendapatkan jadwal selaras dengan 0 benturan jadwal!`
      );
      setTimeout(() => setActionSuccessNotice(null), 6500);
    }
  };

  const handleSavePreference = (pref: LecturerPreference) => {
    saveLecturerPreference(pref);
    setPreferencesMap(getStoredLecturerPreferences());
    setEditingPrefLecturer(null);
    const lec = LECTURERS_DATA.find(l => l.id === pref.lecturerId);
    setActionSuccessNotice(
      `Pilihan materi untuk ${lec ? lec.name : 'Widyaiswara'} berhasil disimpan! Silakan klik "⚡ Optimasi Penugasan Berimbang Berbasis Pilihan WI" untuk menyesuaikan distribusi jadwal.`
    );
    setTimeout(() => setActionSuccessNotice(null), 6000);
  };

  const handleResetPreferences = () => {
    if (window.confirm('Apakah Anda yakin ingin mereset seluruh pilihan materi 60 Widyaiswara ke standar matriks Puspimjemenhan TA 2027?')) {
      const defaults = resetDefaultLecturerPreferences();
      setPreferencesMap(defaults);
      if (onApplyBalancedSchedule) {
        onApplyBalancedSchedule();
      }
      setActionSuccessNotice('Pilihan materi 60 Widyaiswara berhasil direset ke standar resmi Puspimjemenhan dan dijadwalkan ulang secara berimbang!');
      setTimeout(() => setActionSuccessNotice(null), 6000);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* HYPERLINK DEEP-LINK SPOTLIGHT CARD: DATA LENGKAP WIDYAISWARA / PEMATERI TERPILIH */}
      {(focusedInternalLecturer || focusedExternalSpeaker) && (
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 border-2 border-amber-400 shadow-2xl relative overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="flex items-start gap-4">
              <img
                src="/assets/aistudio/download_625c72b1.jpg"
                alt="Logo Puspimjemenhan"
                className="w-14 h-14 rounded-full object-cover border-2 border-amber-400 shrink-0 bg-white"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                    {focusedInternalLecturer ? `PROFIL DATA WIDYAISWARA #${focusedInternalLecturer.id}` : `PEMATERI EKSTERNAL #${focusedExternalSpeaker?.id}`}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    {focusedInternalLecturer ? `Satker: ${focusedInternalLecturer.department}` : `Instansi: ${focusedExternalSpeaker?.institution}`}
                  </span>
                  {focusedInternalLecturer && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                      Widyaiswara Ahli {focusedInternalLecturer.grade} • {focusedInternalLecturer.category}
                    </span>
                  )}
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  {focusedInternalLecturer ? focusedInternalLecturer.name : focusedExternalSpeaker?.name}
                </h3>
                <p className="text-xs text-amber-300 font-semibold mt-0.5">
                  {focusedInternalLecturer 
                    ? `${focusedInternalLecturer.rankTitle} • NIP/NRP: ${focusedInternalLecturer.nipNrp} • Satker: Puspimjemenhan BPSDM Han Kemhan RI`
                    : `${focusedExternalSpeaker?.rankTitle} • Instansi Asal: ${focusedExternalSpeaker?.institution} (Di Luar Satker Puspimjemenhan)`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {focusedInternalLecturer && onOpenWiFormForLecturer && (
                <button
                  onClick={() => onOpenWiFormForLecturer(focusedInternalLecturer.id)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Buka Form Identifikasi WI</span>
                </button>
              )}
              <button
                onClick={() => {
                  if (focusedInternalLecturer) {
                    onOpenAssignModal(focusedInternalLecturer, undefined, false);
                  } else {
                    onOpenAssignModal(undefined, undefined, true);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Tugaskan Materi</span>
              </button>
              <button
                onClick={() => {
                  setActiveSelectedLecturerId(null);
                  onClearFocusedLecturer?.();
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Tutup Detail</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-xs">
            {/* Left: Competencies & Stated Preferences */}
            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2.5">
              <div className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                Kompetensi &amp; Pilihan Materi Pengampu:
              </div>
              {focusedInternalLecturer ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {focusedInternalLecturer.subjects.map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-slate-900 text-slate-200 border border-slate-700 text-[11px]">
                        {s}
                      </span>
                    ))}
                  </div>
                  {preferencesMap[focusedInternalLecturer.id] && (
                    <div className="pt-2 border-t border-slate-700/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded bg-slate-900/90 border border-amber-500/30">
                        <span className="text-[10px] text-amber-400 font-bold block">⭐ Prioritas 1:</span>
                        <span className="text-white font-semibold">{preferencesMap[focusedInternalLecturer.id].primarySubject}</span>
                      </div>
                      <div className="p-2 rounded bg-slate-900/90 border border-blue-500/30">
                        <span className="text-[10px] text-blue-400 font-bold block">⭐ Prioritas 2:</span>
                        <span className="text-white font-semibold">{preferencesMap[focusedInternalLecturer.id].secondarySubject}</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-1.5">
                  <div className="text-slate-300">
                    Bidang Keahlian: <strong className="text-white">{focusedExternalSpeaker?.specialization}</strong>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {focusedExternalSpeaker?.subjects.map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-amber-500/30 text-[11px]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Active Teaching Assignments with Clickable Program Hyperlinks */}
            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
                  Daftar Penugasan Mengajar Aktif ({focusedAssignments.length} Sesi Diklat):
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Klik Diklat untuk Detail</span>
              </div>
              {focusedAssignments.length === 0 ? (
                <div className="p-3 rounded-lg bg-slate-900/70 text-slate-400 italic text-xs">
                  Belum ada penugasan aktif untuk personel ini.
                </div>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {focusedAssignments.map(asg => (
                    <div
                      key={asg.id}
                      className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectProgramById?.(asg.programId)}
                          className="font-bold text-amber-300 hover:text-amber-200 hover:underline text-left flex items-center gap-1 truncate cursor-pointer"
                        >
                          <span>{asg.programName}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </button>
                        <div className="text-[11px] text-white font-medium mt-0.5">
                          Materi: {asg.subject}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Jadwal: {asg.dateAssigned} • {asg.room || 'Kampus Puspimjemenhan'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/aistudio/download_625c72b1.jpg"
              alt="Logo Puspimjemenhan"
              className="w-12 h-12 rounded-full object-cover border-2 border-amber-500 shadow-sm shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                  Satker: Puspimjemenhan BPSDM Han Kemhan RI
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
                  Plt. Kapuspimjemenhan: Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                Manajemen Beban Mengajar 60 Widyaiswara &amp; Alokasi Pemateri Eksternal
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pengelolaan kuota mengajar 60 Widyaiswara Internal (Satker Puspimjemenhan BPSDM Han Kemhan RI) serta Alokasi Pemateri Eksternal (di luar Satker) secara berimbang dan bebas benturan jadwal.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onPrintWorkloadReport && (
              <button
                onClick={() => onPrintWorkloadReport(workloadSummary)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition border border-slate-300 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-700" />
                <span>Cetak Rekap Beban Resmi</span>
              </button>
            )}

            <button
              onClick={handleTriggerAutoBalance}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-sm cursor-pointer"
            >
              <Scale className="w-4 h-4 text-emerald-100" />
              <span>⚡ Distribusi Berimbang Otomatis</span>
            </button>

            <button
              onClick={() => onOpenAssignModal(undefined, undefined, true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-xs transition shadow-sm cursor-pointer"
            >
              <Globe className="w-4 h-4 text-amber-400" />
              <span>+ Alokasi Pemateri Eksternal</span>
            </button>

            <button
              onClick={() => onOpenAssignModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 text-slate-950" />
              <span>+ Buat Penugasan WI</span>
            </button>
          </div>
        </div>

        {/* Notice of Success */}
        {actionSuccessNotice && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccessNotice}</span>
            </div>
            <button 
              onClick={() => setActionSuccessNotice(null)}
              className="text-emerald-700 font-bold hover:underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Sub-Tabs Nav */}
        <div className="flex flex-wrap gap-2 mt-6 border-b border-slate-100 pb-3">
          <button
            onClick={() => setSubTab('workload')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'workload'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-amber-400" />
            <span>Keseimbangan Beban 60 WI</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-400 text-slate-950 font-bold">
              {workloadSummary.balanceIndexPercent}% Berimbang
            </span>
          </button>

          <button
            onClick={() => setSubTab('external')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'external'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-amber-500" />
            <span>Alokasi Pemateri Eksternal (Luar Satker)</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-slate-950 font-bold">
              {workloadSummary.totalExternalAssignments} Sesi
            </span>
          </button>

          <button
            onClick={() => setSubTab('preferences')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'preferences'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span>Pilihan Materi &amp; Kompetensi WI</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-white font-bold">
              {workloadSummary.preferenceAlignmentIndexPercent}% Selaras
            </span>
          </button>

          <button
            onClick={() => setSubTab('directory')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'directory'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Direktori 60 Widyaiswara</span>
          </button>

          <button
            onClick={() => setSubTab('matrix')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'matrix'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Matriks Penugasan</span>
          </button>

          <button
            onClick={() => setSubTab('assignments')}
            className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'assignments'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Penugasan Aktif ({assignments.length})</span>
            {conflicts.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
            )}
          </button>
        </div>
      </div>

      {/* Conflicts Notification Banner */}
      {conflicts.length > 0 && (
        <div className="bg-red-50 border border-red-300 rounded-2xl p-4 text-red-900">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h4 className="font-bold text-sm text-red-950">
                Peringatan: Terdeteksi {conflicts.length} Benturan Jadwal Penugasan Widyaiswara!
              </h4>
            </div>
            <button
              onClick={handleTriggerAutoBalance}
              className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition cursor-pointer"
            >
              Perbaiki & Seimbangkan Otomatis
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {conflicts.map((c, i) => (
              <div key={i} className="p-3 bg-white rounded-xl border border-red-200 shadow-2xs">
                <span className="font-bold text-red-900 block">{c.lecturerName}</span>
                <span className="text-slate-600 block mt-0.5">
                  Benturan antara <strong>{c.programA.name}</strong> dan <strong>{c.programB.name}</strong>
                </span>
                <span className="text-[11px] text-red-700 font-mono mt-1 block">
                  Periode Beririsan: {c.overlapPeriod}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB: WORKLOAD BALANCER (MAIN FOCUS) */}
      {subTab === 'workload' && (
        <div className="space-y-6">
          {/* Workload Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Widyaiswara
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {workloadSummary.totalLecturers}
              </div>
              <span className="text-[10px] text-slate-500">16 Madya/Muda, 12 Pertama</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Sesi Mengajar
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {workloadSummary.totalAssignments}
              </div>
              <span className="text-[10px] text-slate-500">Tersebar di 43 Diklat</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Rata-Rata Beban
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {workloadSummary.averageLoad}
              </div>
              <span className="text-[10px] text-slate-500">Target Kuota: 3 - 4 Diklat</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Beban Ideal (Berimbang)
              </span>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                {workloadSummary.balancedCount}
              </div>
              <span className="text-[10px] text-emerald-700 font-medium">Memenuhi target beban</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Perlu Tugas Tambahan
              </span>
              <div className="text-2xl font-black text-amber-600 mt-1">
                {workloadSummary.underloadedCount}
              </div>
              <span className="text-[10px] text-amber-700 font-medium">Beban &lt; 3 Diklat</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Indeks Keseimbangan
              </span>
              <div className="text-2xl font-black text-indigo-600 mt-1">
                {workloadSummary.balanceIndexPercent}%
              </div>
              <span className="text-[10px] text-indigo-700 font-medium">
                {workloadSummary.conflictCount === 0 ? '✓ 0 Konflik Jadwal' : `⚠️ ${workloadSummary.conflictCount} Konflik`}
              </span>
            </div>
          </div>

          {/* Explanation Box */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-4 border border-slate-800">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 mb-1">
                <Scale className="w-4 h-4 text-amber-400" />
                <h4 className="font-bold text-sm text-amber-300">
                  Prinsip Keseimbangan Beban Tugas Materi Widyaiswara Puspimjemenhan
                </h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Sistem secara otomatis menghitung kecukupan jam mengajar dan distribusi materi bagi masing-masing Widyaiswara. 
                Dengan menyeimbangkan penugasan (target kuota 3 sampai 4 program per Widyaiswara sepanjang TA 2027), 
                setiap tenaga pengampu mendapatkan hak dan kewajiban mengajar yang setara tanpa adanya tumpang tindih waktu (zero overlap).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleTriggerAutoBalance}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition shadow-md cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>Tata Ulang Beban Berimbang</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama Widyaiswara, pangkat, materi diampu, atau departemen..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedWorkloadFilter}
                onChange={(e) => setSelectedWorkloadFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Status Beban ({workloadSummary.totalLecturers})</option>
                <option value="BALANCED">Ideal / Berimbang (3-4 Diklat)</option>
                <option value="UNDERLOAD">Kurang Beban (&lt; 3 Diklat)</option>
                <option value="OVERLOAD">Kelebihan Beban (&gt; 4 Diklat)</option>
              </select>

              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Jenjang</option>
                <option value="Madya/Muda">Jenjang Madya & Muda</option>
                <option value="Pertama">Jenjang Pertama</option>
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="Militer">Militer TNI</option>
                <option value="Sipil (PNS)">Sipil PNS</option>
              </select>
            </div>
          </div>

          {/* Lecturer Workload Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLecturerStats.map((stat) => {
              const fullLecturer = LECTURERS_DATA.find(l => l.id === stat.lecturerId);
              // Max scale of progress bar (target 4)
              const percentage = Math.min(Math.round((stat.assignmentCount / 4) * 100), 100);

              return (
                <div 
                  key={stat.lecturerId}
                  className={`bg-white rounded-2xl border p-5 shadow-sm transition flex flex-col justify-between ${
                    stat.hasConflict
                      ? 'border-red-400 ring-2 ring-red-500/10'
                      : stat.status === 'BALANCED'
                      ? 'border-slate-200 hover:border-emerald-400'
                      : stat.status === 'UNDERLOAD'
                      ? 'border-amber-200 hover:border-amber-400'
                      : 'border-purple-200 hover:border-purple-400'
                  }`}
                >
                  <div>
                    {/* Header info */}
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        WI-{stat.lecturerId < 10 ? `0${stat.lecturerId}` : stat.lecturerId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          stat.category === 'Militer' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {stat.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900">
                          {stat.grade}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSelectedLecturerId(stat.lecturerId);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="font-bold text-slate-900 hover:text-amber-700 hover:underline text-sm mt-2 leading-tight text-left block cursor-pointer"
                    >
                      {stat.lecturerName}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {stat.rankTitle}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {stat.department}
                    </p>

                    {/* Workload Progress Bar & Status Badge */}
                    <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">Beban Mengajar:</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          stat.status === 'BALANCED' 
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                            : stat.status === 'UNDERLOAD'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-red-100 text-red-800 border border-red-200'
                        }`}>
                          {stat.statusLabel} ({stat.assignmentCount} / 4 Diklat)
                        </span>
                      </div>

                      {/* Bar indicator */}
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${
                            stat.status === 'BALANCED'
                              ? 'bg-emerald-500'
                              : stat.status === 'UNDERLOAD'
                              ? 'bg-amber-500'
                              : 'bg-purple-600'
                          }`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>Min: 3 Diklat</span>
                        <span>Target: 3 - 4 Diklat</span>
                        <span>Maks: 4 Diklat</span>
                      </div>
                    </div>

                    {/* Assigned programs list */}
                    <div className="mt-3 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Daftar Penugasan Diklat ({stat.assignments.length}):
                      </span>
                      {stat.assignments.length === 0 ? (
                        <div className="text-xs text-slate-400 italic bg-amber-50/50 p-2 rounded-lg border border-amber-100 text-center">
                          Belum ada tugas materi. Klik tombol di bawah untuk menugaskan.
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {stat.assignments.map((asg) => (
                            <div 
                              key={asg.id} 
                              className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block truncate">
                                  {asg.programName}
                                </span>
                                <span className="text-amber-800 block truncate font-medium">
                                  {asg.subject}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {asg.dateAssigned}
                                </span>
                              </div>
                              <button
                                onClick={() => onRemoveAssignment(asg.id)}
                                className="text-slate-400 hover:text-red-600 p-1 rounded transition cursor-pointer shrink-0"
                                title="Hapus Penugasan Sesi"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer & Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[11px] font-medium text-slate-500">
                      {stat.status === 'BALANCED' ? '✓ Kuota Terpenuhi' : stat.status === 'UNDERLOAD' ? '⚠️ Perlu +1 Tugas' : 'Beban Cukup'}
                    </span>
                    <button
                      onClick={() => onOpenAssignModal(fullLecturer)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                    >
                      + Tambah Tugas
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB: PREFERENCE & COMPETENCY IDENTIFICATION (FITUR PILIHAN MATERI WI BERIMBANG) */}
      {subTab === 'preferences' && (
        <div className="space-y-6">
          {/* Top Preferences Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Widyaiswara
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {workloadSummary.totalLecturers}
              </div>
              <span className="text-[10px] text-slate-500">100% Teridentifikasi</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Indeks Keselarasan
              </span>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                {workloadSummary.preferenceAlignmentIndexPercent}%
              </div>
              <span className="text-[10px] text-emerald-700 font-medium">Sesuai Minat & Sertifikasi</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
                Prioritas 1 (Utama)
              </span>
              <div className="text-2xl font-black text-amber-600 mt-1">
                {workloadSummary.totalPriority1Matches} Sesi
              </div>
              <span className="text-[10px] text-amber-800 font-medium">Pilihan Paling Diminati</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                Prioritas 2 (Pendukung)
              </span>
              <div className="text-2xl font-black text-blue-600 mt-1">
                {workloadSummary.totalPriority2Matches} Sesi
              </div>
              <span className="text-[10px] text-blue-800 font-medium">Keahlian Tambahan</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
                Beban Berimbang
              </span>
              <div className="text-2xl font-black text-indigo-600 mt-1">
                {workloadSummary.balancedCount} WI
              </div>
              <span className="text-[10px] text-indigo-700 font-medium">Kouta 3 - 4 Diklat</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Validasi Konflik
              </span>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                0
              </div>
              <span className="text-[10px] text-emerald-700 font-medium">Bebas Benturan Jadwal</span>
            </div>
          </div>

          {/* Educational Directive Box */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-4 border border-slate-800 shadow-sm">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
                <h4 className="font-bold text-sm text-amber-300">
                  Sistem Penyelarasan Materi Pilihan Widyaiswara & Distribusi Beban Berimbang
                </h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Fitur ini mengakomodasi materi pilihan yang diajukan oleh masing-masing Widyaiswara (Prioritas 1, 2, dan 3) 
                diselaraskan dengan Matriks Sertifikasi Kompetensi Resmi Salemba TA 2027. 
                Algoritma penjadwalan cerdas secara otomatis memprioritaskan penugasan materi pilihan tertinggi bagi setiap WI, 
                sembari <strong>secara ketat mempertahankan pembagian jam tugas mengajar tetap berimbang (3–4 Diklat per Widyaiswara)</strong> tanpa 
                ada benturan tanggal kegiatan (zero date overlap) dan tanpa tumpang tindih pengampu pada materi yang sama.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleResetPreferences}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition border border-slate-700 cursor-pointer"
                title="Kembalikan preferensi ke standar kurikulum resmi Puspimjemenhan TA 2027"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Reset ke Standar Puspimjemen</span>
              </button>
              <button
                onClick={handleTriggerAutoBalance}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition shadow-md cursor-pointer"
              >
                <Scale className="w-4 h-4" />
                <span>⚡ Optimasi Penugasan Berimbang Berbasis Pilihan WI</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama Widyaiswara, materi pilihan prioritas 1/2, atau catatan spesialisasi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={prefCategoryFilter}
                onChange={(e) => setPrefCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs"
              >
                <option value="ALL">Semua Rumpun Peminatan</option>
                <option value="Kepemimpinan">Kepemimpinan & Kejuangan</option>
                <option value="Manajemen">Manajemen & Tata Kelola</option>
                <option value="Teknis & Siber">Teknis & Siber Han</option>
                <option value="Fungsional">Fungsional & Administrasi</option>
              </select>

              <select
                value={prefAlignmentFilter}
                onChange={(e) => setPrefAlignmentFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs"
              >
                <option value="ALL">Semua Status Keselarasan</option>
                <option value="P1">Prioritas 1 Terakomodasi</option>
                <option value="P2">Prioritas 2 Terakomodasi</option>
                <option value="BALANCED">Beban Ideal Berimbang (3-4 Diklat)</option>
              </select>
            </div>
          </div>

          {/* Cards Grid: 28 Widyaiswara with Preference Identification & Assignment Realization */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPreferenceStats.map((stat) => {
              const fullLecturer = LECTURERS_DATA.find(l => l.id === stat.lecturerId)!;
              const pref = preferencesMap[stat.lecturerId] || stat.preferences || {
                lecturerId: stat.lecturerId,
                primarySubject: fullLecturer.subjects[0] || 'Dasar Kepemimpinan',
                secondarySubject: fullLecturer.subjects[1] || 'Komunikasi Organisasi',
                preferredCategory: 'Kepemimpinan',
                readinessStatus: 'Siap Penuh',
                targetQuota: 3,
                notes: ''
              };

              return (
                <div 
                  key={stat.lecturerId}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Header: WI Profile & Badges */}
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm text-white shrink-0 shadow-xs ${
                          stat.category === 'Militer' ? 'bg-slate-900' : 'bg-emerald-700'
                        }`}>
                          {stat.lecturerName.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug">
                            {stat.lecturerName}
                          </h4>
                          <span className="text-[11px] text-slate-500 block">
                            {stat.rankTitle} • {fullLecturer.nipNrp}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {stat.department}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          stat.grade === 'Madya/Muda' 
                            ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                            : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}>
                          {stat.grade}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          stat.category === 'Militer'
                            ? 'bg-slate-100 text-slate-800 border border-slate-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}>
                          {stat.category}
                        </span>
                      </div>
                    </div>

                    {/* Stated Preferences Block */}
                    <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-950 flex items-center gap-1.5 text-xs">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                          <span>Identifikasi Pilihan Materi (Preferensi WI):</span>
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200/80 text-amber-900 border border-amber-300">
                          Rumpun: {pref.preferredCategory}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="bg-white/95 p-2 rounded-lg border border-amber-200">
                          <span className="text-[10px] text-amber-900 font-bold block">
                            ⭐ Pilihan Utama (Prioritas 1):
                          </span>
                          <span className="text-slate-900 font-semibold block mt-0.5">
                            {pref.primarySubject}
                          </span>
                        </div>

                        <div className="bg-white/95 p-2 rounded-lg border border-blue-200">
                          <span className="text-[10px] text-blue-900 font-bold block">
                            ⭐ Pilihan Pendukung (Prioritas 2):
                          </span>
                          <span className="text-slate-900 font-semibold block mt-0.5">
                            {pref.secondarySubject}
                          </span>
                        </div>
                      </div>

                      {pref.tertiarySubject && (
                        <div className="bg-white/70 px-2 py-1 rounded text-[10px] text-purple-900 border border-purple-200 flex items-center gap-1">
                          <span className="font-bold">Prioritas 3:</span>
                          <span>{pref.tertiarySubject}</span>
                        </div>
                      )}

                      {pref.notes && (
                        <div className="text-[10px] text-slate-600 bg-white/70 p-1.5 rounded border border-amber-100 italic">
                          Catatan Spesialisasi: {pref.notes}
                        </div>
                      )}
                    </div>

                    {/* Realization of Assignments in TA 2027 */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wide">
                          Realisasi Penugasan Diklat TA 2027 ({stat.assignmentCount} Program):
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          {stat.preferenceMatchRate}% Sesuai Pilihan WI
                        </span>
                      </div>

                      {stat.assignments.length === 0 ? (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400 italic">
                          Belum ada penugasan materi. Klik "+ Tambah Tugas" atau "⚡ Auto-Balance".
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {stat.assignments.map((asg) => {
                            const evalResult = evaluateAssignmentPreference(asg.subject, stat.lecturerId, preferencesMap);

                            return (
                              <div 
                                key={asg.id}
                                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-start justify-between gap-2 hover:bg-slate-100/60 transition"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 truncate">
                                    {asg.programName}
                                  </div>
                                  <div className="text-slate-700 font-medium text-[11px] mt-0.5">
                                    Materi: <span className="text-amber-900 font-semibold">{asg.subject}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                    Jadwal: {asg.dateAssigned} • Ruang: {asg.room || 'Salemba'}
                                  </div>
                                </div>

                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${evalResult.badgeColor}`}>
                                    {evalResult.rank === 'Prioritas 1' && '⭐ '}
                                    {evalResult.rank === 'Prioritas 2' && '⭐ '}
                                    {evalResult.rank}
                                  </span>
                                  <button
                                    onClick={() => onRemoveAssignment(asg.id)}
                                    className="text-slate-400 hover:text-red-600 p-1 rounded transition cursor-pointer"
                                    title="Hapus Penugasan Sesi"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-semibold text-slate-700">
                        Total Beban: <span className="font-bold text-slate-900">{stat.assignmentCount} Diklat</span>
                      </span>
                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                        stat.status === 'BALANCED' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {stat.statusLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingPrefLecturer(fullLecturer)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 text-amber-700" />
                        <span>Edit Pilihan WI</span>
                      </button>
                      <button
                        onClick={() => onOpenAssignModal(fullLecturer)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                      >
                        + Tambah Tugas
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB: DIRECTORY */}
      {subTab === 'directory' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama, pangkat, atau materi yang diampu..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Jenjang</option>
                <option value="Madya/Muda">Jenjang Madya & Muda (16)</option>
                <option value="Pertama">Jenjang Pertama (12)</option>
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="Militer">Militer (TNI)</option>
                <option value="Sipil (PNS)">Sipil (PNS Kemhan)</option>
              </select>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLecturerStats.map((stat) => {
              const lec = LECTURERS_DATA.find(l => l.id === stat.lecturerId)!;
              const assignedCount = stat.assignmentCount;
              const hasConflict = stat.hasConflict;

              return (
                <div 
                  key={lec.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm transition flex flex-col justify-between ${
                    hasConflict 
                      ? 'border-red-400 ring-2 ring-red-500/10' 
                      : 'border-slate-200 hover:border-amber-400'
                  }`}
                >
                  <div>
                    {/* Header info */}
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        WI-{lec.id < 10 ? `0${lec.id}` : lec.id}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          lec.category === 'Militer' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {lec.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900">
                          {lec.grade}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSelectedLecturerId(lec.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="font-bold text-slate-900 hover:text-amber-700 hover:underline text-sm mt-2 leading-tight text-left block cursor-pointer"
                    >
                      {lec.name}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lec.rankTitle}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {lec.department}
                    </p>

                    {/* Subjects Badges */}
                    <div className="mt-3 pt-3 border-t border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1.5">
                        Mata Pelatihan yang Diampu:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {lec.subjects.map((subj, idx) => (
                          <span 
                            key={idx}
                            className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-50 text-slate-700 border border-slate-200"
                          >
                            {subj}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Footer & Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-500 font-medium">
                      {assignedCount} Penugasan Aktif
                    </span>
                    <button
                      onClick={() => onOpenAssignModal(lec)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                    >
                      + Tugaskan
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB: SUBJECT MATCHING MATRIX */}
      {subTab === 'matrix' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Subject list selector */}
          <div className="md:col-span-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1 max-h-[600px] overflow-y-auto">
            <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2 text-slate-500">
              Pilih Mata Pelatihan:
            </h4>
            {Object.keys(SUBJECT_MATRICES).map((subj) => {
              const count = SUBJECT_MATRICES[subj].length;
              const isSelected = selectedMatrixSubject === subj;

              return (
                <button
                  key={subj}
                  onClick={() => setSelectedMatrixSubject(subj)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="truncate pr-2">{subj}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isSelected ? 'bg-slate-950 text-amber-300' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right: Lecturer Match Display */}
          <div className="md:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Subject Matching Matrix
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">
                {selectedMatrixSubject}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar Widyaiswara yang resmi memenuhi kompetensi untuk mengampu mata pelatihan ini:
              </p>
            </div>

            <div className="space-y-3">
              {SUBJECT_MATRICES[selectedMatrixSubject]?.map((wiName, idx) => {
                const fullWi = LECTURERS_DATA.find(l => l.name === wiName);
                const currentCount = fullWi ? assignments.filter(a => a.lecturerId === fullWi.id).length : 0;

                return (
                  <div 
                    key={idx}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{wiName}</span>
                        {fullWi && (
                          <span className="px-2 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-900">
                            {fullWi.grade}
                          </span>
                        )}
                        <span className="text-[10px] px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded font-medium">
                          Beban: {currentCount} Diklat
                        </span>
                      </div>
                      {fullWi && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          {fullWi.rankTitle} • {fullWi.department}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => onOpenAssignModal(fullWi || undefined)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                    >
                      Tugaskan Materi Ini
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB: EXTERNAL SPEAKERS (ALOKASI PEMATERI EKSTERNAL LUAR SATKER PUSPIMJEMENHAN) */}
      {subTab === 'external' && (
        <div className="space-y-6">
          {/* Top External Speakers Overview */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/80 text-white rounded-2xl p-6 border border-amber-500/40 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-3xl">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                    KETENTUAN ALOKASI EKSTERNAL TA 2027
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-amber-300 border border-amber-500/30">
                    Di Luar Satker Puspimjemenhan BPSDM Han Kemhan RI
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white">
                  Direktori &amp; Alokasi Pemateri Eksternal (Narasumber Pakar / Praktisi K/L)
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Sesuai ketentuan penyelenggaraan Diklat Puspimjemenhan BPSDM Han Kemhan RI, mata pelatihan dengan spesifikasi teknis khusus (seperti Keamanan Siber BSSN, Pengadaan LKPP, Akreditasi LAN RI, Manajemen Keuangan Kemenkeu, Forensik Digital, Kesehatan Militer RSPAD, dan Geopolitik Lemhannas) diberikan <strong>Alokasi Pemateri Eksternal</strong> guna memperkaya substansi praktis peserta.
                </p>
              </div>
              <button
                onClick={() => onOpenAssignModal(undefined, undefined, true)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tugaskan Pemateri Eksternal ke Diklat</span>
              </button>
            </div>
          </div>

          {/* Form to Add New External Speaker */}
          <form onSubmit={handleAddExternalSpeakerDirectory} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Globe className="w-4 h-4 text-amber-600" />
                  <span>Registrasi Pemateri Eksternal Baru (Di Luar Satker Puspimjemenhan BPSDM Han Kemhan RI)</span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Tambahkan narasumber/pakar dari instansi eksternal untuk dialokasikan pada mata pelatihan khusus.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]">
                {externalSpeakers.length} Pemateri Eksternal Terdaftar
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                placeholder="Nama Lengkap & Gelar *"
                value={newExtName}
                onChange={(e) => setNewExtName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-medium"
              />
              <input
                type="text"
                required
                placeholder="Instansi / Satker Asal (Mis: BSSN, LAN RI) *"
                value={newExtInstitution}
                onChange={(e) => setNewExtInstitution(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-medium"
              />
              <input
                type="text"
                placeholder="Jabatan / Pangkat"
                value={newExtRankTitle}
                onChange={(e) => setNewExtRankTitle(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
              />
              <input
                type="text"
                placeholder="Bidang Keahlian"
                value={newExtExpertise}
                onChange={(e) => setNewExtExpertise(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Tambah Pemateri Eksternal</span>
              </button>
            </div>
          </form>

          {/* Grid of External Speakers & Their Active Allocations */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {externalSpeakers.map((ext) => {
              const extAsgs = assignments.filter(a => a.lecturerId === ext.id || (a.isExternal && a.lecturerName === ext.name));
              return (
                <div
                  key={ext.id}
                  className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm hover:border-amber-400 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                        EXT-{ext.id}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-amber-300">
                        Pemateri Eksternal
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveSelectedLecturerId(ext.id)}
                      className="font-bold text-slate-900 hover:text-amber-700 hover:underline text-sm mt-2 leading-tight text-left block cursor-pointer"
                    >
                      {ext.name}
                    </button>
                    <p className="text-xs text-slate-600 mt-0.5">{ext.rankTitle}</p>
                    <p className="text-[11px] font-bold text-amber-800 mt-0.5">
                      Instansi: {ext.institution}
                    </p>

                    <div className="mt-3 pt-2 border-t border-slate-100 text-xs">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Spesialisasi Materi:</span>
                      <span className="text-slate-700 font-medium text-[11px]">{ext.specialization}</span>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Alokasi Mengajar Diklat ({extAsgs.length} Sesi):
                      </span>
                      {extAsgs.length === 0 ? (
                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-400 italic">
                          Belum dialokasikan pada sesi diklat.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {extAsgs.map(a => (
                            <div key={a.id} className="p-2 rounded-lg bg-amber-50/60 border border-amber-200 text-[11px] flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onSelectProgramById?.(a.programId)}
                                  className="font-bold text-slate-900 hover:text-amber-700 hover:underline block truncate text-left cursor-pointer"
                                >
                                  {a.programName}
                                </button>
                                <span className="text-amber-900 font-medium block truncate">{a.subject}</span>
                              </div>
                              <button
                                onClick={() => onRemoveAssignment(a.id)}
                                className="text-slate-400 hover:text-red-600 p-1 cursor-pointer shrink-0"
                                title="Hapus Alokasi"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[10px] font-semibold text-slate-500">Luar Satker Puspimjemenhan</span>
                    <button
                      onClick={() => onOpenAssignModal(undefined, undefined, true)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition cursor-pointer"
                    >
                      + Alokasikan Materi
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB: ACTIVE ASSIGNMENTS & CONFLICT INSPECTOR */}
      {subTab === 'assignments' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Daftar Penugasan Aktif Widyaiswara Internal &amp; Pemateri Eksternal TA 2027
              </h3>
              <p className="text-xs text-slate-500">
                Klik pada nama Widyaiswara atau Program Pelatihan (Hyperlink) untuk membuka detail data lengkapnya.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleTriggerAutoBalance}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer"
              >
                ⚡ Auto-Balance
              </button>
              <button
                onClick={() => onOpenAssignModal(undefined, undefined, true)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition cursor-pointer"
              >
                + Alokasi Eksternal
              </button>
              <button
                onClick={() => onOpenAssignModal()}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
              >
                + Penugasan WI
              </button>
            </div>
          </div>

          {/* Anti-Overlap Policy Info */}
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Validasi Tunggal Materi Aktif:</strong> Setiap kode mata pelatihan (<code>No Diklat_No Materi</code>) hanya diampu oleh 1 pengampu penanggung jawab (baik WI Internal Satker Puspimjemenhan BPSDM Han Kemhan RI maupun Pemateri Eksternal).
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3">No. / ID</th>
                  <th className="p-3">Nama Pengampu (Klik Hyperlink)</th>
                  <th className="p-3">Satker / Instansi</th>
                  <th className="p-3">Program Pelatihan (Klik Hyperlink)</th>
                  <th className="p-3">Kode &amp; Mata Pelatihan Diampu</th>
                  <th className="p-3">Ruang / Jadwal</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((asg) => {
                  const hasConflict = conflicts.some(c => c.lecturerId === asg.lecturerId);

                  return (
                    <tr key={asg.id} className={hasConflict ? 'bg-red-50/50' : 'hover:bg-slate-50'}>
                      <td className="p-3 font-mono font-bold text-slate-500">
                        {asg.id}
                      </td>
                      <td className="p-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          {hasConflict && <AlertTriangle className="w-3.5 h-3.5 text-red-600" />}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSelectedLecturerId(asg.lecturerId);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="text-blue-700 hover:text-amber-700 hover:underline font-bold text-left cursor-pointer"
                          >
                            {asg.lecturerName}
                          </button>
                        </div>
                      </td>
                      <td className="p-3">
                        {asg.isExternal ? (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px] border border-amber-300">
                            Eksternal: {asg.externalInstitution || 'Mitra K/L'}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-600 font-medium">
                            Puspimjemenhan BPSDM Han Kemhan RI
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-800">
                        <button
                          type="button"
                          onClick={() => onSelectProgramById?.(asg.programId)}
                          className="text-slate-900 hover:text-amber-700 hover:underline font-semibold text-left cursor-pointer"
                        >
                          {asg.programName}
                        </button>
                      </td>
                      <td className="p-3 font-medium text-amber-800">
                        {asg.subject}
                      </td>
                      <td className="p-3 text-slate-600">
                        <div>{asg.room || 'Salemba'}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{asg.dateAssigned}</div>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => onRemoveAssignment(asg.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          title="Hapus Penugasan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preference Edit Modal */}
      {editingPrefLecturer && (
        <PreferenceEditModal
          lecturer={editingPrefLecturer}
          initialPreference={
            preferencesMap[editingPrefLecturer.id] ||
            editingPrefLecturer.preferences || {
              lecturerId: editingPrefLecturer.id,
              primarySubject: editingPrefLecturer.subjects[0] || 'Dasar Kepemimpinan',
              secondarySubject: editingPrefLecturer.subjects[1] || 'Komunikasi Organisasi',
              preferredCategory: 'Semua Kategori',
              readinessStatus: 'Siap Penuh',
              targetQuota: 3,
              notes: ''
            }
          }
          onClose={() => setEditingPrefLecturer(null)}
          onSave={handleSavePreference}
        />
      )}
    </div>
  );
};
