import type { TrainingProgram } from './programsData.ts';
import { TRAINING_PROGRAMS, expandSubjectToCanonical, expandAnyLegacySubject } from './programsData.ts';
import {
  GOOGLE_FORM_RESPONSES,
  GOOGLE_FORM_SYNC_METADATA,
  parseGoogleFormCsvWithMatcher,
  type GoogleFormResponseRecord
} from './googleFormSyncData.ts';
import {
  PERMEN42_GRADES,
  getCrossGradeDirection,
  evaluateCrossGradeCompliance,
  type WiGradeKey
} from './permenPanrb42Data.ts';

export { GOOGLE_FORM_SYNC_METADATA };

export interface ProgramSubjectChoice {
  programId: number; // Selected TrainingProgram ID
  programCode?: string;
  programName?: string;
  subject1: string; // Materi 1 (Maksimal 2 materi prioritas)
  subject2?: string; // Materi 2
  allSelectedSubjects?: string[]; // Seluruh materi pilihan dari Google Form jika > 2 materi dalam 1 diklat
}

export interface LecturerPreference {
  lecturerId: number;
  // Pilihan program diklat mandiri
  selectedPrograms: ProgramSubjectChoice[];
  primarySubject: string; // Pilihan Prioritas 1 (Keahlian Utama)
  secondarySubject: string; // Pilihan Prioritas 2 (Keahlian Pendukung)
  tertiarySubject?: string; // Pilihan Prioritas 3 (Alternatif)
  preferredCategory: 'Kepemimpinan' | 'Manajemen' | 'Teknis & Siber' | 'Fungsional' | 'Kesehatan' | 'Workshop & TOT' | 'Semua Kategori';
  preferredPrograms?: string[]; // Program Diklat Spesifik yang Diminati dari Katalog 2027
  preferredMethods?: ('Klasikal' | 'Blended Learning' | 'Daring' | 'Daring (PJJ)')[];
  preferredLocation?: 'Salemba' | 'Pondok Labu' | 'Fleksibel' | 'Keduanya (Salemba & Pondok Labu)' | string;
  availableQuarters?: ('TW I' | 'TW II' | 'TW III' | 'TW IV')[];
  readinessStatus: 'Siap Penuh' | 'Siap Bersyarat' | 'Penugasan Khusus' | 'Pendampingan' | 'Perlu Pendampingan';
  targetQuota: number; // 2, 3, atau 4 diklat
  certifications?: string[] | string;
  notes?: string;
  updatedAt?: string;
  submissionSource?: 'Mandiri (Online Form)' | 'Mandiri WI' | 'Administrasi Puspimjemen' | 'Matriks Salemba';
  // Metadata Sinkronisasi Google Form
  isFormSubmitted?: boolean;
  formTimestamp?: string;
  jabatanForm?: string;
  certificationCategories?: string[];
  certificationDetails?: string;
  workHistoryFields?: string[];
  workHistorySummary?: string;
  moduleReadiness?: string;
  specialAssignmentRoles?: string[];
}

export interface Lecturer {
  id: number;
  name: string;
  rankTitle: string;
  category: 'Militer' | 'Sipil (PNS)';
  grade: 'Utama' | 'Madya/Muda' | 'Pertama' | 'Madya' | 'Muda';
  positionTitle?: string;
  location?: 'Wilayah Salemba' | 'Wilayah Pondok Labu';
  subjects: string[];
  department: string;
  nipNrp: string;
  phone: string;
  email: string;
  assignedProgramsCount?: number;
  preferences?: LecturerPreference;
}

// Helper untuk mengambil seluruh mata pelatihan dalam suatu program diklat (terurut kode XX_YY)
export function getProgramSubjects(program: TrainingProgram): string[] {
  const list: string[] = [];
  const add = (items?: string[]) => {
    if (items && Array.isArray(items)) {
      items.forEach(item => {
        const clean = item.trim();
        if (clean && !list.includes(clean)) {
          list.push(clean);
        }
      });
    }
  };
  add(program.curriculum.basic);
  add(program.curriculum.core);
  add(program.curriculum.supporting);
  add(program.curriculum.others);
  return list.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export interface WiGradeStandard {
  gradeKey: 'Pertama' | 'Muda' | 'Madya' | 'Utama';
  fullTitle: string;
  englishTitle?: string;
  shortBadge: string;
  pasal8Ref?: string;
  butirCount?: number;
  targetAkTahunan?: number;
  targetAkPemeliharaan?: number;
  maxAkTahunan?: number;
  ranahSubstansi: string;
  fokusPeran: string;
  luaranOutput: string;
  recommendedCurriculumLevel: string;
  badgeColor: string;
}

export const JF_WI_GRADE_STANDARDS: Record<'Pertama' | 'Muda' | 'Madya' | 'Utama', WiGradeStandard> = {
  Pertama: {
    gradeKey: 'Pertama',
    fullTitle: 'Widyaiswara Ahli Pertama',
    englishTitle: PERMEN42_GRADES.Pertama.englishTitle,
    shortBadge: 'Dasar · Latsar CPNS & JF',
    pasal8Ref: PERMEN42_GRADES.Pertama.pasal8Ref,
    butirCount: PERMEN42_GRADES.Pertama.butirCount,
    targetAkTahunan: PERMEN42_GRADES.Pertama.targetAkTahunan,
    targetAkPemeliharaan: PERMEN42_GRADES.Pertama.targetAkPemeliharaan,
    maxAkTahunan: PERMEN42_GRADES.Pertama.maxAkTahunan,
    ranahSubstansi: 'Tingkat Dasar — Pelatihan Dasar Calon PNS (Latsar CPNS), Pelatihan JF sesuai jenjang, serta Pelatihan teknis dan sosial kultural tingkat dasar (Pasal 8 ayat 1a Permen PANRB No. 42/2021).',
    fokusPeran: 'Pembelajaran klasikal & PJJ/e-learning ASN/non-ASN tingkat dasar, penyusunan modul/bahan ajar/bahan tayang/RBPMP, soal ujian, coaching individu, serta kerangka evaluasi (26 butir kegiatan).',
    luaranOutput: 'Kurikulum/telaah, modul, bahan ajar, RBPMP/RP, JP tatap muka klasikal & PJJ, laporan coaching & pemeriksaan ujian, serta konten digital tingkat dasar.',
    recommendedCurriculumLevel: 'Latsar CPNS, Bidang Studi Dasar/Pendukung, Teknis & Sosial Kultural Tingkat Dasar',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300'
  },
  Muda: {
    gradeKey: 'Muda',
    fullTitle: 'Widyaiswara Ahli Muda',
    englishTitle: PERMEN42_GRADES.Muda.englishTitle,
    shortBadge: 'Lanjutan · PKP (Pengawas) & JF',
    pasal8Ref: PERMEN42_GRADES.Muda.pasal8Ref,
    butirCount: PERMEN42_GRADES.Muda.butirCount,
    targetAkTahunan: PERMEN42_GRADES.Muda.targetAkTahunan,
    targetAkPemeliharaan: PERMEN42_GRADES.Muda.targetAkPemeliharaan,
    maxAkTahunan: PERMEN42_GRADES.Muda.maxAkTahunan,
    ranahSubstansi: 'Tingkat Lanjutan — Pelatihan manajerial bagi pejabat pengawas (PKP), Pelatihan JF sesuai jenjang, serta Pelatihan teknis dan sosial kultural tingkat lanjutan (Pasal 8 ayat 1b Permen PANRB No. 42/2021).',
    fokusPeran: 'Pembelajaran klasikal & PJJ/e-learning tingkat lanjutan/PKP, sinkronisasi & penyusunan modul/RBPMP, coaching & bimtek, analisis evaluasi pelatihan, serta rancangan corporate university lingkup instansi (26 butir).',
    luaranOutput: 'Kurikulum/telaah PKP, modul & bahan ajar tingkat lanjutan, JP tatap muka, laporan coaching/bimtek & evaluasi, serta rancangan corporate university instansi.',
    recommendedCurriculumLevel: 'PKP (Pejabat Pengawas), Bidang Studi Inti, Teknis & Sosial Kultural Tingkat Lanjutan',
    badgeColor: 'bg-blue-100 text-blue-900 border-blue-300'
  },
  Madya: {
    gradeKey: 'Madya',
    fullTitle: 'Widyaiswara Ahli Madya',
    englishTitle: PERMEN42_GRADES.Madya.englishTitle,
    shortBadge: 'Menengah · PKA (Administrator) & JF',
    pasal8Ref: PERMEN42_GRADES.Madya.pasal8Ref,
    butirCount: PERMEN42_GRADES.Madya.butirCount,
    targetAkTahunan: PERMEN42_GRADES.Madya.targetAkTahunan,
    targetAkPemeliharaan: PERMEN42_GRADES.Madya.targetAkPemeliharaan,
    maxAkTahunan: PERMEN42_GRADES.Madya.maxAkTahunan,
    ranahSubstansi: 'Tingkat Menengah — Pelatihan manajerial bagi pejabat administrator (PKA), Pelatihan JF sesuai jenjang, serta Pelatihan teknis dan sosial kultural tingkat menengah (Pasal 8 ayat 1c Permen PANRB No. 42/2021).',
    fokusPeran: 'Evaluasi hasil AKP, pembelajaran tingkat menengah/PKA, telaah kebijakan kurikulum, asistensi/konsultasi corporate university instansi, rancangan antar instansi, dan coaching kepakaran unit kerja (29 butir).',
    luaranOutput: 'Dokumen evaluasi AKP, telaah kebijakan kurikulum, modul/bahan ajar tingkat menengah, JP tatap muka, laporan asistensi corporate university, dan coaching kepakaran.',
    recommendedCurriculumLevel: 'PKA (Pejabat Administrator), Kepemimpinan & Strategis, Teknis & Sosial Kultural Tingkat Menengah',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300'
  },
  Utama: {
    gradeKey: 'Utama',
    fullTitle: 'Widyaiswara Ahli Utama',
    englishTitle: PERMEN42_GRADES.Utama.englishTitle,
    shortBadge: 'Tinggi · JPT (PKN) & JF',
    pasal8Ref: PERMEN42_GRADES.Utama.pasal8Ref,
    butirCount: PERMEN42_GRADES.Utama.butirCount,
    targetAkTahunan: PERMEN42_GRADES.Utama.targetAkTahunan,
    targetAkPemeliharaan: PERMEN42_GRADES.Utama.targetAkPemeliharaan,
    maxAkTahunan: PERMEN42_GRADES.Utama.maxAkTahunan,
    ranahSubstansi: 'Tingkat Tinggi — Pelatihan manajerial bagi pejabat pimpinan tinggi (PKN), Pelatihan JF sesuai jenjang, serta Pelatihan teknis dan sosial kultural tingkat tinggi (Pasal 8 ayat 1d Permen PANRB No. 42/2021).',
    fokusPeran: 'Perkonsultasian & desain model AKP, pembelajaran tingkat tinggi/PKN, desain model evaluasi nasional, pengembangan model penjaminan mutu ASN, serta asistensi corporate university & coaching antar instansi (30 butir).',
    luaranOutput: 'Desain model AKP & evaluasi nasional, rancangan model penjaminan mutu ASN, modul & JP tingkat tinggi, serta laporan asistensi/coaching kepakaran antar instansi.',
    recommendedCurriculumLevel: 'PKN (Pejabat Pimpinan Tinggi), Kebijakan Makro, Teknis & Sosial Kultural Tingkat Tinggi',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300'
  }
};

export function getWiGradeStandard(grade: string): WiGradeStandard {
  const g = (grade || '').toLowerCase();
  if (g.includes('utama')) return JF_WI_GRADE_STANDARDS.Utama;
  if (g.includes('madya')) return JF_WI_GRADE_STANDARDS.Madya;
  if (g.includes('muda')) return JF_WI_GRADE_STANDARDS.Muda;
  return JF_WI_GRADE_STANDARDS.Pertama;
}

// Cache regex word-boundary matchers to eliminate substring false positives (e.g. 'ai' in 'pegawai'/'pelatihan')
const WORD_BOUNDARY_CACHE = new Map<string, RegExp>();

export function hasWordBoundary(haystack: string, keyword: string): boolean {
  const kw = (keyword || '').trim().toLowerCase();
  if (!haystack || !kw) return false;
  let rx = WORD_BOUNDARY_CACHE.get(kw);
  if (!rx) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    rx = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
    WORD_BOUNDARY_CACHE.set(kw, rx);
  }
  return rx.test(haystack);
}

export function stripSubjectPrefix(subject: string): string {
  return (subject || '')
    .replace(/^\d{2}_\d{2}\s*[-–—]\s*/, '')
    .replace(/^\[[^\]]+\]\s*/, '')
    .trim();
}

export const MADYA_SUBJECT_REGEX =
  /(?<![a-z0-9])(kebijakan|strategi|strategis|strategic|doktrin|geopolitik|geostrategis|eksekutif|kepemimpinan|reformasi birokrasi|tata kelola|good governance|manajemen risiko|manajemen krisis|manajemen konflik|krisis|postur|rpjpn|rpjmn|renstra|integritas|ceramah|jam pimpinan|seminar|karya tulis|policy paper|diplomasi|perang informasi|ketahanan nasional|tannas|wawasan kebangsaan|wawasan nusantara|anti korupsi|tipikor|tppu|zona integritas|sishanneg|jakumhanneg|sppn|spp hanneg|iso 27001|smki|it enterprise|togaf|blue ocean|pengambilan keputusan|negosiasi|de-eskalasi|akuntabilitas|indo-pasifik|astagrata|ancaman hibrida|transformasi digital|transformasi|ekonomi pertahanan|pembinaan karier|pembinaan jabatan|ekstremisme|terorisme|hak asasi manusia|hukum humaniter|kewenangan|audit mutu|perancangan program|penjaminan mutu|pengkajian|makro|integratif|integrasi|manajemen perubahan|keselarasan strategis|intelijen|kerjasama di bidang pertahanan|kerja sama.*pertahanan|industri pertahanan|sumber daya nasional|pengintegrasian komponen|ancaman dan risiko|tata pemerintahan|pemerintahan nkri|daya saing)(?![a-z0-9])/i;

export const PERTAMA_SUBJECT_REGEX =
  /(?<![a-z0-9])(pengantar|dasar-dasar|dasar|konsep dasar|pengenalan|fundamental|blc|building learning|dinamika kelompok|outbound|out bound|pre test|post test|pre-post|pengarahan|tata tertib|kebugaran|jasmani|olahraga|pemeriksaan administrasi|upacara|jam cadangan|latihan praktik|lattik|praktik edit|aplikasi perkantoran|aplikasi komputer|excel|ms office|microsoft office|adobe|premiere|title|audio|export|transisi|efek video|video pembelajaran|microlearning|gamifikasi|infografis|pbb|baris berbaris|penghormatan|tata naskah|persuratan|alih media|naskah dinas|penandatanganan|pengendalian naskah|kodefikasi|registrasi|inventarisasi|labeling|pemberkasan|try out|pengerjaan try out|synchronous|lms|pembekalan|kunjungan kerja|kunker|visitasi|observasi|dokumentasi|tiket|tiketing|bantuan hidup dasar|bhd|review penyelenggaraan|evaluasi penyelenggaraan|pemetaan sikap|komitmen bersama|sosiometri|bimbingan dan pengasuhan|etika profesi|kode etik|disiplin pns|pelayanan publik|perlindungan hukum|kearifan lokal|kontrak belajar|pengagendaan|pelabelan|msds|spill kit|apar|hydrant|pengisian blok|pengumpulan data lapangan|penelusuran informasi|komunikasi verbal|active listening|artikulasi|pengarsipan|kearsipan aktif|perkantoran modern|teknis operasional|bahasa inggris|teknik presentasi|pemanfaatan ti|pemanfaatan teknologi informasi|rubrik|minu|administrasi umum|pengetahuan kewarganegaraan|sejarah dan organisasi|sejarah & organisasi|anatomi dan fisiologi|pengetahuan bela negara|bela negara dalam|etika keilmuan|etika dalam|jenis,\s*bentuk|pembuatan,\s*penandatanganan|membuat|mengedit|mengenal dan menggunakan|melihat masalah|membangun creative mindset|mindset dan orientasi|etika dan dinamika|keterampilan mendengarkan|komunikasi verbal|konsep,\s*fungsi|konsep kegawatdaruratan|pembinaan mental)(?![a-z0-9])/i;

export const MUDA_SUBJECT_REGEX =
  /(?<![a-z0-9])(analisis|analisa|perencanaan|penyusunan|pengelolaan|implementasi|evaluasi|audit|assessment|coaching|mentoring|simulasi|tatalaksana|akuntansi|perbendaharaan|pengadaan|pbj|pbjp|swakelola|forensik|penetration|exploitation|vulnerability|wireshark|kali linux|kriptografi|enkripsi|hardening|csirt|soc|siem|machine learning|big data|statistik|metadata|rekonsiliasi|studi kasus|rancangan|aksi perubahan|proyek perubahan|studi lapangan|skp|rka-k\/l|rka-kl|rkakl|dipa|sakip|lakip|lkjip|ikpa|span|sakti|saiba|sas|simak|siman|sabmn|bmn|perpajakan|pajak|spj|lpj|pnbp|pembiayaan|kredit ekspor|perjalanan dinas|jaldis|penghasilan|blu|perbankan|tp\/tgr|rbpmp|gbpp|sap\/rp|andragogi|kurikulum|metode pembelajaran|media pembelajaran|micro teaching|micro-teaching|praktik mengajar|wawancara|bei|lgd|integrasi data|feedback|pemagangan|pkl|uji kompetensi|ujian tulis|ujian komprehensif|ujian sertifikasi|hki|orsa|metodologi penelitian|instrumen penelitian|proposal|penelitian|ekspor-impor|kepabeanan|hibah|penghapusan|pemindahtanganan|wasdal|jra|penyusutan|arsip vital|arsip statis|arsip dinamis|preservasi|akuisisi|kearsipan|network planning|manajemen mutu|manajemen pengawasan|spip|agile|kanban|sprint|diagnosa organisasi|tim efektif|komunikasi efektif|asertif|penulisan laporan|human relations|penalaran|prototipe|design thinking|brainstorming|scamper|k3|k3rs|hva|hiradc|ergonomi|limbah b3|triage|stroke|trauma|syok|kejang|intrakranial|cairan dan elektrolit|pengkajian|standarisasi|standardisasi|validasi|verifikasi|e-monev|e-kinerja|cascading|indikator kinerja|perjanjian kinerja|resiliensi|gedsi|ekonomi hijau|pembahasan try out|pendalaman materi|kompilasi temuan|threat modeling|penerapan|pengawasan|aplikatif|analitis|menganalisis|pendampingan|tanggapan|deteksi|pemantauan|manajemen kinerja|siklus kinerja|penilaian kinerja|pengendalian|anggaran|keuangan|jaringan komputer|sistem informasi|infrastruktur ti|layanan ti|manajemen layanan|manajemen data|manajemen proyek|komunikasi organisasi|komunikasi terstruktur|mengubah ide|menghasilkan gagasan|pengembangan solusi|future-ready|berakhlak|digital innovation|digital mindset|data-driven|manajemen kelas|pengembangan bahan ajar|pelatihan agenda|pembelajaran agenda|penajaman|aktualisasi|pembinaan|rencana kebutuhan|renja|renkebut|program kerja|laporan keuangan|laporan realisasi|tindak lanjut|kesiapsiagaan|asuhan keperawatan|initial assessment|jalan nafas|pernafasan|pemeriksaan penunjang)(?![a-z0-9])/i;

const HARD_MADYA_OVERRIDE_REGEX =
  /(?<![a-z0-9])(ceramah|jam pimpinan|kebijakan|seminar|doktrin|eksekutif|renstra|rpjpn|rpjmn|sppn|spp hanneg|reformasi birokrasi|geopolitik|ketahanan nasional|manajemen risiko|manajemen krisis|manajemen konflik|perang informasi|iso 27001|smki|it enterprise|sishanneg|ekonomi pertahanan|transformasi digital)(?![a-z0-9])/i;

const INTRO_MODIFIER_REGEX =
  /(?<![a-z0-9])(pengantar|dasar-dasar|konsep dasar|pengenalan|pengetahuan dasar)(?![a-z0-9])/i;

const EXECUTIVE_LEADERSHIP_PROG_REGEX =
  /(?<![a-z0-9])(eksekutif|pka|administrator|perencanaan dan strategis|analis pertahanan negara|apn|tingkat ii|suskatjemen)(?![a-z0-9])/i;

export interface SubjectClassificationResult {
  recommendedGrade: 'Pertama' | 'Muda' | 'Madya';
  ranahLabel: string;
  ranahSubstansi: string;
  fokusPeran: string;
  luaranOutput: string;
  badgeColor: string;
}

function buildClassificationResult(grade: 'Pertama' | 'Muda' | 'Madya'): SubjectClassificationResult {
  const std = JF_WI_GRADE_STANDARDS[grade];
  const ranahLabel =
    grade === 'Madya'
      ? 'Menengah · PKA (Administrator) & Teknis Menengah'
      : grade === 'Muda'
      ? 'Lanjutan · PKP (Pengawas) & Teknis Lanjutan'
      : 'Dasar · Latsar CPNS & Teknis Dasar';
  return {
    recommendedGrade: grade,
    ranahLabel,
    ranahSubstansi: std.ranahSubstansi,
    fokusPeran: std.fokusPeran,
    luaranOutput: std.luaranOutput,
    badgeColor: std.badgeColor
  };
}

/**
 * Mengklasifikasikan setiap mata pelatihan ke dalam Ranah Substansi & Kompleksitas Materi
 * sesuai Jenjang JF WI: Ahli Pertama, Ahli Muda, atau Ahli Madya.
 */
export function classifySubjectForWiGrade(
  subject: string,
  program?: TrainingProgram
): SubjectClassificationResult {
  const raw = (subject || '').trim();
  const rawLower = raw.toLowerCase();
  const coreTitle = stripSubjectPrefix(raw);
  const coreLower = coreTitle.toLowerCase();

  const matchesList = (list?: string[]) =>
    Boolean(
      list?.some(item => {
        const il = item.trim().toLowerCase();
        return il === rawLower || stripSubjectPrefix(item).toLowerCase() === coreLower;
      })
    );

  const inBasic =
    /\[bidang studi dasar\]/i.test(raw) || Boolean(program && matchesList(program.curriculum.basic));
  const inSupporting =
    /\[bidang studi pendukung\]/i.test(raw) || Boolean(program && matchesList(program.curriculum.supporting));
  const inOthers =
    /\[(materi )?lain-lain\]/i.test(raw) || Boolean(program && matchesList(program.curriculum.others));

  if (inOthers && !/(?<![a-z0-9])(ceramah|jam pimpinan|kebijakan|seminar)(?![a-z0-9])/i.test(coreLower)) {
    return buildClassificationResult('Pertama');
  }

  const isMadya = MADYA_SUBJECT_REGEX.test(coreLower);
  const isPertama = PERTAMA_SUBJECT_REGEX.test(coreLower);
  const isMuda = MUDA_SUBJECT_REGEX.test(coreLower);
  const isHardMadya = HARD_MADYA_OVERRIDE_REGEX.test(coreLower);
  const isIntro = INTRO_MODIFIER_REGEX.test(coreLower);
  const isExecProg = Boolean(program && EXECUTIVE_LEADERSHIP_PROG_REGEX.test(program.name));
  const isPkpProg = Boolean(program && (program.id === 20 || program.id === 7));
  const isPkaProg = Boolean(program && (program.id === 15 || program.id === 12 || program.id === 34));

  if (
    isPkaProg &&
    !inOthers &&
    !inSupporting &&
    !inBasic &&
    /(?<![a-z0-9])(agenda|aksi perubahan|studi lapangan|kinerja organisasi|ceramah|seminar|evaluasi akademik|coaching|mentoring|strategi|krisis|intelijen|sumber daya nasional|komponen pertahanan|ancaman|industri pertahanan)(?![a-z0-9])/i.test(coreLower)
  ) {
    return buildClassificationResult('Madya');
  }

  // Introductory framing (e.g. "Pengantar Kepemimpinan", "Konsep Dasar Strategic Management", "Konsep Dasar Geopolitik")
  if (isIntro && isMadya) {
    return buildClassificationResult(inBasic || inSupporting ? 'Pertama' : 'Muda');
  }

  // Explicit "Pengetahuan Bela Negara" / "Bela Negara" basic module inside non-executive courses
  if (
    hasWordBoundary(coreLower, 'bela negara') &&
    !isHardMadya &&
    !hasWordBoundary(coreLower, 'kepemimpinan') &&
    !hasWordBoundary(coreLower, 'wawasan kebangsaan') &&
    !hasWordBoundary(coreLower, 'ketahanan nasional')
  ) {
    if (isExecProg) return buildClassificationResult('Madya');
    return buildClassificationResult(inBasic || inSupporting ? 'Pertama' : 'Muda');
  }

  // "Anti Korupsi" as standalone basic/supporting module fits Muda/Pertama unless paired with Tipikor/TPPU/Ceramah
  if (
    hasWordBoundary(coreLower, 'anti korupsi') &&
    !/(?<![a-z0-9])(tipikor|tppu|ceramah|kebijakan|kpk)(?![a-z0-9])/i.test(coreLower) &&
    (inSupporting || inBasic)
  ) {
    return buildClassificationResult('Pertama');
  }

  if (isMadya && !isPertama) {
    // Pelatihan manajerial pejabat pengawas (PKP) adalah ranah Ahli Muda (Pasal 8 ayat 1b) kecuali ceramah/kebijakan makro
    if (isPkpProg && !isHardMadya) {
      return buildClassificationResult('Muda');
    }
    // Research execution / report writing is Muda unless coupled with seminar/KTI/policy/kebijakan
    if (
      hasWordBoundary(coreLower, 'penelitian') &&
      !/(?<![a-z0-9])(seminar|karya tulis|kebijakan|strategi|manajemen penelitian|rancangan penelitian)(?![a-z0-9])/i.test(coreLower)
    ) {
      return buildClassificationResult('Muda');
    }
    return buildClassificationResult('Madya');
  }

  if (isMadya && isPertama) {
    if (isHardMadya) return buildClassificationResult('Madya');
    return buildClassificationResult(inBasic || inSupporting ? 'Pertama' : 'Muda');
  }

  if (isPertama && !isMuda) {
    return buildClassificationResult('Pertama');
  }

  if (isPertama && isMuda) {
    // Prefer Pertama when positioned in basic/supporting or overtly operational/introductory
    if (isIntro || inBasic || inSupporting) return buildClassificationResult('Pertama');
    if (/(?<![a-z0-9])(adobe|premiere|transisi|efek video|title|audio|export|bantuan hidup dasar|bhd|outbound|dinamika kelompok|blc|pre test|post test|tata naskah|persuratan|naskah dinas|try out|excel|ms office|microsoft office|upacara|kebugaran|pbb|pelabelan|kodefikasi|inventarisasi|alih media)(?![a-z0-9])/i.test(coreLower)) {
      return buildClassificationResult('Pertama');
    }
    return buildClassificationResult('Muda');
  }

  if (isMuda) {
    return buildClassificationResult('Muda');
  }

  if (inBasic || inSupporting) {
    return buildClassificationResult('Pertama');
  }

  if (isExecProg || (program && program.category === 'Kepemimpinan' && program.id !== 1 && !isPkpProg)) {
    return buildClassificationResult('Madya');
  }

  return buildClassificationResult('Muda');
}

export type GradeSuitabilityDirection =
  | 'EXACT'
  | 'STEP_DOWN_1'
  | 'STEP_DOWN_2'
  | 'STEP_UP_1'
  | 'STEP_UP_2';

export function getGradeSuitabilityDirection(
  wiGradeKey: WiGradeKey,
  targetGrade: WiGradeKey
): GradeSuitabilityDirection {
  return getCrossGradeDirection(wiGradeKey, targetGrade);
}

export function getGradeDirectionScore(direction: GradeSuitabilityDirection): number {
  switch (direction) {
    case 'EXACT':
      return 920;
    case 'STEP_DOWN_1':
      return 440;
    case 'STEP_UP_1':
      return -180;
    case 'STEP_DOWN_2':
      return -1450;
    case 'STEP_UP_2':
      return -1950;
  }
}

export function evaluateSubjectSuitabilityForGrade(
  subject: string,
  grade: string,
  program?: TrainingProgram
): {
  isOptimal: boolean;
  isExactMatch: boolean;
  matchLevel: 'EXACT' | 'COMPATIBLE' | 'MISMATCH';
  direction: GradeSuitabilityDirection;
  recommendedGrade: 'Pertama' | 'Muda' | 'Madya';
  targetRanahLabel: string;
  targetRanahSubstansi: string;
  complexityLabel: string;
  fokusPeranTarget: string;
  outputTarget: string;
  gradeGapNote: string;
  suitabilityBadge: string;
  akMultiplier: number;
  isPasal10Allowed: boolean;
  requiresWrittenOrder: boolean;
  pasalRef: string;
} {
  const std = getWiGradeStandard(grade);
  const classified = classifySubjectForWiGrade(subject, program);
  const compliance = evaluateCrossGradeCompliance(std.gradeKey, classified.recommendedGrade);
  const direction = compliance.direction;

  const isExact = direction === 'EXACT';
  const isCompatible = direction === 'EXACT' || direction === 'STEP_DOWN_1';

  const matchLevel: 'EXACT' | 'COMPATIBLE' | 'MISMATCH' = isExact
    ? 'EXACT'
    : isCompatible
    ? 'COMPATIBLE'
    : 'MISMATCH';

  let gradeGapNote = '';
  let suitabilityBadge = '';
  if (direction === 'EXACT') {
    gradeGapNote = `Setara jenjang (${std.pasal8Ref ?? 'Pasal 8 ayat 1'}): ${std.fullTitle} mengampu materi ${classified.ranahLabel.toLowerCase()} — dinilai 100% AK.`;
    suitabilityBadge = `Setara Jenjang · 100% AK (${std.fullTitle})`;
  } else if (direction === 'STEP_DOWN_1') {
    gradeGapNote = `Turun 1 tingkat (Pasal 10 & 11 ayat 1b): ${std.fullTitle} mengampu materi Ahli ${classified.recommendedGrade}. Dinilai 100% AK butir target dengan penugasan tertulis pimpinan unit kerja.`;
    suitabilityBadge = `Turun 1 Tingkat · 100% AK (${std.gradeKey} → ${classified.recommendedGrade})`;
  } else if (direction === 'STEP_UP_1') {
    gradeGapNote = `Naik 1 tingkat (Pasal 10 & 11 ayat 1a): ${std.fullTitle} mengampu materi Ahli ${classified.recommendedGrade}. Diperbolehkan jika tidak ada WI setara; wajib penugasan tertulis pimpinan unit kerja, dinilai 80% AK butir target.`;
    suitabilityBadge = `Naik 1 Tingkat · 80% AK (${std.gradeKey} → ${classified.recommendedGrade})`;
  } else if (direction === 'STEP_DOWN_2') {
    gradeGapNote = `Di luar batas ±1 tingkat Pasal 10 (2 tingkat di bawah jenjang ${std.gradeKey}): materi ranah Ahli ${classified.recommendedGrade} perlu dialihkan ke Ahli Pertama/Muda karena tidak mendapat AK lintas jenjang.`;
    suitabilityBadge = `Di Luar Batas Pasal 10 (${std.gradeKey} → ${classified.recommendedGrade})`;
  } else {
    gradeGapNote = `Di luar batas ±1 tingkat Pasal 10 (2 tingkat di atas jenjang ${std.gradeKey}): materi ranah Ahli ${classified.recommendedGrade} perlu dialihkan ke Ahli Madya/Muda karena tidak mendapat AK lintas jenjang.`;
    suitabilityBadge = `Di Luar Batas Pasal 10 (${std.gradeKey} → ${classified.recommendedGrade})`;
  }

  return {
    isOptimal: isCompatible,
    isExactMatch: isExact,
    matchLevel,
    direction,
    recommendedGrade: classified.recommendedGrade,
    targetRanahLabel: classified.ranahLabel,
    targetRanahSubstansi: classified.ranahSubstansi,
    complexityLabel: `${classified.ranahLabel} (Target: Ahli ${classified.recommendedGrade})`,
    fokusPeranTarget: std.fokusPeran,
    outputTarget: std.luaranOutput,
    gradeGapNote,
    suitabilityBadge,
    akMultiplier: compliance.akMultiplier,
    isPasal10Allowed: compliance.isAllowed,
    requiresWrittenOrder: compliance.requiresWrittenOrder,
    pasalRef: compliance.pasalRef
  };
}

export interface LecturerProfileSignals {
  korpsLabels: string[];
  korpsClusters: string[];
  degreeLabels: string[];
  degreeClusters: string[];
  isDoctor: boolean;
}

const KORPS_RULES: { regex: RegExp; label: string; clusters: string[] }[] = [
  { regex: /(?<![a-z])cku(?![a-z])/i, label: 'Korps Keuangan (Cku)', clusters: ['keuangan-rengar-audit'] },
  { regex: /(?<![a-z])laut\s*\(s(\/w)?\)/i, label: 'Korps Suplai TNI AL (Laut S)', clusters: ['keuangan-rengar-audit', 'pbj-bmn-logistik'] },
  { regex: /(?<![a-z])(cke|chb)(?![a-z])/i, label: 'Korps Komlek/Hub (Cke)', clusters: ['siber-tik-data', 'komunikasi-inovasi'] },
  { regex: /(?<![a-z])lek(?![a-z])/i, label: 'Korps Elektronika (Lek)', clusters: ['siber-tik-data'] },
  { regex: /(?<![a-z])kal(?![a-z])/i, label: 'Korps Pembekalan (Kal)', clusters: ['pbj-bmn-logistik'] },
  { regex: /(?<![a-z])cpl(?![a-z])/i, label: 'Korps Peralatan (Cpl)', clusters: ['pbj-bmn-logistik'] },
  { regex: /(?<![a-z])cba(?![a-z])/i, label: 'Korps Bekang (Cba)', clusters: ['pbj-bmn-logistik'] },
  { regex: /(?<![a-z])laut\s*\(t\)/i, label: 'Korps Teknik TNI AL (Laut T)', clusters: ['pbj-bmn-logistik', 'siber-tik-data'] },
  { regex: /(?<![a-z])caj(?![a-z])/i, label: 'Korps Ajudan Jenderal (Caj)', clusters: ['algol-sdm-kearsipan'] },
  { regex: /(?<![a-z])chk(?![a-z])/i, label: 'Korps Hukum (Chk)', clusters: ['pengawasan-risiko-hukum'] },
  { regex: /(?<![a-z])(inf|kav|arh|pas|arm|czi)(?![a-z])/i, label: 'Korps Operasi/Tempur TNI', clusters: ['strategi-belneg-apn', 'kepemimpinan-coaching'] },
  { regex: /(?<![a-z])laut\s*\(kh(\/w)?\)/i, label: 'Korps Khusus TNI AL (Laut KH)', clusters: ['strategi-belneg-apn', 'siber-tik-data'] }
];

const DEGREE_RULES: { regex: RegExp; label: string; clusters: string[] }[] = [
  { regex: /(?<![a-z])(m\.ak|s\.ak|ak\.)/i, label: 'Gelar Akuntansi (S.Ak./M.Ak.)', clusters: ['keuangan-rengar-audit'] },
  { regex: /(?<![a-z])s\.e\./i, label: 'Gelar Ekonomi (S.E.)', clusters: ['keuangan-rengar-audit'] },
  { regex: /(?<![a-z])(s\.kom|m\.kom|m\.ti|s\.ti)/i, label: 'Gelar Ilmu Komputer (S.Kom.)', clusters: ['siber-tik-data'] },
  { regex: /(?<![a-z])(s\.h\.|m\.h\.)/i, label: 'Gelar Hukum (S.H./M.H.)', clusters: ['pengawasan-risiko-hukum'] },
  { regex: /(?<![a-z])(s\.i\.kom|m\.i\.kom)/i, label: 'Gelar Ilmu Komunikasi (M.I.Kom.)', clusters: ['komunikasi-inovasi'] },
  { regex: /(?<![a-z])(s\.psi|m\.psi)/i, label: 'Gelar Psikologi (S.Psi./M.Psi.)', clusters: ['algol-sdm-kearsipan', 'komunikasi-inovasi'] },
  { regex: /(?<![a-z])(s\.a\.p|m\.a\.p)/i, label: 'Gelar Administrasi Publik (S.A.P./M.A.P.)', clusters: ['algol-sdm-kearsipan', 'keuangan-rengar-audit'] },
  { regex: /(?<![a-z])(s\.i\.p\.|m\.i\.p\.)/i, label: 'Gelar Ilmu Pemerintahan (S.I.P./M.I.P.)', clusters: ['strategi-belneg-apn', 'kepemimpinan-coaching'] },
  { regex: /(?<![a-z])s\.tr\.sn/i, label: 'Gelar Seni/Media (S.Tr.Sn.)', clusters: ['widyaiswara-litbang-media', 'komunikasi-inovasi'] },
  { regex: /(?<![a-z])(s\.pd|m\.pd|m\.ed)/i, label: 'Gelar Pendidikan (S.Pd./M.Pd.)', clusters: ['widyaiswara-litbang-media'] },
  { regex: /(?<![a-z])(m\.han|m\.tr\.hanla)/i, label: 'Gelar Pertahanan (M.Han./M.Tr.Hanla.)', clusters: ['strategi-belneg-apn', 'kepemimpinan-coaching'] },
  { regex: /(?<![a-z])m\.m\./i, label: 'Gelar Manajemen (M.M.)', clusters: ['kepemimpinan-coaching'] },
  { regex: /(?<![a-z])s\.ag\./i, label: 'Gelar Agama/Etika (S.Ag.)', clusters: ['algol-sdm-kearsipan', 'strategi-belneg-apn'] },
  { regex: /(?<![a-z])s\.t\./i, label: 'Gelar Teknik (S.T.)', clusters: ['pbj-bmn-logistik', 'siber-tik-data'] }
];

const PROFILE_SIGNALS_CACHE = new Map<number, LecturerProfileSignals>();

export function extractLecturerProfileSignals(lecturer: Lecturer): LecturerProfileSignals {
  const cached = PROFILE_SIGNALS_CACHE.get(lecturer.id);
  if (cached) return cached;
  const korpsLabels: string[] = [];
  const korpsClusters: string[] = [];
  const degreeLabels: string[] = [];
  const degreeClusters: string[] = [];
  const rankText = `${lecturer.rankTitle || ''} ${lecturer.name || ''}`;

  for (const r of KORPS_RULES) {
    if (r.regex.test(rankText)) {
      if (!korpsLabels.includes(r.label)) korpsLabels.push(r.label);
      r.clusters.forEach(c => { if (!korpsClusters.includes(c)) korpsClusters.push(c); });
    }
  }
  for (const r of DEGREE_RULES) {
    if (r.regex.test(lecturer.name || '')) {
      if (!degreeLabels.includes(r.label)) degreeLabels.push(r.label);
      r.clusters.forEach(c => { if (!degreeClusters.includes(c)) degreeClusters.push(c); });
    }
  }
  const isDoctor = /(?<![a-z])dr\.\s/i.test(lecturer.name || '');
  const signals: LecturerProfileSignals = {
    korpsLabels,
    korpsClusters,
    degreeLabels,
    degreeClusters,
    isDoctor
  };
  PROFILE_SIGNALS_CACHE.set(lecturer.id, signals);
  return signals;
}

export interface CertificationCompetencyMatch {
  score: number;
  workHistoryScore: number;
  certificationScore: number;
  competencyScore: number;
  matchedCertifications: string[];
  matchedCompetencies: string[];
  matchedWorkHistory: string[];
  matchedClusters: string[];
  hasSubjectLevelMatch: boolean;
  isDomainMismatch: boolean;
  hasStrongAlignment: boolean;
  summaryBadge: string;
}

const CROSS_CUTTING_SUBJECT_REGEX =
  /(?<![a-z0-9])(bela negara|wawasan kebangsaan|ketahanan nasional|anti korupsi|building learning|blc|dinamika kelompok|outbound|out bound|kebugaran|jasmani|olahraga|upacara|pengenalan lembaga|pengarahan program|pre test|post test|pre-post|jam cadangan|tata tertib|evaluasi penyelenggaraan|pemeriksaan administrasi|rencana tindak lanjut|rtl|komunikasi efektif|komunikasi dalam organisasi|etika profesi|kode etik|pelayanan publik|disiplin pns|teknik presentasi|komitmen bersama|kearifan lokal|integritas dan etos|integritas aparatur|good governance|tata kelola kepemerintahan|pbb|baris berbaris|penghormatan|kunjungan kerja|kunker|review penyelenggaraan|bimbingan dan pengasuhan|penjelasan kurikulum|jam pimpinan|sosiometri)(?![a-z0-9])/i;

interface DomainCluster {
  id: string;
  label: string;
  certKeywords: string[];
  specificCertKeywords?: string[];
  workKeywords: string[];
  specificWorkKeywords?: string[];
  subjectKeywords: string[];
  programIds?: number[];
  strictMedical?: boolean;
}

const DOMAIN_CLUSTERS: DomainCluster[] = [
  {
    id: 'kesehatan',
    label: 'Kesehatan, Keperawatan & K3RS',
    certKeywords: ['kesehatan', 'keperawatan', 'perawat', 'k3rs', 'k3', 'bnls', 'btcls', 'medis', 'dokter', 'rumah sakit', 'puskes', 'fasyankes'],
    workKeywords: ['kesehatan', 'rumah sakit', 'puskes', 'keperawatan', 'k3rs', 'fasyankes'],
    subjectKeywords: ['tatalaksana', 'stroke', 'intrakranial', 'airway', 'breathing', 'jalan nafas', 'pernafasan', 'syok', 'bantuan hidup dasar', 'bhd', 'keperawatan', 'etikolegal', 'fasyankes', 'k3', 'k3rs', 'kegawatdaruratan', 'neurologi', 'cidera kepala', 'medula spinalis', 'saraf', 'anatomi', 'fisiologi', 'elektrolit', 'limbah b3', 'ergonomi', 'sindrom koroner', 'nakes'],
    programIds: [4, 19, 28],
    strictMedical: true
  },
  {
    id: 'siber-tik-data',
    label: 'Siber, TI, Prakom, Statistik & Big Data',
    certKeywords: ['pranata komputer', 'prakom', 'teknologi informasi', 'big data', 'siber', 'cyber', 'artificial intelligence', 'bimtek ai', 'statistik', 'machine learning', 'jaringan', 'teknologi jaringan', 'soc', 'iso 27001', 'jpt', 'adefr', 'forensik digital'],
    specificCertKeywords: ['keamanan siber', 'forensik digital', 'pranata komputer', 'prakom', 'big data', 'teknologi jaringan', 'jpt', 'adefr', 'soc analyst', 'iso 27001'],
    workKeywords: ['teknologi informasi', 'keamanan siber', 'data statistik', 'pusdatin', 'siber', 'prakom', 'big data', 'command center', 'elektronika', 'komunikasi & elektronika', 'komuniukasi & elektronika', 'komlek', 'jaringan'],
    subjectKeywords: ['siber', 'cyber', 'forensik', 'adefr', 'jpt', 'soc', 'csirt', 'kriptografi', 'enkripsi', 'penetration', 'vulnerability', 'exploitation', 'wireshark', 'kali linux', 'machine learning', 'big data', 'statistik', 'gsbpm', 'metadata', 'ms-keg', 'ms-var', 'ms-ind', 'sds', 'satu data', 'spbe', 'smki', 'iso 27001', 'it enterprise', 'pranata komputer', 'prakom', 'infrastruktur ti', 'infrastruktur it', 'audit it', 'layanan it', 'risiko ti', 'risiko it', 'jaringan komputer', 'teknologi informasi', 'pemanfaatan ti', 'sistem informasi', 'pengolahan data', 'pengelolaan data', 'perang informasi', 'kecerdasan buatan', 'artificial intelligence', 'data dengan r', 'analisis prediktif', 'eda', 'standarisasi data', 'standardisasi data', 'lms', 'simpeg', 'digital evidence', 'kerentanan aset', 'insiden siber', 'digital skill', 'digital innovation', 'digital transformation', 'data-driven'],
    programIds: [16, 22, 25, 26, 29, 37, 41]
  },
  {
    id: 'pbj-bmn-logistik',
    label: 'Pengadaan Barang/Jasa (PBJ), Logistik & BMN',
    certKeywords: ['pbj', 'pbjp', 'lkpp', 'pengadaan', 'barjas', 'e-purchasing', 'katalog', 'bmn', 'siman', 'simak', 'logistik', 'bendaharawan materiil', 'materiil'],
    workKeywords: ['logistik', 'pengadaan barang/jasa', 'pengadaan', 'pbj', 'bmn', 'penatausahaan bmn', 'siman', 'simak', 'materiil', 'takolmat', 'pembekalan', 'peralatan', 'kelaikan', 'bekang', 'kelaikan darat'],
    subjectKeywords: ['pbj', 'pbjp', 'pengadaan', 'pengadaan barang', 'lkpp', 'swakelola', 'e-purchasing', 'bmn', 'barang milik negara', 'penatausahaan bmn', 'siman', 'simak', 'sabmn', 'persediaan', 'logistik', 'rantai pasok', 'supply chain', 'materiil', 'rup', 'pemilihan penyedia', 'pengelolaan kontrak', 'ekspor-impor', 'export-import', 'kepabeanan', 'kodefikasi', 'hibah', 'penghapusan', 'pemindahtanganan', 'wasdal', 'aset negara', 'har khusus'],
    programIds: [27, 38]
  },
  {
    id: 'keuangan-rengar-audit',
    label: 'Keuangan, Perencanaan Anggaran & Perbendaharaan',
    certKeywords: ['bendahara', 'bnt', 'keuangan', 'anggaran', 'rengar', 'susjemenrengarhan', 'akuntansi', 'perbendaharaan', 'sakti', 'sakip', 'ppk', 'ppspm'],
    workKeywords: ['perencanaan dan penganggaran', 'rengar', 'renstra', 'renja', 'rka-kl', 'sakip', 'keuangan', 'perbendaharaan', 'akuntansi', 'sakti', 'verku', 'pelaksanaan anggaran', 'bendahara', 'anggaran', 'proglap', 'proggarlap'],
    subjectKeywords: ['anggaran', 'penganggaran', 'keuangan', 'binkeu', 'perbendaharaan', 'akuntansi', 'sakti', 'span', 'saiba', 'sas', 'sai', 'rengar', 'renstra', 'renja', 'renkebut', 'rka-kl', 'rka-k/l', 'rkakl', 'dipa', 'apbn', 'rapbn', 'sakip', 'lakip', 'lkjip', 'akip', 'ppa', 'spp hanneg', 'sppn', 'rpjpn', 'rpjmn', 'pnbp', 'perpajakan', 'pajak', 'spj', 'lpj', 'jaldis', 'perjalanan dinas', 'penghasilan', 'pembiayaan', 'kredit ekspor', 'devisa', 'blu', 'pk blu', 'perbankan', 'moneter', 'e-monev', 'laporan realisasi', 'laporan keuangan', 'neraca', 'calk', 'lra', 'siskomlapku', 'bendahara', 'bpp', 'ppk', 'ppspm', 'rekonsiliasi', 'akrual', 'belanja negara', 'penatabukuan', 'pln', 'pdn', 'sbsn'],
    programIds: [9, 31, 32, 33]
  },
  {
    id: 'pengawasan-risiko-hukum',
    label: 'Pengawasan, Manajemen Risiko, Audit & Hukum',
    certKeywords: ['auditor', 'apip', 'spip', 'itjen', 'inspektorat', 'manajemen risiko', 'hukum', 'anti korupsi', 'tipikor', 'penyuluh antikorupsi', 'wasrik', 'hki'],
    workKeywords: ['pengawasan', 'inspektorat', 'itjen', 'apip', 'manajemen risiko', 'wasrik', 'hukum', 'hukum privat', 'audit', 'advokasi'],
    subjectKeywords: ['manajemen risiko', 'risiko', 'audit', 'apip', 'spip', 'wasrik', 'waslakat', 'pengawasan', 'tp/tgr', 'tuntutan perbendaharaan', 'tuntutan ganti rugi', 'anti korupsi', 'tipikor', 'tindak pidana korupsi', 'tppu', 'pencucian uang', 'kpk', 'hukum', 'hukum humaniter', 'hak asasi manusia', 'ham', 'regulasi', 'aspek hukum', 'hki', 'hak kekayaan intelektual', 'kontinjensi', 'mitigasi risiko', 'etikolegal', 'perlindungan hukum', 'zona integritas', 'kepatuhan'],
    programIds: [40]
  },
  {
    id: 'kepemimpinan-coaching',
    label: 'Kepemimpinan Struktural, Coaching & Fasilitator PKA/PKP/Latsar',
    certKeywords: ['kepemimpinan', 'sesko', 'pka', 'pkp', 'diklapa', 'diklatpim', 'pim', 'suspimjemenhan', 'coaching', 'mentoring', 'fasilitator', 'persamaan persepsi', 'penyamaan persepsi', 'latsar', 'latsar cpns', 'mot', 'toc'],
    specificCertKeywords: ['kepemimpinan struktural', 'sesko', 'pka', 'pkp', 'coaching', 'mentoring', 'persamaan persepsi', 'latsar'],
    workKeywords: ['kepemimpinan', 'pka', 'renbangkom', 'manajemen perubahan', 'widyaiswara', 'pendidikan dan pelatihan'],
    specificWorkKeywords: ['kepemimpinan', 'pka', 'komandan', 'kasubbid', 'kasubbag', 'kabid', 'koordinator', 'renbangkom'],
    subjectKeywords: ['kepemimpinan', 'pka', 'pkp', 'latsar', 'coaching', 'mentoring', 'pendampingan', 'aksi perubahan', 'studi lapangan', 'agile', 'agile change', 'manajemen perubahan', 'strategic management', 'strategic', 'perubahan', 'diagnosa organisasi', 'tim efektif', 'team building', 'agenda i', 'agenda ii', 'agenda iii', 'agenda iv', 'habituasi', 'resiliensi', 'self resilience', 'gedsi', 'manajemen konflik', 'pengambilan keputusan', 'budaya organisasi', 'budaya kerja', 'pengantar manajemen', 'pengantar organisasi', 'kebijakan publik', 'pelayanan prima', 'network planning', 'koordinasi', 'pembimbingan'],
    programIds: [5, 7, 12, 13, 14, 15, 20, 35]
  },
  {
    id: 'komunikasi-inovasi',
    label: 'Komunikasi Efektif, Presentasi & Berpikir Kreatif',
    certKeywords: ['berkomunikasi', 'komunikasi', 'design thinking', 'kreatif', 'mengelola waktu', 'public speaking', 'outbound', 'presentasi'],
    workKeywords: ['komunikasi', 'humas', 'penerangan', 'teknik presentasi', 'hubungan masyarakat', 'public relations'],
    subjectKeywords: ['komunikasi', 'komunikasi efektif', 'komunikasi organisasi', 'komunikasi verbal', 'komunikasi asertif', 'komunikasi terstruktur', 'human relations', 'presentasi', 'teknik presentasi', 'berpikir kreatif', 'creative thinking', 'creative mindset', 'kreatif', 'inovatif', 'gagasan', 'ide menjadi solusi', 'design thinking', 'brainstorming', 'mendengarkan', 'umpan balik', 'future-ready', 'workplace culture', 'public speaking', 'dinamika kelompok', 'outbound', 'blc', 'building learning'],
    programIds: [1, 3, 24]
  },
  {
    id: 'widyaiswara-litbang-media',
    label: 'Kewidyaiswaraan, Pembelajaran, Media Video & Litbang',
    certKeywords: ['widyaiswara', 'cawid', 'tenaga pendidik', 'susgadik', 'pekerti', 'kompetensi mengajar', 'guru penggerak', 'pengajar praktik', 'kurikulum', 'modul', 'bahan ajar', 'jurnal', 'kti', 'dibi', 'bahasa inggris', 'instruktur bahasa inggris', 'mot', 'tot'],
    specificCertKeywords: ['kompetensi mengajar', 'pekerti', 'guru penggerak', 'kurikulum', 'widyaiswara', 'susgadik', 'cawid', 'kti', 'dibi'],
    workKeywords: ['pendidikan dan pelatihan', 'widyaiswara', 'gadik', 'lemdik', 'penelitian dan pengembangan', 'balitbang', 'litjianbang', 'litbang', 'litbanghan', 'kurikulum', 'penguatan wi', 'design pembelajaran', 'desig pembelajaran', 'renbangkom', 'karya tulis', 'metode peneltian', 'metode penelitian'],
    specificWorkKeywords: ['balitbang', 'litjianbang', 'penelitian dan pengembangan', 'kurikulum', 'design pembelajaran', 'penguatan wi'],
    subjectKeywords: ['widyaiswara', 'dupak', 'angka kredit', 'rbpmp', 'rbpmd', 'gbpp', 'sap/rp', 'kurikulum', 'silabus', 'metode pembelajaran', 'metode pelajaran', 'pembelajaran orang dewasa', 'orang dewasa', 'psikologi belajar', 'andragogi', 'media pembelajaran', 'bahan ajar', 'manajemen kelas', 'evaluasi pembelajaran', 'transfer of learning', 'praktik mengajar', 'micro teaching', 'micro-teaching', 'design pembelajaran', 'komunikasi dalam pembelajaran', 'penelitian', 'metodologi penelitian', 'litbang', 'litjianbang', 'iptek', 'karya tulis', 'kti', 'orsa', 'probability', 'instrumen penelitian', 'proposal', 'seminar penelitian', 'tugas akhir', 'penelusuran informasi ilmiah', 'etika keilmuan', 'bahasa inggris', 'microlearning', 'gamifikasi', 'video pembelajaran', 'adobe', 'premiere', 'transisi', 'efek video', 'title', 'audio', 'export movie', 'editing video', 'kompetensi mengajar', 'pembinaan widyaiswara'],
    programIds: [8, 10, 30, 43]
  },
  {
    id: 'algol-sdm-kearsipan',
    label: 'Alih Golongan, SDM/Assessor, Kinerja, Minu & Kearsipan',
    certKeywords: ['alih golongan', 'algol', 'assessor', 'asesor', 'sdm', 'kepegawaian', 'arsiparis', 'kearsipan', 'tata naskah', 'naskah dinas', 'psikologi', 'manajemen kinerja'],
    workKeywords: ['kepegawaian', 'sdm', 'biropeg', 'assessment', 'talenta', 'manajemen kinerja', 'tata usaha', 'administrasi umum', 'kearsipan', 'minu', 'tata naskah', 'arsiparis', 'algol', 'manajemen kepegawaian'],
    subjectKeywords: ['alih golongan', 'algol', 'etika profesi', 'skp', 'sasaran kinerja', 'e-kinerja', 'manajemen kinerja', 'siklus kinerja', 'penilaian kinerja', 'reward', 'kepegawaian', 'binpeg', 'asn', 'manajemen asn', 'jabatan pns', 'sdm', 'sdm aparatur', 'assessor', 'assessment center', 'assessment', 'psikologi', 'lgd', 'wawancara kompetensi', 'bei', 'observasi', 'feedback assessment', 'tim penilai', 'pembinaan karier', 'arsip', 'arsiparis', 'kearsipan', 'jra', 'jadwal retensi', 'persuratan', 'alih media', 'preservasi', 'akuisisi', 'memori kolektif', 'naskah dinas', 'tata naskah', 'minu', 'administrasi umum', 'perkantoran modern', 'berakhlak', 'disiplin pns', 'pelayanan publik', 'akuntabilitas kinerja', 'indikator kinerja', 'iku', 'perjanjian kinerja', 'perkin', 'organisasi pemerintah', 'organisasi kemhan', 'otk'],
    programIds: [6, 17, 18, 21, 23, 36, 39, 42]
  },
  {
    id: 'strategi-belneg-apn',
    label: 'Strategi Pertahanan, Bela Negara, Geopolitik & APN',
    certKeywords: ['bela negara', 'belanegara', 'apn', 'lemhannas', 'kebangsaan', 'pertahanan', 'tannas', 'geopolitik', 'joint capability', 'defense planning', 'sesko'],
    specificCertKeywords: ['lemhannas', 'belanegara', 'bela negara', 'apn', 'joint capability', 'geopolitik', 'tannas'],
    workKeywords: ['operasi', 'strategi pertahanan', 'apn', 'teritorial', 'kelaikan', 'doktrin', 'diklat apn', 'pertahanan', 'renstra'],
    specificWorkKeywords: ['strategi pertahanan', 'teritorial', 'operasi', 'doktrin', 'apn'],
    subjectKeywords: ['bela negara', 'pertahanan negara', 'hanneg', 'geopolitik', 'tannas', 'ketahanan nasional', 'wawasan kebangsaan', 'wawasan nusantara', 'indo-pasifik', 'maritim', 'pentahelix', 'apn', 'analis pertahanan', 'sishanneg', 'doktrin', 'krisis', 'konflik', 'hukum humaniter', 'postur', 'komponen pertahanan', 'komduk', 'komcad', 'wilhan', 'wilayah pertahanan', 'sumber daya pertahanan', 'sumber daya nasional', 'industri pertahanan', 'teknologi pertahanan', 'kewarganegaraan', 'pembangunan nasional', 'lingkungan strategis', 'isu strategis', 'intelijen', 'ekonomi pertahanan', 'reformasi birokrasi', 'ancaman dan risiko', 'kerjasama di bidang pertahanan', 'sistem nkri', 'pbb', 'baris berbaris', 'penghormatan', 'sejarah perjuangan', 'kejuangan'],
    programIds: [2, 11, 34]
  }
];

const TRIVIAL_FREE_TEXT_REGEX = /^(tidak ada|belum ada|ada|nihil|-+|none|n\/a|\.+|\s*)$/i;

function shortenEvidence(text: string, maxLen = 58): string {
  const clean = text.replace(/\s+/g, ' ').replace(/^[•\-*\d.)]+\s*/, '').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

function extractMatchingItemsFromList(
  items: string[],
  keywords: string[],
  maxItems = 2
): string[] {
  const hits: string[] = [];
  for (const raw of items) {
    const clean = (raw || '').trim();
    if (!clean || TRIVIAL_FREE_TEXT_REGEX.test(clean)) continue;
    if (keywords.some(kw => hasWordBoundary(clean, kw))) {
      const label = shortenEvidence(clean);
      if (!hits.includes(label)) {
        hits.push(label);
        if (hits.length >= maxItems) break;
      }
    }
  }
  return hits;
}

function splitFreeTextSegments(text?: string): string[] {
  if (!text || TRIVIAL_FREE_TEXT_REGEX.test(text.trim())) return [];
  return text
    .split(/[\n;|]+|(?=\b\d+\.\s)/)
    .map(s => s.trim())
    .filter(s => s.length >= 4 && !TRIVIAL_FREE_TEXT_REGEX.test(s));
}

const GENERIC_COMP_STOPWORDS = new Set([
  'dan', 'yang', 'pada', 'untuk', 'serta', 'dalam', 'dengan', 'atau', 'dari', 'bagi',
  'dasar', 'manajemen', 'pertahanan', 'negara', 'publik', 'nasional', 'umum', 'bidang',
  'studi', 'inti', 'pendukung', 'materi', 'pelatihan', 'diklat', 'kursus', 'tingkat',
  'kemhan', 'tni', 'puspimjemenhan', 'sistem', 'pengetahuan', 'pengantar', 'teknik',
  'konsep', 'prinsip', 'pelaksanaan', 'penerapan', 'penyusunan', 'pengelolaan', 'program',
  'kegiatan', 'organisasi', 'sektor', 'indonesia', 'tahun', 'unit', 'kerja', 'modern',
  'tahap', 'lanjut', 'secara', 'terhadap', 'melalui', 'dalam', 'sebagai', 'level'
]);

const CLINICAL_SUBJECT_REGEX =
  /(?<![a-z0-9])(tatalaksana|stroke|intrakranial|airway|breathing|jalan nafas|pernafasan|syok|bantuan hidup dasar|bhd|keperawatan|asuhan keperawatan|initial assessment|fasyankes|k3|k3rs|sindrom koroner|neurologi|saraf|anatomi|fisiologi|cairan dan elektrolit|limbah b3|cidera kepala|medula spinalis|infeksi saraf|guillain-barre|myasthenia|kejang|ergonomi|peralatan medis|pemeriksaan penunjang|trauma|kegawatdaruratan|kesehatan kerja|promotif preventif)(?![a-z0-9])/i;

export function evaluateCertificationAndCompetencyAlignment(
  subject: string,
  program: TrainingProgram | undefined,
  lecturer: Lecturer,
  pref?: LecturerPreference
): CertificationCompetencyMatch {
  const cleanSubjFull = (subject || '').toLowerCase();
  const coreSubj = stripSubjectPrefix(subject || '').toLowerCase();
  const cleanProgName = (program?.name || '').toLowerCase();
  const isCrossCutting = CROSS_CUTTING_SUBJECT_REGEX.test(coreSubj);

  const signals = extractLecturerProfileSignals(lecturer);

  const certCats = (pref?.certificationCategories || []).filter(s => s && !TRIVIAL_FREE_TEXT_REGEX.test(s));
  const certDetailSegs = splitFreeTextSegments(pref?.certificationDetails);
  const legacyCerts = (
    Array.isArray(pref?.certifications)
      ? pref!.certifications
      : pref?.certifications
      ? splitFreeTextSegments(pref.certifications)
      : []
  ).filter(s => s && !TRIVIAL_FREE_TEXT_REGEX.test(s));
  const allCertItems = [...certCats, ...certDetailSegs, ...legacyCerts];
  const certBlob = allCertItems.join(' | ').toLowerCase();

  const workFields = (pref?.workHistoryFields || []).filter(s => s && !TRIVIAL_FREE_TEXT_REGEX.test(s));
  const workSumSegs = splitFreeTextSegments(pref?.workHistorySummary);
  const customDept =
    lecturer.department && !/puspimjemenhan/i.test(lecturer.department) ? [lecturer.department] : [];
  const allWorkItems = [...workFields, ...workSumSegs, ...customDept];
  const workBlob = allWorkItems.join(' | ').toLowerCase();

  let competencyScore = 0;
  let certificationScore = 0;
  let workHistoryScore = 0;
  const matchedCertifications: string[] = [];
  const matchedCompetencies: string[] = [];
  const matchedWorkHistory: string[] = [];
  const matchedClusters: string[] = [];
  let hasSubjectLevelMatch = false;
  let isDomainMismatch = false;

  const pushUnique = (arr: string[], val: string, limit = 5) => {
    const v = val.trim();
    if (v && !arr.includes(v) && arr.length < limit) arr.push(v);
  };

  // 1. Direct competency overlap (lecturer.subjects — bounded, word-boundary, subject weighted > program)
  const targetForComp = isCrossCutting ? coreSubj : `${coreSubj} ${cleanProgName}`;
  for (const comp of lecturer.subjects) {
    const normComp = comp.trim().toLowerCase();
    if (!normComp) continue;
    const tokens = normComp
      .split(/[\s,–—\-\/()&]+/)
      .filter(w => w.length >= 4 && !GENERIC_COMP_STOPWORDS.has(w));
    const exactSubjHit =
      coreSubj.length >= 5 &&
      (hasWordBoundary(coreSubj, normComp) || hasWordBoundary(normComp, coreSubj));
    const subjTokenHits = tokens.filter(t => hasWordBoundary(coreSubj, t));
    const progTokenHits = isCrossCutting ? [] : tokens.filter(t => hasWordBoundary(cleanProgName, t));

    if (exactSubjHit || subjTokenHits.length >= 2) {
      pushUnique(matchedCompetencies, comp);
      competencyScore += exactSubjHit ? 145 : 115;
      hasSubjectLevelMatch = true;
    } else if (subjTokenHits.length === 1 && (subjTokenHits[0].length >= 5 || targetForComp.length > 0)) {
      pushUnique(matchedCompetencies, comp);
      competencyScore += 80;
      hasSubjectLevelMatch = true;
    } else if (progTokenHits.length >= 2) {
      pushUnique(matchedCompetencies, comp);
      competencyScore += 55;
    } else if (progTokenHits.length === 1 && progTokenHits[0].length >= 7) {
      pushUnique(matchedCompetencies, comp);
      competencyScore += 35;
    }
  }

  // Also check explicit primary/secondary/tertiary expertise stated in preference
  if (pref) {
    const statedPriors: [string | undefined, number][] = [
      [pref.primarySubject, 65],
      [pref.secondarySubject, 45],
      [pref.tertiarySubject, 30]
    ];
    for (const [ps, pts] of statedPriors) {
      if (!ps) continue;
      const psCore = stripSubjectPrefix(ps).toLowerCase();
      if (psCore.length >= 5 && (hasWordBoundary(coreSubj, psCore) || hasWordBoundary(psCore, coreSubj))) {
        competencyScore += pts;
        pushUnique(matchedCompetencies, `Keahlian prioritas: ${shortenEvidence(stripSubjectPrefix(ps), 44)}`);
        hasSubjectLevelMatch = true;
      }
    }
  }

  // 2. Domain cluster alignment: subject-level matches first; program-level fallback only if NOT cross-cutting
  const subjectMatchedClusterIds = new Set<string>();
  for (const cluster of DOMAIN_CLUSTERS) {
    if (cluster.subjectKeywords.some(kw => hasWordBoundary(coreSubj, kw))) {
      subjectMatchedClusterIds.add(cluster.id);
    }
  }

  // For P42 hybrid (Digital Innovation + ASN Core Values), allow both when subject is broad
  const isHealthProgram = Boolean(program && (program.id === 4 || program.id === 19 || program.id === 28));

  for (const cluster of DOMAIN_CLUSTERS) {
    const isSubjHit = subjectMatchedClusterIds.has(cluster.id);
    const isProgHit =
      Boolean(program && cluster.programIds?.includes(program.id)) &&
      (!isCrossCutting || cluster.strictMedical);

    if (cluster.strictMedical) {
      if (!isSubjHit && !isHealthProgram) continue;
      const isClinicalSubject =
        !hasWordBoundary(cleanSubjFull, 'bela negara') &&
        !hasWordBoundary(cleanSubjFull, 'kebijakan') &&
        !hasWordBoundary(cleanSubjFull, 'building learning') &&
        !hasWordBoundary(cleanSubjFull, 'blc') &&
        !hasWordBoundary(cleanSubjFull, 'anti korupsi') &&
        !hasWordBoundary(cleanSubjFull, 'dinamika kelompok') &&
        !hasWordBoundary(cleanSubjFull, 'rencana tindak lanjut') &&
        !hasWordBoundary(cleanSubjFull, 'komunikasi efektif') &&
        CLINICAL_SUBJECT_REGEX.test(cleanSubjFull);

      if (!isClinicalSubject) continue;

      const strictWorkItems = [...workSumSegs, ...customDept];
      const strictWorkBlob = strictWorkItems.join(' | ').toLowerCase();
      const hasCert = cluster.certKeywords.some(kw => hasWordBoundary(certBlob, kw));
      const hasWork = /(?<![a-z])(dokter|medis|perawat|keperawatan|kesdam|rspad|puskes|k3rs|ckm|klinis|fasyankes|neurologi|gawat darurat)(?![a-z])/i.test(strictWorkBlob);
      const hasMedicalComp = lecturer.subjects.some(s =>
        /(?<![a-z])(kesehatan|keperawatan|medis|k3rs|bnls|dokter|klinis|rumah sakit)(?![a-z])/i.test(s)
      );
      if (!hasCert && !hasWork && !hasMedicalComp) {
        isDomainMismatch = true;
      } else {
        if (hasCert) {
          certificationScore += 220;
          const items = extractMatchingItemsFromList(allCertItems, cluster.certKeywords, 2);
          items.forEach(it => pushUnique(matchedCertifications, it));
          if (items.length === 0) pushUnique(matchedCertifications, cluster.label);
        }
        if (hasWork) {
          workHistoryScore += 200;
          const items = extractMatchingItemsFromList(strictWorkItems, cluster.workKeywords, 2);
          items.forEach(it => pushUnique(matchedWorkHistory, it));
          if (items.length === 0) pushUnique(matchedWorkHistory, cluster.label);
        }
        if (hasMedicalComp) competencyScore += 160;
        pushUnique(matchedClusters, cluster.label);
        hasSubjectLevelMatch = true;
      }
      continue;
    }

    if (!isSubjHit && !isProgHit) continue;
    // Skip weak program-level fallback when another cluster already matched the subject specifically
    if (!isSubjHit && subjectMatchedClusterIds.size > 0 && isCrossCutting) continue;

    const relevanceFactor = isSubjHit ? 1.0 : subjectMatchedClusterIds.size === 0 ? 0.65 : 0.4;
    if (isSubjHit) hasSubjectLevelMatch = true;

    // Certification check
    const hasSpecificCert = cluster.specificCertKeywords
      ? cluster.specificCertKeywords.some(kw => hasWordBoundary(certBlob, kw))
      : false;
    const hasCert = hasSpecificCert || cluster.certKeywords.some(kw => hasWordBoundary(certBlob, kw));
    if (hasCert) {
      const baseCertPts = hasSpecificCert || !cluster.specificCertKeywords ? 175 : 105;
      certificationScore += Math.round(baseCertPts * relevanceFactor);
      const specHits = cluster.specificCertKeywords
        ? extractMatchingItemsFromList(allCertItems, cluster.specificCertKeywords, 2)
        : [];
      const genHits = specHits.length === 0 ? extractMatchingItemsFromList(allCertItems, cluster.certKeywords, 2) : [];
      [...specHits, ...genHits].forEach(it => pushUnique(matchedCertifications, it));
      if (specHits.length === 0 && genHits.length === 0) pushUnique(matchedCertifications, cluster.label);
    }

    // Work history check (avoid double-counting ubiquitous "Bidang Pendidikan dan Pelatihan" outside widyaiswara cluster)
    const hasSpecificWork = cluster.specificWorkKeywords
      ? cluster.specificWorkKeywords.some(kw => hasWordBoundary(workBlob, kw))
      : false;
    const hasWork = hasSpecificWork || cluster.workKeywords.some(kw => hasWordBoundary(workBlob, kw));
    if (hasWork) {
      let baseWorkPts = hasSpecificWork || !cluster.specificWorkKeywords ? 165 : 70;
      if (cluster.id === 'kepemimpinan-coaching' && !hasSpecificWork) {
        baseWorkPts = 55;
      }
      workHistoryScore += Math.round(baseWorkPts * relevanceFactor);
      const specHits = cluster.specificWorkKeywords
        ? extractMatchingItemsFromList(allWorkItems, cluster.specificWorkKeywords, 2)
        : [];
      const genHits = specHits.length === 0 ? extractMatchingItemsFromList(allWorkItems, cluster.workKeywords, 2) : [];
      [...specHits, ...genHits].forEach(it => pushUnique(matchedWorkHistory, it));
      if (specHits.length === 0 && genHits.length === 0) pushUnique(matchedWorkHistory, cluster.label);
    }

    // Grounded Korps signal (factual from lecturer.rankTitle — helpful for all WIs, especially non-form respondents)
    if (signals.korpsClusters.includes(cluster.id)) {
      const korpsPts = Math.round((isSubjHit ? 95 : 55));
      workHistoryScore += korpsPts;
      const matchingKorps = KORPS_RULES.find(
        r => r.clusters.includes(cluster.id) && r.regex.test(`${lecturer.rankTitle} ${lecturer.name}`)
      );
      if (matchingKorps) {
        pushUnique(matchedWorkHistory, matchingKorps.label);
      }
    }

    // Grounded academic degree signal (factual from lecturer.name)
    if (signals.degreeClusters.includes(cluster.id)) {
      const isStrongSpecialistDegree =
        cluster.id === 'siber-tik-data' ||
        cluster.id === 'keuangan-rengar-audit' ||
        cluster.id === 'pengawasan-risiko-hukum' ||
        cluster.id === 'komunikasi-inovasi' ||
        (cluster.id === 'widyaiswara-litbang-media' && /s\.tr\.sn/i.test(lecturer.name) && /video|adobe|premiere|media|editing/i.test(`${coreSubj} ${cleanProgName}`));
      const degPts = Math.round((isStrongSpecialistDegree ? 90 : 50) * relevanceFactor);
      competencyScore += degPts;
      const matchingDeg = DEGREE_RULES.find(
        r => r.clusters.includes(cluster.id) && r.regex.test(lecturer.name)
      );
      if (matchingDeg) {
        pushUnique(matchedCompetencies, matchingDeg.label);
      }
    }

    if (hasCert || hasWork || signals.korpsClusters.includes(cluster.id) || signals.degreeClusters.includes(cluster.id)) {
      pushUnique(matchedClusters, cluster.label);
    }
  }

  // Doctoral credential bonus on research, KTI, seminar, or strategic policy subjects
  if (
    signals.isDoctor &&
    !isDomainMismatch &&
    /(?<![a-z])(penelitian|metodologi|karya tulis|kti|seminar|kebijakan|strategis|geopolitik|doktrin|pengkajian|orsa)(?![a-z])/i.test(coreSubj)
  ) {
    competencyScore += 55;
    pushUnique(matchedCompetencies, 'Kualifikasi Doktor (Dr.)');
  }

  // Clamp each pillar cleanly so no single pillar drowns out the others
  workHistoryScore = isDomainMismatch ? 0 : Math.min(280, workHistoryScore);
  certificationScore = isDomainMismatch ? 0 : Math.min(280, certificationScore);
  competencyScore = isDomainMismatch ? 0 : Math.min(280, competencyScore);

  const score = isDomainMismatch
    ? -2800
    : workHistoryScore + certificationScore + competencyScore;

  const hasStrongAlignment =
    !isDomainMismatch &&
    (matchedCertifications.length > 0 || matchedCompetencies.length > 0 || matchedWorkHistory.length > 0);

  const matchedPillarNames: string[] = [];
  if (matchedCertifications.length > 0) matchedPillarNames.push('Sertifikasi');
  if (matchedWorkHistory.length > 0) matchedPillarNames.push('Riwayat Tugas');
  if (matchedCompetencies.length > 0) matchedPillarNames.push('Keahlian');

  let summaryBadge = 'Kompetensi Umum Puspimjemenhan';
  if (isDomainMismatch) {
    summaryBadge = 'Spesialis Medis/K3RS — Disarankan Satker RSPAD/Kemenkes';
  } else if (matchedPillarNames.length === 3) {
    summaryBadge = 'Selaras Sertifikasi, Riwayat Tugas & Keahlian';
  } else if (matchedPillarNames.length === 2) {
    summaryBadge = `Selaras ${matchedPillarNames[0]} & ${matchedPillarNames[1]}`;
  } else if (matchedPillarNames.length === 1) {
    const primaryDetail =
      matchedCertifications[0] || matchedWorkHistory[0] || matchedCompetencies[0] || '';
    summaryBadge = primaryDetail
      ? `Selaras ${matchedPillarNames[0]} (${shortenEvidence(primaryDetail, 42)})`
      : `Selaras ${matchedPillarNames[0]}`;
  }

  return {
    score,
    workHistoryScore,
    certificationScore,
    competencyScore,
    matchedCertifications,
    matchedCompetencies,
    matchedWorkHistory,
    matchedClusters,
    hasSubjectLevelMatch,
    isDomainMismatch,
    hasStrongAlignment,
    summaryBadge
  };
}

export type PillarFitStatus = 'kuat' | 'cukup' | 'kurang';

export interface WiAssignmentProfileFit {
  fitPercent: number;
  fitTier: 'Sangat Selaras' | 'Selaras' | 'Cukup Selaras' | 'Perlu Penyesuaian';
  rawProfileScore: number;
  isDomainMismatch: boolean;
  pillars: {
    workHistory: { score: number; max: 25; matched: string[]; status: PillarFitStatus };
    certification: { score: number; max: 25; matched: string[]; status: PillarFitStatus };
    competency: { score: number; max: 25; matched: string[]; status: PillarFitStatus };
    gradeRanah: {
      score: number;
      max: 25;
      wiGrade: 'Pertama' | 'Muda' | 'Madya' | 'Utama';
      targetGrade: 'Pertama' | 'Muda' | 'Madya';
      targetRanahLabel: string;
      direction: GradeSuitabilityDirection;
      matchLevel: 'EXACT' | 'COMPATIBLE' | 'MISMATCH';
      gradeGapNote: string;
      status: PillarFitStatus;
    };
  };
  breakdown: { workHistory: number; certification: number; competency: number; gradeRanah: number };
  alignment: CertificationCompetencyMatch;
  suitability: ReturnType<typeof evaluateSubjectSuitabilityForGrade>;
  summaryLine: string;
}

function toPillarStatus(score25: number): PillarFitStatus {
  if (score25 >= 17) return 'kuat';
  if (score25 >= 9) return 'cukup';
  return 'kurang';
}

export function evaluateWiAssignmentProfileFit(
  subject: string,
  program: TrainingProgram | undefined,
  lecturer: Lecturer,
  pref?: LecturerPreference
): WiAssignmentProfileFit {
  const alignment = evaluateCertificationAndCompetencyAlignment(subject, program, lecturer, pref);
  const suitability = evaluateSubjectSuitabilityForGrade(subject, lecturer.grade, program);
  const std = getWiGradeStandard(lecturer.grade);

  const scale25 = (raw: number) => Math.max(0, Math.min(25, Math.round((raw / 220) * 25)));
  const work25 = alignment.isDomainMismatch ? 0 : scale25(alignment.workHistoryScore);
  const cert25 = alignment.isDomainMismatch ? 0 : scale25(alignment.certificationScore);
  const comp25 = alignment.isDomainMismatch ? 0 : scale25(alignment.competencyScore);
  const grade25 =
    suitability.direction === 'EXACT'
      ? 25
      : suitability.direction === 'STEP_DOWN_1'
      ? 20
      : suitability.direction === 'STEP_UP_1'
      ? 14
      : suitability.direction === 'STEP_DOWN_2'
      ? 2
      : 0;

  let fitPercent = work25 + cert25 + comp25 + grade25;
  if (alignment.isDomainMismatch) {
    fitPercent = Math.min(18, grade25);
  }
  fitPercent = Math.max(0, Math.min(100, fitPercent));

  const fitTier: WiAssignmentProfileFit['fitTier'] =
    alignment.isDomainMismatch ||
    suitability.direction === 'STEP_UP_2' ||
    suitability.direction === 'STEP_DOWN_2' ||
    fitPercent < 40
      ? 'Perlu Penyesuaian'
      : fitPercent >= 78
      ? 'Sangat Selaras'
      : fitPercent >= 58
      ? 'Selaras'
      : 'Cukup Selaras';

  const domainPillarsHit =
    (alignment.matchedWorkHistory.length > 0 ? 1 : 0) +
    (alignment.matchedCertifications.length > 0 ? 1 : 0) +
    (alignment.matchedCompetencies.length > 0 ? 1 : 0);
  const synergyBonus = domainPillarsHit === 3 ? 180 : domainPillarsHit === 2 ? 75 : domainPillarsHit === 0 ? -180 : 0;

  const rawProfileScore = alignment.isDomainMismatch
    ? -3000 + getGradeDirectionScore(suitability.direction)
    : Math.round(
        alignment.workHistoryScore * 1.85 +
          alignment.certificationScore * 1.9 +
          alignment.competencyScore * 1.7 +
          synergyBonus +
          getGradeDirectionScore(suitability.direction)
      );

  const summaryParts: string[] = [];
  if (alignment.isDomainMismatch) {
    summaryParts.push('Materi klinis/K3RS (disarankan RSPAD/Kemenkes)');
  } else {
    if (alignment.matchedCertifications.length > 0) summaryParts.push(`Sertifikasi: ${alignment.matchedCertifications[0]}`);
    if (alignment.matchedWorkHistory.length > 0) summaryParts.push(`Riwayat: ${alignment.matchedWorkHistory[0]}`);
    if (alignment.matchedCompetencies.length > 0) summaryParts.push(`Keahlian: ${alignment.matchedCompetencies[0]}`);
  }
  summaryParts.push(`Ranah: ${suitability.recommendedGrade} (WI ${std.gradeKey})`);

  return {
    fitPercent,
    fitTier,
    rawProfileScore,
    isDomainMismatch: alignment.isDomainMismatch,
    pillars: {
      workHistory: {
        score: work25,
        max: 25,
        matched: alignment.matchedWorkHistory,
        status: toPillarStatus(work25)
      },
      certification: {
        score: cert25,
        max: 25,
        matched: alignment.matchedCertifications,
        status: toPillarStatus(cert25)
      },
      competency: {
        score: comp25,
        max: 25,
        matched: alignment.matchedCompetencies,
        status: toPillarStatus(comp25)
      },
      gradeRanah: {
        score: grade25,
        max: 25,
        wiGrade: std.gradeKey,
        targetGrade: suitability.recommendedGrade,
        targetRanahLabel: suitability.targetRanahLabel,
        direction: suitability.direction,
        matchLevel: suitability.matchLevel,
        gradeGapNote: suitability.gradeGapNote,
        status: toPillarStatus(grade25)
      }
    },
    breakdown: {
      workHistory: work25,
      certification: cert25,
      competency: comp25,
      gradeRanah: grade25
    },
    alignment,
    suitability,
    summaryLine: summaryParts.join(' · ')
  };
}

// 65 Widyaiswara & APN Puspimjemenhan BPSDM Han Kemhan (Official Update 2026/2027)
// Terdiri dari: 21 Wilayah Salemba & 44 Wilayah Pondok Labu (39 TNI Militer & 26 Sipil PNS)
const RAW_LECTURERS_DATA: Lecturer[] = [
  // ================= WILAYAH SALEMBA (1 - 21) =================
  {
    id: 1,
    name: "Kolonel Arh R. Novi Setiana, S.I.P.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Arh (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523101",
    phone: "0812-1001-0001",
    email: "novi.setiana@kemhan.go.id",
    subjects: ["Kepemimpinan Strategis Pertahanan", "Wawasan Kebangsaan", "Manajemen Strategis", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 2,
    name: "Kolonel Inf Drs. Toto G., M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523102",
    phone: "0812-1001-0002",
    email: "toto.gunarto@kemhan.go.id",
    subjects: ["Kepemimpinan Visioner", "Studi Pertahanan", "Ketahanan Nasional", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 3,
    name: "Kolonel Arh A. Saiful W., S.I.P.",
    positionTitle: "APN Ahli Madya / Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Arh (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523103",
    phone: "0812-1001-0003",
    email: "saiful.widjawanto@kemhan.go.id",
    subjects: ["Doktrin Pertahanan Negara", "Taktik Strategis", "Kepemimpinan Strategis Pertahanan", "Studi Lapangan / PKL"]
  },
  {
    id: 4,
    name: "Kolonel Inf Ady Surya",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523104",
    phone: "0812-1001-0004",
    email: "ady.surya@kemhan.go.id",
    subjects: ["Bela Negara dalam Perspektif Sishanneg", "Kepemimpinan Lapangan", "Wawasan Kebangsaan", "Dinamika Kelompok (DK) / Outbound"]
  },
  {
    id: 5,
    name: "Kolonel Pas Syamsul Hilal, S.Pd., M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Pas (TNI AU)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523105",
    phone: "0812-1001-0005",
    email: "syamsul.hilal@kemhan.go.id",
    subjects: ["Operasi Gabungan & Taktik Pertahanan", "Manajemen Konflik Pertahanan", "Kepemimpinan Transformatif", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 6,
    name: "Kolonel Sus H. M. Taufik, S.Kom., M.Si.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Sus (TNI AU)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523106",
    phone: "0812-1001-0006",
    email: "taufik.sus@kemhan.go.id",
    subjects: ["Teknologi Informasi & Komunikasi Pertahanan", "Keamanan Siber Pertahanan", "Transformasi Digital Sektor Publik", "Pemanfaatan TI"]
  },
  {
    id: 7,
    name: "Kolonel Laut (S) Dawinto",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Laut (S) (TNI AL)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523107",
    phone: "0812-1001-0007",
    email: "dawinto.al@kemhan.go.id",
    subjects: ["Manajemen Logistik Pertahanan", "Pengelolaan BMN Pertahanan", "Manajemen Pengadaan Barang/Jasa Kemhan", "Akuntabilitas Kinerja"]
  },
  {
    id: 8,
    name: "Kolonel Cke Dwi Agus, S.E., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Cke (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523108",
    phone: "0812-1001-0008",
    email: "dwi.agus@kemhan.go.id",
    subjects: ["Komunikasi Pertahanan", "Jaringan & Sandi Pertahanan", "Pemanfaatan TI", "Manajemen Operasional Komunikasi"]
  },
  {
    id: 9,
    name: "Kolonel Laut (KH) Donny G. P., S.Pi., M.Tr.Hanla., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Laut (KH) (TNI AL)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523109",
    phone: "0812-1001-0009",
    email: "donny.george@kemhan.go.id",
    subjects: ["Hukum Maritim & Pertahanan Laut", "Kepemimpinan Strategis Pertahanan", "Manajemen Sumber Daya Maritim", "Wawasan Kebangsaan"]
  },
  {
    id: 10,
    name: "Kolonel Laut (S/W) Dwi Soesi, S.E., M.A.P.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Laut (S/W) (TNI AL)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523110",
    phone: "0812-1001-0010",
    email: "dwi.soesilawati@kemhan.go.id",
    subjects: ["Akuntansi Pemerintah & Pelaporan Keuangan", "Sistem Perbendaharaan Negara", "Perencanaan Penganggaran Pertahanan", "Manajemen Keuangan Pertahanan"]
  },
  {
    id: 11,
    name: "Kolonel Caj (K) Dr. Sri Iswati, S.Pd., M.Si.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Caj (K) (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523111",
    phone: "0812-1001-0011",
    email: "sri.iswati@kemhan.go.id",
    subjects: ["Manajemen SDM Pertahanan", "Pengembangan Kompetensi ASN & Militer", "Penilaian Kinerja Pegawai", "Psikologi Kepemimpinan"]
  },
  {
    id: 12,
    name: "Kolonel Cba (K) L. Febriyanty, S.Pd., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Cba (K) (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523112",
    phone: "0812-1001-0012",
    email: "lili.febriyanty@kemhan.go.id",
    subjects: ["Manajemen Rantai Pasok Pertahanan", "Pengendalian Logistik Kemhan", "Manajemen Sarana Prasarana", "Manajemen Pelayanan Publik"]
  },
  {
    id: 13,
    name: "Kolonel Cke Arif Yudi Sachariyanto",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Cke (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523113",
    phone: "0812-1001-0013",
    email: "arif.yudi@kemhan.go.id",
    subjects: ["Pemanfaatan TI", "Perang Elektronika & Siber", "Infrastruktur Jaringan Komunikasi Pertahanan", "Manajemen Operasional"]
  },
  {
    id: 14,
    name: "Kolonel Laut Dr. R. Suryoko H., S.T., M.M., M.Tr.Hanla.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Kolonel Laut (S) (TNI AL)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523114",
    phone: "0812-1001-0014",
    email: "rademtus.suryoko@kemhan.go.id",
    subjects: ["Manajemen Risiko Pertahanan", "Perencanaan Strategis Jangka Panjang", "Metodologi Penelitian Manajemen", "Akuntabilitas Kinerja"]
  },
  {
    id: 15,
    name: "Pembina Utama Muda IV/c Suhendra, S.I.P., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Pembina Utama Muda IV/c (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 196805121994031001",
    phone: "0812-1001-0015",
    email: "suhendra@kemhan.go.id",
    subjects: ["Reformasi Birokrasi Kemhan & TNI", "Kebijakan Publik Pertahanan", "Etika Pemerintahan & Integritas", "Manajemen Perubahan Sektor Publik"]
  },
  {
    id: 16,
    name: "Pembina IV/a Hari Widodo, S.Pd., M.Si.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Salemba",
    rankTitle: "Pembina IV/a (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 197108151996031002",
    phone: "0812-1001-0016",
    email: "hari.widodo@kemhan.go.id",
    subjects: ["Metodologi Pembelajaran Orang Dewasa (Andragogi)", "Desain Kurikulum & Silabus Pelatihan", "Evaluasi Pembelajaran Berbasis Kompetensi", "Teknik Presentasi & Fasilitasi"]
  },
  {
    id: 17,
    name: "Penata Tk. I III/d Sutikno, S.A.P., M.A.P.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Salemba",
    rankTitle: "Penata Tk. I III/d (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 197904122002121003",
    phone: "0812-1001-0017",
    email: "sutikno@kemhan.go.id",
    subjects: ["Sistem Merit & Manajemen ASN", "Penyusunan Analisis Jabatan & ABK", "Standar Kompetensi Jabatan", "Pelayanan Publik Prima"]
  },
  {
    id: 18,
    name: "Penata Tk. I III/d Afri, S.Kom., M.M.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Salemba",
    rankTitle: "Penata Tk. I III/d (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 198207182006041004",
    phone: "0812-1001-0018",
    email: "afriyanto@kemhan.go.id",
    subjects: ["Sistem Informasi Manajemen Kepegawaian (SIMPEG)", "Tata Kelola SPBE Kemhan", "Literasi Digital ASN Pertahanan", "Pemanfaatan TI"]
  },
  {
    id: 19,
    name: "Penata III/c Asep Ridwan, S.A.P., M.A.P.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Salemba",
    rankTitle: "Penata III/c (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 198103252005011005",
    phone: "0812-1001-0019",
    email: "asep.ridwan@kemhan.go.id",
    subjects: ["Penyusunan SAKIP & LAKIP", "Indikator Kinerja Utama (IKU)", "Perjanjian Kinerja Sektor Pertahanan", "Pengawasan & Evaluasi Program"]
  },
  {
    id: 20,
    name: "Penata Tk. I III/d Lamsari Intan Margaretha, S.E., M.M.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Salemba",
    rankTitle: "Penata Tk. I III/d (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 198402142008122006",
    phone: "0812-1001-0020",
    email: "lamsari.intan@kemhan.go.id",
    subjects: ["Pengelolaan BMN Berbasis Aplikasi", "Pertanggungjawaban Keuangan Negara", "Pengendalian Internal Pemerintah (SPIP)", "Manajemen Keuangan Pertahanan"]
  },
  {
    id: 21,
    name: "Penata Tk. I III/d Dr. Juwita, S.H., M.H.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Salemba",
    rankTitle: "Penata Tk. I III/d (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 198011202005022007",
    phone: "0812-1001-0021",
    email: "juwita.hukum@kemhan.go.id",
    subjects: ["Hukum Administrasi Negara & Disiplin PNS", "Penyusunan Peraturan Perundang-undangan (Legal Drafting)", "Pencegahan Korupsi & Gratifikasi", "Anti Korupsi & Good Governance"]
  },

  // ================= WILAYAH PONDOK LABU (No. 23 - 66 Sesuai Dokumen Resmi BPSDM Han Kemhan) =================
  {
    id: 23,
    name: "Kolonel Cpl Alexander, A.Md.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Cpl (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523123",
    phone: "0812-1002-0023",
    email: "alexander.cpl@kemhan.go.id",
    subjects: ["Pemeliharaan & Kesiapan Alutsista", "Manajemen Pergudangan Amunisi", "Logistik Peralatan Militer", "Standar Mutu Peralatan Pertahanan"]
  },
  {
    id: 24,
    name: "Kolonel Sus Juni Kurniawati, S.Sos., M.I.Kom., M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Sus (TNI AU)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523124",
    phone: "0812-1002-0024",
    email: "juni.kurniawati@kemhan.go.id",
    subjects: ["Manajemen Komunikasi Publik & Media Relations", "Komunikasi Krisis Pertahanan", "Public Speaking Kepemimpinan", "Kepemimpinan Transformatif"]
  },
  {
    id: 25,
    name: "Kolonel Caj A. Sodiq, S.Ag.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Caj (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523125",
    phone: "0812-1002-0025",
    email: "ahmad.sodiq@kemhan.go.id",
    subjects: ["Pembinaan Mental Ideologi & Karakter Prajurit", "Etika Kepemimpinan Berbasis Nilai Moral", "Wawasan Kebangsaan & Moderasi", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 26,
    name: "Kolonel Inf Pilon Simanjorang",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523126",
    phone: "0812-1002-0026",
    email: "pilon.simanjorang@kemhan.go.id",
    subjects: ["Strategi Pertahanan Matra Darat", "Manajemen Krisis & Kontinjensi", "Kepemimpinan Taktis Lapangan", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 27,
    name: "Kolonel Laut (S) Yocke M. T., S.T., M.Tr.Hanla.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Laut (S) (TNI AL)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523127",
    phone: "0812-1002-0027",
    email: "yocke.tondeas@kemhan.go.id",
    subjects: ["Logistik Maritim Terintegrasi", "Pengendalian Anggaran Pertahanan Laut", "Manajemen Kontrak Pertahanan", "Akuntabilitas Kinerja"]
  },
  {
    id: 28,
    name: "Kolonel Inf Agus, S.I.P., M.Si.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523128",
    phone: "0812-1002-0028",
    email: "agus.inf@kemhan.go.id",
    subjects: ["Sejarah Perjuangan Bangsa & Sishanneg", "Kepemimpinan Nilai-nilai Kejuangan", "Ketahanan Wilayah Pertahanan", "Wawasan Kebangsaan"]
  },
  {
    id: 29,
    name: "Kolonel Kal Hasan Bisri, S.E.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Kal (TNI AU)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523129",
    phone: "0812-1002-0029",
    email: "hasan.bisri@kemhan.go.id",
    subjects: ["Manajemen Aset Penerbangan & Logistik", "Pengadaan Material Alpalhankam", "Pengawasan Fisik Pergudangan Kemhan", "Manajemen Logistik Pertahanan"]
  },
  {
    id: 30,
    name: "Kolonel Cke Henri Panggabean, S.Pd., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Cke (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523130",
    phone: "0812-1002-0030",
    email: "henri.panggabean@kemhan.go.id",
    subjects: ["Pemanfaatan TI", "Keamanan Jaringan Komunikasi Terpadu", "Manajemen Komunikasi", "Teknik Siber & Sandi"]
  },
  {
    id: 31,
    name: "Kolonel Inf Triono Prijo P., M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523131",
    phone: "0812-1002-0031",
    email: "triono.prijo@kemhan.go.id",
    subjects: ["Kepemimpinan Lapangan & Teritorial", "Pemberdayaan Wilayah Pertahanan", "Manajemen Konflik Sosial", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 32,
    name: "Kolonel Inf Cok Harwinto",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523132",
    phone: "0812-1002-0032",
    email: "cok.harwinto@kemhan.go.id",
    subjects: ["Bela Negara dalam Perspektif Sishanneg", "Kepemimpinan Strategis Pertahanan", "Dinamika Kelompok (DK) / Outbound", "Wawasan Kebangsaan"]
  },
  {
    id: 33,
    name: "Kolonel Inf Sugeng Purwiyono, S.Sos., M.A.P.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523133",
    phone: "0812-1002-0033",
    email: "sugeng.purwiyono@kemhan.go.id",
    subjects: ["Minu TNI & Tata Naskah Dinas Kemhan", "Kepemimpinan Pelayanan Administrasi", "Pengawasan Melekat Sektor Pertahanan", "Etika Pemerintahan & Integritas"]
  },
  {
    id: 34,
    name: "Kolonel Laut (KH/W) Niken S., S.T., M.Tr.Hanla., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Laut (KH/W) (TNI AL)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523134",
    phone: "0812-1002-0034",
    email: "niken.saraswati@kemhan.go.id",
    subjects: ["Sistem Informasi Geografis (SIG) Pertahanan", "Teknologi Kelautan & Keamanan Pesisir", "Pemanfaatan TI", "Manajemen Proyek Teknologi Pertahanan"]
  },
  {
    id: 35,
    name: "Kolonel Caj M. Abdusy S., M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Caj (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523135",
    phone: "0812-1002-0035",
    email: "abdusy.syukur@kemhan.go.id",
    subjects: ["Manajemen Pola Karier Pertahanan", "Administrasi Personel Terpadu", "Kepemimpinan Beretika", "Etika Profesi ASN"]
  },
  {
    id: 36,
    name: "Kolonel Lek Henri Fahrizal, S.E.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Lek (TNI AU)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523136",
    phone: "0812-1002-0036",
    email: "henri.farizal@kemhan.go.id",
    subjects: ["Pemanfaatan TI", "Teknologi Pertahanan", "Manajemen Siber", "Sistem Navigasi & Penginderaan Jauh"]
  },
  {
    id: 37,
    name: "Kolonel Kal Tjandra A., S.E., M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Kal (TNI AU)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523137",
    phone: "0812-1002-0037",
    email: "tjandra.ariwibowo@kemhan.go.id",
    subjects: ["Manajemen Logistik Pertahanan", "Akuntabilitas Kinerja", "Perencanaan Logistik Wilayah", "Pengelolaan Pengadaan Pertahanan"]
  },
  {
    id: 38,
    name: "Kolonel Sus Dr. Abdurrahim, M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Sus (TNI AU)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523138",
    phone: "0812-1002-0038",
    email: "abdur.rahim@kemhan.go.id",
    subjects: ["Manajemen Strategis", "Akuntabilitas Kinerja", "Wawasan Kebangsaan", "Evaluasi Kinerja Organisasi Pertahanan"]
  },
  {
    id: 39,
    name: "Kolonel Kav Dr. Janpristiwandi, S.Sos., M.Han.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Kav (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523139",
    phone: "0812-1002-0039",
    email: "janpristiwandi@kemhan.go.id",
    subjects: ["Kepemimpinan Transformatif", "Bela Negara dalam Perspektif Sishanneg", "Manajemen Operasi Tempur & Latihan", "Studi Strategis Kawasan"]
  },
  {
    id: 40,
    name: "Kolonel Inf Suparman, S.Pd., M.I.P.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Inf (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523140",
    phone: "0812-1002-0040",
    email: "suparman.inf@kemhan.go.id",
    subjects: ["Analisis Kebijakan Pertahanan", "Ketahanan Sosial & Wilayah", "Kepemimpinan Strategis Pertahanan", "Wawasan Kebangsaan"]
  },
  {
    id: 41,
    name: "Kolonel Cke Ade J., S.Sos., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Cke (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523141",
    phone: "0812-1002-0041",
    email: "ade.jaelani@kemhan.go.id",
    subjects: ["Komunikasi Pertahanan", "Pemanfaatan TI", "Manajemen Operasional", "Pengamanan Informasi Rahasia Negara"]
  },
  {
    id: 42,
    name: "Kolonel Cku (K) Leni H., S.E., M.M.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Cku (K) (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523142",
    phone: "0812-1002-0042",
    email: "leni.hendriani@kemhan.go.id",
    subjects: ["Perbendaharaan Militer", "Akuntansi Biaya Pertahanan", "Audit Kepatuhan Anggaran Kemhan", "Manajemen Keuangan Pertahanan"]
  },
  {
    id: 43,
    name: "Kolonel Caj (K) Dr. Muliani, S.Pd., M.Pd.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Caj (K) (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523143",
    phone: "0812-1002-0043",
    email: "muliani.caj@kemhan.go.id",
    subjects: ["Pengembangan Bahan Ajar & Kurikulum", "Inovasi Pembelajaran Aparatur", "Evaluasi Program Pelatihan", "Manajemen SDM Pertahanan"]
  },
  {
    id: 44,
    name: "Kolonel Laut (T) Erick Hendro",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Kolonel Laut (T) (TNI AL)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523144",
    phone: "0812-1002-0044",
    email: "erick.hendro@kemhan.go.id",
    subjects: ["Manajemen Pemeliharaan Kapal Perang (KRI)", "Teknologi Material Pertahanan Laut", "Keselamatan Kerja Bengkel & Fasilitas", "Manajemen Sarana Prasarana"]
  },
  {
    id: 45,
    name: "Letkol Cku Andi Sunra, S.E., Ak.",
    positionTitle: "Widyaiswara Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Letkol Cku (TNI AD)",
    category: "Militer",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523145",
    phone: "0812-1002-0045",
    email: "andi.sunra@kemhan.go.id",
    subjects: ["Akuntansi Pemerintahan Akrual", "Pemeriksaan Keuangan Intern (APIP)", "Pengelolaan Kas Negara", "Manajemen Keuangan Pertahanan"]
  },
  {
    id: 46,
    name: "Letkol Inf Dedi H., S.E., M.Ak.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Pondok Labu",
    rankTitle: "Letkol Inf (TNI AD)",
    category: "Militer",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523146",
    phone: "0812-1002-0046",
    email: "dedi.haryanto@kemhan.go.id",
    subjects: ["Penyusunan Anggaran Berbasis Kinerja", "Analisis Biaya Satuan Pertahanan", "Pengawasan Intern Satker Kemhan", "Akuntabilitas Kinerja"]
  },
  {
    id: 47,
    name: "Letkol Inf Darmaji, S.T., S.H.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Pondok Labu",
    rankTitle: "Letkol Inf (TNI AD)",
    category: "Militer",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NRP 523147",
    phone: "0812-1002-0047",
    email: "darmaji.inf@kemhan.go.id",
    subjects: ["Hukum Humaniter & HAM dalam Operasi", "Disiplin Prajurit & Hukum Militer", "Kepemimpinan Taktis Lapangan", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 48,
    name: "Pembina Tk. I IV/b Rochman, S.E., M.M.",
    positionTitle: "APN Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Pembina Tk. I IV/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 197405101999031008",
    phone: "0812-1002-0048",
    email: "rochman.apn@kemhan.go.id",
    subjects: ["Pengadaan Barang dan Jasa Pemerintah (PBJ)", "Tata Kelola Pengadaan Khusus Alpalhankam", "Manajemen Kontrak Konstruksi & Logistik", "Pengelolaan BMN"]
  },
  {
    id: 49,
    name: "Pembina Tk. I IV/b Sapto M., S.H., M.H.",
    positionTitle: "APN Ahli Madya",
    location: "Wilayah Pondok Labu",
    rankTitle: "Pembina Tk. I IV/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Madya",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 197509122000031009",
    phone: "0812-1002-0049",
    email: "sapto.m@kemhan.go.id",
    subjects: ["Mitigasi Risiko Hukum Pengadaan Barang/Jasa", "Penyusunan Dokumen Pemilihan & Kontrak", "Etika & Anti Fraud dalam PBJ", "Anti Korupsi & Good Governance"]
  },
  {
    id: 50,
    name: "Pembina IV/a M. Ikhsan, S.H., M.M.",
    positionTitle: "Widyaiswara Ahli Muda",
    location: "Wilayah Pondok Labu",
    rankTitle: "Pembina IV/a (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Muda",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 197608242001121010",
    phone: "0812-1002-0050",
    email: "ikhsan.hukum@kemhan.go.id",
    subjects: ["Advokasi Hukum & Sengketa Tata Usaha Negara", "Regulasi Pengelolaan Kepegawaian", "Etika Aparatur Pertahanan", "Penyusunan SOP & Tata Kerja"]
  },
  {
    id: 51,
    name: "Penata Muda Tk. I III/b Vidia Ulfa Mareta, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199303122020122011",
    phone: "0812-1002-0051",
    email: "vidia.ulfa@kemhan.go.id",
    subjects: ["Bahasa Inggris Militer & Diplomasi Pertahanan", "Teknik Penulisan Naskah Akademis", "Komunikasi Antar Budaya Pertahanan", "Metode Pengajaran Bahasa Asing"]
  },
  {
    id: 52,
    name: "Penata Muda Tk. I III/b Riani Tustia Dewi, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199205162020122012",
    phone: "0812-1002-0052",
    email: "riani.tustia@kemhan.go.id",
    subjects: ["Pengembangan Media Pembelajaran Digital", "Pemanfaatan Learning Management System (LMS)", "Microlearning untuk Pelatihan Pertahanan", "Pemanfaatan TI"]
  },
  {
    id: 53,
    name: "Penata Muda Tk. I III/b Stefanis A., M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199401182020122013",
    phone: "0812-1002-0053",
    email: "stefanis.anggelia@kemhan.go.id",
    subjects: ["Penyusunan Instrumen Evaluasi Pembelajaran", "Desain Pengalaman Belajar Interaktif", "Fasilitasi Diskusi Kasus & Roleplay", "Metodologi Pembelajaran Orang Dewasa (Andragogi)"]
  },
  {
    id: 54,
    name: "Penata Muda Tk. I III/b Hanum Midya Syahrina, M.Psi.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199507202020122014",
    phone: "0812-1002-0054",
    email: "hanum.midya@kemhan.go.id",
    subjects: ["Psikologi Organisasi & Dinamika Kelompok", "Manajemen Stres & Ketahanan Mental Aparatur", "Asesmen Kompetensi Kepribadian", "Dinamika Kelompok (DK) / Outbound"]
  },
  {
    id: 55,
    name: "Penata Muda Tk. I III/b Hendra Komara, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199109042020121015",
    phone: "0812-1002-0055",
    email: "hendra.komara@kemhan.go.id",
    subjects: ["Pengelolaan Kelas Daring & Blended Learning", "Teknik Fasilitasi Pelatihan Jarak Jauh", "Pemanfaatan AI dalam Pembelajaran", "Pemanfaatan TI"]
  },
  {
    id: 56,
    name: "Penata Muda Tk. I III/b Imtiyaz Fawa’ida, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199602282020122016",
    phone: "0812-1002-0056",
    email: "imtiyaz.fawaida@kemhan.go.id",
    subjects: ["Pengukuran Efektivitas Diklat (Kirkpatrick Model)", "Penyusunan Rubrik Penilaian Kinerja Peserta", "Analisis Kebutuhan Pelatihan (AKP/TNA)", "Desain Kurikulum & Silabus Pelatihan"]
  },
  {
    id: 57,
    name: "Penata Muda Tk. I III/b Novinda Parantika, S.Tr.Sn., M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199511102020122017",
    phone: "0812-1002-0057",
    email: "novinda.parantika@kemhan.go.id",
    subjects: ["Desain Komunikasi Visual untuk Materi Diklat", "Pembuatan Modul Interaktif & Infografis", "Branding & Publikasi Lembaga Diklat", "Teknik Presentasi & Fasilitasi"]
  },
  {
    id: 58,
    name: "Penata Muda Tk. I III/b Aulia Febliana Chaniago, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199408152020122018",
    phone: "0812-1002-0058",
    email: "aulia.febliana@kemhan.go.id",
    subjects: ["Manajemen Mutu Pelatihan Aparatur (ISO 9001)", "Administrasi Akademik Diklat", "Standar Akreditasi Lembaga Pelatihan", "Manajemen Pelayanan Publik"]
  },
  {
    id: 59,
    name: "Penata Muda Tk. I III/b Wela Hasmaida, S.Pd., M.Ed.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199312052020122019",
    phone: "0812-1002-0059",
    email: "wela.hasmaida@kemhan.go.id",
    subjects: ["Komparasi Sistem Diklat Pertahanan Internasional", "Inovasi Metodologi Pengajaran Terapan", "Literasi Akademik & Publikasi Ilmiah", "Metodologi Pembelajaran Orang Dewasa (Andragogi)"]
  },
  {
    id: 60,
    name: "Penata Muda Tk. I III/b Eko Wahyono Tikno, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199208222020121020",
    phone: "0812-1002-0060",
    email: "eko.wahyono@kemhan.go.id",
    subjects: ["Produksi Video Pembelajaran Diklat", "Gamifikasi & Kuis Interaktif Pelatihan", "Pengelolaan Studio Rekaman Badiklat", "Pemanfaatan TI"]
  },
  {
    id: 61,
    name: "Penata Muda Tk. I III/b Daiatul Istiqomah, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199504192020122021",
    phone: "0812-1002-0061",
    email: "daiatul.istiqomah@kemhan.go.id",
    subjects: ["Etika Profesi ASN & Core Values BerAKHLAK", "Pelayanan Publik Inklusif & Ramah Pengguna", "Karakter & Disiplin Aparatur Sipil", "Anti Korupsi & Good Governance"]
  },
  {
    id: 62,
    name: "Penata Muda Tk. I III/b Bernadeta Intan Hanto Purwantari, S.Psi., M.Psi.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan / Puskom SDM Han BPSDM Han",
    nipNrp: "NIP 199409152020122022",
    phone: "0812-1002-0062",
    email: "bernadeta.intan@kemhan.go.id",
    subjects: ["Psikologi Pendidikan & Pengembangan Talenta", "Berpikir Kreatif dan Inovasi Pelayanan Publik", "Fasilitasi Pembelajaran Dasar", "Dinamika Kelompok (DK) / Outbound"]
  },
  {
    id: 63,
    name: "Penata Muda Tk. I III/b Miftahul Alam Al Waro’, S.Ag., M.Si.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199305142020121023",
    phone: "0812-1002-0063",
    email: "miftahul.alam@kemhan.go.id",
    subjects: ["Pembinaan Mental & Nilai Moral ASN", "Etika Profesi ASN & Core Values BerAKHLAK", "Wawasan Kebangsaan & Moderasi Beragama", "Bela Negara dalam Perspektif Sishanneg"]
  },
  {
    id: 64,
    name: "Penata Muda Tk. I III/b Yenni Kusuma Mawarsi, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199406182020122024",
    phone: "0812-1002-0064",
    email: "yenni.kusuma@kemhan.go.id",
    subjects: ["Metodologi Pembelajaran Orang Dewasa (Andragogi)", "Pengembangan Bahan Ajar & Modul Diklat", "Fasilitasi Pembelajaran Dasar", "Teknik Presentasi & Komunikasi Efektif"]
  },
  {
    id: 65,
    name: "Penata Muda Tk. I III/b Kingkin Rizki Amalia",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199508212020122025",
    phone: "0812-1002-0065",
    email: "kingkin.rizki@kemhan.go.id",
    subjects: ["Pengembangan Media Pembelajaran Digital", "Pelayanan Publik Inklusif & Prima", "Administrasi Akademik Diklat", "Tata Kelola Naskah Dinas & Kearsipan"]
  },
  {
    id: 66,
    name: "Penata Muda Tk. I III/b Lulu Fatihatul Uyun, M.Pd.",
    positionTitle: "Widyaiswara Ahli Pertama",
    location: "Wilayah Pondok Labu",
    rankTitle: "Penata Muda Tk. I III/b (PNS Kemhan)",
    category: "Sipil (PNS)",
    grade: "Pertama",
    department: "Puspimjemenhan BPSDM Han Kemhan RI",
    nipNrp: "NIP 199603142020122026",
    phone: "0812-1002-0066",
    email: "lulu.fatihatul@kemhan.go.id",
    subjects: ["Penyusunan Instrumen Evaluasi Pembelajaran", "Inovasi Pembelajaran & Microlearning", "Desain Kurikulum & Silabus Pelatihan", "Dinamika Kelompok (DK) / Outbound"]
  }
];

export function normalizeWiName(name: string): string {
  return (name || '')
    .replace(/[\u2018\u2019\u02BC`']/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
}

// Urutan resmi terbaru 65 Widyaiswara & APN Puspimjemenhan BPSDM Han Kemhan RI (TA 2027)
export const OFFICIAL_WI_NAME_ORDER: string[] = [
  "Kolonel Laut (T) Erick Hendro",
  "Kolonel Inf Ady Surya",
  "Kolonel Pas Syamsul Hilal, S.Pd., M.Han.",
  "Kolonel Laut (S) Dawinto",
  "Kolonel Laut (S/W) Dwi Soesi, S.E., M.A.P.",
  "Kolonel Inf Drs. Toto G., M.Han.",
  "Kolonel Caj (K) Dr. Sri Iswati, S.Pd., M.Si.",
  "Kolonel Arh A. Saiful W., S.I.P.",
  "Kolonel Inf Pilon Simanjorang",
  "Kolonel Kal Tjandra A., S.E., M.Han.",
  "Kolonel Laut (S) Yocke M. T., S.T., M.Tr.Hanla.",
  "Kolonel Inf Agus, S.I.P., M.Si.",
  "Kolonel Caj M. Abdusy S., M.Han.",
  "Kolonel Caj (K) Dr. Muliani, S.Pd., M.Pd.",
  "Kolonel Cku (K) Leni H., S.E., M.M.",
  "Kolonel Lek Henri Fahrizal, S.E.",
  "Kolonel Kav Dr. Janpristiwandi, S.Sos., M.Han.",
  "Kolonel Sus Dr. Abdurrahim, M.Han.",
  "Kolonel Cpl Alexander, A.Md.",
  "Kolonel Inf Triono Prijo P., M.Han.",
  "Kolonel Laut (KH/W) Niken S., S.T., M.Tr.Hanla., M.M.",
  "Kolonel Sus Juni Kurniawati, S.Sos., M.I.Kom., M.Han.",
  "Kolonel Kal Hasan Bisri, S.E.",
  "Kolonel Inf Suparman, S.Pd., M.I.P.",
  "Kolonel Caj A. Sodiq, S.Ag.",
  "Kolonel Cke Arif Yudi Sachariyanto",
  "Kolonel Sus H. M. Taufik, S.Kom., M.Si.",
  "Kolonel Inf Cok Harwinto",
  "Kolonel Inf Sugeng Purwiyono, S.Sos., M.A.P.",
  "Kolonel Laut Dr. R. Suryoko H., S.T., M.M., M.Tr.Hanla.",
  "Kolonel Arh R. Novi Setiana, S.I.P.",
  "Kolonel Cke Ade J., S.Sos., M.M.",
  "Kolonel Cke Dwi Agus, S.E., M.M.",
  "Kolonel Cba (K) L. Febriyanty, S.Pd., M.M.",
  "Kolonel Cke Henri Panggabean, S.Pd., M.M.",
  "Kolonel Laut (KH) Donny G. P., S.Pi., M.Tr.Hanla., M.M.",
  "Letkol Inf Dedi H., S.E., M.Ak.",
  "Letkol Cku Andi Sunra, S.E., Ak.",
  "Letkol Inf Darmaji, S.T., S.H.",
  "Pembina Utama Muda IV/c Suhendra, S.I.P., M.M.",
  "Pembina Tk. I IV/b Sapto M., S.H., M.H.",
  "Pembina Tk. I IV/b Rochman, S.E., M.M.",
  "Pembina IV/a Hari Widodo, S.Pd., M.Si.",
  "Pembina IV/a M. Ikhsan, S.H., M.M.",
  "Penata Tk. I III/d Lamsari Intan Margaretha, S.E., M.M.",
  "Penata Tk. I III/d Sutikno, S.A.P., M.A.P.",
  "Penata Tk. I III/d Afri, S.Kom., M.M.",
  "Penata Tk. I III/d Dr. Juwita, S.H., M.H.",
  "Penata III/c Asep Ridwan, S.A.P., M.A.P.",
  "Penata Muda Tk. I III/b Novinda Parantika, S.Tr.Sn., M.Pd.",
  "Penata Muda Tk. I III/b Riani Tustia Dewi, M.Pd.",
  "Penata Muda Tk. I III/b Stefanis A., M.Pd.",
  "Penata Muda Tk. I III/b Hanum Midya Syahrina, M.Psi.",
  "Penata Muda Tk. I III/b Hendra Komara, M.Pd.",
  "Penata Muda Tk. I III/b Imtiyaz Fawa’ida, M.Pd.",
  "Penata Muda Tk. I III/b Wela Hasmaida, S.Pd., M.Ed.",
  "Penata Muda Tk. I III/b Daiatul Istiqomah, M.Pd.",
  "Penata Muda Tk. I III/b Eko Wahyono Tikno, M.Pd.",
  "Penata Muda Tk. I III/b Aulia Febliana Chaniago, M.Pd.",
  "Penata Muda Tk. I III/b Miftahul Alam Al Waro’, S.Ag., M.Si.",
  "Penata Muda Tk. I III/b Bernadeta Intan Hanto Purwantari, S.Psi., M.Psi.",
  "Penata Muda Tk. I III/b Yenni Kusuma Mawarsi, M.Pd.",
  "Penata Muda Tk. I III/b Kingkin Rizki Amalia",
  "Penata Muda Tk. I III/b Lulu Fatihatul Uyun, M.Pd.",
  "Penata Muda Tk. I III/b Vidia Ulfa Mareta, M.Pd."
];

const OFFICIAL_WI_ORDER_INDEX = new Map<string, number>(
  OFFICIAL_WI_NAME_ORDER.map((name, idx) => [normalizeWiName(name), idx])
);

const OFFICIAL_WI_CANONICAL_NAME = new Map<string, string>(
  OFFICIAL_WI_NAME_ORDER.map(name => [normalizeWiName(name), name])
);

export const LECTURERS_DATA: Lecturer[] = [...RAW_LECTURERS_DATA]
  .map(lec => {
    const canonical = OFFICIAL_WI_CANONICAL_NAME.get(normalizeWiName(lec.name));
    return canonical && canonical !== lec.name ? { ...lec, name: canonical } : lec;
  })
  .sort((a, b) => {
    const idxA = OFFICIAL_WI_ORDER_INDEX.get(normalizeWiName(a.name));
    const idxB = OFFICIAL_WI_ORDER_INDEX.get(normalizeWiName(b.name));
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return a.id - b.id;
  });

// Matriks Keterkaitan Mata Kuliah / Pelatihan ke Nama Pengampu
export const SUBJECT_MATRICES: Record<string, string[]> = (() => {
  const map: Record<string, string[]> = {};
  LECTURERS_DATA.forEach(lec => {
    lec.subjects.forEach(subj => {
      if (!map[subj]) map[subj] = [];
      if (!map[subj].includes(lec.name)) map[subj].push(lec.name);
    });
  });
  return map;
})();

// Resolve a subject string from Google Form or legacy storage to one or more canonical split subjects
export function resolveSubjectsFromProgram(
  programId: number,
  rawSubject: string,
  preferLegacy = true
): string[] {
  return expandSubjectToCanonical(programId, rawSubject, preferLegacy);
}

export function resolveSubjectFromProgram(programId: number, rawSubject: string): string {
  const expanded = resolveSubjectsFromProgram(programId, rawSubject, true);
  return expanded[0] || rawSubject.trim();
}

export function matchLecturerIdFromName(rawName: string): number | null {
  const cleanCore = (s: string) =>
    s
      .split(',')[0] // Buang gelar akademis di belakang koma (S.Pd., M.Si., S.Ag., M.Han., dll.)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const normFull = rawName.toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
  const norm = cleanCore(rawName);
  if (!norm) return null;

  // Extract distinctive core name tokens (ignoring rank/title/degree noise)
  const ignoreTokens = new Set([
    'kolonel', 'letkol', 'mayor', 'kapten', 'pembina', 'utama', 'muda', 'madya', 'pertama',
    'penata', 'penda', 'tk', 'iv', 'iii', 'ii', '1', 'a', 'b', 'c', 'd', 'e', 'k', 't', 's',
    'arh', 'inf', 'sus', 'caj', 'cba', 'cke', 'cpl', 'cku', 'kav', 'kal', 'lek', 'pas', 'laut',
    'kh', 'w', 'dr', 'drs', 'dra', 'h', 'm', 'r', 'sip', 'mm', 'msi', 'mpd', 'mh', 'sh', 'se',
    'st', 'akom', 'skom', 'map', 'mip', 'mhan', 'mpsi', 'spsi', 'psi', 'med', 'mkom', 'mikom',
    'mak', 'ak', 'tr', 'mtr', 'hanla', 'spd', 'sap', 'sag', 'ssos', 'str', 'sn', 'strsn', 'amd',
    'pd', 'kom', 'sos', 'hum', 'ap', 'han', 'si', 'ag', 'ed', 'pi', 'ip', 'al'
  ]);

  let bestId: number | null = null;
  let bestScore = 0;

  const inputWords = norm.split(' ').filter(w => w.length >= 2 && !ignoreTokens.has(w));

  for (const lec of LECTURERS_DATA) {
    const lecFull = lec.name.toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
    const lecNorm = cleanCore(lec.name);
    if (lecFull === normFull || lecNorm === norm) return lec.id;
    const lecWords = lecNorm.split(' ').filter(w => w.length >= 2 && !ignoreTokens.has(w));
    const matches = inputWords.filter(w => lecWords.includes(w));
    if (matches.length > bestScore) {
      bestScore = matches.length;
      bestId = lec.id;
    }
  }

  return bestScore > 0 ? bestId : null;
}

function parseFormTimestampToIsoDate(ts: string): string {
  const m = ts.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return '2026-12-09';
}

export function applyGoogleFormRecordToPreference(
  record: GoogleFormResponseRecord,
  basePref: LecturerPreference,
  lecturer: Lecturer
): LecturerPreference {
  const enrichedPrefForScoring: LecturerPreference = {
    ...basePref,
    certificationCategories: record.certificationCategories,
    certificationDetails: record.certificationDetails,
    workHistoryFields: record.workHistoryFields,
    workHistorySummary: record.workHistorySummary,
    moduleReadiness: record.moduleReadiness,
    specialAssignmentRoles: record.specialAssignmentRoles
  };

  const mappedSelections: ProgramSubjectChoice[] = record.selectedPrograms
    .map(sel => {
      const prog = TRAINING_PROGRAMS.find(p => p.id === sel.programId);
      const resolvedAll = Array.from(
        new Set(
          sel.rawSubjects
            .flatMap(rs => resolveSubjectsFromProgram(sel.programId, rs, true))
            .filter(Boolean)
        )
      );
      if (!prog || resolvedAll.length === 0) return null;

      // Sort by combined JF Grade suitability + Certification/Competency alignment so Subject 1 & Subject 2 prioritize best proportional fit
      const sortedForGrade = [...resolvedAll].sort((a, b) => {
        const sa = evaluateSubjectSuitabilityForGrade(a, lecturer.grade, prog);
        const sb = evaluateSubjectSuitabilityForGrade(b, lecturer.grade, prog);
        const rv = (m: string) => (m === 'EXACT' ? 300 : m === 'COMPATIBLE' ? 120 : 0);
        const ca = evaluateCertificationAndCompetencyAlignment(a, prog, lecturer, enrichedPrefForScoring);
        const cb = evaluateCertificationAndCompetencyAlignment(b, prog, lecturer, enrichedPrefForScoring);
        return (rv(sb.matchLevel) + cb.score) - (rv(sa.matchLevel) + ca.score);
      });

      return {
        programId: prog.id,
        programCode: prog.code,
        programName: prog.name,
        subject1: sortedForGrade[0],
        subject2: sortedForGrade[1] || undefined,
        allSelectedSubjects: resolvedAll
      } as ProgramSubjectChoice;
    })
    .filter((x): x is ProgramSubjectChoice => x !== null);

  // If respondent submitted profile/certifications/roles without selecting specific [XX] diklat columns,
  // retain baseline JF-aligned recommendations as fallback while marking Form Submitted
  const finalSelectedPrograms = mappedSelections.length > 0 ? mappedSelections : basePref.selectedPrograms;

  // Rank priority subjects across selected programs by JF grade + certification/competency fit
  const rankedPrioritySubjects = finalSelectedPrograms
    .map(sp => {
      const prog = TRAINING_PROGRAMS.find(p => p.id === sp.programId);
      const suit = evaluateSubjectSuitabilityForGrade(sp.subject1, lecturer.grade, prog);
      const certAlign = evaluateCertificationAndCompetencyAlignment(sp.subject1, prog, lecturer, enrichedPrefForScoring);
      const gradePts = suit.matchLevel === 'EXACT' ? 300 : suit.matchLevel === 'COMPATIBLE' ? 120 : 0;
      return { subject: sp.subject1, score: gradePts + certAlign.score };
    })
    .sort((a, b) => b.score - a.score)
    .map(x => x.subject);

  const allChosenFlat = finalSelectedPrograms.flatMap(sp => sp.allSelectedSubjects || [sp.subject1, sp.subject2].filter(Boolean) as string[]);
  const primarySubject = rankedPrioritySubjects[0] || allChosenFlat[0] || basePref.primarySubject;
  const secondarySubject = rankedPrioritySubjects[1] || allChosenFlat[1] || basePref.secondarySubject;
  const tertiarySubject = rankedPrioritySubjects[2] || allChosenFlat[2] || basePref.tertiarySubject;

  // Derive dominant preferredCategory from chosen programs if any
  let derivedCategory = basePref.preferredCategory;
  if (mappedSelections.length > 0) {
    const firstProg = TRAINING_PROGRAMS.find(p => p.id === mappedSelections[0].programId);
    if (firstProg?.category) {
      derivedCategory = firstProg.category;
    }
  }

  // Derive readinessStatus from moduleReadiness
  let readinessStatus: LecturerPreference['readinessStatus'] = 'Siap Penuh';
  if (record.moduleReadiness.toLowerCase().includes('pemutakhiran')) {
    readinessStatus = 'Siap Bersyarat';
  } else if (record.moduleReadiness.toLowerCase().includes('dari awal')) {
    readinessStatus = 'Perlu Pendampingan';
  }

  // Compose combined certifications text
  const certSummaryParts: string[] = [];
  if (record.certificationCategories.length > 0) {
    certSummaryParts.push(record.certificationCategories.join('; '));
  }
  if (record.certificationDetails && !['-', 'ada', 'belum ada', '1111'].includes(record.certificationDetails.toLowerCase())) {
    certSummaryParts.push(`Rincian: ${record.certificationDetails}`);
  }

  // Compose enriched notes
  const noteParts: string[] = [];
  if (record.moduleReadiness) noteParts.push(`Kesiapan Hanjar: ${record.moduleReadiness}`);
  if (record.specialAssignmentRoles.length > 0) noteParts.push(`Kesediaan Peran: ${record.specialAssignmentRoles.join(', ')}`);
  if (record.workHistorySummary && !['-', 'tidak ada', '1111'].includes(record.workHistorySummary.toLowerCase())) {
    noteParts.push(`Riwayat Jabatan: ${record.workHistorySummary}`);
  }
  if (record.notes && !['-', 'nihil', '11111'].includes(record.notes.toLowerCase())) {
    noteParts.push(`Catatan WI: ${record.notes}`);
  }

  const targetQuota = mappedSelections.length >= 4 ? 3 : Math.max(2, Math.min(3, mappedSelections.length || basePref.targetQuota));

  return {
    ...basePref,
    selectedPrograms: finalSelectedPrograms,
    primarySubject,
    secondarySubject,
    tertiarySubject,
    preferredCategory: derivedCategory,
    preferredPrograms: finalSelectedPrograms.map(sp => sp.programCode || `DIKLAT-${sp.programId}`),
    readinessStatus,
    targetQuota,
    certifications: certSummaryParts.length > 0 ? certSummaryParts.join(' | ') : basePref.certifications,
    notes: noteParts.length > 0 ? noteParts.join(' • ') : basePref.notes,
    updatedAt: parseFormTimestampToIsoDate(record.timestamp),
    submissionSource: 'Mandiri (Online Form)',
    isFormSubmitted: true,
    formTimestamp: record.timestamp,
    jabatanForm: record.jabatanForm,
    certificationCategories: record.certificationCategories,
    certificationDetails: record.certificationDetails,
    workHistoryFields: record.workHistoryFields,
    workHistorySummary: record.workHistorySummary,
    moduleReadiness: record.moduleReadiness,
    specialAssignmentRoles: record.specialAssignmentRoles
  };
}

// Helper to construct realistic initial preferences with dynamic selectedPrograms aligned to each WI's JF Grade (Pertama, Muda, Madya)
// AND overridden by verified Google Form responses (46 unique WI/APN respondents)
function createInitialDefaultPreferences(): Record<number, LecturerPreference> {
  const prefs: Record<number, LecturerPreference> = {};
  const tni = LECTURERS_DATA.filter(l => l.category === 'Militer');
  const sipil = LECTURERS_DATA.filter(l => l.category === 'Sipil (PNS)');
  const pCount = TRAINING_PROGRAMS.length; // 43 programs

  const pickSubjectsForGrade = (prog: TrainingProgram, grade: string, seedIdx: number): { subject1: string; subject2?: string } => {
    const allSubjs = getProgramSubjects(prog);
    if (allSubjs.length === 0) return { subject1: 'Materi Utama Diklat' };

    const ranked = [...allSubjs].sort((a, b) => {
      const sa = evaluateSubjectSuitabilityForGrade(a, grade, prog);
      const sb = evaluateSubjectSuitabilityForGrade(b, grade, prog);
      const rankScore = (m: 'EXACT' | 'COMPATIBLE' | 'MISMATCH') => (m === 'EXACT' ? 3 : m === 'COMPATIBLE' ? 2 : 1);
      return rankScore(sb.matchLevel) - rankScore(sa.matchLevel);
    });

    const subject1 = ranked[seedIdx % Math.min(2, ranked.length)] || ranked[0];
    const remaining = ranked.filter(s => s !== subject1);
    const subject2 = remaining.length > 0 ? remaining[0] : undefined;
    return { subject1, subject2 };
  };

  // Militer / TNI (39 Widyaiswara): distribute 2-3 program choices evenly across 43 programs aligned to JF Grade
  tni.forEach((lec, idx) => {
    const isSalemba = lec.location === 'Wilayah Salemba';
    const quota = (idx % 3 === 0 || lec.grade === 'Utama') ? 3 : 2;
    const chosenProgs: TrainingProgram[] = [];

    for (let k = 0; k < quota; k++) {
      const pIdx = (idx * 2 + k * 14 + (isSalemba ? 0 : 5)) % pCount;
      chosenProgs.push(TRAINING_PROGRAMS[pIdx]);
    }

    const selectedPrograms: ProgramSubjectChoice[] = chosenProgs.map((prog, pIdx) => {
      const { subject1, subject2 } = pickSubjectsForGrade(prog, lec.grade, pIdx);
      return {
        programId: prog.id,
        programCode: prog.code,
        programName: prog.name,
        subject1,
        subject2
      };
    });

    const std = getWiGradeStandard(lec.grade);

    prefs[lec.id] = {
      lecturerId: lec.id,
      selectedPrograms,
      primarySubject: selectedPrograms[0]?.subject1 || lec.subjects[0] || 'Kepemimpinan Strategis Pertahanan',
      secondarySubject: selectedPrograms[0]?.subject2 || selectedPrograms[1]?.subject1 || lec.subjects[1] || 'Bela Negara Pertahanan',
      tertiarySubject: lec.subjects[2] || 'Etika Profesi Pertahanan',
      preferredCategory: 'Kepemimpinan',
      preferredPrograms: selectedPrograms.map(sp => sp.programCode || `DIKLAT-${sp.programId}`),
      preferredMethods: ['Klasikal', 'Blended Learning'],
      preferredLocation: isSalemba ? 'Kampus Badiklat Salemba' : 'Kampus Pondok Labu',
      availableQuarters: ['TW I', 'TW II', 'TW III', 'TW IV'],
      readinessStatus: 'Siap Penuh',
      targetQuota: quota,
      notes: `${std.fullTitle} • Ranah: ${std.shortBadge} • Target Luaran: ${std.luaranOutput}`,
      certifications: ['ToT Widyaiswara Badiklat Kemhan', 'Sertifikasi Lemhannas / Sesko'],
      submissionSource: 'Mandiri WI',
      isFormSubmitted: false,
      updatedAt: '2027-01-15'
    };
  });

  // Sipil / PNS Kemhan (26 Widyaiswara): distribute 2-3 program choices evenly across 43 programs aligned to JF Grade
  sipil.forEach((lec, idx) => {
    const isSalemba = lec.location === 'Wilayah Salemba';
    const quota = (idx % 2 === 0 || lec.grade === 'Utama') ? 3 : 2;
    const chosenProgs: TrainingProgram[] = [];

    for (let k = 0; k < quota; k++) {
      const pIdx = (idx * 2 + k * 16 + (isSalemba ? 1 : 7)) % pCount;
      chosenProgs.push(TRAINING_PROGRAMS[pIdx]);
    }

    const selectedPrograms: ProgramSubjectChoice[] = chosenProgs.map((prog, pIdx) => {
      const { subject1, subject2 } = pickSubjectsForGrade(prog, lec.grade, pIdx);
      return {
        programId: prog.id,
        programCode: prog.code,
        programName: prog.name,
        subject1,
        subject2
      };
    });

    const std = getWiGradeStandard(lec.grade);

    prefs[lec.id] = {
      lecturerId: lec.id,
      selectedPrograms,
      primarySubject: selectedPrograms[0]?.subject1 || lec.subjects[0] || 'Manajemen Pelayanan Publik Pertahanan',
      secondarySubject: selectedPrograms[0]?.subject2 || selectedPrograms[1]?.subject1 || lec.subjects[1] || 'Tata Kelola & Akuntabilitas ASN',
      tertiarySubject: lec.subjects[2] || 'Etika Profesi ASN & Core Values BerAKHLAK',
      preferredCategory: lec.grade === 'Pertama' ? 'Workshop & TOT' : 'Manajemen',
      preferredPrograms: selectedPrograms.map(sp => sp.programCode || `DIKLAT-${sp.programId}`),
      preferredMethods: ['Klasikal', 'Blended Learning'],
      preferredLocation: isSalemba ? 'Kampus Badiklat Salemba' : 'Kampus Pondok Labu',
      availableQuarters: ['TW I', 'TW II', 'TW III', 'TW IV'],
      readinessStatus: 'Siap Penuh',
      targetQuota: quota,
      notes: `${std.fullTitle} • Ranah: ${std.shortBadge} • Target Luaran: ${std.luaranOutput}`,
      certifications: ['ToT Metodologi Pelatihan BNSP', 'Sertifikasi Pengampu Kompetensi ASN'],
      submissionSource: 'Mandiri WI',
      isFormSubmitted: false,
      updatedAt: '2027-01-15'
    };
  });

  // Override with real Google Form survey responses
  GOOGLE_FORM_RESPONSES.forEach(record => {
    const lec = LECTURERS_DATA.find(l => l.id === record.lecturerId);
    const basePref = prefs[record.lecturerId];
    if (lec && basePref) {
      prefs[record.lecturerId] = applyGoogleFormRecordToPreference(record, basePref, lec);
    }
  });

  return prefs;
}

export const DEFAULT_LECTURER_PREFERENCES: Record<number, LecturerPreference> = createInitialDefaultPreferences();

const STORAGE_KEY_PREFERENCES = 'sim_diklat_lecturer_preferences_v17_katalog2027_split';
const PREV_STORAGE_KEY_PREFERENCES = 'sim_diklat_lecturer_preferences_v16_65wi_8f00cb75';

function migrateCodedSubjectLine(raw: string | undefined, preferLegacy: boolean): string | undefined {
  if (!raw || !raw.trim()) return raw;
  const expanded = expandAnyLegacySubject(raw, preferLegacy);
  return expanded[0] || raw;
}

function healAndMigratePreferencesMap(
  parsed: Record<number, LecturerPreference>,
  preferLegacy: boolean
): { merged: Record<number, LecturerPreference>; healed: boolean } {
  const merged: Record<number, LecturerPreference> = { ...DEFAULT_LECTURER_PREFERENCES, ...parsed };
  const programById = new Map(TRAINING_PROGRAMS.map(p => [p.id, p]));
  let healed = false;

  for (const key of Object.keys(merged)) {
    const pref = merged[Number(key)];
    if (!pref) continue;
    let prefChanged = false;
    let nextSelected = pref.selectedPrograms;

    if (Array.isArray(pref.selectedPrograms)) {
      nextSelected = pref.selectedPrograms.map(choice => {
        const canonicalProg = programById.get(choice.programId);
        let choiceChanged = false;
        let programName = choice.programName;
        let programCode = choice.programCode;
        if (canonicalProg && (programName !== canonicalProg.name || programCode !== canonicalProg.code)) {
          programName = canonicalProg.name;
          programCode = canonicalProg.code;
          choiceChanged = true;
        }

        const exp1 = choice.subject1 ? resolveSubjectsFromProgram(choice.programId, choice.subject1, preferLegacy) : [];
        const exp2 = choice.subject2 ? resolveSubjectsFromProgram(choice.programId, choice.subject2, preferLegacy) : [];
        const expAll = Array.isArray(choice.allSelectedSubjects)
          ? Array.from(
              new Set(
                choice.allSelectedSubjects
                  .flatMap(s => resolveSubjectsFromProgram(choice.programId, s, preferLegacy))
                  .filter(Boolean)
              )
            )
          : undefined;

        const combined = Array.from(new Set([...exp1, ...exp2, ...(expAll || [])].filter(Boolean)));
        const nextS1 = exp1[0] || combined[0] || choice.subject1;
        const nextS2 =
          exp2.find(s => s !== nextS1) ||
          combined.find(s => s !== nextS1) ||
          undefined;
        const nextAll = expAll
          ? expAll
          : combined.length > 2 || (choice.subject1 && exp1.length > 1) || (choice.subject2 && exp2.length > 1)
          ? combined
          : undefined;

        if (nextS1 !== choice.subject1 || nextS2 !== choice.subject2) {
          choiceChanged = true;
        }
        const prevAllKey = (choice.allSelectedSubjects || []).join('||');
        const nextAllKey = (nextAll || []).join('||');
        if (prevAllKey !== nextAllKey) {
          choiceChanged = true;
        }

        if (!choiceChanged) return choice;
        prefChanged = true;
        return {
          ...choice,
          programName,
          programCode,
          subject1: nextS1,
          subject2: nextS2,
          allSelectedSubjects: nextAll
        };
      });
    }

    const nextPrimary = migrateCodedSubjectLine(pref.primarySubject, preferLegacy) || pref.primarySubject;
    const nextSecondary = migrateCodedSubjectLine(pref.secondarySubject, preferLegacy) || pref.secondarySubject;
    const nextTertiary = migrateCodedSubjectLine(pref.tertiarySubject, preferLegacy);
    if (
      nextPrimary !== pref.primarySubject ||
      nextSecondary !== pref.secondarySubject ||
      nextTertiary !== pref.tertiarySubject
    ) {
      prefChanged = true;
    }

    if (prefChanged) {
      healed = true;
      merged[Number(key)] = {
        ...pref,
        selectedPrograms: nextSelected,
        primarySubject: nextPrimary,
        secondarySubject: nextSecondary,
        tertiarySubject: nextTertiary
      };
    }
  }

  return { merged, healed };
}

export function getStoredLecturerPreferences(): Record<number, LecturerPreference> {
  if (typeof window === 'undefined') return DEFAULT_LECTURER_PREFERENCES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFERENCES);
    if (!raw) {
      const prevRaw = localStorage.getItem(PREV_STORAGE_KEY_PREFERENCES);
      if (prevRaw) {
        try {
          const prevParsed = JSON.parse(prevRaw);
          if (prevParsed && typeof prevParsed === 'object') {
            const { merged } = healAndMigratePreferencesMap(prevParsed, true);
            localStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(merged));
            return merged;
          }
        } catch {
          // Fall through to clean defaults
        }
      }
      localStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(DEFAULT_LECTURER_PREFERENCES));
      return DEFAULT_LECTURER_PREFERENCES;
    }
    const parsed = JSON.parse(raw);
    const { merged, healed } = healAndMigratePreferencesMap(parsed, false);
    if (healed) {
      localStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(merged));
    }
    return merged;
  } catch (e) {
    console.error('Failed to read preferences from storage', e);
    return DEFAULT_LECTURER_PREFERENCES;
  }
}

export function replaceLecturerPreferencesMap(nextMap: Record<number, LecturerPreference>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(nextMap));
  } catch (e) {
    console.error('Failed to replace preferences in storage', e);
  }
}

export function saveLecturerPreference(pref: LecturerPreference): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getStoredLecturerPreferences();
    current[pref.lecturerId] = {
      ...pref,
      updatedAt: new Date().toISOString().split('T')[0]
    };
    localStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(current));
  } catch (e) {
    console.error('Failed to write preference to storage', e);
  }
}

export function importGoogleFormCsvResponses(csvText: string): {
  updatedCount: number;
  matchedNames: string[];
  preferences: Record<number, LecturerPreference>;
} {
  const records = parseGoogleFormCsvWithMatcher(csvText, matchLecturerIdFromName);
  const current = getStoredLecturerPreferences();
  const matchedNames: string[] = [];

  records.forEach(record => {
    const lec = LECTURERS_DATA.find(l => l.id === record.lecturerId);
    const basePref = current[record.lecturerId] || DEFAULT_LECTURER_PREFERENCES[record.lecturerId];
    if (lec && basePref) {
      current[record.lecturerId] = applyGoogleFormRecordToPreference(record, basePref, lec);
      matchedNames.push(lec.name);
    }
  });

  if (typeof window !== 'undefined' && records.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(current));
    } catch (e) {
      console.error('Failed to persist imported Google Form CSV preferences', e);
    }
  }

  return {
    updatedCount: records.length,
    matchedNames,
    preferences: current
  };
}

export function resetDefaultLecturerPreferences(): Record<number, LecturerPreference> {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(DEFAULT_LECTURER_PREFERENCES));
  }
  return DEFAULT_LECTURER_PREFERENCES;
}

// ============================================================================
// PEMATERI EKSTERNAL (DI LUAR SATKER PUSPIMJEMENHAN BPSDM HAN KEMHAN RI)
// ============================================================================
export interface ExternalSpeaker {
  id: number; // >= 901
  name: string;
  rankTitle: string;
  institution: string; // Satker / Instansi Asal di luar Puspimjemenhan BPSDM Han Kemhan RI
  specialization: string;
  subjects: string[];
  phone: string;
  email: string;
}

function pickCanonicalExternalSubject(programId: number, needle: string): string {
  const prog = TRAINING_PROGRAMS.find(p => p.id === programId);
  if (!prog) return needle;
  const all = getProgramSubjects(prog);
  const normNeedle = needle.trim().toLowerCase().replace(/\s+/g, ' ');
  const strip = (s: string) =>
    s
      .trim()
      .replace(/^\d{2}_\d{2}\s*[-–—]\s*/, '')
      .replace(/^(?:\[[^\]]+\]\s*)+/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  const exact = all.find(s => strip(s) === normNeedle);
  if (exact) return exact;
  const partial = all.find(s => strip(s).includes(normNeedle));
  if (partial) return partial;
  return all[0] || needle;
}

export const DEFAULT_EXTERNAL_SPEAKERS: ExternalSpeaker[] = [
  {
    id: 901,
    name: "Pemateri Satker BSSN RI (Badan Siber dan Sandi Negara)",
    rankTitle: "Tim Pengajar / Narasumber Satker BSSN RI",
    institution: "BSSN RI (Badan Siber dan Sandi Negara)",
    specialization: "Cyber Defence, SOC Analyst, Kriptografi & Digital Forensik",
    subjects: [
      pickCanonicalExternalSubject(16, "Pengamanan Data/Kriptografi"),
      pickCanonicalExternalSubject(16, "Pengantar Digital Forensik"),
      pickCanonicalExternalSubject(16, "Mengumpulkan Informasi yang Diperlukan untuk Pengujian Keamanan Siber (Information Gathering) #UK1 JPT"),
      pickCanonicalExternalSubject(22, "Menganalisis Log pada Security Operations Center (SOC)"),
      pickCanonicalExternalSubject(26, "Tanggapan Insiden Siber")
    ],
    phone: "Satker BSSN RI",
    email: "humas@bssn.go.id"
  },
  {
    id: 902,
    name: "Pemateri Satker LAN RI (Lembaga Administrasi Negara)",
    rankTitle: "Tim Pengajar / Narasumber Satker LAN RI",
    institution: "LAN RI (Lembaga Administrasi Negara)",
    specialization: "Kebijakan Pelatihan Kepemimpinan (PKA/PKP), Latsar CPNS & Reformasi Birokrasi",
    subjects: [
      pickCanonicalExternalSubject(7, "Ceramah Kebijakan PKP"),
      pickCanonicalExternalSubject(12, "Ceramah Kebijakan PKA"),
      pickCanonicalExternalSubject(13, "Kebijakan Pelatihan Dasar CPNS"),
      pickCanonicalExternalSubject(15, "Ceramah Isu Strategis dan Kepemimpinan Kinerja Organisasi")
    ],
    phone: "Satker LAN RI",
    email: "humas@lan.go.id"
  },
  {
    id: 903,
    name: "Pemateri Satker LKPP RI (Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah)",
    rankTitle: "Tim Pengajar / Narasumber Satker LKPP RI",
    institution: "LKPP RI (Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah)",
    specialization: "Manajemen Pengadaan Barang/Jasa Pemerintah (PBJP Level-1) & Supply Chain",
    subjects: [
      pickCanonicalExternalSubject(27, "Pengantar Pengadaan Barang/Jasa Pemerintah"),
      pickCanonicalExternalSubject(27, "Perencanaan Pengadaan Barang/Jasa Pemerintah Level-1"),
      pickCanonicalExternalSubject(27, "Latihan Praktik/Simulasi Pengadaan Barang/Jasa Pemerintah"),
      pickCanonicalExternalSubject(27, "Ujian Sertifikasi Keahlian Pengadaan Barang/Jasa")
    ],
    phone: "Satker LKPP RI",
    email: "layanan@lkpp.go.id"
  },
  {
    id: 904,
    name: "Pemateri Satker RSPAD Gatot Soebroto / Puskes TNI",
    rankTitle: "Tim Pengajar / Narasumber Satker RSPAD & Puskes TNI",
    institution: "RSPAD Gatot Soebroto / Puskes TNI",
    specialization: "Basic Neuro Life Support (BNLS), Emergency Nursing & K3 Rumah Sakit (K3RS)",
    subjects: [
      pickCanonicalExternalSubject(4, "Tatalaksana kedaruratan pada pasien stroke"),
      pickCanonicalExternalSubject(4, "Tatalaksana Peningkatan Tekanan Intrakranial"),
      pickCanonicalExternalSubject(19, "Penerapan Sistem Manajemen K3 di Fasyankes"),
      pickCanonicalExternalSubject(28, "Bantuan Hidup Dasar (BHD)")
    ],
    phone: "Satker RSPAD / Puskes TNI",
    email: "diklat@rspadgs.mil.id"
  },
  {
    id: 905,
    name: "Pemateri Satker Kementerian Keuangan RI (Ditjen Perbendaharaan & DJKN)",
    rankTitle: "Tim Pengajar / Narasumber Satker Kemenkeu RI",
    institution: "Kementerian Keuangan RI (Ditjen Perbendaharaan & DJKN)",
    specialization: "SPAN, SAKTI, SAIBA, SIMAK BMN, SIMAN & Perbendaharaan Keuangan Negara",
    subjects: [
      pickCanonicalExternalSubject(9, "Perbendaharaan Keuangan Negara"),
      pickCanonicalExternalSubject(31, "Sistem Akuntansi Instansi Berbasis Akrual (SAIBA)"),
      pickCanonicalExternalSubject(32, "SPAN dan SAKTI"),
      pickCanonicalExternalSubject(38, "Sistem Informasi Manajemen Aset Negara (SIMAN)")
    ],
    phone: "Satker Kemenkeu RI",
    email: "kemenkeu.prime@kemenkeu.go.id"
  },
  {
    id: 906,
    name: "Pemateri Satker ANRI (Arsip Nasional Republik Indonesia)",
    rankTitle: "Tim Pengajar / Narasumber Satker ANRI",
    institution: "ANRI (Arsip Nasional Republik Indonesia)",
    specialization: "Tata Kelola Arsip Dinamis, Arsip Statis, JRA & Pembinaan Fungsional Arsiparis",
    subjects: [
      pickCanonicalExternalSubject(39, "Kebijakan Kearsipan Nasional"),
      pickCanonicalExternalSubject(39, "Pengelolaan Arsip Elektronik"),
      pickCanonicalExternalSubject(39, "Alih Media Arsip")
    ],
    phone: "Satker ANRI",
    email: "info@anri.go.id"
  },
  {
    id: 907,
    name: "Pemateri Satker BPS RI (Badan Pusat Statistik)",
    rankTitle: "Tim Pengajar / Narasumber Satker BPS RI",
    institution: "BPS RI (Badan Pusat Statistik)",
    specialization: "Satu Data Indonesia, Statistik Sektoral, GSBPM, Metadata (MS-Keg, MS-Var, MS-Ind)",
    subjects: [
      pickCanonicalExternalSubject(25, "Kebijakan Statistik Sektoral dan Satu Data Indonesia"),
      pickCanonicalExternalSubject(25, "Standar Data, Metadata, dan Kode Referensi"),
      pickCanonicalExternalSubject(29, "Kebijakan Satu Data Indonesia dan Tata Kelola Statistik Sektoral"),
      pickCanonicalExternalSubject(29, "Konsep dan Penerapan Standar Data Statistik (SDS)")
    ],
    phone: "Satker BPS RI",
    email: "bpshq@bps.go.id"
  },
  {
    id: 908,
    name: "Pemateri Satker BKN RI (Badan Kepegawaian Negara)",
    rankTitle: "Tim Pengajar / Narasumber Satker BKN RI",
    institution: "BKN RI (Badan Kepegawaian Negara)",
    specialization: "Assessment Center, Jabatan Fungsional Assessor SDM Aparatur & Manajemen ASN",
    subjects: [
      pickCanonicalExternalSubject(6, "Kebijakan Manajemen ASN"),
      pickCanonicalExternalSubject(6, "Pengantar Assessment Center dan Psikologi"),
      pickCanonicalExternalSubject(36, "Pengantar Assessment Center dan Psikologi")
    ],
    phone: "Satker BKN RI",
    email: "humas@bkn.go.id"
  },
  {
    id: 909,
    name: "Pemateri Satker Lemhannas RI (Lembaga Ketahanan Nasional)",
    rankTitle: "Tim Pengajar / Narasumber Satker Lemhannas RI",
    institution: "Lemhannas RI (Lembaga Ketahanan Nasional)",
    specialization: "Geopolitik Global & Indo-Pasifik, Ketahanan Nasional & Wawasan Kebangsaan Eksekutif",
    subjects: [
      pickCanonicalExternalSubject(2, "Konsep dasar dan teori geopolitik"),
      pickCanonicalExternalSubject(2, "Persaingan kekuatan besar dan dinamika kawasan Indo-Pasifik"),
      pickCanonicalExternalSubject(34, "Manajemen Strategi Pertahanan")
    ],
    phone: "Satker Lemhannas RI",
    email: "humas@lemhannas.go.id"
  },
  {
    id: 910,
    name: "Pemateri Satker BPKP RI / Itjen Kemhan RI",
    rankTitle: "Tim Pengajar / Narasumber Satker BPKP RI & Itjen Kemhan RI",
    institution: "BPKP RI / Itjen Kemhan RI",
    specialization: "Standar Audit APIP, Manajemen Risiko, SAKIP/LAKIP, TP/TGR & Anti Korupsi",
    subjects: [
      pickCanonicalExternalSubject(9, "Standar Audit Aparat Pengawasan Intern Pemerintah (APIP)"),
      pickCanonicalExternalSubject(9, "Tuntutan Perbendaharaan dan Tuntutan Ganti Rugi (TP/TGR)"),
      pickCanonicalExternalSubject(40, "Analisis dan Penilaian Risiko (Risk Analysis & Evaluation)")
    ],
    phone: "Satker BPKP RI / Itjen Kemhan",
    email: "humas@bpkp.go.id"
  },
  {
    id: 911,
    name: "Pemateri Satker BRIN (Badan Riset dan Inovasi Nasional)",
    rankTitle: "Tim Pengajar / Narasumber Satker BRIN",
    institution: "BRIN (Badan Riset dan Inovasi Nasional)",
    specialization: "Machine Learning dengan R, Big Data Analytics, Metodologi Litbang & ORSA",
    subjects: [
      pickCanonicalExternalSubject(10, "Operations Research System Analysis (ORSA)"),
      pickCanonicalExternalSubject(37, "Audit IT"),
      pickCanonicalExternalSubject(41, "Teknik-Teknik Machine Learning"),
      pickCanonicalExternalSubject(41, "Teknik-Teknik Lanjutan Machine Learning")
    ],
    phone: "Satker BRIN",
    email: "ppid@brin.go.id"
  },
  {
    id: 912,
    name: "Pemateri Satker Kementerian Kesehatan RI (Kemenkes RI)",
    rankTitle: "Tim Pengajar / Narasumber Satker Kemenkes RI",
    institution: "Kementerian Kesehatan RI (Kemenkes RI)",
    specialization: "Kebijakan Kemenkes Kegawatdaruratan, Etikolegal Keperawatan & K3 Fasyankes",
    subjects: [
      pickCanonicalExternalSubject(4, "Etikolegal Keperawatan"),
      pickCanonicalExternalSubject(19, "Kebijakan K3"),
      pickCanonicalExternalSubject(28, "Kebijakan Kementerian Kesehatan tentang Kegawatdaruratan")
    ],
    phone: "Satker Kemenkes RI",
    email: "halo@kemkes.go.id"
  }
];

const STORAGE_KEY_EXTERNAL_SPEAKERS = 'sim_diklat_external_speakers_v3_katalog2027_split';
const PREV_STORAGE_KEY_EXTERNAL_SPEAKERS = 'sim_diklat_external_speakers_v2_satker';

function migrateExternalSpeakerSubjects(subjects: string[], preferLegacy: boolean): string[] {
  return Array.from(
    new Set(
      (subjects || []).flatMap(raw => expandAnyLegacySubject(raw || '', preferLegacy))
    )
  );
}

export function getStoredExternalSpeakers(): ExternalSpeaker[] {
  if (typeof window === 'undefined') return DEFAULT_EXTERNAL_SPEAKERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EXTERNAL_SPEAKERS);
    if (!raw) {
      let initial = [...DEFAULT_EXTERNAL_SPEAKERS];
      const prevRaw = localStorage.getItem(PREV_STORAGE_KEY_EXTERNAL_SPEAKERS);
      if (prevRaw) {
        try {
          const prevParsed = JSON.parse(prevRaw);
          if (Array.isArray(prevParsed)) {
            const custom = prevParsed
              .filter((s: ExternalSpeaker) => s && typeof s.id === 'number' && s.id >= 913)
              .map((s: ExternalSpeaker) => ({
                ...s,
                subjects: migrateExternalSpeakerSubjects(s.subjects, true)
              }));
            if (custom.length > 0) initial = [...initial, ...custom];
          }
        } catch {
          // Ignore malformed legacy external speakers
        }
      }
      localStorage.setItem(STORAGE_KEY_EXTERNAL_SPEAKERS, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_EXTERNAL_SPEAKERS;
    }
    let changed = false;
    const healed = parsed.map((s: ExternalSpeaker) => {
      if (!s || !Array.isArray(s.subjects)) return s;
      const nextSubjects = migrateExternalSpeakerSubjects(s.subjects, false);
      if (nextSubjects.join('||') !== s.subjects.join('||')) {
        changed = true;
        return { ...s, subjects: nextSubjects };
      }
      return s;
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEY_EXTERNAL_SPEAKERS, JSON.stringify(healed));
    }
    return healed;
  } catch (e) {
    console.error('Failed to read external speakers from storage', e);
    return DEFAULT_EXTERNAL_SPEAKERS;
  }
}

export function saveExternalSpeaker(speaker: Omit<ExternalSpeaker, 'id'> & { id?: number }): ExternalSpeaker {
  const current = getStoredExternalSpeakers();
  const nextId = speaker.id || (current.reduce((max, s) => Math.max(max, s.id), 900) + 1);
  const newSpeaker: ExternalSpeaker = {
    ...speaker,
    id: nextId
  };
  const existingIdx = current.findIndex(s => s.id === nextId);
  if (existingIdx >= 0) {
    current[existingIdx] = newSpeaker;
  } else {
    current.push(newSpeaker);
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_EXTERNAL_SPEAKERS, JSON.stringify(current));
  }
  return newSpeaker;
}
