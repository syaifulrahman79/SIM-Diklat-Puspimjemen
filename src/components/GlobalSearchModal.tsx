import React, { useState, useEffect, useMemo, useRef } from 'react';
import { TRAINING_PROGRAMS, CATALOG_CURRICULUM_STATS, TrainingProgram } from '../data/programsData.ts';
import { 
  LECTURERS_DATA, 
  Lecturer, 
  SUBJECT_MATRICES,
  ExternalSpeaker,
  getStoredExternalSpeakers
} from '../data/lecturersData.ts';
import { ActiveTab } from './Header.tsx';
import { 
  Search, 
  X, 
  BookOpen, 
  Users, 
  Layers, 
  Calendar, 
  ArrowRight, 
  ChevronRight,
  Clock,
  Sparkles,
  Command,
  ExternalLink,
  ClipboardList,
  Globe,
  CheckCircle2,
  FileText,
  Bot
} from 'lucide-react';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProgram: (prog: TrainingProgram) => void;
  onNavigateToTab: (tab: ActiveTab, extra?: any) => void;
  onSelectLecturer?: (lecturerId: number, destination?: 'lecturers' | 'wi-form') => void;
  onOpenRundownForProgram?: (prog: TrainingProgram) => void;
  onOpenTimetableForLecturer?: (lecturerId: number) => void;
}

export type SearchCategoryFilter = 'ALL' | 'MENUS' | 'LECTURERS' | 'PROGRAMS' | 'SUBJECTS';

interface MenuShortcut {
  id: string;
  tab: ActiveTab;
  title: string;
  subtitle: string;
  keywords: string[];
  badge: string;
  extra?: any;
}

const MENU_SHORTCUTS: MenuShortcut[] = [
  {
    id: 'menu-wi-form',
    tab: 'wi-form',
    title: `Form Identifikasi ${LECTURERS_DATA.length} Widyaiswara (Pilihan Diklat & Materi)`,
    subtitle: `Input pilihan diklat (>2 diklat) & maks 2 materi per diklat oleh ${LECTURERS_DATA.length} WI Puspimjemenhan`,
    keywords: ['form', 'identifikasi', 'pilihan', 'materi', 'wi', 'widyaiswara', 'kuota'],
    badge: `Form ${LECTURERS_DATA.length} WI`
  },
  {
    id: 'menu-rundown',
    tab: 'rundown',
    title: 'Susun Rundown Acara Diklat Otomatis & Edit Durasi',
    subtitle: 'Generator jadwal harian otomatis sesuai lama waktu pelatihan + alokasi WI & Eksternal',
    keywords: ['rundown', 'acara', 'jadwal harian', 'jam pelajaran', 'jp', 'durasi', 'susun'],
    badge: 'Rundown Otomatis'
  },
  {
    id: 'menu-lecturers',
    tab: 'lecturers',
    title: `Direktori ${LECTURERS_DATA.length} Widyaiswara & Alokasi Pemateri Eksternal`,
    subtitle: 'Data lengkap WI Puspimjemenhan BPSDM Han Kemhan RI & Narasumber Luar Satker',
    keywords: ['direktori', 'widyaiswara', 'wi', 'pemateri', 'eksternal', 'narasumber', 'beban', 'salemba', 'pondok labu'],
    badge: 'Direktori WI & Eksternal'
  },
  {
    id: 'menu-catalog',
    tab: 'catalog',
    title: 'Katalog 43 Program Diklat & Kode Materi TA 2027',
    subtitle: `Silabus lengkap ${CATALOG_CURRICULUM_STATS.totalPrograms} diklat dengan ${CATALOG_CURRICULUM_STATS.totalSubjects} kode materi (${CATALOG_CURRICULUM_STATS.firstCode} s.d. ${CATALOG_CURRICULUM_STATS.lastCode})`,
    keywords: ['katalog', 'diklat', 'program', 'kursus', 'workshop', 'silabus', 'kode materi'],
    badge: 'Katalog 43 Diklat'
  },
  {
    id: 'menu-submateri-mapping',
    tab: 'submateri-mapping',
    title: 'Mapping Rekomendasi Pemateri Sub-Sub Materi (4-Level)',
    subtitle: 'Pemetaan pengampu Diklat › Materi › Sub Materi › Sub-Sub Materi & edit manual Kakursus/Wakakursus',
    keywords: ['mapping', 'pemateri', 'sub sub materi', 'sub-sub materi', 'pengampu', 'kakursus', 'wakakursus', 'rekomendasi', '4-level', 'hierarki'],
    badge: 'Mapping Sub-Sub Materi'
  },
  {
    id: 'menu-compliance',
    tab: 'compliance',
    title: 'Panduan & Audit Kepatuhan Permen PANRB No. 42 Tahun 2021',
    subtitle: 'Audit lintas jenjang Pasal 10–11, surat tugas tertulis, target AK tahunan Pasal 24–27, 111 butir Pasal 8–9 & PDF resmi',
    keywords: ['permen', 'panrb', '42', '2021', 'audit', 'kepatuhan', 'pasal 8', 'pasal 10', 'pasal 11', 'pasal 24', 'angka kredit', 'ak', 'lintas jenjang', 'surat tugas', 'butir'],
    badge: 'Audit Permen 42'
  },
  {
    id: 'menu-eligibility',
    tab: 'eligibility',
    title: 'Uji Kelayakan Peserta Diklat (Eligibility Engine)',
    subtitle: 'Simulasi pangkat TNI/PNS, pendidikan, dan usia untuk rekomendasi diklat',
    keywords: ['uji', 'kelayakan', 'eligibility', 'syarat', 'peserta', 'pangkat'],
    badge: 'Eligibility'
  },
  {
    id: 'menu-schedule',
    tab: 'schedule',
    title: 'Jadwal & Kalender Pelaksanaan Diklat TA 2027',
    subtitle: 'Kalender Triwulan I s.d. IV untuk 43 program pelatihan',
    keywords: ['jadwal', 'kalender', 'triwulan', 'tanggal', '2027'],
    badge: 'Kalender 2027',
    extra: { mode: 'calendar' }
  },
  {
    id: 'menu-wi-timetable',
    tab: 'schedule',
    title: 'Timetable Masing-Masing Widyaiswara (65 WI)',
    subtitle: 'Grafik timeline Jan–Des 2027 per WI lengkap dengan penjelasan jadwal, jeda & Permen PANRB 42/2021',
    keywords: ['timetable', 'timestable', 'jadwal wi', 'jadwal mengajar', 'gantt', 'kronologi'],
    badge: 'Timetable WI',
    extra: { mode: 'wi-timetable' }
  },
  {
    id: 'menu-registration',
    tab: 'registration',
    title: 'Simulasi Surat Usulan Peserta dari Satker',
    subtitle: 'Pembuatan draf surat pengusulan peserta kepada Plt. Kapuspimjemenhan',
    keywords: ['simulasi', 'usulan', 'surat', 'satker', 'pendaftaran'],
    badge: 'Usulan Satker'
  },
  {
    id: 'menu-ai',
    tab: 'ai-assistant',
    title: 'Asisten AI Kurikulum Puspimjemenhan',
    subtitle: 'Konsultasi cerdas katalog diklat dan pemetaan kompetensi',
    keywords: ['ai', 'asisten', 'tanya', 'konsultasi'],
    badge: 'Asisten AI'
  }
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectProgram,
  onNavigateToTab,
  onSelectLecturer,
  onOpenRundownForProgram,
  onOpenTimetableForLecturer
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<SearchCategoryFilter>('ALL');
  const inputRef = useRef<HTMLInputElement>(null);
  const externalSpeakers = useMemo(() => getStoredExternalSpeakers(), [isOpen]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setCategoryFilter('ALL');
    }
  }, [isOpen]);

  // Search Results
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        menus: [],
        programs: [],
        lecturers: [],
        externalSpeakers: [],
        subjects: [],
        totalCount: 0
      };
    }

    // 0. Search Menus
    const matchedMenus = MENU_SHORTCUTS.filter(m =>
      m.title.toLowerCase().includes(q) ||
      m.subtitle.toLowerCase().includes(q) ||
      m.keywords.some(k => k.includes(q) || q.includes(k))
    );

    // 1. Search Programs
    const matchedPrograms = TRAINING_PROGRAMS.filter(p => {
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.method.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.curriculum.basic.some(b => b.toLowerCase().includes(q)) ||
        p.curriculum.core.some(c => c.toLowerCase().includes(q)) ||
        p.curriculum.supporting.some(s => s.toLowerCase().includes(q))
      );
    });

    // 2. Search Internal Lecturers (60 Widyaiswara)
    const matchedLecturers = LECTURERS_DATA.filter(l => {
      return (
        l.name.toLowerCase().includes(q) ||
        `wi-${l.id}`.includes(q) ||
        `no. ${l.id}`.includes(q) ||
        String(l.id) === q ||
        l.rankTitle.toLowerCase().includes(q) ||
        l.department.toLowerCase().includes(q) ||
        (l.location && l.location.toLowerCase().includes(q)) ||
        l.category.toLowerCase().includes(q) ||
        l.grade.toLowerCase().includes(q) ||
        l.nipNrp.toLowerCase().includes(q) ||
        l.subjects.some(s => s.toLowerCase().includes(q))
      );
    });

    // 3. Search External Speakers
    const matchedExternal = externalSpeakers.filter(ext => {
      return (
        ext.name.toLowerCase().includes(q) ||
        ext.institution.toLowerCase().includes(q) ||
        ext.rankTitle.toLowerCase().includes(q) ||
        ext.specialization.toLowerCase().includes(q) ||
        ext.subjects.some(s => s.toLowerCase().includes(q))
      );
    });

    // 4. Search Coded Subjects from all 43 programs
    const matchedSubjects: { code: string; subject: string; program: TrainingProgram }[] = [];
    TRAINING_PROGRAMS.forEach(p => {
      const all = [...p.curriculum.basic, ...p.curriculum.core, ...p.curriculum.supporting];
      all.forEach(subj => {
        if (subj.toLowerCase().includes(q)) {
          const codeMatch = subj.match(/^(\d{2}_\d{2})/);
          matchedSubjects.push({
            code: codeMatch ? codeMatch[1] : p.code,
            subject: subj,
            program: p
          });
        }
      });
    });

    const totalCount =
      matchedMenus.length +
      matchedPrograms.length +
      matchedLecturers.length +
      matchedExternal.length +
      matchedSubjects.length;

    return {
      menus: matchedMenus,
      programs: matchedPrograms,
      lecturers: matchedLecturers,
      externalSpeakers: matchedExternal,
      subjects: matchedSubjects.slice(0, 25),
      totalCount
    };
  }, [query, externalSpeakers]);

  const handleTriggerLecturerHyperlink = (lecturerId: number, destination: 'lecturers' | 'wi-form' = 'lecturers') => {
    onClose();
    if (onSelectLecturer) {
      onSelectLecturer(lecturerId, destination);
    } else {
      onNavigateToTab(destination, { lecturerId });
    }
  };

  // Handle Enter key to jump directly to the top matched result
  const handleKeyDownInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onClose();
      return;
    }
    if (e.key === 'Enter' && query.trim()) {
      e.preventDefault();
      if (results.lecturers.length > 0) {
        handleTriggerLecturerHyperlink(results.lecturers[0].id, 'lecturers');
      } else if (results.externalSpeakers.length > 0) {
        handleTriggerLecturerHyperlink(results.externalSpeakers[0].id, 'lecturers');
      } else if (results.menus.length > 0) {
        onClose();
        onNavigateToTab(results.menus[0].tab);
      } else if (results.programs.length > 0) {
        onClose();
        onSelectProgram(results.programs[0]);
      } else if (results.subjects.length > 0) {
        onClose();
        onSelectProgram(results.subjects[0].program);
      }
    }
  };

  if (!isOpen) return null;

  const quickHyperlinks = [
    { label: 'Kolonel Arh R. Novi Setiana', q: 'Novi Setiana' },
    { label: 'Kolonel Pas Syamsul Hilal', q: 'Syamsul Hilal' },
    { label: 'Pembina Utama Muda IV/c Suhendra', q: 'Suhendra' },
    { label: 'BSSN (Pemateri Eksternal)', q: 'BSSN' },
    { label: 'Susun Rundown Otomatis', q: 'Rundown' },
    { label: 'Kode Materi 02_01', q: '02_01' },
    { label: 'Pelatihan Cyber Defence', q: 'Cyber Defence' },
    { label: 'PKA / PKP', q: 'PKA' }
  ];

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-16 bg-slate-950/80 backdrop-blur-xs"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[86vh] animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 bg-white border-b border-slate-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-600">
            <Search className="w-5 h-5 text-amber-600" />
          </div>

          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              placeholder="Ketik nama Widyaiswara, Pemateri Eksternal, Kode Materi (01_01), Diklat, atau Menu (Enter = Langsung Buka)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDownInput}
              className="w-full text-sm sm:text-base bg-transparent border-0 focus:outline-none text-slate-900 placeholder:text-slate-400 font-medium pr-8"
            />
            {query && (
              <button 
                onClick={() => setQuery('')}
                className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="Tutup (ESC)"
          >
            <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-slate-100 border border-slate-200 hidden sm:inline">
              ESC
            </span>
            <X className="w-5 h-5 sm:hidden" />
          </button>
        </div>

        {/* Category Filter Pills (if query active) */}
        {query && (
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs overflow-x-auto gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-slate-500 font-medium">Filter Hyperlink:</span>
              <button
                onClick={() => setCategoryFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  categoryFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Semua ({results.totalCount})
              </button>
              <button
                onClick={() => setCategoryFilter('LECTURERS')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                  categoryFilter === 'LECTURERS'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Widyaiswara &amp; Eksternal ({results.lecturers.length + results.externalSpeakers.length})</span>
              </button>
              <button
                onClick={() => setCategoryFilter('PROGRAMS')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                  categoryFilter === 'PROGRAMS'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Diklat ({results.programs.length})</span>
              </button>
              <button
                onClick={() => setCategoryFilter('SUBJECTS')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                  categoryFilter === 'SUBJECTS'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Kode Materi ({results.subjects.length})</span>
              </button>
              <button
                onClick={() => setCategoryFilter('MENUS')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                  categoryFilter === 'MENUS'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Command className="w-3.5 h-3.5" />
                <span>Menu ({results.menus.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Results Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          {/* Empty State: Quick Hyperlinks to Menus & Popular Items */}
          {!query && (
            <div className="space-y-5 py-1">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Pintasan Pencarian Cepat (Klik untuk Cari &amp; Hubungkan)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {quickHyperlinks.map((item, i) => (
                    <button
                      key={i}
                      onClick={() => setQuery(item.q)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-100 hover:text-amber-900 hover:border-amber-300 text-slate-700 border border-slate-200 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5 text-amber-500" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                  <ExternalLink className="w-4 h-4 text-blue-600" />
                  <span>Hyperlink Langsung Menu Aplikasi SIM-DIKLAT TA 2027</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MENU_SHORTCUTS.map((menu) => (
                    <div
                      key={menu.id}
                      onClick={() => {
                        onClose();
                        onNavigateToTab(menu.tab, menu.extra);
                      }}
                      className="p-3 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/30 transition cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-900 text-amber-300">
                            {menu.badge}
                          </span>
                          <h5 className="font-bold text-slate-900 text-xs group-hover:text-blue-700 group-hover:underline truncate">
                            {menu.title}
                          </h5>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{menu.subtitle}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Results: No Match */}
          {query && results.totalCount === 0 && (
            <div className="text-center py-10 space-y-2">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <Search className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">
                Tidak ditemukan hasil untuk "{query}"
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Coba ketik nama Widyaiswara (misal: Novi Setiana), instansi eksternal (BSSN, LAN), kode materi (01_01), atau nama menu (Rundown).
              </p>
            </div>
          )}

          {/* SECTION 0: MATCHED MENUS (DIRECT HYPERLINK) */}
          {query && (categoryFilter === 'ALL' || categoryFilter === 'MENUS') && results.menus.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Command className="w-3.5 h-3.5 text-emerald-600" />
                <span>Hyperlink Menu Aplikasi ({results.menus.length})</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.menus.map((menu) => (
                  <div
                    key={menu.id}
                    onClick={() => {
                      onClose();
                      onNavigateToTab(menu.tab, menu.extra);
                    }}
                    className="p-3 rounded-xl border-2 border-emerald-200 bg-emerald-50/40 hover:border-emerald-500 hover:bg-emerald-50 transition cursor-pointer flex items-center justify-between gap-2 group"
                  >
                    <div>
                      <div className="font-bold text-emerald-950 text-xs group-hover:underline flex items-center gap-1">
                        <span>{menu.title}</span>
                        <ExternalLink className="w-3 h-3 text-emerald-700" />
                      </div>
                      <p className="text-[10px] text-emerald-800 mt-0.5">{menu.subtitle}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-emerald-700 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 1: WIDYAISWARA INTERNAL & PEMATERI EKSTERNAL (DIRECT HYPERLINK TO WI DATA) */}
          {query &&
            (categoryFilter === 'ALL' || categoryFilter === 'LECTURERS') &&
            (results.lecturers.length > 0 || results.externalSpeakers.length > 0) && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      Hyperlink Data Widyaiswara &amp; Pemateri ({results.lecturers.length + results.externalSpeakers.length})
                    </span>
                  </span>
                  <span className="text-[10px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded font-semibold">
                    Klik Nama WI untuk Masuk ke Data WI Tersebut
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {results.lecturers.map((lec) => (
                    <div
                      key={lec.id}
                      onClick={() => handleTriggerLecturerHyperlink(lec.id, 'lecturers')}
                      className="p-3.5 rounded-xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/30 transition cursor-pointer flex flex-col justify-between group shadow-2xs"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-amber-300">
                            No. {lec.id} • {lec.location}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-900">
                              {lec.grade}
                            </span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                              {lec.category}
                            </span>
                          </div>
                        </div>

                        <h5 className="font-bold text-blue-700 group-hover:text-amber-800 group-hover:underline text-xs sm:text-sm flex items-center gap-1">
                          <span>{lec.name}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        </h5>
                        <p className="text-[11px] text-slate-600 font-medium truncate mt-0.5">
                          {lec.rankTitle} • {lec.nipNrp}
                        </p>
                        <p className="text-[10px] text-emerald-800 font-semibold truncate">
                          Satker: {lec.department}
                        </p>
                      </div>

                      {/* Direct Hyperlink Action Buttons */}
                      <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTriggerLecturerHyperlink(lec.id, 'lecturers');
                          }}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] flex items-center justify-center gap-1 transition cursor-pointer"
                        >
                          <Users className="w-3 h-3 text-amber-400" />
                          <span>Profil &amp; Tugas WI</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTriggerLecturerHyperlink(lec.id, 'wi-form');
                          }}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] flex items-center justify-center gap-1 transition cursor-pointer"
                        >
                          <ClipboardList className="w-3 h-3" />
                          <span>Form WI</span>
                        </button>
                        {onOpenTimetableForLecturer && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onClose();
                              onOpenTimetableForLecturer(lec.id);
                            }}
                            className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold text-[10px] flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>Timetable</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {results.externalSpeakers.map((ext) => (
                    <div
                      key={ext.id}
                      onClick={() => handleTriggerLecturerHyperlink(ext.id, 'lecturers')}
                      className="p-3.5 rounded-xl border border-purple-200 bg-purple-50/30 hover:border-purple-500 hover:bg-purple-50 transition cursor-pointer flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-900 text-purple-200">
                            EXT-{ext.id} • LUAR SATKER
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-200 text-purple-900">
                            Pemateri Eksternal
                          </span>
                        </div>
                        <h5 className="font-bold text-purple-800 group-hover:underline text-xs sm:text-sm flex items-center gap-1">
                          <span>{ext.name}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </h5>
                        <p className="text-[11px] text-slate-700 font-semibold mt-0.5">{ext.institution}</p>
                        <p className="text-[10px] text-slate-500 truncate">{ext.specialization}</p>
                      </div>
                      <div className="mt-2 pt-2 border-t border-purple-200/60 flex items-center justify-between text-[10px] font-bold text-purple-800">
                        <span>Buka Data Pemateri Eksternal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* SECTION 2: PROGRAMS (DIRECT HYPERLINK TO DETAIL OR RUNDOWN) */}
          {query && (categoryFilter === 'ALL' || categoryFilter === 'PROGRAMS') && results.programs.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                  <span>Hyperlink Program Diklat ({results.programs.length})</span>
                </span>
              </div>

              <div className="space-y-2">
                {results.programs.map((prog) => (
                  <div
                    key={prog.id}
                    onClick={() => {
                      onClose();
                      onSelectProgram(prog);
                    }}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/20 transition cursor-pointer flex flex-wrap items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-amber-300">
                          {prog.code}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800">
                          {prog.method}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {prog.durationLabel}
                        </span>
                      </div>
                      <h4 className="font-bold text-blue-700 group-hover:text-amber-800 group-hover:underline text-xs sm:text-sm transition flex items-center gap-1.5">
                        <span>{prog.name}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </h4>
                      <div className="flex items-center gap-3 text-[10px] text-slate-500 mt-1 font-mono">
                        <span>{prog.displayDate}</span>
                        <span>•</span>
                        <span>{prog.location}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {onOpenRundownForProgram && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                            onOpenRundownForProgram(prog);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                        >
                          <Clock className="w-3 h-3" />
                          <span>Rundown</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClose();
                          onSelectProgram(prog);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        <span>Detail &amp; Silabus</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 3: CODED SUBJECTS (XX_YY) */}
          {query && (categoryFilter === 'ALL' || categoryFilter === 'SUBJECTS') && results.subjects.length > 0 && (
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                <span>Hyperlink Kode Materi Pelatihan ({results.subjects.length})</span>
              </span>

              <div className="space-y-2">
                {results.subjects.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      onClose();
                      onSelectProgram(item.program);
                    }}
                    className="p-3 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/20 transition cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-mono font-bold text-[10px]">
                          {item.code}
                        </span>
                        <span className="text-[11px] font-bold text-slate-600">
                          [{item.program.code}] {item.program.name}
                        </span>
                      </div>
                      <h5 className="font-bold text-blue-700 group-hover:underline text-xs mt-1">
                        {item.subject}
                      </h5>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <Command className="w-3.5 h-3.5 text-slate-400" />
            <span>Hyperlink Search SIM-DIKLAT Puspimjemenhan BPSDM Han Kemhan RI</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px]">
            <span>Klik item atau tekan ENTER untuk langsung menuju data</span>
          </div>
        </div>
      </div>
    </div>
  );
};
