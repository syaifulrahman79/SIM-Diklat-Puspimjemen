import React, { useState, useMemo, useEffect } from 'react';
import {
  FolderOpen,
  BookOpen,
  Search,
  Eye,
  Upload,
  ExternalLink,
  CheckCircle2,
  FileText,
  Filter,
  LogOut,
  RefreshCw,
  Layers
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  getAllCurriculumSubjectsCatalog,
  getStoredHanjarDocuments,
  getHanjarForSubject,
  HanjarDocument,
  SubjectCatalogEntry
} from '../data/hanjarStore.ts';
import { TRAINING_PROGRAMS, TrainingProgram } from '../data/programsData.ts';
import {
  initAuth,
  googleSignIn,
  logoutGoogle,
  getCurrentGoogleUser,
  getAccessToken
} from '../data/googleDriveAuth.ts';

interface HanjarRepositoryViewProps {
  onOpenHanjarModal: (subjectName: string, programId?: number, lecturerName?: string) => void;
  onSelectProgram?: (program: TrainingProgram) => void;
  hanjarDocs: HanjarDocument[];
}

export const HanjarRepositoryView: React.FC<HanjarRepositoryViewProps> = ({
  onOpenHanjarModal,
  onSelectProgram,
  hanjarDocs,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProgramFilter, setSelectedProgramFilter] = useState<number | 'ALL'>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'WITH_HANJAR' | 'EMPTY'>('ALL');
  const [inlinePreviewDoc, setInlinePreviewDoc] = useState<HanjarDocument | null>(
    () => hanjarDocs[0] || null
  );

  // Google Auth status in Repository header
  const [googleUser, setGoogleUser] = useState<User | null>(() => getCurrentGoogleUser());
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  useEffect(() => {
    const unsub = initAuth(
      (u) => {
        setGoogleUser(u);
        setNeedsAuth(false);
      },
      () => {
        setNeedsAuth(true);
      }
    );
    getAccessToken().then(t => {
      if (t) setNeedsAuth(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!inlinePreviewDoc && hanjarDocs.length > 0) {
      setInlinePreviewDoc(hanjarDocs[0]);
    } else if (
      inlinePreviewDoc &&
      !hanjarDocs.some(d => d.id === inlinePreviewDoc.id)
    ) {
      setInlinePreviewDoc(hanjarDocs[0] || null);
    }
  }, [hanjarDocs, inlinePreviewDoc]);

  const allSubjectsCatalog = useMemo(() => getAllCurriculumSubjectsCatalog(), []);

  const filteredSubjects = useMemo(() => {
    return allSubjectsCatalog.filter((entry) => {
      if (selectedProgramFilter !== 'ALL') {
        const inProg = entry.programs.some(p => p.id === selectedProgramFilter);
        if (!inProg) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSubj = entry.subjectName.toLowerCase().includes(q);
        const matchProg = entry.programs.some(
          p => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
        );
        if (!matchSubj && !matchProg) return false;
      }

      const docs = getHanjarForSubject(
        entry.subjectName,
        selectedProgramFilter === 'ALL' ? undefined : selectedProgramFilter,
        hanjarDocs
      );

      if (filterStatus === 'WITH_HANJAR' && docs.length === 0) return false;
      if (filterStatus === 'EMPTY' && docs.length > 0) return false;

      return true;
    });
  }, [allSubjectsCatalog, selectedProgramFilter, searchQuery, filterStatus, hanjarDocs]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setNeedsAuth(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white rounded-2xl p-6 border border-slate-800 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span>PUSAT REPOSITORI BAHAN AJAR (HANJAR) GOOGLE DRIVE • EMBEDDED VIEWER</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Penyimpanan &amp; Embed Bahan Ajar (Hanjar) Google Drive per Mata Pelatihan
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Kelola, unggah, pilih langsung dari Google Drive, dan tampilkan (embed) modul Bahan Ajar (Hanjar), Slide Paparan, serta Naskah Akademik pada setiap mata pelatihan di 43 Program Diklat Puspimjemenhan BPSDM Han Kemhan RI TA 2027.
            </p>
          </div>

          {/* Google Drive Connection Status Card */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0">
            {needsAuth ? (
              <>
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-amber-300 block">Status Google Drive: Belum Terhubung</span>
                  <span className="text-[11px] text-slate-400">Masuk untuk memilih &amp; mengunggah Hanjar dari Google Drive</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={isLoggingIn}
                  className="gsi-material-button inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-md cursor-pointer transition"
                >
                  <div className="w-4 h-4 shrink-0">
                    <svg viewBox="0 0 48 48" className="w-full h-full">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                  </div>
                  <span>{isLoggingIn ? 'Menghubungkan...' : 'Sign in with Google'}</span>
                </button>
              </>
            ) : (
              <div className="space-y-2 text-right">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Google Drive Terhubung</span>
                </div>
                <div className="text-xs text-slate-300">
                  {googleUser?.displayName || googleUser?.email}
                </div>
                <button
                  onClick={async () => {
                    await logoutGoogle();
                    setGoogleUser(null);
                    setNeedsAuth(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-red-300 hover:text-red-200 underline cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Ganti Akun Google</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-800/80 text-xs">
          <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <span className="text-slate-400 block">Total Mata Pelatihan</span>
            <span className="text-lg font-black text-white">{allSubjectsCatalog.length} Materi</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/40">
            <span className="text-emerald-300 block">Total Dokumen Hanjar Tersemat</span>
            <span className="text-lg font-black text-emerald-400">{hanjarDocs.length} Berkas Drive</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <span className="text-slate-400 block">Cakupan Program Diklat</span>
            <span className="text-lg font-black text-amber-400">43 Diklat TA 2027</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <span className="text-slate-400 block">Format Didukung</span>
            <span className="text-sm font-bold text-white mt-0.5 block">PDF, Google Slides, Docs, Sheets</span>
          </div>
        </div>
      </div>

      {/* Live Inline Embedded Hanjar Viewer (if any Hanjar is selected/saved) */}
      {inlinePreviewDoc && (
        <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
          <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Eye className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
                  <span>PRATINJAU EMBED HANJAR AKTIF: {inlinePreviewDoc.title}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono uppercase">
                    {inlinePreviewDoc.docType}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Mata Pelatihan: <strong className="text-white">{inlinePreviewDoc.subjectName}</strong> • Pengampu: {inlinePreviewDoc.lecturerName || 'Tim WI Puspimjemenhan'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenHanjarModal(inlinePreviewDoc.subjectName, inlinePreviewDoc.programId)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Kelola Hanjar Materi Ini
              </button>
              <a
                href={inlinePreviewDoc.webViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka di Google Drive</span>
              </a>
            </div>
          </div>

          <div className="h-[480px] bg-slate-800">
            <iframe
              src={inlinePreviewDoc.embedUrl}
              title={inlinePreviewDoc.title}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
            />
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[240px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari mata pelatihan atau nama diklat (misal: Bela Negara, Cyber, Kepemimpinan, Minu)..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={selectedProgramFilter}
            onChange={(e) =>
              setSelectedProgramFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
            }
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-xs"
          >
            <option value="ALL">Semua 43 Program Diklat TA 2027</option>
            {TRAINING_PROGRAMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-slate-300 overflow-hidden bg-slate-100 p-0.5">
            <button
              onClick={() => setFilterStatus('ALL')}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer ${
                filterStatus === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Semua ({allSubjectsCatalog.length})
            </button>
            <button
              onClick={() => setFilterStatus('WITH_HANJAR')}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer ${
                filterStatus === 'WITH_HANJAR' ? 'bg-emerald-700 text-white' : 'text-slate-600'
              }`}
            >
              Sudah Ada Hanjar
            </button>
            <button
              onClick={() => setFilterStatus('EMPTY')}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer ${
                filterStatus === 'EMPTY' ? 'bg-amber-500 text-slate-950' : 'text-slate-600'
              }`}
            >
              Belum Ada Hanjar
            </button>
          </div>
        </div>
      </div>

      {/* Subject Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSubjects.map((entry) => {
          const subjectDocs = getHanjarForSubject(
            entry.subjectName,
            selectedProgramFilter === 'ALL' ? undefined : selectedProgramFilter,
            hanjarDocs
          );

          return (
            <div
              key={entry.normalizedKey}
              className={`rounded-2xl border p-4 flex flex-col justify-between transition bg-white ${
                subjectDocs.length > 0
                  ? 'border-emerald-400 shadow-sm'
                  : 'border-slate-200 hover:border-amber-400'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] uppercase">
                    Rumpun {entry.category}
                  </span>
                  {subjectDocs.length > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>{subjectDocs.length} Hanjar Google Drive</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium">
                      Belum Ada Hanjar
                    </span>
                  )}
                </div>

                <h3
                  onClick={() =>
                    onOpenHanjarModal(
                      entry.subjectName,
                      selectedProgramFilter === 'ALL' ? undefined : selectedProgramFilter
                    )
                  }
                  className="font-bold text-slate-900 text-sm hover:text-amber-700 hover:underline cursor-pointer leading-snug"
                >
                  {entry.subjectName}
                </h3>

                {/* Programs teaching this subject */}
                {entry.programs.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {entry.programs.slice(0, 3).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          const found = TRAINING_PROGRAMS.find(prog => prog.id === p.id);
                          if (found && onSelectProgram) onSelectProgram(found);
                        }}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 font-mono transition cursor-pointer"
                        title={p.name}
                      >
                        {p.code}
                      </button>
                    ))}
                    {entry.programs.length > 3 && (
                      <span className="text-[10px] px-1.5 py-0.5 text-slate-500">
                        +{entry.programs.length - 3} Diklat lainnya
                      </span>
                    )}
                  </div>
                )}

                {/* Saved Hanjar items preview list */}
                {subjectDocs.length > 0 && (
                  <div className="pt-2 space-y-1.5 border-t border-slate-100">
                    {subjectDocs.map((d) => (
                      <div
                        key={d.id}
                        className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setInlinePreviewDoc(d);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="font-bold text-emerald-950 hover:underline truncate text-left flex items-center gap-1.5 cursor-pointer"
                          title="Klik untuk melihat Embed Hanjar di layar atas"
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{d.title}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInlinePreviewDoc(d);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                        >
                          Embed
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenHanjarModal(
                      entry.subjectName,
                      selectedProgramFilter === 'ALL' ? undefined : selectedProgramFilter
                    )
                  }
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-bold text-xs transition cursor-pointer ${
                    subjectDocs.length > 0
                      ? 'bg-slate-900 hover:bg-slate-800 text-amber-300'
                      : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>
                    {subjectDocs.length > 0
                      ? 'Buka Embed & Kelola Hanjar Drive'
                      : '+ Simpan / Embed Hanjar Google Drive'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
