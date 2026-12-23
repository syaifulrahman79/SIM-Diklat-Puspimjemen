import React, { useState, useEffect } from 'react';
import { 
  X, 
  FolderOpen, 
  Upload, 
  Link2, 
  FileText, 
  ExternalLink, 
  Trash2, 
  CheckCircle2, 
  Search, 
  Eye, 
  RefreshCw, 
  AlertCircle,
  BookOpen,
  UserCheck,
  LogOut,
  Maximize2
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  initAuth,
  googleSignIn,
  logoutGoogle,
  listGoogleDriveFiles,
  uploadFileToGoogleDrive,
  parseGoogleDriveUrlOrId,
  buildEmbedUrlFromDriveItem,
  DriveFileItem,
  getAccessToken,
  getCurrentGoogleUser
} from '../data/googleDriveAuth.ts';
import {
  HanjarDocument,
  getHanjarForSubject,
  addOrUpdateHanjarDocument,
  removeHanjarDocument
} from '../data/hanjarStore.ts';
import { TRAINING_PROGRAMS } from '../data/programsData.ts';

interface HanjarDriveModalProps {
  subjectName: string;
  programId?: number;
  defaultLecturerName?: string;
  initialActiveDoc?: HanjarDocument | null;
  onClose: () => void;
  onHanjarUpdated?: (docs: HanjarDocument[]) => void;
}

export const HanjarDriveModal: React.FC<HanjarDriveModalProps> = ({
  subjectName,
  programId,
  defaultLecturerName,
  initialActiveDoc,
  onClose,
  onHanjarUpdated,
}) => {
  const [subjectHanjarList, setSubjectHanjarList] = useState<HanjarDocument[]>(() =>
    getHanjarForSubject(subjectName, programId)
  );
  const [activeEmbedDoc, setActiveEmbedDoc] = useState<HanjarDocument | null>(
    initialActiveDoc || subjectHanjarList[0] || null
  );

  // Mode tabs: 'embed' (Lihat Embed Hanjar) | 'drive-browser' (Pilih dari Google Drive) | 'upload-drive' (Unggah ke Google Drive) | 'paste-link' (Tautkan URL Google Drive)
  const [activeMode, setActiveMode] = useState<'embed' | 'drive-browser' | 'upload-drive' | 'paste-link'>(
    subjectHanjarList.length > 0 ? 'embed' : 'drive-browser'
  );

  // Google Auth State
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [googleUser, setGoogleUser] = useState<User | null>(() => getCurrentGoogleUser());
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Google Drive File Browser State
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveSearchQuery, setDriveSearchQuery] = useState<string>('');
  const [isLoadingDrive, setIsLoadingDrive] = useState<boolean>(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Upload to Google Drive State
  const [selectedUploadFile, setSelectedUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState<string>('');
  const [uploadLecturer, setUploadLecturer] = useState<string>(defaultLecturerName || '');
  const [uploadNotes, setUploadNotes] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Paste Google Drive URL State
  const [pastedDriveUrl, setPastedDriveUrl] = useState<string>('');
  const [pastedTitle, setPastedTitle] = useState<string>(`Hanjar - ${subjectName}`);
  const [pastedLecturer, setPastedLecturer] = useState<string>(defaultLecturerName || '');
  const [pastedNotes, setPastedNotes] = useState<string>('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  // Confirmation Dialog State for Delete/Unlink (Mandatory explicit user confirmation)
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState<HanjarDocument | null>(null);
  const [fullScreenEmbed, setFullScreenEmbed] = useState<boolean>(false);

  const currentProgram = programId ? TRAINING_PROGRAMS.find(p => p.id === programId) : undefined;

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGoogleUser(user);
        setNeedsAuth(false);
      },
      () => {
        setNeedsAuth(true);
      }
    );
    // Also check if token is already cached in memory
    getAccessToken().then(token => {
      if (token) {
        setNeedsAuth(false);
        fetchDriveFiles('');
      }
    });
    return () => unsubscribe();
  }, []);

  const refreshSubjectHanjar = () => {
    const updatedForSubject = getHanjarForSubject(subjectName, programId);
    setSubjectHanjarList(updatedForSubject);
    if (!activeEmbedDoc && updatedForSubject.length > 0) {
      setActiveEmbedDoc(updatedForSubject[0]);
    }
  };

  const fetchDriveFiles = async (search?: string) => {
    setIsLoadingDrive(true);
    setDriveError(null);
    try {
      const files = await listGoogleDriveFiles(search);
      setDriveFiles(files);
      setNeedsAuth(false);
    } catch (err: any) {
      if (err?.message === 'NEEDS_AUTH') {
        setNeedsAuth(true);
      } else {
        setDriveError(err?.message || 'Gagal memuat berkas dari Google Drive.');
      }
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setNeedsAuth(false);
        await fetchDriveFiles(driveSearchQuery);
      }
    } catch (err: any) {
      setAuthError(err?.message || 'Gagal masuk ke akun Google Drive.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logoutGoogle();
    setGoogleUser(null);
    setNeedsAuth(true);
    setDriveFiles([]);
  };

  const handleSelectDriveFileAsHanjar = (item: DriveFileItem) => {
    const { embedUrl, webViewUrl, docType } = buildEmbedUrlFromDriveItem(item);
    const allDocs = addOrUpdateHanjarDocument({
      subjectName,
      programId,
      title: item.name,
      driveFileId: item.id,
      embedUrl,
      webViewUrl,
      mimeType: item.mimeType,
      docType,
      lecturerName: defaultLecturerName || item.owners?.[0]?.displayName || 'Tim Pengampu Puspimjemenhan',
      notes: 'Tersimpan & Terhubung dari Google Drive',
    });

    onHanjarUpdated?.(allDocs);
    const updatedSubjectDocs = getHanjarForSubject(subjectName, programId, allDocs);
    setSubjectHanjarList(updatedSubjectDocs);
    setActiveEmbedDoc(updatedSubjectDocs[0] || null);
    setActiveMode('embed');
  };

  const handleUploadNewHanjarToDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUploadFile) return;

    setIsUploading(true);
    setDriveError(null);
    try {
      const customName = uploadTitle.trim() || `HANJAR_${subjectName.replace(/\s+/g, '_')}_${selectedUploadFile.name}`;
      const uploadedItem = await uploadFileToGoogleDrive(selectedUploadFile, customName);
      const { embedUrl, webViewUrl, docType } = buildEmbedUrlFromDriveItem(uploadedItem);

      const allDocs = addOrUpdateHanjarDocument({
        subjectName,
        programId,
        title: uploadedItem.name,
        driveFileId: uploadedItem.id,
        embedUrl,
        webViewUrl,
        mimeType: uploadedItem.mimeType,
        docType,
        lecturerName: uploadLecturer.trim() || defaultLecturerName || googleUser?.displayName || 'Widyaiswara Puspimjemenhan',
        notes: uploadNotes.trim() || 'Diunggah langsung ke Google Drive melalui SIM-DIKLAT Puspimjemenhan',
      });

      onHanjarUpdated?.(allDocs);
      const updatedSubjectDocs = getHanjarForSubject(subjectName, programId, allDocs);
      setSubjectHanjarList(updatedSubjectDocs);
      setActiveEmbedDoc(updatedSubjectDocs[0] || null);
      setSelectedUploadFile(null);
      setUploadTitle('');
      setUploadNotes('');
      setActiveMode('embed');
    } catch (err: any) {
      if (err?.message === 'NEEDS_AUTH') {
        setNeedsAuth(true);
      } else {
        setDriveError(err?.message || 'Gagal mengunggah berkas Hanjar ke Google Drive.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleSavePastedDriveLink = (e: React.FormEvent) => {
    e.preventDefault();
    setPasteError(null);

    const parsed = parseGoogleDriveUrlOrId(pastedDriveUrl);
    if (!parsed) {
      setPasteError(
        'Format tautan tidak dikenali. Masukkan URL Google Drive (https://drive.google.com/file/d/...), Google Slides, Google Docs, Google Sheets, atau File ID Google Drive yang valid.'
      );
      return;
    }

    const allDocs = addOrUpdateHanjarDocument({
      subjectName,
      programId,
      title: pastedTitle.trim() || `Hanjar: ${subjectName}`,
      driveFileId: parsed.fileId,
      embedUrl: parsed.embedUrl,
      webViewUrl: parsed.webViewUrl,
      mimeType:
        parsed.docType === 'slides'
          ? 'application/vnd.google-apps.presentation'
          : parsed.docType === 'docs'
          ? 'application/vnd.google-apps.document'
          : parsed.docType === 'sheets'
          ? 'application/vnd.google-apps.spreadsheet'
          : 'application/pdf',
      docType: parsed.docType,
      lecturerName: pastedLecturer.trim() || defaultLecturerName || 'Widyaiswara Pengampu',
      notes: pastedNotes.trim() || 'Tautan Google Drive Tersemat (Embedded)',
    });

    onHanjarUpdated?.(allDocs);
    const updatedSubjectDocs = getHanjarForSubject(subjectName, programId, allDocs);
    setSubjectHanjarList(updatedSubjectDocs);
    setActiveEmbedDoc(updatedSubjectDocs[0] || null);
    setPastedDriveUrl('');
    setActiveMode('embed');
  };

  const handleConfirmDeleteHanjar = () => {
    if (!confirmDeleteDoc) return;
    const allDocs = removeHanjarDocument(confirmDeleteDoc.id);
    onHanjarUpdated?.(allDocs);
    const updatedSubjectDocs = getHanjarForSubject(subjectName, programId, allDocs);
    setSubjectHanjarList(updatedSubjectDocs);
    if (activeEmbedDoc?.id === confirmDeleteDoc.id) {
      setActiveEmbedDoc(updatedSubjectDocs[0] || null);
    }
    setConfirmDeleteDoc(null);
  };

  // Official "Sign in with Google" Material Button component
  const renderGoogleSignInButton = () => (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={isLoggingIn}
      className="gsi-material-button inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm border border-slate-300 shadow-sm transition cursor-pointer disabled:opacity-60"
    >
      <div className="gsi-material-button-state"></div>
      <div className="gsi-material-button-content-wrapper flex items-center gap-2.5">
        <div className="gsi-material-button-icon w-5 h-5 shrink-0">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block', width: '100%', height: '100%' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            ></path>
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            ></path>
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            ></path>
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            ></path>
            <path fill="none" d="M0 0h48v48H0z"></path>
          </svg>
        </div>
        <span className="gsi-material-button-contents">
          {isLoggingIn ? 'Menghubungkan Google Drive...' : 'Sign in with Google'}
        </span>
      </div>
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`relative w-full ${
          fullScreenEmbed ? 'max-w-7xl h-[94vh]' : 'max-w-5xl max-h-[92vh]'
        } bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[11px] flex items-center gap-1">
                <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span>GOOGLE DRIVE HANJAR REPOSITORY &amp; EMBED VIEWER</span>
              </span>
              {currentProgram && (
                <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[11px] font-bold">
                  {currentProgram.code}: {currentProgram.name}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-xl font-black text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Bahan Ajar (Hanjar) Materi: {subjectName}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Penyimpanan terintegrasi Google Drive Puspimjemenhan BPSDM Han Kemhan RI • Dapat dilihat langsung (Embedded Preview) di dalam aplikasi
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!needsAuth && googleUser && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-slate-200 font-medium truncate max-w-[160px]">
                  {googleUser.displayName || googleUser.email}
                </span>
                <button
                  onClick={handleGoogleLogout}
                  className="text-slate-400 hover:text-red-400 ml-1 cursor-pointer"
                  title="Putuskan koneksi Google Drive"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Toolbar Tabs */}
        <div className="bg-slate-100 px-5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveMode('embed')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeMode === 'embed'
                  ? 'bg-slate-900 text-amber-300 shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Embed Viewer Hanjar ({subjectHanjarList.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveMode('drive-browser');
                if (!needsAuth && driveFiles.length === 0) {
                  fetchDriveFiles(driveSearchQuery);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeMode === 'drive-browser'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-300'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Pilih Berkas dari Google Drive</span>
            </button>

            <button
              onClick={() => setActiveMode('upload-drive')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeMode === 'upload-drive'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-300'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Hanjar ke Google Drive</span>
            </button>

            <button
              onClick={() => setActiveMode('paste-link')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeMode === 'paste-link'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-300'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Tautkan Link / ID Google Drive</span>
            </button>
          </div>

          {activeMode === 'embed' && activeEmbedDoc && (
            <button
              onClick={() => setFullScreenEmbed(!fullScreenEmbed)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{fullScreenEmbed ? 'Perkecil Layar' : 'Perbesar Embed'}</span>
            </button>
          )}
        </div>

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50/60">
          {/* TAB 1: EMBED VIEWER & SAVED HANJAR LIST */}
          {activeMode === 'embed' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full">
              {/* Left Sidebar: Saved Hanjar List for this Subject */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Daftar Hanjar Tersimpan ({subjectHanjarList.length})
                  </h3>
                  <button
                    onClick={() => setActiveMode('drive-browser')}
                    className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    + Tambah dari Drive
                  </button>
                </div>

                {subjectHanjarList.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-white border border-dashed border-slate-300 text-center space-y-3">
                    <FolderOpen className="w-10 h-10 text-slate-400 mx-auto" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Belum Ada Bahan Ajar (Hanjar) Tersemat
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        Pilih berkas Hanjar langsung dari Google Drive Anda, unggah file baru ke Google Drive, atau sematkan tautan Google Drive / Slides / Docs / PDF untuk materi ini.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 pt-1">
                      <button
                        onClick={() => setActiveMode('drive-browser')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
                      >
                        Pilih dari Google Drive
                      </button>
                      <button
                        onClick={() => setActiveMode('paste-link')}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        Sematkan Link Drive
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {subjectHanjarList.map((doc) => {
                      const isSelected = activeEmbedDoc?.id === doc.id;
                      return (
                        <div
                          key={doc.id}
                          onClick={() => setActiveEmbedDoc(doc)}
                          className={`p-3.5 rounded-xl border transition cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 text-white border-amber-400 shadow-md'
                              : 'bg-white text-slate-800 border-slate-200 hover:border-amber-400'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2">
                              <FileText
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  isSelected ? 'text-amber-400' : 'text-emerald-600'
                                }`}
                              />
                              <div>
                                <div className="font-bold text-xs leading-snug">
                                  {doc.title}
                                </div>
                                <div
                                  className={`text-[10px] mt-1 ${
                                    isSelected ? 'text-slate-300' : 'text-slate-500'
                                  }`}
                                >
                                  Pengampu: <strong>{doc.lecturerName || 'Tim WI Puspimjemenhan'}</strong>
                                </div>
                                {doc.notes && (
                                  <div
                                    className={`text-[10px] mt-0.5 italic ${
                                      isSelected ? 'text-amber-300/90' : 'text-slate-500'
                                    }`}
                                  >
                                    {doc.notes}
                                  </div>
                                )}
                              </div>
                            </div>

                            <span
                              className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded font-bold shrink-0 ${
                                isSelected
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {doc.docType}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-700/20 text-[11px]">
                            <a
                              href={doc.webViewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className={`inline-flex items-center gap-1 font-semibold hover:underline ${
                                isSelected ? 'text-amber-300' : 'text-blue-600'
                              }`}
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Buka di Google Drive</span>
                            </a>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteDoc(doc);
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-red-500/20 ${
                                isSelected ? 'text-red-300' : 'text-red-600'
                              } cursor-pointer`}
                              title="Lepaskan tautan Hanjar ini"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Pane: Embedded Google Drive Document Iframe Preview */}
              <div className="lg:col-span-8 flex flex-col">
                {activeEmbedDoc ? (
                  <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col h-[520px] sm:h-[600px] shadow-xl">
                    <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                        <span className="font-bold text-amber-300 truncate">
                          {activeEmbedDoc.title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          (ID: {activeEmbedDoc.driveFileId.slice(0, 12)}...)
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <a
                          href={activeEmbedDoc.webViewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-[11px]"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Buka Tab Penuh Google Drive</span>
                        </a>
                      </div>
                    </div>

                    <div className="flex-1 bg-slate-800 relative">
                      <iframe
                        src={activeEmbedDoc.embedUrl}
                        title={activeEmbedDoc.title}
                        className="w-full h-full border-0"
                        allow="autoplay; fullscreen"
                      />
                    </div>

                    <div className="px-4 py-2 bg-slate-950 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
                      <span>
                        Tips: Pastikan izin berbagi file di Google Drive diatur minimal <strong>"Siapa saja yang memiliki link dapat melihat"</strong> atau Anda telah masuk ke akun Google pemilik berkas.
                      </span>
                      <span className="text-emerald-400 font-semibold">Google Drive Embed Viewer</span>
                    </div>
                  </div>
                ) : (
                  <div className="h-[460px] rounded-2xl bg-white border border-slate-200 flex flex-col items-center justify-center p-8 text-center">
                    <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
                    <h4 className="font-bold text-slate-800 text-sm">
                      Area Pratinjau Tersemat (Embedded Google Drive Hanjar)
                    </h4>
                    <p className="text-xs text-slate-500 max-w-md mt-1">
                      Pilih salah satu dokumen Bahan Ajar di panel kiri atau tambahkan berkas Hanjar dari Google Drive untuk menampilkannya secara langsung di dalam aplikasi.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: GOOGLE DRIVE BROWSER */}
          {activeMode === 'drive-browser' && (
            <div className="space-y-4">
              {needsAuth ? (
                <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center max-w-xl mx-auto space-y-4 shadow-xs">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-700">
                    <FolderOpen className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Hubungkan Akun Google Drive Anda
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Masuk dengan akun Google untuk menelusuri, mencari, dan memilih dokumen Bahan Ajar (PDF, Google Slides, Google Docs, Google Sheets) langsung dari Google Drive Anda agar tersemat pada materi <strong>{subjectName}</strong>.
                    </p>
                  </div>

                  {authError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 justify-center">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <div className="pt-2 flex justify-center">
                    {renderGoogleSignInButton()}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
                    <div className="flex-1 min-w-[240px] relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={driveSearchQuery}
                        onChange={(e) => setDriveSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') fetchDriveFiles(driveSearchQuery);
                        }}
                        placeholder="Cari nama file Bahan Ajar / Modul / Tayangan di Google Drive Anda..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fetchDriveFiles(driveSearchQuery)}
                        disabled={isLoadingDrive}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
                        <span>Cari di Google Drive</span>
                      </button>
                    </div>
                  </div>

                  {driveError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{driveError}</span>
                      </div>
                      <button
                        onClick={handleGoogleSignIn}
                        className="underline font-bold cursor-pointer"
                      >
                        Login Ulang
                      </button>
                    </div>
                  )}

                  {isLoadingDrive ? (
                    <div className="p-12 text-center text-xs text-slate-500">
                      Memuat daftar dokumen dari Google Drive Anda...
                    </div>
                  ) : driveFiles.length === 0 ? (
                    <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-700">
                        Tidak ditemukan berkas yang cocok di Google Drive.
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Coba kata kunci lain atau unggah berkas Bahan Ajar baru melalui tab "Unggah Hanjar ke Google Drive".
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {driveFiles.map((file) => (
                        <div
                          key={file.id}
                          className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 transition flex items-start justify-between gap-3 shadow-2xs"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {file.iconLink ? (
                              <img src={file.iconLink} alt="" className="w-5 h-5 mt-0.5 shrink-0" />
                            ) : (
                              <FileText className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-slate-900 truncate" title={file.name}>
                                {file.name}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                {file.mimeType.replace('application/vnd.google-apps.', 'Google ')}
                              </div>
                              {file.modifiedTime && (
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  Diperbarui: {new Date(file.modifiedTime).toLocaleDateString('id-ID')}
                                </div>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectDriveFileAsHanjar(file)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 cursor-pointer transition"
                          >
                            + Sematkan Hanjar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: UPLOAD FILE DIRECTLY TO GOOGLE DRIVE */}
          {activeMode === 'upload-drive' && (
            <div className="max-w-2xl mx-auto">
              {needsAuth ? (
                <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-4">
                  <Upload className="w-10 h-10 text-blue-600 mx-auto" />
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Login Google Drive untuk Mengunggah Berkas Hanjar Baru
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Berkas yang Anda unggah akan disimpan langsung di Google Drive Anda dan otomatis disematkan (embed) pada materi <strong>{subjectName}</strong>.
                    </p>
                  </div>
                  <div className="flex justify-center pt-2">
                    {renderGoogleSignInButton()}
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleUploadNewHanjarToDrive}
                  className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-xs"
                >
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>Unggah Berkas Bahan Ajar (Hanjar) ke Google Drive &amp; Embed</span>
                  </h3>

                  {driveError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                      {driveError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Pilih File Hanjar (PDF, PPTX, DOCX, XLSX):
                    </label>
                    <input
                      type="file"
                      required
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setSelectedUploadFile(f);
                        if (f && !uploadTitle) {
                          setUploadTitle(`Hanjar ${subjectName} - ${f.name}`);
                        }
                      }}
                      className="w-full text-xs file:mr-3 file:px-3 file:py-2 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold hover:file:bg-blue-100 border border-slate-300 rounded-xl p-1.5"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Judul Bahan Ajar (Hanjar) di Google Drive:
                    </label>
                    <input
                      type="text"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder={`Contoh: Modul Hanjar ${subjectName} TA 2027`}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Widyaiswara / Penyusun Hanjar:
                      </label>
                      <input
                        type="text"
                        value={uploadLecturer}
                        onChange={(e) => setUploadLecturer(e.target.value)}
                        placeholder="Nama Widyaiswara / Satker Pengampu"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Keterangan / Versi Hanjar:
                      </label>
                      <input
                        type="text"
                        value={uploadNotes}
                        onChange={(e) => setUploadNotes(e.target.value)}
                        placeholder="Contoh: Edisi Revisi Kurikulum TA 2027"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={isUploading || !selectedUploadFile}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" />
                      <span>
                        {isUploading ? 'Mengunggah ke Google Drive...' : 'Unggah ke Google Drive & Sematkan'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 4: PASTE GOOGLE DRIVE LINK OR FILE ID */}
          {activeMode === 'paste-link' && (
            <form
              onSubmit={handleSavePastedDriveLink}
              className="max-w-2xl mx-auto p-6 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-xs"
            >
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-amber-600" />
                  <span>Tautkan &amp; Embed URL Google Drive / Slides / Docs / PDF</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tempelkan tautan berbagi (Share Link) Google Drive untuk materi <strong>{subjectName}</strong>. Sistem otomatis mengonversinya menjadi tampilan Embed interaktif di dalam aplikasi.
                </p>
              </div>

              {pasteError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{pasteError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL Google Drive / Google Slides / Google Docs / File ID:
                </label>
                <input
                  type="text"
                  required
                  value={pastedDriveUrl}
                  onChange={(e) => setPastedDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view?usp=sharing"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Bahan Ajar (Hanjar):
                </label>
                <input
                  type="text"
                  required
                  value={pastedTitle}
                  onChange={(e) => setPastedTitle(e.target.value)}
                  placeholder={`Hanjar - ${subjectName}`}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Widyaiswara / Satker Pengampu:
                  </label>
                  <input
                    type="text"
                    value={pastedLecturer}
                    onChange={(e) => setPastedLecturer(e.target.value)}
                    placeholder="Nama Widyaiswara / Satker"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan / Jenis Dokumen:
                  </label>
                  <input
                    type="text"
                    value={pastedNotes}
                    onChange={(e) => setPastedNotes(e.target.value)}
                    placeholder="Contoh: Modul Utama / Slide Paparan"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan &amp; Tampilkan Embed Hanjar</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Explicit User Confirmation Modal before removing a Hanjar item */}
        {confirmDeleteDoc && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/75">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 border border-slate-200 shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-red-100 text-red-700 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900">
                    Konfirmasi Hapus Tautan Bahan Ajar (Hanjar)
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Apakah Anda yakin ingin menghapus tautan embed Bahan Ajar{' '}
                    <strong>"{confirmDeleteDoc.title}"</strong> dari materi{' '}
                    <strong>{subjectName}</strong>? (Berkas asli di Google Drive Anda tidak akan terhapus).
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteDoc(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteHanjar}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                >
                  Ya, Hapus Tautan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="text-slate-500 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>
              Terintegrasi Google Drive API • Puspimjemenhan BPSDM Han Kemhan RI
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
          >
            Tutup Jendela Hanjar
          </button>
        </div>
      </div>
    </div>
  );
};
