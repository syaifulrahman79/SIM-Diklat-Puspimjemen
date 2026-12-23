import React, { useState, useMemo } from 'react';
import { 
  ClipboardList, 
  Search, 
  Filter, 
  CheckCircle2, 
  AlertCircle, 
  UserCheck, 
  Sparkles, 
  Printer, 
  BookOpen, 
  Calendar, 
  Building2, 
  Layers, 
  Award, 
  Save, 
  RotateCcw, 
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  FileSpreadsheet,
  Check,
  ChevronDown,
  Shield,
  Plus,
  Trash2,
  Upload,
  Clock
} from 'lucide-react';
import { WorkloadEditorModal } from './WorkloadEditorModal.tsx';
import { 
  LECTURERS_DATA, 
  Lecturer, 
  LecturerPreference, 
  ProgramSubjectChoice,
  getProgramSubjects,
  getStoredLecturerPreferences, 
  saveLecturerPreference,
  DEFAULT_LECTURER_PREFERENCES,
  JF_WI_GRADE_STANDARDS,
  getWiGradeStandard,
  evaluateSubjectSuitabilityForGrade,
  classifySubjectForWiGrade,
  GOOGLE_FORM_SYNC_METADATA,
  importGoogleFormCsvResponses
} from '../data/lecturersData.ts';
import { 
  AssignmentRecord, 
  WorkloadDistributionSummary, 
  getWorkloadDistributionSummary,
  generateBalancedAssignments,
  saveAssignments,
  getAssignmentEffectiveJp,
  getLecturerSyncAndOverloadRecommendation,
  applyRecommendedChoicesToLecturerPreference,
  syncAllOverloadedPreferencesWithAssignments,
  getAllProgramLeadershipRecommendations,
  getAllProgramSubjectCoverages,
  type ProgramLeadershipOverride
} from '../data/assignmentStore.ts';
import { TRAINING_PROGRAMS, CATALOG_CURRICULUM_STATS, TrainingProgram, getProgramTotalJp, getSubjectHierarchyDetails } from '../data/programsData.ts';

const OFFICIAL_CERTIFICATION_OPTIONS = [
  'Sertifikasi Widyaiswara / Tenaga Pendidik (Diklat Calon WI / Penguatan WI / Susgadik)',
  'Sertifikasi Kepemimpinan Struktural (Sesko / PKA / PKP / Diklapa I & II)',
  'Sertifikasi Fasilitator / Pengajar Diklat (ToT Latsar CPNS / Persamaan Persepsi PKA & PKP)',
  'Sertifikasi Coaching And Mentoring',
  'Sertifikasi Alih Golongan',
  'Sertifikasi Bendahara Negara (BNT) / Pengelolaan Keuangan dan Anggaran',
  'Sertifikasi Pranata Komputer / Teknologi Informasi dan Big Data',
  'Sertifikasi Keamanan Siber dan Forensik Digital (JPT / ADEFR / SOC Analyst / ISO 27001)',
  'Sertifikasi Assessor SDM Aparatur / Manajemen Kepegawaian',
  'Sertifikasi Arsiparis / Tata Kelola Kearsipan dan Tata Naskah Dinas'
];

const OFFICIAL_WORK_HISTORY_OPTIONS = [
  'Bidang Pendidikan dan Pelatihan (Widyaiswara / Gadik / Lemdik)',
  'Bidang Operasi, Strategi Pertahanan, Logistik dan Analis Pertahanan Negara (OPS / Renstra / APN)',
  'Bidang Perencanaan dan Penganggaran Pertahanan (Rengar / Renstra / Renja / RKA-KL / SAKIP)',
  'Bidang Keuangan, Perbendaharaan, dan Akuntansi (Pelaksanaan Anggaran / Bendahara / SAKTI)',
  'Bidang Logistik, Pengadaan Barang/Jasa (PBJ), dan Penatausahaan BMN (SIMAN / SIMAK BMN)',
  'Bidang Kepegawaian, SDM, dan Organisasi (Biropeg / Assessment Center / Manajemen Kinerja)',
  'Bidang Tata Usaha, Administrasi Umum, dan Kearsipan (Minu / Tata Naskah / Arsiparis)',
  'Bidang Pengawasan, Inspektorat, dan Manajemen Risiko (Itjen / APIP)',
  'Bidang Teknologi Informasi, Keamanan Siber, dan Data Statistik (Pusdatin / Siber / Prakom / Big Data)',
  'Bidang Penelitian dan Pengembangan Pertahanan (Balitbang / Litjianbang)',
  'Bidang Kesehatan dan Rumah Sakit (Puskes / RS TNI-Kemhan / Keperawatan / K3RS)'
];

const OFFICIAL_MODULE_READINESS_OPTIONS = [
  'Modul & slide presentasi sudah siap dan mutakhir',
  'Bahan ajar memerlukan pemutakhiran regulasi/kasus terbaru',
  'Perlu menyusun modul/bahan ajar baru dari awal'
];

const OFFICIAL_SPECIAL_ASSIGNMENT_OPTIONS = [
  'Coach / Pembimbing Aksi Perubahan (PKA / PKP)',
  'Penguji Seminar Aksi Perubahan (PKA / PKP)',
  'Pembimbing Karya Tulis Ilmiah / Riset Litbang / APN',
  'Fasilitator Lab/Praktik (TIK / Siber / Anggaran / SIMAN)',
  'Pengampu Materi Umum (Bela Negara / Anti Korupsi / Core Values)',
  'Fokus Mengampu Mata Pelatihan Saja'
];

function formatCurrentFormTimestamp(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

interface WiIdentificationFormViewProps {
  assignments: AssignmentRecord[];
  preferencesMap?: Record<number, LecturerPreference>;
  leadershipOverrides?: Record<number, ProgramLeadershipOverride>;
  initialLecturerId?: number | null;
  onAssignmentsUpdated: (newAssignments: AssignmentRecord[]) => void;
  onUpdateAssignments?: (newAssignments: AssignmentRecord[], notice?: string) => void;
  onSavePreference?: (pref: LecturerPreference) => void;
  onReplacePreferencesMap?: (nextMap: Record<number, LecturerPreference>) => void;
  onOpenPrintModal: (type: 'workload-report' | 'program-recap' | 'comprehensive-recap' | 'wi-blank-form' | 'wi-individual-form', specificLecturer?: Lecturer) => void;
  onSelectProgram?: (program: TrainingProgram) => void;
  onSelectLecturerProfile?: (lecturerId: number) => void;
}

export const WiIdentificationFormView: React.FC<WiIdentificationFormViewProps> = ({
  assignments,
  preferencesMap: preferencesMapProp,
  leadershipOverrides,
  initialLecturerId,
  onAssignmentsUpdated,
  onUpdateAssignments,
  onSavePreference,
  onReplacePreferencesMap,
  onOpenPrintModal,
  onSelectProgram,
  onSelectLecturerProfile
}) => {
  // Navigation tabs within this view
  const [activeSubTab, setActiveSubTab] = useState<'form' | 'jf-matrix' | 'recap' | 'synergy-matrix' | 'catalog'>('form');

  // Currently selected lecturer for the individual intake form (Default: WI #1 or initialLecturerId)
  const [selectedLecturerId, setSelectedLecturerId] = useState<number>(
    initialLecturerId && initialLecturerId < 900 ? initialLecturerId : 1
  );

  React.useEffect(() => {
    if (initialLecturerId && initialLecturerId < 900) {
      setSelectedLecturerId(initialLecturerId);
      setActiveSubTab('form');
    }
  }, [initialLecturerId]);

  // Stored preferences state (synced with lifted App state when provided)
  const [localPreferencesMap, setLocalPreferencesMap] = useState<Record<number, LecturerPreference>>(() => getStoredLecturerPreferences());
  const preferencesMap = preferencesMapProp || localPreferencesMap;
  const [editingWorkloadLecturer, setEditingWorkloadLecturer] = useState<Lecturer | null>(null);

  // Current selected lecturer object
  const currentLecturer = useMemo(() => {
    return LECTURERS_DATA.find(l => l.id === selectedLecturerId) || LECTURERS_DATA[0];
  }, [selectedLecturerId]);

  // Current form input state initialized from stored preferences or defaults
  const currentPref = preferencesMap[selectedLecturerId] || DEFAULT_LECTURER_PREFERENCES[selectedLecturerId] || {
    lecturerId: selectedLecturerId,
    selectedPrograms: [
      {
        programId: 1,
        programCode: 'DIKLAT-01',
        programName: 'Pelatihan Berpikir Kreatif dan Inovatif',
        subject1: 'Membangun Creative Mindset',
        subject2: 'Melihat Masalah Secara Kreatif'
      },
      {
        programId: 2,
        programCode: 'DIKLAT-02',
        programName: 'Kursus Singkat Manajemen Pertahanan Negara (Suskatjemen Hanneg) untuk Eksekutif',
        subject1: 'Peran Sinergitas Pentahelix & Aksi Nasional Bela Negara',
        subject2: 'Geopolitik Global, Kawasan Indo-Pasifik & Maritim Indonesia'
      }
    ],
    primarySubject: currentLecturer.subjects[0] || 'Manajemen Strategis Pertahanan',
    secondarySubject: currentLecturer.subjects[1] || 'Kepemimpinan Visioner',
    tertiarySubject: 'Etika Pemerintahan & Bela Negara',
    preferredCategory: 'Kepemimpinan',
    readinessStatus: 'Siap Penuh',
    targetQuota: 2,
    notes: 'Kesiapan mengajar sesuai kurikulum Puspimjemenhan TA 2027.',
    preferredPrograms: [],
    preferredMethods: ['Klasikal', 'Blended Learning'],
    preferredLocation: 'Keduanya (Salemba & Pondok Labu)',
    availableQuarters: ['TW I', 'TW II', 'TW III', 'TW IV'],
    certifications: 'Sertifikasi Widyaiswara Badiklat Kemhan',
    submissionSource: 'Mandiri WI'
  };

  const [formData, setFormData] = useState<LecturerPreference>({ ...currentPref });

  // Update formData when selectedLecturerId changes
  React.useEffect(() => {
    const lecObj = LECTURERS_DATA.find(l => l.id === selectedLecturerId) || LECTURERS_DATA[0];
    const existing = preferencesMap[selectedLecturerId] || DEFAULT_LECTURER_PREFERENCES[selectedLecturerId];
    if (existing) {
      setFormData({ 
        ...existing,
        selectedPrograms: existing.selectedPrograms && existing.selectedPrograms.length > 0
          ? existing.selectedPrograms
          : [
              {
                programId: 1,
                programCode: 'DIKLAT-01',
                programName: 'Pelatihan Berpikir Kreatif dan Inovatif',
                subject1: 'Membangun Creative Mindset',
                subject2: 'Melihat Masalah Secara Kreatif'
              },
              {
                programId: 2,
                programCode: 'DIKLAT-02',
                programName: 'Kursus Singkat Manajemen Pertahanan Negara (Suskatjemen Hanneg) untuk Eksekutif',
                subject1: 'Peran Sinergitas Pentahelix & Aksi Nasional Bela Negara',
                subject2: 'Geopolitik Global, Kawasan Indo-Pasifik & Maritim Indonesia'
              }
            ],
        preferredPrograms: existing.preferredPrograms || [],
        preferredMethods: existing.preferredMethods || ['Klasikal', 'Blended Learning'],
        preferredLocation: existing.preferredLocation || 'Keduanya (Salemba & Pondok Labu)',
        availableQuarters: existing.availableQuarters || ['TW I', 'TW II', 'TW III', 'TW IV'],
        certifications: existing.certifications || 'Sertifikasi Pengampu Badiklat Kemhan',
        submissionSource: existing.submissionSource || 'Mandiri WI',
        jabatanForm: existing.jabatanForm || lecObj.positionTitle || `Widyaiswara Ahli ${lecObj.grade}`,
        certificationCategories: existing.certificationCategories || [],
        certificationDetails: existing.certificationDetails || '',
        workHistoryFields: existing.workHistoryFields || [],
        workHistorySummary: existing.workHistorySummary || '',
        moduleReadiness: existing.moduleReadiness || OFFICIAL_MODULE_READINESS_OPTIONS[0],
        specialAssignmentRoles: existing.specialAssignmentRoles || []
      });
    }
  }, [selectedLecturerId, preferencesMap]);

  // Notification state
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const csvInputRef = React.useRef<HTMLInputElement | null>(null);

  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const formSubmittedCount = useMemo(() => {
    return LECTURERS_DATA.filter(l => (preferencesMap[l.id] || DEFAULT_LECTURER_PREFERENCES[l.id])?.isFormSubmitted).length;
  }, [preferencesMap]);

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const res = importGoogleFormCsvResponses(text);
      if (res.updatedCount === 0) {
        showNotification(`File CSV tidak memuat nama Widyaiswara yang cocok dengan daftar ${LECTURERS_DATA.length} WI Puspimjemenhan.`, 'error');
        return;
      }
      setLocalPreferencesMap({ ...res.preferences });
      onReplacePreferencesMap?.(res.preferences);
      const balanced = generateBalancedAssignments(res.preferences);
      if (onUpdateAssignments) {
        onUpdateAssignments(balanced);
      } else {
        saveAssignments(balanced);
        onAssignmentsUpdated(balanced);
      }
      showNotification(`✓ Berhasil menyinkronkan ${res.updatedCount} jawaban Google Form & memperbarui jadwal berimbang otomatis!`, 'success');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  // Workload summary across all Widyaiswara
  const summary: WorkloadDistributionSummary = useMemo(() => {
    return getWorkloadDistributionSummary(assignments, preferencesMap);
  }, [assignments, preferencesMap]);

  // Real-time overload & sync recommendations per WI
  const recommendationByLecturerId = useMemo(() => {
    const map: Record<number, ReturnType<typeof getLecturerSyncAndOverloadRecommendation>> = {};
    LECTURERS_DATA.forEach(lec => {
      map[lec.id] = getLecturerSyncAndOverloadRecommendation(lec.id, assignments, preferencesMap);
    });
    return map;
  }, [assignments, preferencesMap]);

  const currentRecommendation = recommendationByLecturerId[selectedLecturerId] || null;

  const overloadedFormCount = useMemo(() => {
    return Object.values(recommendationByLecturerId).filter(
      rec => rec && (rec.isOverloadPrograms || rec.isOverloadSubjects)
    ).length;
  }, [recommendationByLecturerId]);

  // Lecturer search and filter state for recap table
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGrade, setFilterGrade] = useState<'all' | 'Utama' | 'Madya' | 'Muda' | 'Pertama'>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | 'Militer' | 'Sipil (PNS)'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'BALANCED' | 'UNDERLOAD' | 'OVERLOAD' | 'OVERLOAD_FORM'>('all');
  const [filterFormSync, setFilterFormSync] = useState<'all' | 'submitted' | 'pending'>('all');
  const [showAllOverloadReleases, setShowAllOverloadReleases] = useState(false);

  // Synergy matrix filter state
  const [synergySearch, setSynergySearch] = useState('');
  const [synergyCategoryFilter, setSynergyCategoryFilter] = useState<'ALL' | string>('ALL');

  const filteredSynergyBalances = useMemo(() => {
    return (summary.programBalances || []).filter(bal => {
      const prog = TRAINING_PROGRAMS.find(p => p.id === bal.programId);
      const matchSearch = 
        bal.programName.toLowerCase().includes(synergySearch.toLowerCase()) ||
        bal.programCode.toLowerCase().includes(synergySearch.toLowerCase()) ||
        bal.tniInstructors.some(t => t.name.toLowerCase().includes(synergySearch.toLowerCase()) || t.subject.toLowerCase().includes(synergySearch.toLowerCase())) ||
        bal.sipilInstructors.some(s => s.name.toLowerCase().includes(synergySearch.toLowerCase()) || s.subject.toLowerCase().includes(synergySearch.toLowerCase()));

      const matchCategory = synergyCategoryFilter === 'ALL' || prog?.category === synergyCategoryFilter;
      return matchSearch && matchCategory;
    });
  }, [summary.programBalances, synergySearch, synergyCategoryFilter]);

  // Filtered lecturers in recap
  const filteredLecturerStats = useMemo(() => {
    return summary.lecturerStats.filter(stat => {
      const matchSearch = 
        stat.lecturerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stat.rankTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stat.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stat.assignments.some(a => a.subject.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchGrade = filterGrade === 'all' 
        ? true 
        : filterGrade === 'Madya' 
        ? (stat.grade === 'Madya' || stat.grade === 'Madya/Muda') 
        : stat.grade === filterGrade;

      const matchCategory = filterCategory === 'all' ? true : stat.category === filterCategory;
      const rec = recommendationByLecturerId[stat.lecturerId];
      const matchStatus = filterStatus === 'all'
        ? true
        : filterStatus === 'OVERLOAD_FORM'
        ? Boolean(rec && (rec.isOverloadPrograms || rec.isOverloadSubjects))
        : stat.status === filterStatus;

      const pref = preferencesMap[stat.lecturerId] || DEFAULT_LECTURER_PREFERENCES[stat.lecturerId];
      const isSubmitted = Boolean(pref?.isFormSubmitted);
      const matchForm = filterFormSync === 'all' ? true : filterFormSync === 'submitted' ? isSubmitted : !isSubmitted;

      return matchSearch && matchGrade && matchCategory && matchStatus && matchForm;
    });
  }, [summary, searchTerm, filterGrade, filterCategory, filterStatus, filterFormSync, preferencesMap, recommendationByLecturerId]);

  // Extract all distinct subjects available across all 43 programs in Katalog 2027
  const allCatalogSubjects = useMemo(() => {
    const set = new Set<string>();
    TRAINING_PROGRAMS.forEach(prog => {
      prog.curriculum.basic?.forEach(s => set.add(s));
      prog.curriculum.core?.forEach(s => set.add(s));
      prog.curriculum.supporting?.forEach(s => set.add(s));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, []);

  const leadershipMap = useMemo(() => {
    return getAllProgramLeadershipRecommendations(assignments, preferencesMap, leadershipOverrides);
  }, [assignments, preferencesMap, leadershipOverrides]);

  const subjectCoverageMap = useMemo(() => {
    return getAllProgramSubjectCoverages(assignments, preferencesMap);
  }, [assignments, preferencesMap]);

  // Handler for adding a new program choice (allows choosing > 2 Diklat)
  const handleAddProgramChoice = () => {
    const current = formData.selectedPrograms || [];
    // Pick first program not yet selected, or default to first
    const unselectedProg = TRAINING_PROGRAMS.find(p => !current.some(c => c.programId === p.id)) || TRAINING_PROGRAMS[0];
    const subjs = getProgramSubjects(unselectedProg);
    const newChoice: ProgramSubjectChoice = {
      programId: unselectedProg.id,
      programCode: unselectedProg.code,
      programName: unselectedProg.name,
      subject1: subjs[0] || 'Materi Utama Diklat',
      subject2: subjs.length > 1 ? subjs[1] : undefined
    };

    const nextSelected = [...current, newChoice];
    setFormData({
      ...formData,
      selectedPrograms: nextSelected,
      primarySubject: nextSelected[0]?.subject1 || formData.primarySubject,
      secondarySubject: nextSelected[0]?.subject2 || nextSelected[1]?.subject1 || formData.secondarySubject
    });
    showNotification(`+ Pilihan Diklat ke-${nextSelected.length} berhasil ditambahkan! Anda dapat memilih mata pelatihan melalui dropdown.`, 'info');
  };

  // Handler for removing a program choice
  const handleRemoveProgramChoice = (indexToRemove: number) => {
    const current = formData.selectedPrograms || [];
    if (current.length <= 1) {
      showNotification('Widyaiswara minimal memilih 1 Program Diklat.', 'error');
      return;
    }
    const nextSelected = current.filter((_, idx) => idx !== indexToRemove);
    setFormData({
      ...formData,
      selectedPrograms: nextSelected,
      primarySubject: nextSelected[0]?.subject1 || formData.primarySubject,
      secondarySubject: nextSelected[0]?.subject2 || nextSelected[1]?.subject1 || formData.secondarySubject
    });
  };

  // Handler for changing chosen program dropdown
  const handleProgramDropdownChange = (index: number, newProgramId: number) => {
    const current = [...(formData.selectedPrograms || [])];
    const newProg = TRAINING_PROGRAMS.find(p => p.id === newProgramId);
    if (!newProg) return;

    const availableSubjs = getProgramSubjects(newProg);
    current[index] = {
      programId: newProg.id,
      programCode: newProg.code,
      programName: newProg.name,
      subject1: availableSubjs[0] || 'Materi Utama Diklat',
      subject2: availableSubjs.length > 1 ? availableSubjs[1] : undefined
    };

    setFormData({
      ...formData,
      selectedPrograms: current,
      primarySubject: current[0]?.subject1 || formData.primarySubject,
      secondarySubject: current[0]?.subject2 || current[1]?.subject1 || formData.secondarySubject
    });
  };

  // Handler for changing subject dropdown (subject1 or subject2, strictly capped at max 2)
  const handleSubjectDropdownChange = (index: number, slot: 'subject1' | 'subject2', newSubject: string) => {
    const current = [...(formData.selectedPrograms || [])];
    if (!current[index]) return;

    if (slot === 'subject1') {
      current[index] = {
        ...current[index],
        subject1: newSubject,
        // If subject2 happens to be the same, reset subject2
        subject2: current[index].subject2 === newSubject ? undefined : current[index].subject2
      };
    } else {
      current[index] = {
        ...current[index],
        subject2: newSubject ? newSubject : undefined
      };
    }

    setFormData({
      ...formData,
      selectedPrograms: current,
      primarySubject: current[0]?.subject1 || formData.primarySubject,
      secondarySubject: current[0]?.subject2 || current[1]?.subject1 || formData.secondarySubject
    });
  };

  const toggleArrayField = (
    field: 'certificationCategories' | 'workHistoryFields' | 'specialAssignmentRoles',
    value: string
  ) => {
    const current = (formData[field] || []) as string[];
    const next = current.includes(value)
      ? current.filter(item => item !== value)
      : [...current, value];
    setFormData({ ...formData, [field]: next });
  };

  // Save handler for current lecturer preferences (and optionally regenerate balanced schedule)
  const persistCurrentForm = (alsoOptimize: boolean) => {
    const currentProgs = formData.selectedPrograms || [];
    const certCats = formData.certificationCategories || [];
    const certDetails = (formData.certificationDetails || '').trim();
    const combinedCertSummary = [
      certCats.length > 0 ? certCats.join('; ') : '',
      certDetails ? `Rincian: ${certDetails}` : ''
    ].filter(Boolean).join(' | ');

    let readinessStatus = formData.readinessStatus;
    if ((formData.moduleReadiness || '').toLowerCase().includes('pemutakhiran')) {
      readinessStatus = 'Siap Bersyarat';
    } else if ((formData.moduleReadiness || '').toLowerCase().includes('dari awal')) {
      readinessStatus = 'Perlu Pendampingan';
    } else if ((formData.moduleReadiness || '').toLowerCase().includes('siap')) {
      readinessStatus = 'Siap Penuh';
    }

    const updatedPref: LecturerPreference = {
      ...formData,
      lecturerId: selectedLecturerId,
      selectedPrograms: currentProgs,
      primarySubject: currentProgs[0]?.subject1 || formData.primarySubject || 'Kepemimpinan Strategis Pertahanan',
      secondarySubject: currentProgs[0]?.subject2 || currentProgs[1]?.subject1 || formData.secondarySubject || 'Bela Negara dalam Perspektif Sishanneg',
      preferredPrograms: currentProgs.map(cp => cp.programCode || `DIKLAT-${cp.programId}`),
      certifications: combinedCertSummary || formData.certifications,
      readinessStatus,
      isFormSubmitted: true,
      submissionSource: 'Mandiri (Online Form)',
      formTimestamp: formatCurrentFormTimestamp(),
      updatedAt: new Date().toISOString().split('T')[0]
    };

    if (onSavePreference) {
      onSavePreference(updatedPref);
    } else {
      saveLecturerPreference(updatedPref);
    }
    const nextMap = { ...preferencesMap, [selectedLecturerId]: updatedPref };
    setLocalPreferencesMap(nextMap);
    setFormData(updatedPref);

    if (alsoOptimize) {
      const balanced = generateBalancedAssignments(nextMap);
      if (onUpdateAssignments) {
        onUpdateAssignments(balanced);
      } else {
        saveAssignments(balanced);
        onAssignmentsUpdated(balanced);
      }
      showNotification(`✓ Isian form ${currentLecturer.name} (${currentProgs.length} Diklat terpilih) tersimpan & jadwal berimbang ${LECTURERS_DATA.length} WI telah diperbarui!`, 'success');
    } else {
      showNotification(`✓ Isian form & identifikasi materi ${currentLecturer.name} (${currentProgs.length} Diklat terpilih, maks 2 materi/diklat) berhasil disimpan!`, 'success');
    }
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    persistCurrentForm(false);
  };

  // Re-run the balanced workload engine for all Widyaiswara
  const handleExecuteBalancedOptimization = () => {
    const balanced = generateBalancedAssignments(preferencesMap);
    if (onUpdateAssignments) {
      onUpdateAssignments(balanced);
    } else {
      saveAssignments(balanced);
      onAssignmentsUpdated(balanced);
    }
    showNotification(`⚡ Optimasi beban berimbang untuk ${LECTURERS_DATA.length} Widyaiswara berhasil dijalankan! Seluruh penugasan tersinkron dengan Pilihan WI, Kompetensi, Sertifikasi, & JF WI.`, 'success');
  };

  // Apply balanced recommendation choices to current WI (resolving overload cleanly)
  const handleApplyRecommendationForCurrentWi = () => {
    const updated = applyRecommendedChoicesToLecturerPreference(selectedLecturerId, assignments, preferencesMap);
    if (!updated) {
      showNotification('Gagal menerapkan rekomendasi untuk Widyaiswara ini.', 'error');
      return;
    }
    onSavePreference?.(updated);
    const nextMap = getStoredLecturerPreferences();
    setLocalPreferencesMap(nextMap);
    setFormData(updated);
    showNotification(`✓ Rekomendasi berimbang (${updated.selectedPrograms.length} Diklat proporsional JF ${currentLecturer.grade}) berhasil diterapkan ke Pilihan ${currentLecturer.name}!`, 'success');
  };

  // Batch sync all overloaded/under-chosen WI preferences to balanced recommendations
  const handleBatchSyncOverloadedPreferences = () => {
    const updatedCount = syncAllOverloadedPreferencesWithAssignments(assignments, preferencesMap);
    const nextMap = getStoredLecturerPreferences();
    setLocalPreferencesMap(nextMap);
    onReplacePreferencesMap?.(nextMap);
    if (nextMap[selectedLecturerId]) {
      setFormData(nextMap[selectedLecturerId]);
    }
    showNotification(`✓ ${updatedCount} Widyaiswara dengan pilihan overload/kurang berhasil disinkronkan menjadi pilihan berimbang & proporsional JF WI!`, 'success');
  };

  // Toggle quarter selection
  const handleQuarterToggle = (q: 'TW I' | 'TW II' | 'TW III' | 'TW IV') => {
    const current = formData.availableQuarters || ['TW I', 'TW II', 'TW III', 'TW IV'];
    if (current.includes(q)) {
      if (current.length > 1) {
        setFormData({ ...formData, availableQuarters: current.filter(item => item !== q) });
      }
    } else {
      setFormData({ ...formData, availableQuarters: [...current, q] });
    }
  };

  // Toggle method selection
  const handleMethodToggle = (method: 'Klasikal' | 'Blended Learning' | 'Daring') => {
    const current = formData.preferredMethods || ['Klasikal', 'Blended Learning'];
    if (current.includes(method)) {
      if (current.length > 1) {
        setFormData({ ...formData, preferredMethods: current.filter(m => m !== method) });
      }
    } else {
      setFormData({ ...formData, preferredMethods: [...current, method] });
    }
  };

  // Get current lecturer's assignments & workload stat
  const currentLecturerAssignments = useMemo(() => {
    return assignments.filter(a => a.lecturerId === selectedLecturerId);
  }, [assignments, selectedLecturerId]);

  const currentLecturerStat = useMemo(() => {
    return summary.lecturerStats.find(s => s.lecturerId === selectedLecturerId) || null;
  }, [summary, selectedLecturerId]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className={`p-4 rounded-xl border text-sm flex items-center justify-between shadow-lg transition-all animate-in fade-in slide-in-from-top-2 duration-300 ${
          notification.type === 'success' 
            ? 'bg-emerald-950/90 text-emerald-200 border-emerald-600/60 shadow-emerald-950/40' 
            : notification.type === 'error'
            ? 'bg-red-950/90 text-red-200 border-red-600/60 shadow-red-950/40'
            : 'bg-blue-950/90 text-blue-200 border-blue-600/60 shadow-blue-950/40'
        }`}>
          <div className="flex items-center gap-2.5 font-medium">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button 
            onClick={() => setNotification(null)}
            className="text-xs opacity-75 hover:opacity-100 font-mono px-2 py-0.5 rounded bg-black/20"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Main Header Card with Kemhan Badiklat Identity */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-amber-950/60 border border-amber-500/30 rounded-2xl p-6 sm:p-8 shadow-xl text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <img
                src="/assets/aistudio/download_625c72b1.jpg"
                alt="Logo Puspimjemenhan"
                className="w-11 h-11 rounded-full object-cover border-2 border-amber-400 shadow-md shrink-0"
              />
              <span className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-xs font-bold tracking-wide flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5" />
                INSTRUMEN IDENTIFIKASI AWAL TA 2027
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold">
                Satker: Puspimjemenhan BPSDM Han Kemhan RI ({LECTURERS_DATA.length} WI)
              </span>
              <span className="px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                Plt. Kapuspimjemenhan: Laksamana Pertama TNI Anis Rusdiyono, S.T., M.M.
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white">
              Formulir Identifikasi Awal Pemilihan Materi &amp; Mata Diklat WI
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Instrumen resmi penyerapan aspirasi dan pemetaan kompetensi {LECTURERS_DATA.length} Widyaiswara Satker <strong>Puspimjemenhan BPSDM Han Kemhan RI</strong> ({summary.totalTniLecturers} TNI &amp; {summary.totalSipilLecturers} PNS Kemhan) beserta alokasi Pemateri Eksternal 
              berdasarkan <strong>Katalog Program Diklat &amp; Kode Materi TA 2027 ({CATALOG_CURRICULUM_STATS.totalPrograms} Program / {CATALOG_CURRICULUM_STATS.totalSubjects} Kode Materi)</strong>.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition shadow-lg shadow-emerald-500/20 cursor-pointer"
              title="Unggah file CSV terbaru dari Google Form Jawaban WI TA 2027"
            >
              <Upload className="w-4 h-4 text-slate-950" />
              <span>Impor CSV Google Form</span>
            </button>

            <button
              onClick={handleExecuteBalancedOptimization}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs flex items-center gap-2 transition shadow-lg shadow-amber-500/20 cursor-pointer"
              title={`Jalankan otomatisasi distribusi berimbang ${LECTURERS_DATA.length} WI`}
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>⚡ Optimasi Beban Berimbang</span>
            </button>

            <button
              onClick={() => onOpenPrintModal('workload-report')}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition shadow-md shadow-amber-500/20 cursor-pointer"
              title={`Cetak rekapitulasi penetapan beban ${LECTURERS_DATA.length} WI format Minu Kemhan`}
            >
              <Printer className="w-4 h-4 text-slate-950" />
              <span>Cetak Rekap Beban {LECTURERS_DATA.length} WI</span>
            </button>

            <button
              onClick={() => onOpenPrintModal('program-recap')}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 font-semibold text-xs flex items-center gap-2 transition cursor-pointer"
              title="Cetak rekapitulasi lengkap 43 Program Diklat TA 2027"
            >
              <BookOpen className="w-4 h-4 text-blue-400" />
              <span>Cetak Rekap 43 Diklat</span>
            </button>

            <button
              onClick={() => onOpenPrintModal('comprehensive-recap')}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 font-semibold text-xs flex items-center gap-2 transition cursor-pointer"
              title="Cetak Laporan Eksekutif Terpadu Minu Kemhan RI"
            >
              <Award className="w-4 h-4 text-purple-400" />
              <span>Cetak Laporan Terpadu</span>
            </button>

            <button
              onClick={() => onOpenPrintModal('wi-blank-form')}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 font-semibold text-xs flex items-center gap-2 transition cursor-pointer"
              title={`Cetak formulir fisik kosong untuk survei ${LECTURERS_DATA.length} Widyaiswara`}
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Cetak Blanko Survei {LECTURERS_DATA.length} WI</span>
            </button>
          </div>
        </div>

        {/* WI Balance Status Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80 text-xs">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            <div className="text-slate-400">Sinkronisasi Jawaban Form:</div>
            <div className="text-base sm:text-lg font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5">
              <span>{formSubmittedCount} / {LECTURERS_DATA.length} WI</span>
              <span className="text-[10px] text-emerald-300 bg-emerald-950 px-1.5 py-0.2 rounded border border-emerald-800">Tersinkron</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Update Form: {GOOGLE_FORM_SYNC_METADATA.lastSyncedTimestamp}</div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            <div className="text-slate-400">Alokasi Beban Mengajar:</div>
            <div className="text-base sm:text-lg font-bold text-amber-400 flex items-center gap-1.5 mt-0.5">
              <span>{summary.totalAssignments} Sesi Mengajar</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Rata-rata: {summary.averageLoad} diklat/personel</div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            <div className="text-slate-400">Pemerataan & Keseimbangan:</div>
            <div className="text-base sm:text-lg font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5">
              <span>{summary.balanceIndexPercent}% Berimbang</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Min: {summary.minLoad} • Max: {summary.maxLoad} Diklat</div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            <div className="text-slate-400">Sinergi Pengampu TNI - Sipil:</div>
            <div className="text-base sm:text-lg font-bold text-amber-400 flex items-center gap-1.5 mt-0.5">
              <span>{summary.tniSipilBalancedProgramsCount} / {summary.totalProgramsCount} Diklat</span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950 px-1.5 py-0.2 rounded border border-emerald-800">100%</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">{summary.totalTniLecturers} TNI (Avg {summary.averageTniLoad}) • {summary.totalSipilLecturers} PNS (Avg {summary.averageSipilLoad})</div>
          </div>
        </div>
      </div>

      {/* Mode SubTab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveSubTab('form')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'form'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="w-4 h-4 text-amber-600" />
            <span>Formulir Pengisian Mandiri WI</span>
          </button>

          <button
            onClick={() => setActiveSubTab('jf-matrix')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'jf-matrix'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-purple-600" />
            <span>Ketentuan Jenjang JF WI</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-100 text-purple-800 font-mono font-bold">4 Jenjang</span>
          </button>

          <button
            onClick={() => setActiveSubTab('recap')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'recap'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Rekapitulasi {LECTURERS_DATA.length} WI</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-mono">{LECTURERS_DATA.length}</span>
          </button>

          <button
            onClick={() => setActiveSubTab('synergy-matrix')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'synergy-matrix'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-4 h-4 text-amber-600" />
            <span>Matriks Sinergi TNI - Sipil (43 Diklat)</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800 font-mono font-bold">100% Berimbang</span>
          </button>

          <button
            onClick={() => setActiveSubTab('catalog')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'catalog'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>Katalog Materi 43 Diklat</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Tahun Anggaran: <span className="font-bold text-slate-800">2027</span> • Puspimjemenhan Badiklat Kemhan
        </div>
      </div>

      {/* SUBTAB 1: FORMULIR IDENTIFIKASI MANDIRI PER WI */}
      {activeSubTab === 'form' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Quick WI Selector & Profile Card */}
          <div className="lg:col-span-4 space-y-5">
            {/* WI Selector Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Pilih Widyaiswara ({LECTURERS_DATA.length} Personel: Salemba &amp; Pondok Labu)
                </label>
                <div className="relative">
                  <select
                    value={selectedLecturerId}
                    onChange={(e) => setSelectedLecturerId(Number(e.target.value))}
                    className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  >
                    <optgroup label={`Wilayah Salemba (${LECTURERS_DATA.filter(l => l.location === 'Wilayah Salemba').length} Widyaiswara)`}>
                      {LECTURERS_DATA.filter(l => l.location === 'Wilayah Salemba').map((lec) => {
                        const lecAssignments = assignments.filter(a => a.lecturerId === lec.id);
                        const isGform = (preferencesMap[lec.id] || DEFAULT_LECTURER_PREFERENCES[lec.id])?.isFormSubmitted;
                        return (
                          <option key={lec.id} value={lec.id}>
                            {isGform ? '✓ ' : ''}No. {lec.id} • {lec.name} [{lecAssignments.length} Diklat]
                          </option>
                        );
                      })}
                    </optgroup>
                    <optgroup label={`Wilayah Pondok Labu (${LECTURERS_DATA.filter(l => l.location === 'Wilayah Pondok Labu').length} Widyaiswara)`}>
                      {LECTURERS_DATA.filter(l => l.location === 'Wilayah Pondok Labu').map((lec) => {
                        const lecAssignments = assignments.filter(a => a.lecturerId === lec.id);
                        const isGform = (preferencesMap[lec.id] || DEFAULT_LECTURER_PREFERENCES[lec.id])?.isFormSubmitted;
                        return (
                          <option key={lec.id} value={lec.id}>
                            {isGform ? '✓ ' : ''}No. {lec.id} • {lec.name} [{lecAssignments.length} Diklat]
                          </option>
                        );
                      })}
                    </optgroup>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Pilih salah satu dari {LECTURERS_DATA.length} Widyaiswara/APN terbaru untuk mengisi atau memperbarui formulir identifikasi materi TA 2027.
                </p>
              </div>

              {/* Profile Overview */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-600 to-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-md shrink-0">
                    WI-{currentLecturer.id}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">
                      {currentLecturer.name}
                    </h3>
                    <p className="text-xs text-slate-600 font-medium">
                      {currentLecturer.rankTitle}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold border border-amber-300">
                        {currentLecturer.grade}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-medium">
                        {currentLecturer.category}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Satker / Unit:</span>
                    <span className="font-semibold text-slate-800 text-right">{currentLecturer.department}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Jenjang Jabatan:</span>
                    <span className="font-bold text-amber-800">Widyaiswara Ahli {currentLecturer.grade}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Status Beban Saat Ini:</span>
                    <span className={`font-bold px-1.5 py-0.2 rounded text-[11px] tabular-nums ${
                      currentLecturerAssignments.length >= 2 && currentLecturerAssignments.length <= 3
                        ? 'bg-emerald-100 text-emerald-800'
                        : currentLecturerAssignments.length < 2
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {currentLecturerAssignments.length} Diklat • {currentLecturerStat?.totalJp ?? 0} JP
                    </span>
                  </div>
                  {currentLecturerStat && (
                    <div className="p-2 rounded-lg bg-white border border-slate-200 text-[10px] space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-700">Target JP Jenjang:</span>
                        <span className="tabular-nums text-slate-900">
                          {currentLecturerStat.targetJpMin}–{currentLecturerStat.targetJpMax} JP ({currentLecturerStat.jpBalanceLabel})
                        </span>
                      </div>
                      <p className="text-slate-600 leading-snug">{currentLecturerStat.jpRecommendation}</p>
                    </div>
                  )}
                </div>

                {/* Ketentuan Jenjang JF WI (Ranah Substansi, Fokus Peran, Luaran Khas Jenjang) */}
                {(() => {
                  const gradeStd = getWiGradeStandard(currentLecturer.grade);
                  return (
                    <div className="pt-2.5 border-t border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-amber-600" />
                          <span>Ketentuan {gradeStd.fullTitle}</span>
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${gradeStd.badgeColor}`}>
                          {gradeStd.shortBadge}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] space-y-1.5 leading-relaxed">
                        <div>
                          <strong className="text-amber-950 block">1. Ranah Substansi &amp; Kompleksitas Materi:</strong>
                          <span className="text-slate-700">{gradeStd.ranahSubstansi}</span>
                        </div>
                        <div className="pt-1 border-t border-amber-200/70">
                          <strong className="text-blue-950 block">2. Fokus Peran dalam Pembelajaran &amp; Diklat:</strong>
                          <span className="text-slate-700">{gradeStd.fokusPeran}</span>
                        </div>
                        <div className="pt-1 border-t border-amber-200/70">
                          <strong className="text-emerald-950 block">3. Luaran / Output Khas Jenjang:</strong>
                          <span className="text-slate-700">{gradeStd.luaranOutput}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Riwayat Sertifikasi WI */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                    <span>Riwayat Sertifikasi &amp; Bidang Tugas:</span>
                  </div>
                  {currentRecommendation && currentRecommendation.certificationList.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mb-1.5">
                      {currentRecommendation.certificationList.map((cert, cidx) => (
                        <span key={cidx} className="text-[10px] bg-blue-50 border border-blue-200 text-blue-900 px-2 py-0.5 rounded font-semibold">
                          ✓ {cert}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-500 italic block mb-1">Sertifikasi Dasar Widyaiswara / Kompetensi Puspimjemenhan</span>
                  )}
                  {currentRecommendation && currentRecommendation.workHistoryList.length > 0 && (
                    <div className="text-[10px] text-slate-600 bg-white border border-slate-200 rounded p-1.5 leading-snug">
                      <strong className="text-slate-800">Riwayat Bidang:</strong> {currentRecommendation.workHistoryList.slice(0, 3).join(' • ')}
                    </div>
                  )}
                </div>

                {/* Verified Competencies */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Kompetensi Bersertifikat (Puspimjemenhan):
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {currentLecturer.subjects.map((s, idx) => (
                      <span key={idx} className="text-[10px] bg-white border border-slate-300 text-slate-700 px-2 py-0.5 rounded font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Current Active Assignments (Synced with Pilihan, Kompetensi, Sertifikasi, JF) */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between gap-2">
                    <span>Program yang Ditugaskan (Tersinkron):</span>
                    <span className="font-mono text-amber-700 font-bold tabular-nums whitespace-nowrap">
                      {currentLecturerAssignments.length} Diklat · {currentLecturerStat?.totalJp ?? 0} JP
                    </span>
                  </div>
                  {currentLecturerAssignments.length === 0 ? (
                    <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                      Belum ada penugasan materi. Klik tombol Optimasi atau Edit Beban &amp; JP.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {currentLecturerAssignments.map((asg, aidx) => (
                        <div key={aidx} className="bg-white p-2 rounded-lg border border-slate-200 text-xs space-y-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="font-bold text-slate-900 leading-tight">
                              {asg.subject}
                            </div>
                            <span className="text-[10px] font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                              {getAssignmentEffectiveJp(asg)} JP
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-600 truncate">
                            {asg.programName}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[9px]">
                            <span className="text-slate-500">{asg.dateAssigned}</span>
                            <span className="font-semibold text-emerald-700">{asg.preferenceRank}</span>
                          </div>
                          {(asg.syncBasis || asg.jfSuitabilityMatch) && (
                            <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100">
                              {asg.syncBasis && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                                  Basis: {asg.syncBasis}
                                </span>
                              )}
                              {asg.jfSuitabilityMatch && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
                                  {asg.jfSuitabilityMatch}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingWorkloadLecturer(currentLecturer)}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Edit Beban &amp; JP</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPrintModal('wi-individual-form', currentLecturer)}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cetak Individu</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Detailed Input Form */}
          <div className="lg:col-span-8">
            <form onSubmit={handleSavePreferences} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Formulir Pemilihan Materi & Peminatan Mata Diklat
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pengisian mandiri/verifikasi admin untuk Widyaiswara: <strong>{currentLecturer.name}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {formData.isFormSubmitted ? (
                      <span className="text-[10px] bg-emerald-100 text-emerald-900 font-bold px-2.5 py-0.5 rounded border border-emerald-300">
                        ✓ Tersinkron Google Form ({formData.formTimestamp})
                      </span>
                    ) : (
                      <span className="text-[10px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded border border-slate-300">
                        Belum Submit Online Form
                      </span>
                    )}
                    <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded border border-amber-300">
                      ID #{currentLecturer.id}
                    </span>
                  </div>
                </div>

                {formData.isFormSubmitted && (
                  <div className="mt-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-emerald-950">
                      <span>Ringkasan Isian Resmi Google Form ({formData.jabatanForm || currentLecturer.positionTitle}):</span>
                      <span className="px-2 py-0.5 rounded bg-white border border-emerald-300 text-[10px] text-emerald-800">
                        {formData.moduleReadiness || 'Siap'}
                      </span>
                    </div>
                    {formData.specialAssignmentRoles && formData.specialAssignmentRoles.length > 0 && (
                      <div className="text-slate-700">
                        <strong className="text-slate-900">Kesediaan Penugasan Khusus:</strong> {formData.specialAssignmentRoles.join(' • ')}
                      </div>
                    )}
                    {formData.workHistoryFields && formData.workHistoryFields.length > 0 && (
                      <div className="text-slate-700">
                        <strong className="text-slate-900">Bidang Riwayat Penugasan:</strong> {formData.workHistoryFields.join('; ')}
                      </div>
                    )}
                    {formData.workHistorySummary && !['-', 'tidak ada', '1111'].includes(formData.workHistorySummary.toLowerCase()) && (
                      <div className="text-slate-700">
                        <strong className="text-slate-900">Riwayat Jabatan / Satker:</strong> {formData.workHistorySummary}
                      </div>
                    )}
                  </div>
                )}

                {/* Panel Sinkronisasi & Rekomendasi Penanganan Overload Pilihan WI */}
                {currentRecommendation && (
                  <div className={`mt-4 p-4 rounded-xl border space-y-3 ${
                    currentRecommendation.isOverloadPrograms || currentRecommendation.isOverloadSubjects
                      ? 'bg-amber-50/80 border-amber-300'
                      : currentRecommendation.isUnderChosen
                      ? 'bg-blue-50/70 border-blue-200'
                      : 'bg-emerald-50/50 border-emerald-200'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                        <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                          Rekomendasi Pilihan Berimbang &amp; Tersinkron ({currentRecommendation.gradeFullTitle})
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded border ${
                        currentRecommendation.isOverloadPrograms || currentRecommendation.isOverloadSubjects
                          ? 'bg-red-100 text-red-900 border-red-300'
                          : currentRecommendation.isUnderChosen
                          ? 'bg-blue-100 text-blue-900 border-blue-300'
                          : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      }`}>
                        {currentRecommendation.overloadBadge}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      {currentRecommendation.overloadExplanation}
                    </p>

                    {/* Daftar Diklat & Materi yang HARUS Dipilih / Direkomendasikan */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-slate-900 flex items-center justify-between">
                        <span>
                          Diklat &amp; Materi yang Harus Dipilih ({currentRecommendation.recommendedSelections.length} Diklat Ideal, Maks. {currentRecommendation.maxQuota} Diklat):
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold">
                          0 Bentrok • Azas Keberimbangan TNI-PNS
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {currentRecommendation.recommendedSelections.map((rec) => (
                          <div key={rec.programId} className="bg-white border border-slate-200 rounded-lg p-2.5 text-[11px] space-y-1 shadow-2xs">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-amber-300">
                                  {rec.programCode}
                                </span>
                                {typeof rec.fitPercent === 'number' && (
                                  <span className={`text-[10px] font-bold tabular-nums ${
                                    rec.fitPercent >= 70
                                      ? 'text-emerald-700'
                                      : rec.fitPercent >= 50
                                      ? 'text-blue-700'
                                      : 'text-amber-700'
                                  }`}>
                                    {rec.fitPercent}%
                                  </span>
                                )}
                              </div>
                              <span className={`text-[10px] font-semibold ${
                                rec.isAssignedNow ? 'text-emerald-700' : 'text-blue-700'
                              }`}>
                                {rec.isAssignedNow ? 'Tersinkron Penugasan' : 'Rekomendasi Tambahan'}
                              </span>
                            </div>
                            <div className="font-bold text-slate-900 leading-snug line-clamp-2">
                              {rec.programName}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Jadwal: {rec.displayDate}
                              {rec.targetGradeKey && ` · Ranah ${rec.targetGradeKey}${rec.targetRanahLabel ? ` (${rec.targetRanahLabel})` : ''}`}
                            </div>
                            <div className="pt-1 border-t border-slate-100 space-y-0.5 text-[10px]">
                              <div className="text-slate-800">
                                <strong className="text-amber-800">Materi 1:</strong> {rec.subject1}
                              </div>
                              {rec.subject2 && (
                                <div className="text-slate-700">
                                  <strong className="text-blue-800">Materi 2:</strong> {rec.subject2}
                                </div>
                              )}
                            </div>
                            {rec.reasons.length > 0 && (
                              <div className="text-[10px] text-slate-600 leading-snug pt-1">
                                {rec.reasons.slice(0, 4).join(' · ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Daftar Pilihan Overload yang Disarankan Dialihkan */}
                    {currentRecommendation.overloadToRelease.length > 0 && (() => {
                      const releasedPrograms = currentRecommendation.overloadToRelease.filter(o => o.type === 'RELEASE_PROGRAM');
                      const trimmedPrograms = currentRecommendation.overloadToRelease.filter(o => o.type === 'TRIM_EXCESS_SUBJECTS');
                      const visibleReleases = showAllOverloadReleases
                        ? currentRecommendation.overloadToRelease
                        : currentRecommendation.overloadToRelease.slice(0, 4);

                      return (
                        <div className="p-3 rounded-lg bg-white/90 border border-amber-300 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <strong className="text-amber-950">
                              Saran Penyeimbangan Overload: {releasedPrograms.length} Diklat Dialihkan ke WI Lain
                              {trimmedPrograms.length > 0 ? ` • ${trimmedPrograms.length} Diklat Disederhanakan ke 2 Materi Inti` : ''}
                            </strong>
                            {currentRecommendation.overloadToRelease.length > 4 && (
                              <button
                                type="button"
                                onClick={() => setShowAllOverloadReleases(prev => !prev)}
                                className="text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                              >
                                {showAllOverloadReleases ? 'Sembunyikan Sebagian' : `Lihat Semua (${currentRecommendation.overloadToRelease.length})`}
                              </button>
                            )}
                          </div>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {visibleReleases.map((rel, relIdx) => (
                              <div key={relIdx} className="text-[10px] p-2 rounded bg-amber-50/60 border border-amber-200 flex flex-col gap-0.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-900">
                                    {rel.programCode} — {rel.programName}
                                  </span>
                                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold shrink-0 ${
                                    rel.type === 'RELEASE_PROGRAM'
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-amber-100 text-amber-900'
                                  }`}>
                                    {rel.type === 'RELEASE_PROGRAM' ? 'Dialihkan ke WI Lain' : 'Pangkas Kelebihan Materi'}
                                  </span>
                                </div>
                                <span className="text-slate-600">{rel.reason}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleApplyRecommendationForCurrentWi}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Terapkan Rekomendasi Berimbang ke Pilihan WI Ini</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExecuteBalancedOptimization}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                        <span>Hitung Ulang Penugasan {LECTURERS_DATA.length} WI</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Section A: Multi-Diklat Selection with Dropdowns (Max 2 subjects per Diklat) */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-600" />
                      <span>A. Pilihan Program Diklat & Materi Pengampu (Dropdown)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Setiap Widyaiswara dapat <strong>memilih lebih dari 2 Diklat</strong>. Masing-masing Diklat <strong>dibatasi maksimal 2 materi pengampu</strong>.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddProgramChoice}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Tambah Pilihan Diklat</span>
                  </button>
                </div>

                {/* List of Chosen Programs with Dropdowns */}
                <div className="space-y-3.5">
                  {(formData.selectedPrograms || []).map((choice, index) => {
                    const selectedProg = TRAINING_PROGRAMS.find(p => p.id === choice.programId) || TRAINING_PROGRAMS[0];
                    const availableSubjects = getProgramSubjects(selectedProg);

                    return (
                      <div 
                        key={index} 
                        className={`p-4 rounded-xl border transition space-y-3 relative ${
                          index === 0 
                            ? 'bg-amber-50/50 border-amber-300' 
                            : index === 1 
                            ? 'bg-blue-50/40 border-blue-200' 
                            : 'bg-slate-50/70 border-slate-300'
                        }`}
                      >
                        {/* Card Header */}
                        <div className="flex items-center justify-between">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center font-black text-[10px] ${
                              index === 0 ? 'bg-amber-500 text-slate-950' : index === 1 ? 'bg-blue-500 text-white' : 'bg-slate-800 text-white'
                            }`}>
                              {index + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-900">
                              Pilihan Diklat #{index + 1} {index === 0 ? '(Prioritas Utama)' : index === 1 ? '(Prioritas Kedua)' : `(Pilihan Tambahan ke-${index - 1})`}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-white text-slate-700 border border-slate-300 shadow-2xs">
                              {selectedProg.category}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {selectedProg.durationLabel} • {selectedProg.location.includes('Salemba') ? 'Kampus Salemba' : 'Kampus Pondok Labu'}
                            </span>
                          </div>

                          {(formData.selectedPrograms || []).length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveProgramChoice(index)}
                              className="text-xs text-red-600 hover:text-red-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                              title="Hapus pilihan diklat ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>

                        {/* Dropdown 1: Pilih Program Diklat */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                            <span>Pilih Program Diklat (Katalog 43 Diklat TA 2027) *</span>
                            <span className="font-mono text-[10px] text-amber-800 bg-amber-100/80 px-1.5 py-0.2 rounded font-bold">
                              {selectedProg.code}
                            </span>
                          </label>
                          <select
                            value={choice.programId}
                            onChange={(e) => handleProgramDropdownChange(index, Number(e.target.value))}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-2xs"
                          >
                            {TRAINING_PROGRAMS.map((prog) => (
                              <option key={prog.id} value={prog.id}>
                                [{prog.code}] {prog.name} — {prog.category} ({prog.durationLabel}, {prog.location.includes('Salemba') ? 'Salemba' : 'Pondok Labu'})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Dropdowns for Subjects (Strictly Max 2 Subjects per Diklat) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-200/80">
                          {/* Materi 1 */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                              <span>Materi 1 (Mata Pelatihan Utama) *</span>
                              <span className="text-[9px] text-emerald-800 font-semibold bg-emerald-100 px-1.5 py-0.2 rounded">
                                Sesuai Ranah {getWiGradeStandard(currentLecturer.grade).fullTitle}
                              </span>
                            </label>
                            <select
                              value={choice.subject1}
                              onChange={(e) => handleSubjectDropdownChange(index, 'subject1', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-2xs"
                            >
                              <option value="">-- Pilih Materi 1 dari Silabus Diklat --</option>
                              {[...availableSubjects]
                                .sort((a, b) => {
                                  const sa = evaluateSubjectSuitabilityForGrade(a, currentLecturer.grade, selectedProg);
                                  const sb = evaluateSubjectSuitabilityForGrade(b, currentLecturer.grade, selectedProg);
                                  const rv = (m: string) => (m === 'EXACT' ? 3 : m === 'COMPATIBLE' ? 2 : 1);
                                  return rv(sb.matchLevel) - rv(sa.matchLevel);
                                })
                                .map((sub, sIdx) => {
                                  const suit = evaluateSubjectSuitabilityForGrade(sub, currentLecturer.grade, selectedProg);
                                  const prefix =
                                    suit.matchLevel === 'EXACT'
                                      ? `★ [Tepat Ahli ${currentLecturer.grade}] `
                                      : suit.matchLevel === 'COMPATIBLE'
                                      ? `[Kompatibel: Ranah ${suit.recommendedGrade}] `
                                      : `[Ranah ${suit.recommendedGrade}] `;
                                  return (
                                    <option key={sIdx} value={sub}>
                                      {prefix}{sub}
                                    </option>
                                  );
                                })}
                            </select>
                          </div>

                          {/* Materi 2 (Max 2 subjects) */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                              <span>Materi 2 (Maksimal 2 Materi dalam 1 Diklat)</span>
                              <span className="text-[9px] text-blue-800 font-semibold bg-blue-100 px-1.5 py-0.2 rounded">
                                Batas Maksimal
                              </span>
                            </label>
                            <select
                              value={choice.subject2 || ''}
                              onChange={(e) => handleSubjectDropdownChange(index, 'subject2', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-2xs"
                            >
                              <option value="">-- Tidak Ada Materi Kedua (Hanya 1 Materi) --</option>
                              {[...availableSubjects]
                                .filter(sub => sub !== choice.subject1)
                                .sort((a, b) => {
                                  const sa = evaluateSubjectSuitabilityForGrade(a, currentLecturer.grade, selectedProg);
                                  const sb = evaluateSubjectSuitabilityForGrade(b, currentLecturer.grade, selectedProg);
                                  const rv = (m: string) => (m === 'EXACT' ? 3 : m === 'COMPATIBLE' ? 2 : 1);
                                  return rv(sb.matchLevel) - rv(sa.matchLevel);
                                })
                                .map((sub, sIdx) => {
                                  const suit = evaluateSubjectSuitabilityForGrade(sub, currentLecturer.grade, selectedProg);
                                  const prefix =
                                    suit.matchLevel === 'EXACT'
                                      ? `★ [Tepat Ahli ${currentLecturer.grade}] `
                                      : suit.matchLevel === 'COMPATIBLE'
                                      ? `[Kompatibel: Ranah ${suit.recommendedGrade}] `
                                      : `[Ranah ${suit.recommendedGrade}] `;
                                  return (
                                    <option key={sIdx} value={sub}>
                                      {prefix}{sub}
                                    </option>
                                  );
                                })}
                            </select>
                          </div>
                        </div>

                        {/* Subject JF WI Grade Alignment & Output Target Strip */}
                        {(choice.subject1 || choice.subject2) && (() => {
                          const targetSubj = choice.subject1 || choice.subject2 || '';
                          const suit = evaluateSubjectSuitabilityForGrade(targetSubj, currentLecturer.grade, selectedProg);
                          const wiStd = getWiGradeStandard(currentLecturer.grade);
                          return (
                            <div className={`p-2.5 rounded-lg border text-[11px] space-y-1 ${
                              !suit.isPasal10Allowed
                                ? 'bg-red-50/90 border-red-300 text-red-950'
                                : suit.matchLevel === 'EXACT'
                                ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                                : suit.matchLevel === 'COMPATIBLE'
                                ? 'bg-blue-50/80 border-blue-200 text-blue-950'
                                : 'bg-amber-50 border-amber-300 text-amber-950'
                            }`}>
                              <div className="flex flex-wrap items-center justify-between gap-1.5 font-bold">
                                <span>{suit.suitabilityBadge}</span>
                                <span className="text-[10px] px-2 py-0.5 rounded bg-white/80 border border-current/20">
                                  Kompleksitas: {suit.complexityLabel}
                                </span>
                              </div>
                              <p className="text-[10px] leading-snug opacity-90">
                                {suit.gradeGapNote}
                              </p>
                              <div className="text-[10px] grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-current/10">
                                <div>
                                  <strong>Fokus Peran ({wiStd.fullTitle}):</strong> {wiStd.fokusPeran}
                                </div>
                                <div>
                                  <strong>Target Luaran / Output Khas:</strong> {wiStd.luaranOutput}
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Subject limit notice badge + extra Google Form selected subjects */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-500">
                            <span>Silabus: {availableSubjects.length} mata pelatihan tersedia di {selectedProg.code}</span>
                            <span className={`font-semibold px-2 py-0.5 rounded ${
                              choice.subject2 
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                                : choice.subject1 
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {choice.allSelectedSubjects && choice.allSelectedSubjects.length > 2
                                ? `✓ ${choice.allSelectedSubjects.length} Materi Dipilih di Google Form`
                                : choice.subject2 
                                ? '✓ 2 dari 2 Materi Terpilih (Maksimal Terpenuhi)' 
                                : choice.subject1 
                                ? '1 dari 2 Materi Terpilih' 
                                : 'Belum memilih mata pelatihan'}
                            </span>
                          </div>
                          {choice.allSelectedSubjects && choice.allSelectedSubjects.length > 2 && (
                            <div className="p-2 rounded-lg bg-white border border-slate-200 text-[10px] text-slate-700">
                              <strong className="text-slate-900 block mb-1">Daftar Lengkap Materi Pilihan dari Google Form ({choice.allSelectedSubjects.length} materi):</strong>
                              <div className="flex flex-wrap gap-1">
                                {choice.allSelectedSubjects.map((subjItem, idxItem) => (
                                  <span key={idxItem} className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800 font-medium">
                                    {subjItem}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Info Box: Bebas Bentrok & Kuota Berimbang */}
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed">
                    <strong>Ketentuan Pemilihan Materi & Diklat:</strong> Widyaiswara dapat memilih lebih dari 2 Diklat sebagai peminatan mengajar. 
                    Setiap Diklat dibatasi maksimal 2 materi pengampu guna mencegah monopoli materi dan menjamin azas keberimbangan instruktur Militer (TNI) & Sipil (PNS Kemhan).
                  </div>
                </div>
              </div>

              {/* Identitas & Jabatan Widyaiswara/APN */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-amber-600" />
                  <span>Identitas &amp; Jabatan Widyaiswara/APN (Sesuai Daftar Terbaru {LECTURERS_DATA.length} WI)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nama Widyaiswara/APN Terpilih
                    </label>
                    <div className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900">
                      {currentLecturer.name}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Jabatan Widyaiswara/APN *
                    </label>
                    <select
                      value={formData.jabatanForm || currentLecturer.positionTitle || `Widyaiswara Ahli ${currentLecturer.grade}`}
                      onChange={(e) => setFormData({ ...formData, jabatanForm: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      <option value="Widyaiswara Ahli Pertama">Widyaiswara Ahli Pertama</option>
                      <option value="Widyaiswara Ahli Muda">Widyaiswara Ahli Muda</option>
                      <option value="Widyaiswara Ahli Madya">Widyaiswara Ahli Madya</option>
                      <option value="Widyaiswara Ahli Utama">Widyaiswara Ahli Utama</option>
                      <option value="APN Ahli Madya">APN Ahli Madya</option>
                      <option value="APN Ahli Muda">APN Ahli Muda</option>
                      <option value="APN Ahli Pertama">APN Ahli Pertama</option>
                      <option value="APN Ahli Madya / Widyaiswara Ahli Madya">APN Ahli Madya / Widyaiswara Ahli Madya</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Cluster, Quota, Readiness & Special Assignment */}
              <div className="space-y-4 pt-2 border-t border-slate-200">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-amber-600" />
                  <span>B. Rumpun Diklat, Kuota Beban, Kesiapan Bahan Ajar &amp; Penugasan Khusus</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Preferred Cluster */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Rumpun Diklat Utama
                    </label>
                    <select
                      value={formData.preferredCategory}
                      onChange={(e) => setFormData({ ...formData, preferredCategory: e.target.value as any })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      <option value="Kepemimpinan">Kepemimpinan</option>
                      <option value="Manajemen">Manajemen</option>
                      <option value="Fungsional">Fungsional</option>
                      <option value="Teknis & Siber">Teknis & Siber</option>
                      <option value="Kesehatan">Kesehatan</option>
                      <option value="Workshop & TOT">Workshop & TOT</option>
                    </select>
                  </div>

                  {/* Target Teaching Quota */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Target Beban Mengajar (Diklat)
                    </label>
                    <select
                      value={formData.targetQuota}
                      onChange={(e) => setFormData({ ...formData, targetQuota: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      <option value={2}>2 Program Diklat (Standar Ideal WI)</option>
                      <option value={3}>3 Program Diklat (Standar Berimbang)</option>
                      <option value={4}>4 Program Diklat (Batas Maksimal)</option>
                    </select>
                  </div>

                  {/* Readiness Status */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Status Kesiapan Personel
                    </label>
                    <select
                      value={formData.readinessStatus}
                      onChange={(e) => setFormData({ ...formData, readinessStatus: e.target.value as any })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      <option value="Siap Penuh">Siap Penuh (Mandiri)</option>
                      <option value="Siap Bersyarat">Siap Bersyarat (Team Teaching)</option>
                      <option value="Perlu Pendampingan">Perlu Pendampingan</option>
                    </select>
                  </div>
                </div>

                {/* Kesiapan Bahan Ajar / Modul */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Kesiapan Bahan Ajar / Modul pada Materi Terpilih:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {OFFICIAL_MODULE_READINESS_OPTIONS.map((opt) => {
                      const active = formData.moduleReadiness === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setFormData({ ...formData, moduleReadiness: opt })}
                          className={`p-2.5 rounded-xl border text-left text-[11px] font-semibold transition cursor-pointer flex items-start gap-2 ${
                            active
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold shadow-2xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                            active ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {active && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Kesediaan Penugasan Khusus / Pendampingan */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Kesediaan Penugasan Khusus / Pendampingan (Dapat pilih lebih dari satu):
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {OFFICIAL_SPECIAL_ASSIGNMENT_OPTIONS.map((roleOpt) => {
                      const checked = (formData.specialAssignmentRoles || []).includes(roleOpt);
                      return (
                        <label
                          key={roleOpt}
                          className={`p-2 rounded-lg border text-[11px] font-medium flex items-center gap-2 cursor-pointer transition ${
                            checked
                              ? 'bg-amber-50 border-amber-400 text-amber-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleArrayField('specialAssignmentRoles', roleOpt)}
                            className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <span>{roleOpt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Methods, Locations & Quarters */}
              <div className="space-y-4 pt-2 border-t border-slate-200">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-amber-600" />
                  <span>C. Preferensi Metode, Lokasi & Ketersediaan Waktu (TW)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Delivery Methods */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Metode Pembelajaran yang Diminati:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(['Klasikal', 'Blended Learning', 'Daring'] as const).map((method) => {
                        const isSelected = formData.preferredMethods?.includes(method);
                        return (
                          <button
                            key={method}
                            type="button"
                            onClick={() => handleMethodToggle(method)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                            <span>{method}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Preferred Location */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Lokasi Kampus Badiklat:
                    </label>
                    <select
                      value={formData.preferredLocation || 'Keduanya (Salemba & Pondok Labu)'}
                      onChange={(e) => setFormData({ ...formData, preferredLocation: e.target.value as any })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      <option value="Kampus Badiklat Salemba">Kampus Badiklat Salemba (Jakarta Pusat)</option>
                      <option value="Kampus Pondok Labu">Kampus Pondok Labu (Jakarta Selatan)</option>
                      <option value="Keduanya (Salemba & Pondok Labu)">Keduanya (Salemba & Pondok Labu - Fleksibel)</option>
                    </select>
                  </div>
                </div>

                {/* Available Quarters */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Ketersediaan Triwulan Pelaksanaan (TA 2027):
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { code: 'TW I', label: 'TW I (Jan - Mar 2027)' },
                      { code: 'TW II', label: 'TW II (Apr - Jun 2027)' },
                      { code: 'TW III', label: 'TW III (Jul - Sep 2027)' },
                      { code: 'TW IV', label: 'TW IV (Okt - Des 2027)' }
                    ].map((quarter) => {
                      const isSelected = formData.availableQuarters?.includes(quarter.code as any);
                      return (
                        <button
                          key={quarter.code}
                          type="button"
                          onClick={() => handleQuarterToggle(quarter.code as any)}
                          className={`p-2.5 rounded-xl text-xs font-semibold border text-center transition cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-400 font-bold'
                              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {isSelected ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <div className="w-3.5 h-3.5 rounded-full border border-slate-300"></div>
                            )}
                            <span>{quarter.code}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{quarter.label.split('(')[1]?.replace(')', '')}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Certifications, Work History and Notes (Complete Updated Form Fields) */}
              <div className="space-y-4 pt-2 border-t border-slate-200">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  <span>D. Sertifikasi Keahlian, Riwayat Penugasan &amp; Catatan Tambahan</span>
                </div>

                {/* 1. Sertifikasi Keahlian / Kompetensi */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    1. Sertifikasi Keahlian / Kompetensi yang Dimiliki (Dapat pilih lebih dari satu):
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {OFFICIAL_CERTIFICATION_OPTIONS.map((certOpt) => {
                      const checked = (formData.certificationCategories || []).includes(certOpt);
                      return (
                        <label
                          key={certOpt}
                          className={`p-2 rounded-lg border text-[11px] flex items-start gap-2 cursor-pointer transition ${
                            checked
                              ? 'bg-blue-50 border-blue-400 text-blue-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleArrayField('certificationCategories', certOpt)}
                            className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                          />
                          <span>{certOpt}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Rincian Nama Sertifikat, Nomor, Lembaga Penerbit &amp; Tahun:
                    </label>
                    <textarea
                      rows={2}
                      value={formData.certificationDetails || ''}
                      onChange={(e) => setFormData({ ...formData, certificationDetails: e.target.value })}
                      placeholder="Contoh: Sertifikat ToT Algol No. SRTF/... (Badiklat Kemhan, 2024); Sertifikat Penyamaan Persepsi Latsar CPNS (LAN RI, 2025)..."
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {/* 2. Bidang Riwayat Penugasan */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-700">
                    2. Bidang Riwayat Penugasan (Sesuai Rumpun Diklat TA 2027):
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {OFFICIAL_WORK_HISTORY_OPTIONS.map((workOpt) => {
                      const checked = (formData.workHistoryFields || []).includes(workOpt);
                      return (
                        <label
                          key={workOpt}
                          className={`p-2 rounded-lg border text-[11px] flex items-start gap-2 cursor-pointer transition ${
                            checked
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleArrayField('workHistoryFields', workOpt)}
                            className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                          />
                          <span>{workOpt}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Uraian Singkat Riwayat Jabatan / Satker Relevan:
                    </label>
                    <textarea
                      rows={2}
                      value={formData.workHistorySummary || ''}
                      onChange={(e) => setFormData({ ...formData, workHistorySummary: e.target.value })}
                      placeholder="Contoh: Kasubbag Perencanaan Setditjen (2018-2021); Widyaiswara Puspimjemenhan BPSDM Han Kemhan (2022-sekarang)..."
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan / Usulan Keseimbangan Materi (Opsional):
                  </label>
                  <textarea
                    rows={2}
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Catatan aspirasi, usulan pemerataan materi, atau jadwal dinas luar..."
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <div className="text-[11px] text-slate-500">
                  Data terakhir diperbarui: <span className="font-mono font-bold text-slate-700">{formData.formTimestamp || formData.updatedAt || '2026-12-10'}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const resetVal = DEFAULT_LECTURER_PREFERENCES[selectedLecturerId];
                      if (resetVal) setFormData({ ...resetVal });
                      showNotification('Data formulir dikembalikan ke nilai sinkronisasi standar.', 'info');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>

                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition shadow-md shadow-amber-500/20 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Isian Form</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => persistCurrentForm(true)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition shadow-md cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Simpan &amp; Hitung Ulang Jadwal</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUBTAB: KETENTUAN JENJANG JABATAN FUNGSIONAL WIDYAISWARA (JF WI) */}
      {activeSubTab === 'jf-matrix' && (
        <div className="space-y-6">
          {/* Official Header Banner */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    STANDAR KOMPETENSI &amp; PERAN JF WIDYAISWARA
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-300">
                    Satker: Puspimjemenhan BPSDM Han Kemhan RI
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900">
                  Matriks Ketentuan Jenjang Jabatan Fungsional Widyaiswara (JF WI)
                </h3>
                <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
                  Pedoman resmi mengacu <strong>Permen PANRB No. 42 Tahun 2021 (Pasal 8 &amp; Pasal 24)</strong> untuk pemetaan <strong>Ranah Substansi &amp; Kompleksitas Materi</strong>, <strong>Fokus Peran dalam Pembelajaran &amp; Diklat</strong>, serta <strong>Luaran / Output Khas Jenjang</strong> bagi Widyaiswara Ahli Pertama, Ahli Muda, Ahli Madya, dan Ahli Utama di lingkungan Puspimjemenhan BPSDM Han Kemhan RI.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenPrintModal('comprehensive-recap')}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-sm transition cursor-pointer shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Ketentuan &amp; Laporan JF WI</span>
              </button>
            </div>

            {/* Official 4-Row Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[11px]">
                    <th className="p-3.5 border-r border-slate-800 w-52">Jenjang JF WI</th>
                    <th className="p-3.5 border-r border-slate-800">Ranah Substansi &amp; Kompleksitas Materi</th>
                    <th className="p-3.5 border-r border-slate-800">Fokus Peran dalam Pembelajaran &amp; Diklat</th>
                    <th className="p-3.5">Luaran / Output Khas Jenjang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(['Pertama', 'Muda', 'Madya', 'Utama'] as const).map((key) => {
                    const std = JF_WI_GRADE_STANDARDS[key];
                    const countInRoster = LECTURERS_DATA.filter(l => getWiGradeStandard(l.grade).gradeKey === key).length;
                    return (
                      <tr key={key} className="hover:bg-amber-50/30 transition-colors align-top">
                        <td className="p-4 border-r border-slate-200 bg-slate-50/70">
                          <div className="font-black text-slate-900 text-sm">{std.fullTitle}</div>
                          <span className={`inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-bold border ${std.badgeColor}`}>
                            {std.shortBadge}
                          </span>
                          <div className="text-[11px] text-slate-500 font-semibold mt-2">
                            Personel Puspimjemenhan: <strong className="text-slate-900">{countInRoster} WI</strong>
                          </div>
                          {std.targetAkTahunan !== undefined && (
                            <div className="text-[10px] text-slate-600 font-mono tabular-nums mt-0.5">
                              Target AK: {std.targetAkTahunan.toLocaleString('id-ID')} AK/thn (Ps. 24)
                            </div>
                          )}
                        </td>
                        <td className="p-4 border-r border-slate-200 text-slate-800 leading-relaxed font-medium">
                          {std.ranahSubstansi}
                        </td>
                        <td className="p-4 border-r border-slate-200 text-slate-800 leading-relaxed">
                          {std.fokusPeran}
                        </td>
                        <td className="p-4 text-slate-900 leading-relaxed font-semibold bg-emerald-50/20">
                          {std.luaranOutput}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Breakdown of 60 Widyaiswara by JF WI Grade */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(['Madya', 'Muda', 'Pertama', 'Utama'] as const).map((key) => {
              const std = JF_WI_GRADE_STANDARDS[key];
              const matchingLecturers = LECTURERS_DATA.filter(l => getWiGradeStandard(l.grade).gradeKey === key);

              return (
                <div key={key} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${std.badgeColor}`}>
                          {std.shortBadge}
                        </span>
                        <h4 className="font-black text-slate-900 text-base mt-1">
                          {std.fullTitle} ({matchingLecturers.length} Personel)
                        </h4>
                      </div>
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300">
                        {matchingLecturers.length} WI
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                      <div>
                        <span className="font-bold text-slate-900">Ranah Substansi: </span>
                        <span className="text-slate-700">{std.ranahSubstansi}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-900">Fokus Peran: </span>
                        <span className="text-slate-700">{std.fokusPeran}</span>
                      </div>
                      <div>
                        <span className="font-bold text-emerald-900">Luaran Khas Jenjang: </span>
                        <span className="text-emerald-800 font-semibold">{std.luaranOutput}</span>
                      </div>
                    </div>

                    {/* Pembagian Materi Aktual untuk Jenjang Ini */}
                    {key !== 'Utama' && (() => {
                      const gradeStat = summary.jfGradeStats.find(gs => gs.gradeKey === key);
                      if (!gradeStat) return null;
                      return (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-amber-950 text-[11px]">
                              Pembagian Materi Aktual ({gradeStat.assignmentCount} Sesi Mengajar):
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                              {gradeStat.alignmentRatePercent}% Selaras Ranah {key}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {gradeStat.sampleSubjects.map((subj, sIdx) => (
                              <span key={sIdx} className="text-[10px] px-2 py-0.5 rounded bg-white border border-amber-200 text-slate-800 font-medium">
                                • {subj}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {matchingLecturers.length > 0 ? (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Daftar Personel {std.fullTitle} (Klik Nama untuk Buka Form/Profil):
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {matchingLecturers.map(lec => (
                            <button
                              key={lec.id}
                              type="button"
                              onClick={() => {
                                setSelectedLecturerId(lec.id);
                                setActiveSubTab('form');
                              }}
                              className="p-2 rounded-lg bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-left transition cursor-pointer flex items-center justify-between gap-1.5"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 text-[11px] truncate hover:underline">
                                  {lec.id}. {lec.name}
                                </div>
                                <div className="text-[10px] text-slate-500 truncate">
                                  {lec.rankTitle}
                                </div>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200 text-xs text-purple-900">
                        Ketentuan <strong>Widyaiswara Ahli Utama</strong> berlaku bagi pengampu kebijakan makro/strategis eksekutif, narasumber ahli utama, serta pengembangan jenjang karier puncak Widyaiswara Puspimjemenhan BPSDM Han Kemhan RI.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 2: REKAPITULASI PEMETAAN 60 WIDYAISWARA */}
      {activeSubTab === 'recap' && (
        <div className="space-y-5">
          {/* Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari nama WI, pangkat, NIP/NRP, atau mata pelatihan..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Filter Dropdowns */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Grade */}
                <select
                  value={filterGrade}
                  onChange={(e) => setFilterGrade(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <option value="all">Semua Jenjang</option>
                  <option value="Madya">Ahli Madya ({summary.lecturerStats.filter(s => s.grade === 'Madya').length})</option>
                  <option value="Muda">Ahli Muda ({summary.lecturerStats.filter(s => s.grade === 'Muda').length})</option>
                  <option value="Pertama">Ahli Pertama ({summary.lecturerStats.filter(s => s.grade === 'Pertama').length})</option>
                </select>

                {/* Category */}
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <option value="all">Semua Kategori</option>
                  <option value="Militer">Militer ({summary.totalTniLecturers} TNI)</option>
                  <option value="Sipil (PNS)">Sipil ({summary.totalSipilLecturers} PNS Kemhan)</option>
                </select>

                {/* Status */}
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <option value="all">Semua Status Beban</option>
                  <option value="BALANCED">Ideal / Berimbang (2-3 Diklat)</option>
                  <option value="OVERLOAD_FORM">⚠ Overload Pilihan Form ({overloadedFormCount} WI)</option>
                  <option value="UNDERLOAD">Kurang Beban (&lt; 2 Diklat)</option>
                  <option value="OVERLOAD">Kelebihan Beban Tugas (&gt; 3 Diklat)</option>
                </select>

                {/* Form Sync Filter */}
                <select
                  value={filterFormSync}
                  onChange={(e) => setFilterFormSync(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <option value="all">Semua Status Google Form ({LECTURERS_DATA.length})</option>
                  <option value="submitted">✓ Sudah Submit Form ({formSubmittedCount})</option>
                  <option value="pending">Belum Submit Form ({LECTURERS_DATA.length - formSubmittedCount})</option>
                </select>

                {overloadedFormCount > 0 && (
                  <button
                    type="button"
                    onClick={handleBatchSyncOverloadedPreferences}
                    className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                    title="Sinkronkan seluruh WI yang memilih terlalu banyak diklat/materi menjadi pilihan berimbang 2-3 diklat sesuai penugasan aktif, sertifikasi, dan jenjang JF WI"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sinkronkan {overloadedFormCount} WI Overload</span>
                  </button>
                )}

                {(searchTerm || filterGrade !== 'all' || filterCategory !== 'all' || filterStatus !== 'all' || filterFormSync !== 'all') && (
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setFilterGrade('all');
                      setFilterCategory('all');
                      setFilterStatus('all');
                      setFilterFormSync('all');
                    }}
                    className="px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded-lg font-medium transition cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
              <div>
                Menampilkan <strong>{filteredLecturerStats.length}</strong> dari <strong>{summary.totalLecturers}</strong> Widyaiswara Puspimjemenhan
              </div>
              <div className="flex items-center gap-3 font-medium">
                <span className="flex items-center gap-1 text-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> {summary.balancedCount} Ideal / Berimbang
                </span>
                <span className="flex items-center gap-1 text-amber-700">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span> {overloadedFormCount} Overload Pilihan Form
                </span>
                <span className="flex items-center gap-1 text-blue-700">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span> {summary.conflictCount} Bentrok Jadwal
                </span>
              </div>
            </div>
          </div>

          {/* Master 60 WI Table */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-3 text-center w-12">No</th>
                    <th className="py-3.5 px-4 min-w-[200px]">Nama & Pangkat Widyaiswara</th>
                    <th className="py-3.5 px-3 text-center w-28">Jenjang & Korp</th>
                    <th className="py-3.5 px-4 min-w-[220px]">Pilihan Materi Utama (P1 & P2)</th>
                    <th className="py-3.5 px-4 min-w-[240px]">Penugasan Diklat TA 2027</th>
                    <th className="py-3.5 px-3 text-center w-24">Beban</th>
                    <th className="py-3.5 px-3 text-center w-28">Status</th>
                    <th className="py-3.5 px-3 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredLecturerStats.map((stat) => {
                    const pref = preferencesMap[stat.lecturerId] || DEFAULT_LECTURER_PREFERENCES[stat.lecturerId];
                    const rec = recommendationByLecturerId[stat.lecturerId];
                    const hasFormOverload = Boolean(rec && (rec.isOverloadPrograms || rec.isOverloadSubjects));
                    return (
                      <tr 
                        key={stat.lecturerId}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          selectedLecturerId === stat.lecturerId ? 'bg-amber-50/50' : ''
                        }`}
                      >
                        {/* Number */}
                        <td className="py-3 px-3 text-center font-bold text-slate-500">
                          {stat.lecturerId}
                        </td>

                        {/* Name & Rank */}
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (onSelectLecturerProfile) {
                                  onSelectLecturerProfile(stat.lecturerId);
                                } else {
                                  setSelectedLecturerId(stat.lecturerId);
                                  setActiveSubTab('form');
                                }
                              }}
                              className="text-blue-700 hover:text-amber-700 hover:underline font-bold text-left cursor-pointer"
                              title="Klik Hyperlink untuk membuka profil data Widyaiswara ini"
                            >
                              {stat.lecturerName}
                            </button>
                            {selectedLecturerId === stat.lecturerId && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600 font-medium flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span>{stat.rankTitle}</span>
                            {pref?.isFormSubmitted && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                                ✓ Google Form ({pref.selectedPrograms?.length || 0} Diklat)
                              </span>
                            )}
                            {hasFormOverload && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-100 text-red-800 border border-red-300 font-bold">
                                ⚠ Overload ({rec?.chosenProgramCount} Diklat / {rec?.chosenSubjectCount} Materi)
                              </span>
                            )}
                          </div>
                          {rec && rec.certificationList.length > 0 && (
                            <div className="text-[10px] text-blue-700 font-medium mt-0.5 line-clamp-1">
                              Sertifikasi: {rec.certificationList.slice(0, 2).join(', ')}
                            </div>
                          )}
                        </td>

                        {/* Grade & Category */}
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            stat.grade === 'Utama'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : stat.grade === 'Madya' || stat.grade === 'Madya/Muda'
                              ? 'bg-blue-100 text-blue-900 border border-blue-300'
                              : 'bg-slate-100 text-slate-800 border border-slate-300'
                          }`}>
                            {stat.grade}
                          </span>
                          <span className="block text-[10px] text-slate-500 mt-0.5 font-medium">
                            {stat.category === 'Militer' ? 'TNI' : 'PNS'}
                          </span>
                        </td>

                        {/* Stated Preferences & Recommended Focus */}
                        <td className="py-3 px-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <span className="w-4 h-4 rounded bg-amber-500 text-slate-950 font-black text-[9px] flex items-center justify-center shrink-0">1</span>
                              <span className="font-bold text-slate-800 line-clamp-1" title={pref?.primarySubject}>
                                {pref?.primarySubject || '-'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
                              <span className="w-4 h-4 rounded bg-blue-500 text-white font-black text-[9px] flex items-center justify-center shrink-0">2</span>
                              <span className="font-medium line-clamp-1" title={pref?.secondarySubject}>
                                {pref?.secondarySubject || '-'}
                              </span>
                            </div>
                            {hasFormOverload && rec && (
                              <div className="text-[9px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                                Rekomendasi Wajib: {rec.recommendedSelections.map(r => r.programCode).join(', ')}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Active Program Assignments */}
                        <td className="py-3 px-4">
                          {stat.assignments.length === 0 ? (
                            <span className="text-[11px] text-slate-400 italic">Belum ada tugas</span>
                          ) : (
                            <div className="space-y-1">
                              {stat.assignments.map((asg, aidx) => (
                                <div key={aidx} className="flex items-start gap-1 text-[11px]">
                                  <span className="text-amber-500 font-bold">•</span>
                                  <div>
                                    <strong className="text-slate-900">{asg.subject}</strong>
                                    <span className="text-[10px] text-slate-500 block truncate max-w-[200px]">
                                      {asg.programName}
                                    </span>
                                    {asg.syncBasis && (
                                      <span className="text-[9px] text-indigo-700 font-semibold block">
                                        {asg.syncBasis}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>

                        {/* Assignment Count & JP */}
                        <td className="py-3 px-3 text-center tabular-nums">
                          <span className="font-mono font-extrabold text-sm text-slate-900 block">
                            {stat.assignmentCount} Diklat
                          </span>
                          <span className="text-[10px] font-bold text-amber-800 block">
                            {stat.totalJp} JP
                          </span>
                          <span className="text-[9px] text-slate-400 font-medium block">
                            Target {stat.targetJpMin}–{stat.targetJpMax}
                          </span>
                        </td>

                        {/* Status Badge */}
                        <td className="py-3 px-3 text-center space-y-1">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            stat.status === 'BALANCED'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : stat.status === 'UNDERLOAD'
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-red-100 text-red-800 border border-red-300'
                          }`}>
                            {stat.status === 'BALANCED' ? 'Ideal (Berimbang)' : stat.statusLabel}
                          </span>
                          <span className={`block text-[9px] font-semibold ${
                            stat.jpBalanceStatus === 'SEIMBANG'
                              ? 'text-emerald-700'
                              : stat.jpBalanceStatus === 'KURANG_JP'
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}>
                            {stat.jpBalanceLabel}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLecturerId(stat.lecturerId);
                                setActiveSubTab('form');
                              }}
                              className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] rounded transition cursor-pointer whitespace-nowrap"
                              title="Buka dan edit formulir pilihan WI ini"
                            >
                              Edit Form
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const lec = LECTURERS_DATA.find(l => l.id === stat.lecturerId);
                                if (lec) setEditingWorkloadLecturer(lec);
                              }}
                              className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] rounded transition cursor-pointer whitespace-nowrap"
                              title="Edit jumlah jam JP dan pembagian materi WI ini"
                            >
                              Edit JP
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const lec = LECTURERS_DATA.find(l => l.id === stat.lecturerId);
                                if (lec) onOpenPrintModal('wi-individual-form', lec);
                              }}
                              className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition cursor-pointer"
                              title="Cetak lembar identifikasi WI ini"
                            >
                              <Printer className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* SUBTAB: MATRIKS SINERGI TNI - SIPIL (43 PROGRAM DIKLAT) */}
      {activeSubTab === 'synergy-matrix' && (
        <div className="space-y-5">
          {/* Header Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    Azas Keberimbangan TNI - Sipil
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    100% Sinergis Terpenuhi
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Matriks Sinergi &amp; Keberimbangan Pengampu TNI - Sipil pada 43 Program Diklat
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
                  Penerapan ketat <strong>Azas Keberimbangan antara Militer (TNI) dan Sipil (PNS Kemhan)</strong> dalam setiap program pelatihan di Puspimjemenhan Badiklat Kemhan TA 2027. Setiap diklat dipandu oleh kolaborasi terpadu antara perwira TNI dan aparatur Sipil PNS guna menyatukan doktrin kepemimpinan pertahanan dan keahlian manajemen birokrasi negara tanpa adanya diklat yang timpang.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onOpenPrintModal('workload-report')}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-950" />
                  <span>Cetak Rekap Matriks TNI-Sipil</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200">
                <span className="text-[10px] text-amber-800 uppercase block font-semibold">Tingkat Keberimbangan</span>
                <span className="text-lg font-black text-amber-950">{summary.tniSipilBalancedProgramsCount} / {summary.totalProgramsCount} Diklat</span>
                <span className="text-[10px] text-emerald-700 block font-bold">100% Sinergi Kolaboratif</span>
              </div>
              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200">
                <span className="text-[10px] text-blue-800 uppercase block font-semibold">Pengampu Militer TNI</span>
                <span className="text-lg font-black text-blue-950">{summary.totalTniAssignments} Sesi Mengajar</span>
                <span className="text-[10px] text-blue-700 block">{summary.totalTniLecturers} Personel (Avg {summary.averageTniLoad} Diklat)</span>
              </div>
              <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200">
                <span className="text-[10px] text-purple-800 uppercase block font-semibold">Pengampu Sipil PNS</span>
                <span className="text-lg font-black text-purple-950">{summary.totalSipilAssignments} Sesi Mengajar</span>
                <span className="text-[10px] text-purple-700 block">{summary.totalSipilLecturers} Personel (Avg {summary.averageSipilLoad} Diklat)</span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
                <span className="text-[10px] text-emerald-800 uppercase block font-semibold">Pencegahan Tumpang Tindih</span>
                <span className="text-lg font-black text-emerald-950">0 Duplikasi</span>
                <span className="text-[10px] text-emerald-700 block">100% Bebas Benturan Waktu</span>
              </div>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari diklat atau nama pengampu TNI/PNS..."
                value={synergySearch}
                onChange={(e) => setSynergySearch(e.target.value)}
                className="w-full pl-8 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Rumpun:</span>
              <select
                value={synergyCategoryFilter}
                onChange={(e) => setSynergyCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 text-xs"
              >
                <option value="ALL">Semua Rumpun (43 Diklat)</option>
                <option value="Kepemimpinan">Kepemimpinan</option>
                <option value="Manajemen">Manajemen Pertahanan</option>
                <option value="Teknis & Siber">Teknis & Siber</option>
                <option value="Fungsional">Fungsional</option>
                <option value="Kesehatan">Kesehatan</option>
                <option value="Workshop & TOT">Workshop & TOT</option>
              </select>
            </div>
          </div>

          {/* 43 Program Synergy Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSynergyBalances.map((bal) => {
              const prog = TRAINING_PROGRAMS.find(p => p.id === bal.programId);
              if (!prog) return null;

              return (
                <div 
                  key={bal.programId}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-amber-400 hover:shadow-md transition-all p-5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Program Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="font-mono text-xs font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-200">
                            {prog.code}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-600 px-2 py-0.5 rounded bg-slate-100">
                            {prog.category}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {prog.method}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 leading-snug">
                          {prog.name}
                        </h4>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 block">
                          {bal.tniCount} TNI • {bal.sipilCount} PNS
                        </span>
                        <span className="text-[9px] text-emerald-700 font-semibold mt-0.5 block">
                          Sinergi Berimbang
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 border-t border-slate-100">
                      <span>Jadwal: <strong>{prog.displayDate}</strong></span>
                      <span>Kampus: <strong>{prog.location.split(',')[0]}</strong></span>
                      <span>Kapasitas: <strong>{prog.capacityLabel || `${prog.capacity} Peserta`}</strong></span>
                    </div>

                    {/* Dual Columns: TNI vs Sipil Pengampu */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {/* Kolom Militer (TNI) */}
                      <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 text-xs space-y-2">
                        <div className="flex items-center justify-between pb-1.5 border-b border-blue-200/80">
                          <span className="font-bold text-blue-950 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                            <span>Pengampu Militer (TNI)</span>
                          </span>
                          <span className="text-[10px] font-mono font-bold text-blue-800 bg-blue-100 px-1.5 py-0.2 rounded">
                            {bal.tniCount} WI
                          </span>
                        </div>

                        <div className="space-y-2">
                          {bal.tniInstructors.map((ti, tiIdx) => (
                            <div key={tiIdx} className="bg-white/80 p-2 rounded-lg border border-blue-200/60">
                              <span className="font-bold text-slate-900 block text-[11px]">{ti.name}</span>
                              <span className="text-[10px] text-slate-500 block">{ti.rankTitle}</span>
                              <span className="text-[10px] font-medium text-amber-800 block mt-0.5">
                                Materi: <em>{ti.subject}</em>
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Kolom Sipil (PNS Kemhan) */}
                      <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200 text-xs space-y-2">
                        <div className="flex items-center justify-between pb-1.5 border-b border-purple-200/80">
                          <span className="font-bold text-purple-950 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                            <span>Pengampu Sipil (PNS)</span>
                          </span>
                          <span className="text-[10px] font-mono font-bold text-purple-800 bg-purple-100 px-1.5 py-0.2 rounded">
                            {bal.sipilCount} WI
                          </span>
                        </div>

                        <div className="space-y-2">
                          {bal.sipilInstructors.map((si, siIdx) => (
                            <div key={siIdx} className="bg-white/80 p-2 rounded-lg border border-purple-200/60">
                              <span className="font-bold text-slate-900 block text-[11px]">{si.name}</span>
                              <span className="text-[10px] text-slate-500 block">{si.rankTitle}</span>
                              <span className="text-[10px] font-medium text-amber-800 block mt-0.5">
                                Materi: <em>{si.subject}</em>
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    {/* Rekomendasi Kakursus (Muda/Madya/Utama) & Wakakursus (Pertama/Muda/Madya/Utama) */}
                    {(() => {
                      const lead = leadershipMap.get(prog.id);
                      if (!lead) return null;
                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                          <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs">
                            <span className="text-[10px] font-bold text-amber-800 block">
                              Rekomendasi Kakursus (WI Ahli {lead.kakursus.grade}){lead.isKakursusManual ? ' · Manual' : ''}
                            </span>
                            <span className="font-bold text-slate-900 text-[11px] block">{lead.kakursus.name}</span>
                            <span className="text-[10px] text-slate-600">{lead.kakursus.rankTitle}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                            <span className="text-[10px] font-bold text-blue-800 block">
                              Rekomendasi Wakakursus (WI Ahli {lead.wakakursus.grade}){lead.isWakakursusManual ? ' · Manual' : ''}
                            </span>
                            <span className="font-bold text-slate-900 text-[11px] block">{lead.wakakursus.name}</span>
                            <span className="text-[10px] text-slate-600">{lead.wakakursus.rankTitle}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-mono">
                      Total {bal.totalInstructors} Pengampu Materi
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectProgram?.(prog)}
                      className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 transition cursor-pointer"
                    >
                      <span>Lihat Silabus Lengkap</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 3: KATALOG MATERI 43 DIKLAT (REFERENSI RESMI TA 2027) */}
      {activeSubTab === 'catalog' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Katalog Materi &amp; Mata Pelatihan TA 2027 (43 Program Diklat)
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Daftar lengkap seluruh kurikulum mata pelatihan (Dasar, Inti, dan Penunjang) dari 43 program diklat beserta notifikasi keterisian materi serta rekomendasi Kakursus (Muda/Madya/Utama) &amp; Wakakursus (Pertama/Muda/Madya/Utama).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TRAINING_PROGRAMS.map((prog) => {
                const lead = leadershipMap.get(prog.id);
                const cov = subjectCoverageMap.get(prog.id);
                return (
                  <div 
                    key={prog.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 hover:border-amber-400 hover:shadow-sm transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono font-bold text-amber-800">{prog.code}</span>
                        <span className="font-semibold tabular-nums">
                          {prog.durationLabel} · {getProgramTotalJp(prog)} JP · {prog.method}
                        </span>
                      </div>

                      <h4 className="font-bold text-sm text-slate-900 leading-snug">
                        {prog.name}
                      </h4>

                      {lead && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] bg-white p-2.5 rounded-lg border border-slate-200">
                          <div>
                            <span className="font-bold text-amber-800 block">
                              Kakursus (Ahli {lead.kakursus.grade}){lead.isKakursusManual ? ' · Manual' : ''}:
                            </span>
                            <span className="font-semibold text-slate-900">{lead.kakursus.name}</span>
                          </div>
                          <div>
                            <span className="font-bold text-blue-800 block">
                              Wakakursus (Ahli {lead.wakakursus.grade}){lead.isWakakursusManual ? ' · Manual' : ''}:
                            </span>
                            <span className="font-semibold text-slate-900">{lead.wakakursus.name}</span>
                          </div>
                        </div>
                      )}

                      {cov && (
                        <div className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-between gap-2 ${
                          cov.uncoveredCount > 0
                            ? 'bg-amber-50 border-amber-300 text-amber-950'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        }`}>
                          <span>
                            {cov.uncoveredCount > 0
                              ? `${cov.uncoveredCount} dari ${cov.totalSubjects} materi belum terisi/dipilih`
                              : `Semua ${cov.totalSubjects} materi terisi/dipilih WI`}
                          </span>
                          <span className="tabular-nums text-[10px]">
                            {cov.assignedCount} Terisi · {cov.chosenOnlyCount} Dipilih · {cov.uncoveredCount} Kosong
                          </span>
                        </div>
                      )}

                      {cov && (
                        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto text-[11px]">
                          {cov.items.map((item, i) => {
                            const subDetail = getSubjectHierarchyDetails(prog.id, item.subject);
                            return (
                              <div key={i} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                                <span className="text-slate-800 font-medium truncate" title={item.subject}>
                                  {i + 1}. [{item.group}] {item.subject}
                                </span>
                                <span className="flex items-center gap-2 shrink-0 whitespace-nowrap">
                                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                                    {subDetail.jp} JP
                                  </span>
                                  <span className={`font-bold text-[10px] ${
                                    item.status === 'ASSIGNED'
                                      ? 'text-emerald-700'
                                      : item.status === 'CHOSEN_NOT_ASSIGNED'
                                      ? 'text-blue-700'
                                      : 'text-amber-800'
                                  }`}>
                                    {item.status === 'ASSIGNED'
                                      ? '✓ Sudah Terisi'
                                      : item.status === 'CHOSEN_NOT_ASSIGNED'
                                      ? `• Dipilih WI (${item.chosenByLecturers.length})`
                                      : '⚠ Belum Terisi/Dipilih'}
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between text-[10px]">
                      <span className="text-slate-500">{prog.displayDate}</span>
                      <button
                        type="button"
                        onClick={() => onSelectProgram?.(prog)}
                        className="text-amber-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        Detail &amp; Hanjar <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {editingWorkloadLecturer && (
        <WorkloadEditorModal
          lecturer={editingWorkloadLecturer}
          assignments={assignments}
          preferencesMap={preferencesMap}
          onClose={() => setEditingWorkloadLecturer(null)}
          onUpdateAssignments={(nextAssignments, msg) => {
            if (onUpdateAssignments) {
              onUpdateAssignments(nextAssignments, msg);
            } else {
              saveAssignments(nextAssignments);
              onAssignmentsUpdated(nextAssignments);
            }
            if (msg) {
              showNotification(msg, 'success');
            }
          }}
        />
      )}
    </div>
  );
};
