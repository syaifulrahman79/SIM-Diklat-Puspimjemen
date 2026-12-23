// Single source of truth untuk acuan hukum & audit kepatuhan
// Permen PANRB Nomor 42 Tahun 2021 tentang Jabatan Fungsional Widyaiswara
// Berita Negara Republik Indonesia Tahun 2021 Nomor 1037 (diundangkan 13 September 2021)

export type WiGradeKey = 'Pertama' | 'Muda' | 'Madya' | 'Utama';

export const WI_GRADE_ORDER: WiGradeKey[] = ['Pertama', 'Muda', 'Madya', 'Utama'];

export const WI_GRADE_RANK: Record<WiGradeKey, number> = {
  Pertama: 1,
  Muda: 2,
  Madya: 3,
  Utama: 4,
};

export const PERMEN_PANRB_42_META = {
  shortTitle: 'Permen PANRB No. 42 Tahun 2021',
  fullTitle:
    'Peraturan Menteri Pendayagunaan Aparatur Negara dan Reformasi Birokrasi Republik Indonesia Nomor 42 Tahun 2021 tentang Jabatan Fungsional Widyaiswara',
  bnri: 'Berita Negara RI Tahun 2021 Nomor 1037',
  enactedDate: '1 September 2021',
  enactedBy: 'Tjahjo Kumolo (Menteri PANRB)',
  promulgatedDate: '13 September 2021',
  promulgatedBy: 'Benny Riyanto (Dirjen Peraturan Perundang-undangan Kemenkumham)',
  revokedRegulation: 'Permen PANRB Nomor 22 Tahun 2014 (BNRI Tahun 2014 Nomor 1068)',
  revokedPasal: 'Pasal 58',
  category: 'Jabatan Fungsional Kategori Keahlian — Rumpun Pendidikan Lainnya (Pasal 4 & 5)',
  pdfUrl: '/assets/aistudio/Permen_PANRB_No._42_Tahun_2021_0a82718b.pdf',
  pdfFileName: 'Permen_PANRB_No._42_Tahun_2021.pdf',
  pdfPageCount: 66,
  pdfScope: 'Batang tubuh Pasal 1 s.d. Pasal 59 (tanpa Lampiran I–IV)',
  hasLampiranInPdf: false,
} as const;

export const AK_JP_RATE_DISCLAIMER =
  'Berkas PDF resmi yang dilampirkan (66 halaman) hanya memuat batang tubuh Pasal 1–59 tanpa Lampiran I–IV. Nilai AK per JP di bawah ini adalah koefisien simulasi referensi Lampiran I yang dapat disesuaikan secara manual agar selaras dengan dokumen Lampiran I resmi atau konversi SKP instansi.';

export const REGULATORY_SCOPE_NOTE =
  'Secara hukum (Pasal 3), JF Widyaiswara merupakan jabatan karier PNS; di lingkungan Puspimjemenhan Kemhan (39 WI Militer dan 26 WI PNS), seluruh 65 WI diaudit menggunakan standar yang seragam ini dengan opsi filter kategori Militer/PNS.';

export interface Permen42GradeSpec {
  grade: WiGradeKey;
  rank: number;
  letter: 'a' | 'b' | 'c' | 'd';
  fullTitle: string;
  englishTitle: string;
  pasal5Ref: string;
  pasal8Ref: string;
  manajerialScope: string;
  teknisSoskulLevel: 'Dasar' | 'Lanjutan' | 'Menengah' | 'Tinggi';
  trainingScopeSummary: string;
  butirCount: number;
  targetAkTahunan: number; // Pasal 24 ayat (1)
  targetAkPemeliharaan: number; // Pasal 25 ayat (1) & (2)
  maxAkTahunan: number; // Pasal 27 ayat (2) — 150% dari Pasal 24
  maxAkPemeliharaan: number; // Pasal 27 ayat (2) — 150% dari Pasal 25
  profesiWajibNaikJenjang: number; // Pasal 37 ayat (4)
  profesiWajibNote: string;
  maxAgePerpindahan: string; // Pasal 15 ayat (1) huruf h
}

export const PERMEN42_GRADES: Record<WiGradeKey, Permen42GradeSpec> = {
  Pertama: {
    grade: 'Pertama',
    rank: 1,
    letter: 'a',
    fullTitle: 'Widyaiswara Ahli Pertama',
    englishTitle: 'Assistant Trainer',
    pasal5Ref: 'Pasal 5 ayat (2) huruf a',
    pasal8Ref: 'Pasal 8 ayat (1) huruf a',
    manajerialScope: 'Pelatihan Dasar Calon PNS (Latsar CPNS)',
    teknisSoskulLevel: 'Dasar',
    trainingScopeSummary:
      'Latsar CPNS, Pelatihan Jabatan Fungsional sesuai jenjang, Pelatihan teknis tingkat dasar, dan Pelatihan sosial kultural tingkat dasar.',
    butirCount: 26,
    targetAkTahunan: 12.5,
    targetAkPemeliharaan: 10,
    maxAkTahunan: 18.75,
    maxAkPemeliharaan: 15,
    profesiWajibNaikJenjang: 0,
    profesiWajibNote: 'Tidak diwajibkan batas minimal AK pengembangan profesi (naik ke Ahli Muda).',
    maxAgePerpindahan: '53 tahun',
  },
  Muda: {
    grade: 'Muda',
    rank: 2,
    letter: 'b',
    fullTitle: 'Widyaiswara Ahli Muda',
    englishTitle: 'Junior Trainer',
    pasal5Ref: 'Pasal 5 ayat (2) huruf b',
    pasal8Ref: 'Pasal 8 ayat (1) huruf b',
    manajerialScope: 'Pelatihan Manajerial bagi Pejabat Pengawas (PKP)',
    teknisSoskulLevel: 'Lanjutan',
    trainingScopeSummary:
      'Pelatihan manajerial bagi pejabat pengawas (PKP), Pelatihan Jabatan Fungsional sesuai jenjang, Pelatihan teknis tingkat lanjutan, dan Pelatihan sosial kultural tingkat lanjutan.',
    butirCount: 26,
    targetAkTahunan: 25,
    targetAkPemeliharaan: 20,
    maxAkTahunan: 37.5,
    maxAkPemeliharaan: 30,
    profesiWajibNaikJenjang: 6,
    profesiWajibNote: 'Wajib 6 AK pengembangan profesi untuk naik ke Ahli Madya (Pasal 37 ayat 4a).',
    maxAgePerpindahan: '53 tahun',
  },
  Madya: {
    grade: 'Madya',
    rank: 3,
    letter: 'c',
    fullTitle: 'Widyaiswara Ahli Madya',
    englishTitle: 'Senior Trainer',
    pasal5Ref: 'Pasal 5 ayat (2) huruf c',
    pasal8Ref: 'Pasal 8 ayat (1) huruf c',
    manajerialScope: 'Pelatihan Manajerial bagi Pejabat Administrator (PKA)',
    teknisSoskulLevel: 'Menengah',
    trainingScopeSummary:
      'Pelatihan manajerial bagi pejabat administrator (PKA), Pelatihan Jabatan Fungsional sesuai jenjang, Pelatihan teknis tingkat menengah, dan Pelatihan sosial kultural tingkat menengah.',
    butirCount: 29,
    targetAkTahunan: 37.5,
    targetAkPemeliharaan: 30,
    maxAkTahunan: 56.25,
    maxAkPemeliharaan: 45,
    profesiWajibNaikJenjang: 12,
    profesiWajibNote: 'Wajib 12 AK pengembangan profesi untuk naik ke Ahli Utama (Pasal 37 ayat 4b).',
    maxAgePerpindahan: '55 tahun',
  },
  Utama: {
    grade: 'Utama',
    rank: 4,
    letter: 'd',
    fullTitle: 'Widyaiswara Ahli Utama',
    englishTitle: 'Prime Trainer',
    pasal5Ref: 'Pasal 5 ayat (2) huruf d',
    pasal8Ref: 'Pasal 8 ayat (1) huruf d',
    manajerialScope: 'Pelatihan Manajerial bagi Pejabat Pimpinan Tinggi (PKN)',
    teknisSoskulLevel: 'Tinggi',
    trainingScopeSummary:
      'Pelatihan manajerial bagi pejabat pimpinan tinggi (PKN), Pelatihan Jabatan Fungsional sesuai jenjang, Pelatihan teknis tingkat tinggi, dan Pelatihan sosial kultural tingkat tinggi.',
    butirCount: 30,
    targetAkTahunan: 50,
    targetAkPemeliharaan: 25,
    maxAkTahunan: 75,
    maxAkPemeliharaan: 37.5,
    profesiWajibNaikJenjang: 0,
    profesiWajibNote: 'Wajib orasi ilmiah paling lambat 1 tahun sejak ditetapkan sebagai Ahli Utama (Pasal 38).',
    maxAgePerpindahan: '60 thn (JPT) / 63 thn (JF Utama lain)',
  },
};

export const PERMEN42_GRADE_LIST: Permen42GradeSpec[] = WI_GRADE_ORDER.map(
  (g) => PERMEN42_GRADES[g],
);

export type Permen42UnsurKey =
  | 'Pelatihan'
  | 'Pengembangan Pelatihan'
  | 'Penjaminan Mutu Pelatihan';

export const PERMEN42_UNSUR: Array<{
  code: 'a' | 'b' | 'c';
  name: Permen42UnsurKey;
  pasalRef: string;
  subUnsur: Array<{ code: string; name: string }>;
}> = [
  {
    code: 'a',
    name: 'Pelatihan',
    pasalRef: 'Pasal 7 ayat (1) huruf a',
    subUnsur: [
      { code: 'a.1', name: 'Perencanaan Pelatihan' },
      { code: 'a.2', name: 'Pelaksanaan Pelatihan' },
      { code: 'a.3', name: 'Evaluasi Pelaksanaan Pelatihan' },
    ],
  },
  {
    code: 'b',
    name: 'Pengembangan Pelatihan',
    pasalRef: 'Pasal 7 ayat (1) huruf b',
    subUnsur: [
      { code: 'b.1', name: 'Pengembangan Model Pembelajaran' },
      { code: 'b.2', name: 'Evaluasi Pengembangan Pelatihan' },
    ],
  },
  {
    code: 'c',
    name: 'Penjaminan Mutu Pelatihan',
    pasalRef: 'Pasal 7 ayat (1) huruf c',
    subUnsur: [
      { code: 'c.1', name: 'Perencanaan Penjaminan Mutu Pelatihan' },
      { code: 'c.2', name: 'Pelaksanaan Penjaminan Mutu Pelatihan' },
      { code: 'c.3', name: 'Evaluasi Penjaminan Mutu Pelatihan' },
    ],
  },
];

export interface Pasal8Butir {
  id: string;
  kode: string;
  grade: WiGradeKey;
  nomor: number;
  unsur: Permen42UnsurKey;
  subUnsur: string;
  uraianKegiatan: string;
  hasilKerja: string;
  isTeachingCore?: boolean;
}

interface CoreScopePhrase {
  letter: 'a' | 'b' | 'c' | 'd';
  grade: WiGradeKey;
  startNo: number;
  manajerial: string; // e.g. 'Pelatihan dasar calon PNS'
  teknisSoskul: string; // e.g. 'Pelatihan teknis tingkat dasar atau Pelatihan sosial kultural tingkat dasar'
  full4: string; // e.g. 'Pelatihan dasar calon PNS, Pelatihan Jabatan Fungsional, Pelatihan teknis tingkat dasar, atau Pelatihan sosial kultural tingkat dasar'
  telaahHasilPrefix: string; // Madya Pasal 9 c.3 -> 'dokumen telaah kebijakan kurikulum'
  integrasiUraian: string; // Pertama includes 'dan tujuan pembelajaran'
  coachingHasil: string;
  bimtekHasil: string;
  pantauHasil: string;
  digitalHasil: string;
}

function buildCore23Butir(s: CoreScopePhrase): Pasal8Butir[] {
  const templates: Array<{
    unsur: Permen42UnsurKey;
    subUnsur: string;
    uraian: string;
    hasil: string;
    isTeachingCore?: boolean;
  }> = [
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun kurikulum pada tingkat ${s.teknisSoskul}.`,
      hasil: `Dokumen kurikulum ${s.teknisSoskul}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menelaah kurikulum pada tingkat ${s.manajerial} atau Pelatihan Jabatan Fungsional sesuai jenjangnya.`,
      hasil: `${s.telaahHasilPrefix} ${s.manajerial} atau Pelatihan Jabatan Fungsional sesuai jenjangnya.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Melakukan sinkronisasi perencanaan Pelatihan pada tingkat ${s.full4}.`,
      hasil: `Dokumen sinkronisasi perencanaan Pelatihan dengan kurikulum pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun modul Pelatihan pada tingkat ${s.full4}.`,
      hasil: `Modul ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun bahan perencanaan Pelatihan dalam bentuk bahan ajar pada tingkat ${s.full4}.`,
      hasil: `Bahan ajar ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun bahan perencanaan Pelatihan dalam bentuk bahan tayang pada tingkat ${s.full4}.`,
      hasil: `Bahan tayang ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun bahan perencanaan Pelatihan dalam bentuk bahan peraga pada tingkat ${s.full4}.`,
      hasil: `Bahan peraga ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun bahan perencanaan Pelatihan dalam bentuk rancang bangun pembelajaran mata Pelatihan (RBPMP) dan rencana pembelajaran (RP) pada tingkat ${s.full4}.`,
      hasil: `Dokumen rancang bangun pembelajaran mata Pelatihan dan rencana pembelajaran pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun soal/materi ujian Pelatihan berbentuk pre-test – post-test pada tingkat ${s.full4}.`,
      hasil: `Dokumen naskah soal/materi ujian Pelatihan berbentuk pre-test – post-test pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun soal/materi ujian Pelatihan berbentuk tes komprehensif pada tingkat ${s.full4}.`,
      hasil: `Dokumen naskah soal/materi ujian Pelatihan berbentuk tes komprehensif pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Perencanaan Pelatihan',
      uraian: `Menyusun soal/materi ujian Pelatihan berbentuk kasus pada tingkat ${s.full4}.`,
      hasil: `Dokumen naskah soal/materi ujian Pelatihan berbentuk kasus pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Pelaksanaan Pelatihan',
      uraian: `Melakukan kegiatan pembelajaran klasikal untuk ASN pada tingkat ${s.full4}.`,
      hasil: `Jam pelajaran tatap muka Pelatihan klasikal untuk ASN pada tingkat ${s.full4}.`,
      isTeachingCore: true,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Pelaksanaan Pelatihan',
      uraian: `Melakukan kegiatan pembelajaran klasikal untuk non ASN pada ${s.teknisSoskul}.`,
      hasil: `Jam pelajaran tatap muka Pelatihan klasikal untuk non ASN pada ${s.teknisSoskul}.`,
      isTeachingCore: true,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Pelaksanaan Pelatihan',
      uraian: `Melaksanakan tatap muka secara pembelajaran jarak jauh (distance learning) dan/atau pembelajaran secara elektronik (e-learning) pada tingkat ${s.full4}.`,
      hasil: `Jam pelajaran tatap muka secara pelaksanaan distance learning dan/atau e-learning pada tingkat ${s.full4}.`,
      isTeachingCore: true,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Pelaksanaan Pelatihan',
      uraian: `Melaksanakan tatap muka secara pembelajaran jarak jauh (distance learning) dan/atau pembelajaran secara elektronik (e-learning) non ASN pada ${s.teknisSoskul}.`,
      hasil: `Jam pelajaran tatap muka secara pelaksanaan distance learning dan/atau e-learning untuk non ASN pada ${s.teknisSoskul}.`,
      isTeachingCore: true,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Pelaksanaan Pelatihan',
      uraian: s.integrasiUraian,
      hasil: `Laporan kesesuaian program penyelenggaraan dan tujuan pembelajaran pada ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Pelaksanaan Pelatihan',
      uraian: `Melaksanakan pembimbingan (coaching) produk pembelajaran individu pada tingkat ${s.full4}.`,
      hasil: s.coachingHasil,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Pelaksanaan Pelatihan',
      uraian: `Melakukan bimbingan teknis produk pembelajaran kelas pada pelaksanaan observasi lapangan/praktik kerja lapangan/benchmarking pada tingkat ${s.full4}.`,
      hasil: s.bimtekHasil,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Evaluasi Pelaksanaan Pelatihan',
      uraian: `Memeriksa hasil ujian Pelatihan berbentuk pre-test – post-test pada tingkat ${s.full4}.`,
      hasil: `Laporan hasil pemeriksaan hasil ujian Pelatihan pre-test – post-test pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Evaluasi Pelaksanaan Pelatihan',
      uraian: `Memeriksa hasil ujian Pelatihan berbentuk tes komprehensif pada tingkat ${s.full4}.`,
      hasil: `Laporan hasil pemeriksaan hasil ujian Pelatihan tes komprehensif pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Evaluasi Pelaksanaan Pelatihan',
      uraian: `Memeriksa hasil ujian Pelatihan berbentuk kasus pada tingkat ${s.full4}.`,
      hasil: `Laporan hasil pemeriksaan hasil ujian Pelatihan berbentuk kasus pada tingkat ${s.full4}.`,
    },
    {
      unsur: 'Pelatihan',
      subUnsur: 'Evaluasi Pelaksanaan Pelatihan',
      uraian: `Melakukan pemantauan pencapaian hasil pembelajaran klasikal pada tingkat ${s.full4}.`,
      hasil: s.pantauHasil,
    },
    {
      unsur: 'Pengembangan Pelatihan',
      subUnsur: 'Pengembangan Model Pembelajaran',
      uraian: `Mengembangkan media dan materi pembelajaran berbasis digital pada tingkat ${s.full4}.`,
      hasil: s.digitalHasil,
    },
  ];

  return templates.map((t, idx) => {
    const nomor = s.startNo + idx;
    return {
      id: `p8-${s.letter}-${nomor}`,
      kode: `Ps. 8(1)${s.letter}.${nomor}`,
      grade: s.grade,
      nomor,
      unsur: t.unsur,
      subUnsur: t.subUnsur,
      uraianKegiatan: t.uraian,
      hasilKerja: t.hasil,
      isTeachingCore: t.isTeachingCore,
    };
  });
}

function makeButir(
  letter: 'a' | 'b' | 'c' | 'd',
  grade: WiGradeKey,
  nomor: number,
  unsur: Permen42UnsurKey,
  subUnsur: string,
  uraianKegiatan: string,
  hasilKerja: string,
): Pasal8Butir {
  return {
    id: `p8-${letter}-${nomor}`,
    kode: `Ps. 8(1)${letter}.${nomor}`,
    grade,
    nomor,
    unsur,
    subUnsur,
    uraianKegiatan,
    hasilKerja,
  };
}

const PERTAMA_FULL =
  'Pelatihan dasar calon PNS, Pelatihan Jabatan Fungsional, Pelatihan teknis tingkat dasar, atau Pelatihan sosial kultural tingkat dasar';
const MUDA_FULL =
  'Pelatihan manajerial bagi pejabat pengawas, Pelatihan Jabatan Fungsional, Pelatihan teknis tingkat lanjutan, atau Pelatihan sosial kultural tingkat lanjutan';
const MADYA_FULL =
  'Pelatihan manajerial bagi pejabat administrator, Pelatihan Jabatan Fungsional, Pelatihan teknis tingkat menengah, atau Pelatihan sosial kultural tingkat menengah';
const UTAMA_FULL =
  'Pelatihan manajerial bagi pejabat pimpinan tinggi, Pelatihan Jabatan Fungsional, Pelatihan teknis tingkat tinggi, atau Pelatihan sosial kultural tingkat tinggi';

// Total 111 butir kegiatan (Pasal 8 ayat 1) & Hasil Kerja (Pasal 9):
// Pertama 26 + Muda 26 + Madya 29 + Utama 30 = 111
export const PERMEN42_PASAL8_BUTIR: Pasal8Butir[] = [
  // a. Widyaiswara Ahli Pertama (26 butir)
  ...buildCore23Butir({
    letter: 'a',
    grade: 'Pertama',
    startNo: 1,
    manajerial: 'Pelatihan dasar calon PNS',
    teknisSoskul: 'Pelatihan teknis tingkat dasar atau Pelatihan sosial kultural tingkat dasar',
    full4: PERTAMA_FULL,
    telaahHasilPrefix: 'Dokumen telaah kurikulum',
    integrasiUraian: `Mengintegrasikan program penyelenggaraan dan tujuan pembelajaran pada ${PERTAMA_FULL}.`,
    coachingHasil: `Laporan pelaksanaan pembimbingan (coaching) produk pembelajaran individu pada tingkat ${PERTAMA_FULL}.`,
    bimtekHasil: `Laporan pendampingan bimbingan teknis produk pembelajaran kelas pada pelaksanaan observasi lapangan/praktik kerja lapangan/benchmarking pada tingkat ${PERTAMA_FULL}.`,
    pantauHasil: `Dokumen hasil pemantauan pencapaian hasil pembelajaran klasikal pada tingkat ${PERTAMA_FULL}.`,
    digitalHasil: `Dokumen pengembangan konten media dan materi pembelajaran berbasis digital pada tingkat ${PERTAMA_FULL}.`,
  }),
  makeButir(
    'a',
    'Pertama',
    24,
    'Pengembangan Pelatihan',
    'Evaluasi Pengembangan Pelatihan',
    'Menyusun kerangka bahan evaluasi program Pengembangan Pelatihan di lingkup instansi.',
    'Dokumen kerangka bahan evaluasi Pengembangan Pelatihan instansi di lingkup instansi.',
  ),
  makeButir(
    'a',
    'Pertama',
    25,
    'Penjaminan Mutu Pelatihan',
    'Perencanaan Penjaminan Mutu Pelatihan',
    'Menyusun pedoman teknis standardisasi proses penjaminan mutu pelaksanaan Pelatihan ASN.',
    'Dokumen pedoman teknis standardisasi proses penjaminan mutu pelaksanaan Pelatihan ASN.',
  ),
  makeButir(
    'a',
    'Pertama',
    26,
    'Pengembangan Pelatihan',
    'Pengembangan Model Pembelajaran',
    `Melakukan pengembangan sistem dan model Pelatihan pada tingkat ${PERTAMA_FULL}.`,
    `Dokumen bukti hasil inovasi pengembangan sistem dan model Pelatihan pada tingkat ${PERTAMA_FULL}.`,
  ),

  // b. Widyaiswara Ahli Muda (26 butir)
  ...buildCore23Butir({
    letter: 'b',
    grade: 'Muda',
    startNo: 1,
    manajerial: 'Pelatihan manajerial bagi pejabat pengawas',
    teknisSoskul: 'Pelatihan teknis tingkat lanjutan atau Pelatihan sosial kultural tingkat lanjutan',
    full4: MUDA_FULL,
    telaahHasilPrefix: 'Dokumen telaah kurikulum',
    integrasiUraian: `Mengintegrasikan program penyelenggaraan pada ${MUDA_FULL}.`,
    coachingHasil: `Laporan pelaksanaan pembimbingan (coaching) pada ${MUDA_FULL}.`,
    bimtekHasil: `Laporan pendampingan bimbingan teknis produk pembelajaran kelas pada pelaksanaan observasi lapangan/praktik kerja lapangan/benchmarking pada tingkat ${MUDA_FULL}.`,
    pantauHasil: `Dokumen hasil pemantauan hasil pembelajaran klasikal pada tingkat ${MUDA_FULL}.`,
    digitalHasil: `Dokumen pengembangan konten media dan materi pembelajaran berbasis digital pada tingkat ${MUDA_FULL}.`,
  }),
  makeButir(
    'b',
    'Muda',
    24,
    'Pengembangan Pelatihan',
    'Evaluasi Pengembangan Pelatihan',
    'Menganalisis bahan evaluasi program Pengembangan Pelatihan di lingkup instansi.',
    'Dokumen bahan analisis evaluasi program pengembangan Pelatihan di lingkup instansi.',
  ),
  makeButir(
    'b',
    'Muda',
    25,
    'Pengembangan Pelatihan',
    'Pengembangan Model Pembelajaran',
    'Menyusun rancangan implementasi pembelajaran terintegrasi (corporate university) lingkup instansi.',
    'Dokumen rancangan implementasi pembelajaran terintegrasi (corporate university) lingkup instansi.',
  ),
  makeButir(
    'b',
    'Muda',
    26,
    'Pengembangan Pelatihan',
    'Pengembangan Model Pembelajaran',
    `Melakukan pengembangan sistem dan model Pelatihan pada tingkat ${MUDA_FULL}.`,
    `Dokumen bukti hasil inovasi pengembangan sistem dan model Pelatihan pada tingkat ${MUDA_FULL}.`,
  ),

  // c. Widyaiswara Ahli Madya (29 butir)
  makeButir(
    'c',
    'Madya',
    1,
    'Pelatihan',
    'Perencanaan Pelatihan',
    'Mengevaluasi hasil analisis kebutuhan Pelatihan.',
    'Dokumen hasil evaluasi analisis kebutuhan Pelatihan.',
  ),
  ...buildCore23Butir({
    letter: 'c',
    grade: 'Madya',
    startNo: 2,
    manajerial: 'Pelatihan manajerial bagi pejabat administrator',
    teknisSoskul: 'Pelatihan teknis tingkat menengah atau Pelatihan sosial kultural tingkat menengah',
    full4: MADYA_FULL,
    telaahHasilPrefix: 'Dokumen telaah kebijakan kurikulum',
    integrasiUraian: `Mengintegrasikan program penyelenggaraan pada ${MADYA_FULL}.`,
    coachingHasil: `Laporan pelaksanaan pembimbingan (coaching) produk pembelajaran individu pada tingkat ${MADYA_FULL}.`,
    bimtekHasil: `Laporan pendampingan bimbingan teknis produk pembelajaran kelas pada pelaksanaan observasi lapangan/praktik kerja lapangan/benchmarking pada tingkat ${MADYA_FULL}.`,
    pantauHasil: `Dokumen hasil pemantauan hasil pembelajaran klasikal pada tingkat ${MADYA_FULL}.`,
    digitalHasil: `Konten media pembelajaran berbasis digital pada tingkat ${MADYA_FULL}.`,
  }),
  makeButir(
    'c',
    'Madya',
    25,
    'Pengembangan Pelatihan',
    'Evaluasi Pengembangan Pelatihan',
    'Mengevaluasi program Pengembangan Pelatihan di lingkup instansi.',
    'Dokumen evaluasi Pengembangan Pelatihan instansi.',
  ),
  makeButir(
    'c',
    'Madya',
    26,
    'Pengembangan Pelatihan',
    'Pengembangan Model Pembelajaran',
    'Menyusun rancangan implementasi pembelajaran terintegrasi (corporate university) lingkup antar instansi.',
    'Dokumen rancangan implementasi pembelajaran terintegrasi (corporate university) lingkup antar instansi.',
  ),
  makeButir(
    'c',
    'Madya',
    27,
    'Penjaminan Mutu Pelatihan',
    'Pelaksanaan Penjaminan Mutu Pelatihan',
    'Melaksanakan asistensi dan konsultasi pada pembelajaran terintegrasi (corporate university) pada lingkup instansi.',
    'Laporan asistensi dan konsultasi pada pembelajaran terintegrasi (corporate university) pada lingkup instansi.',
  ),
  makeButir(
    'c',
    'Madya',
    28,
    'Penjaminan Mutu Pelatihan',
    'Pelaksanaan Penjaminan Mutu Pelatihan',
    'Melaksanakan bimbingan teknis (coaching) kepakaran pada unit kerja instansi.',
    'Laporan pembimbingan teknis (coaching) kepakaran pada unit kerja instansi.',
  ),
  makeButir(
    'c',
    'Madya',
    29,
    'Pengembangan Pelatihan',
    'Pengembangan Model Pembelajaran',
    `Melakukan pengembangan sistem dan model Pelatihan pada tingkat ${MADYA_FULL}.`,
    `Dokumen bukti hasil inovasi pengembangan sistem dan model Pelatihan pada tingkat ${MADYA_FULL}.`,
  ),

  // d. Widyaiswara Ahli Utama (30 butir)
  makeButir(
    'd',
    'Utama',
    1,
    'Pelatihan',
    'Perencanaan Pelatihan',
    'Melaksanakan perkonsultasian penyusunan analisis kebutuhan Pelatihan.',
    'Dokumen perkonsultasian analisis kebutuhan Pelatihan.',
  ),
  makeButir(
    'd',
    'Utama',
    2,
    'Pelatihan',
    'Perencanaan Pelatihan',
    'Mendesain sistem atau model analisis kebutuhan Pelatihan.',
    'Dokumen sistem atau model analisis kebutuhan Pelatihan.',
  ),
  ...buildCore23Butir({
    letter: 'd',
    grade: 'Utama',
    startNo: 3,
    manajerial: 'Pelatihan manajerial bagi pejabat pimpinan tinggi',
    teknisSoskul: 'Pelatihan teknis tingkat tinggi atau Pelatihan sosial kultural tingkat tinggi',
    full4: UTAMA_FULL,
    telaahHasilPrefix: 'Dokumen telaah kurikulum',
    integrasiUraian: `Mengintegrasikan program penyelenggaraan pada ${UTAMA_FULL}.`,
    coachingHasil: `Laporan pelaksanaan pembimbingan (coaching) produk pembelajaran individu pada tingkat ${UTAMA_FULL}.`,
    bimtekHasil: `Laporan pendampingan teknis produk pembelajaran kelas pada pelaksanaan observasi lapangan/praktik kerja lapangan/benchmarking pada tingkat ${UTAMA_FULL}.`,
    pantauHasil: `Dokumen hasil pemantauan pencapaian hasil pembelajaran pada tingkat ${UTAMA_FULL}.`,
    digitalHasil: `Konten media dan materi pembelajaran berbasis digital pada tingkat ${UTAMA_FULL}.`,
  }),
  makeButir(
    'd',
    'Utama',
    26,
    'Pengembangan Pelatihan',
    'Evaluasi Pengembangan Pelatihan',
    'Mendesain model evaluasi program Pengembangan Pelatihan pada lingkup nasional.',
    'Dokumen rekomendasi model evaluasi program Pengembangan Pelatihan level nasional.',
  ),
  makeButir(
    'd',
    'Utama',
    27,
    'Penjaminan Mutu Pelatihan',
    'Perencanaan Penjaminan Mutu Pelatihan',
    'Mengembangkan model penjaminan mutu dan standar Pelatihan ASN.',
    'Rancangan model penjaminan mutu dan standar Pelatihan ASN.',
  ),
  makeButir(
    'd',
    'Utama',
    28,
    'Penjaminan Mutu Pelatihan',
    'Pelaksanaan Penjaminan Mutu Pelatihan',
    'Melaksanakan asistensi dan konsultasi pada pembelajaran terintegrasi (corporate university) pada lingkup antar instansi.',
    'Laporan asistensi dan konsultasi pada pembelajaran terintegrasi (corporate university) pada lingkup antar instansi.',
  ),
  makeButir(
    'd',
    'Utama',
    29,
    'Penjaminan Mutu Pelatihan',
    'Pelaksanaan Penjaminan Mutu Pelatihan',
    'Melaksanakan bimbingan teknis (coaching) kepakaran pada lingkup antar instansi.',
    'Laporan pembimbingan teknis (coaching) kepakaran pada lingkup antar instansi.',
  ),
  makeButir(
    'd',
    'Utama',
    30,
    'Pengembangan Pelatihan',
    'Pengembangan Model Pembelajaran',
    `Melakukan pengembangan sistem dan model Pelatihan pada tingkat ${UTAMA_FULL}.`,
    `Dokumen bukti hasil inovasi pengembangan sistem dan model Pelatihan pada tingkat ${UTAMA_FULL}.`,
  ),
];

export interface Permen42QuickRef {
  pasal: string;
  topik: string;
  ringkasan: string;
  halaman: string;
}

export const PERMEN42_QUICK_REFERENCE: Permen42QuickRef[] = [
  {
    pasal: 'Pasal 5',
    topik: 'Kategori & 4 Jenjang JF',
    ringkasan:
      'Kategori keahlian: Ahli Pertama (Assistant Trainer), Ahli Muda (Junior Trainer), Ahli Madya (Senior Trainer), dan Ahli Utama (Prime Trainer).',
    halaman: 'Hlm. 7',
  },
  {
    pasal: 'Pasal 6–7',
    topik: 'Unsur & Sub-Unsur',
    ringkasan:
      '3 unsur utama (Pelatihan, Pengembangan Pelatihan, Penjaminan Mutu Pelatihan) terbagi ke dalam 8 sub-unsur yang dapat dinilai Angka Kreditnya.',
    halaman: 'Hlm. 8',
  },
  {
    pasal: 'Pasal 8–9',
    topik: 'Uraian Tugas & Hasil Kerja',
    ringkasan:
      'Total 111 butir kegiatan & hasil kerja (Pertama 26, Muda 26, Madya 29, Utama 30). Urutan teknis/soskul: Dasar → Lanjutan → Menengah → Tinggi.',
    halaman: 'Hlm. 9–37',
  },
  {
    pasal: 'Pasal 10',
    topik: 'Penugasan Lintas Jenjang',
    ringkasan:
      'Hanya jika unit kerja tidak memiliki WI sesuai jenjang; maksimal 1 tingkat di atas atau 1 tingkat di bawah; wajib penugasan tertulis dari pimpinan unit kerja.',
    halaman: 'Hlm. 37',
  },
  {
    pasal: 'Pasal 11',
    topik: 'Penilaian AK Lintas Jenjang',
    ringkasan:
      'Tugas 1 tingkat di atas jenjang jabatan dinilai 80% dari AK butir kegiatan; tugas 1 tingkat di bawah jenjang jabatan dinilai 100% dari AK butir kegiatan.',
    halaman: 'Hlm. 38',
  },
  {
    pasal: 'Pasal 14–15',
    topik: 'Pengangkatan Pertama & Perpindahan',
    ringkasan:
      'Minimal berijazah Magister (S2). Pengangkatan pertama wajib lulus pelatihan fungsional WI maks. 3 tahun. Usia maks. perpindahan: 53 thn (Pertama/Muda), 55 thn (Madya), 60/63 thn (Utama).',
    halaman: 'Hlm. 39–41',
  },
  {
    pasal: 'Pasal 24',
    topik: 'Target AK Tahunan Minimal',
    ringkasan:
      'Pertama 12,5 AK; Muda 25 AK; Madya 37,5 AK; Utama 50 AK per tahun (tidak berlaku bagi Utama pangkat tertinggi), ditambah kewajiban Hasil Kerja Minimal (HKM).',
    halaman: 'Hlm. 45',
  },
  {
    pasal: 'Pasal 25',
    topik: 'AK Pemeliharaan',
    ringkasan:
      'Bila syarat naik jenjang terpenuhi namun belum ada lowongan: Pertama 10 AK, Muda 20 AK, Madya 30 AK per tahun. Utama pangkat tertinggi wajib 25 AK per tahun.',
    halaman: 'Hlm. 45–46',
  },
  {
    pasal: 'Pasal 27',
    topik: 'Batas Atas Capaian AK',
    ringkasan:
      'Capaian AK tahunan ditetapkan paling tinggi 150% dari target AK minimal Pasal 24/25 (18,75 / 37,5 / 56,25 / 75 AK untuk target reguler).',
    halaman: 'Hlm. 46',
  },
  {
    pasal: 'Pasal 35',
    topik: 'Kegiatan Penunjang',
    ringkasan:
      'Kumulatif AK kegiatan penunjang paling tinggi 20% dari AK yang dipersyaratkan untuk kenaikan pangkat, diberikan untuk satu kali kenaikan pangkat.',
    halaman: 'Hlm. 53',
  },
  {
    pasal: 'Pasal 37',
    topik: 'Pengembangan Profesi Wajib',
    ringkasan:
      'Syarat naik jenjang: Muda ke Madya wajib 6 AK pengembangan profesi; Madya ke Utama wajib 12 AK pengembangan profesi.',
    halaman: 'Hlm. 54–55',
  },
  {
    pasal: 'Pasal 38',
    topik: 'Orasi Ilmiah Ahli Utama',
    ringkasan:
      'Widyaiswara Ahli Utama wajib melaksanakan orasi ilmiah paling lambat 1 tahun setelah ditetapkan dalam jenjang Ahli Utama.',
    halaman: 'Hlm. 55',
  },
  {
    pasal: 'Pasal 39',
    topik: 'Pembagian AK KTI Bersama',
    ringkasan:
      '2 penulis: 60%/40%; 3 penulis: 50%/25%/25%; 4 penulis: 40%/20%/20%/20% (maks. 3 penulis pembantu). Jika tanpa penulis utama, dibagi rata.',
    halaman: 'Hlm. 56',
  },
  {
    pasal: 'Pasal 43',
    topik: 'Indikator Formasi WI',
    ringkasan:
      'Kebutuhan JF WI dihitung berdasarkan beban kerja dari 3 indikator: jumlah pegawai ASN, jumlah penyelenggaraan Pelatihan, dan jumlah jenis Pelatihan.',
    halaman: 'Hlm. 57',
  },
  {
    pasal: 'Pasal 51',
    topik: 'Larangan Rangkap Jabatan',
    ringkasan:
      'Widyaiswara dilarang rangkap jabatan dengan jabatan pimpinan tinggi, jabatan administrator, jabatan pengawas, dan jabatan pelaksana.',
    halaman: 'Hlm. 61',
  },
  {
    pasal: 'Pasal 53',
    topik: 'Organisasi Profesi (APWI)',
    ringkasan:
      'Setiap Widyaiswara wajib menjadi anggota Asosiasi Profesi Widyaiswara Indonesia (APWI).',
    halaman: 'Hlm. 63',
  },
  {
    pasal: 'Pasal 58',
    topik: 'Ketentuan Pencabutan',
    ringkasan:
      'Mencabut dan menyatakan tidak berlaku Permen PANRB Nomor 22 Tahun 2014 tentang JF Widyaiswara dan Angka Kreditnya.',
    halaman: 'Hlm. 65',
  },
];

// ============================================================
// Aturan Lintas Jenjang (Pasal 10 & 11) + Simulasi AK/JP
// ============================================================

export type CrossGradeDirection =
  | 'EXACT'
  | 'STEP_UP_1'
  | 'STEP_DOWN_1'
  | 'STEP_UP_2'
  | 'STEP_DOWN_2';

export type CrossGradeComplianceStatus =
  | 'SETARA'
  | 'NAIK_1_TINGKAT'
  | 'TURUN_1_TINGKAT'
  | 'DI_LUAR_BATAS_ATAS'
  | 'DI_LUAR_BATAS_BAWAH';

export interface AkJpRateEntry {
  asn: number;
  nonAsn: number;
}

export type AkJpRateTable = Record<WiGradeKey, AkJpRateEntry>;

// Koefisien simulasi referensi Lampiran I (dapat diedit pengguna karena PDF 66 hlm tidak memuat Lampiran I–IV)
export const DEFAULT_AK_JP_RATES: AkJpRateTable = {
  Pertama: { asn: 0.09, nonAsn: 0.07 },
  Muda: { asn: 0.19, nonAsn: 0.14 },
  Madya: { asn: 0.25, nonAsn: 0.19 },
  Utama: { asn: 0.4, nonAsn: 0.24 },
};

export interface CrossGradeEvaluation {
  wiGrade: WiGradeKey;
  targetGrade: WiGradeKey;
  /** targetRank - wiRank: 0 setara, +1 tugas 1 tingkat di atas WI, -1 tugas 1 tingkat di bawah WI */
  taskRelativeToWi: number;
  direction: CrossGradeDirection;
  status: CrossGradeComplianceStatus;
  isAllowed: boolean;
  requiresWrittenOrder: boolean;
  akMultiplier: number; // 1 | 0.8 | 0
  akMultiplierPercent: number; // 100 | 80 | 0
  baseAkPerJp: number;
  effectiveAkPerJp: number;
  jp: number;
  estimatedAk: number;
  pasalRef: string;
  shortLabel: string;
  detailNote: string;
}

export function getCrossGradeDirection(
  wiGrade: WiGradeKey,
  targetGrade: WiGradeKey,
): CrossGradeDirection {
  const diff = WI_GRADE_RANK[wiGrade] - WI_GRADE_RANK[targetGrade];
  if (diff === 0) return 'EXACT';
  if (diff === 1) return 'STEP_DOWN_1'; // WI 1 tingkat di atas tugas → melaksanakan tugas 1 tingkat di bawah
  if (diff >= 2) return 'STEP_DOWN_2'; // WI ≥2 tingkat di atas tugas
  if (diff === -1) return 'STEP_UP_1'; // WI 1 tingkat di bawah tugas → melaksanakan tugas 1 tingkat di atas
  return 'STEP_UP_2'; // WI ≥2 tingkat di bawah tugas
}

export function isOutOfPasal10Limit(direction: CrossGradeDirection): boolean {
  return direction === 'STEP_UP_2' || direction === 'STEP_DOWN_2';
}

export function evaluateCrossGradeCompliance(
  wiGrade: WiGradeKey,
  targetGrade: WiGradeKey,
  jp = 0,
  options?: { rates?: AkJpRateTable; isAsn?: boolean },
): CrossGradeEvaluation {
  const rates = options?.rates ?? DEFAULT_AK_JP_RATES;
  const isAsn = options?.isAsn ?? true;
  const safeJp = Number.isFinite(jp) && jp > 0 ? jp : 0;
  const direction = getCrossGradeDirection(wiGrade, targetGrade);
  const taskRelativeToWi = WI_GRADE_RANK[targetGrade] - WI_GRADE_RANK[wiGrade];
  const baseAkPerJp = isAsn ? rates[targetGrade].asn : rates[targetGrade].nonAsn;

  if (direction === 'EXACT') {
    const effectiveAkPerJp = baseAkPerJp;
    return {
      wiGrade,
      targetGrade,
      taskRelativeToWi,
      direction,
      status: 'SETARA',
      isAllowed: true,
      requiresWrittenOrder: false,
      akMultiplier: 1,
      akMultiplierPercent: 100,
      baseAkPerJp,
      effectiveAkPerJp,
      jp: safeJp,
      estimatedAk: Number((safeJp * effectiveAkPerJp).toFixed(4)),
      pasalRef: 'Pasal 8 ayat (1)',
      shortLabel: 'Setara · 100% AK',
      detailNote: `Sesuai jenjang WI Ahli ${wiGrade} (Pasal 8 ayat 1). Dinilai 100% AK dan tidak memerlukan surat tugas lintas jenjang.`,
    };
  }

  if (direction === 'STEP_UP_1') {
    const effectiveAkPerJp = baseAkPerJp * 0.8;
    return {
      wiGrade,
      targetGrade,
      taskRelativeToWi,
      direction,
      status: 'NAIK_1_TINGKAT',
      isAllowed: true,
      requiresWrittenOrder: true,
      akMultiplier: 0.8,
      akMultiplierPercent: 80,
      baseAkPerJp,
      effectiveAkPerJp,
      jp: safeJp,
      estimatedAk: Number((safeJp * effectiveAkPerJp).toFixed(4)),
      pasalRef: 'Pasal 10 & Pasal 11 ayat (1) huruf a',
      shortLabel: 'Naik 1 Tingkat · 80% AK',
      detailNote: `WI Ahli ${wiGrade} melaksanakan tugas 1 tingkat di atas (Ahli ${targetGrade}). Diperbolehkan jika tidak ada WI setara, wajib penugasan tertulis pimpinan unit kerja, dinilai 80% AK butir kegiatan target.`,
    };
  }

  if (direction === 'STEP_DOWN_1') {
    const effectiveAkPerJp = baseAkPerJp;
    return {
      wiGrade,
      targetGrade,
      taskRelativeToWi,
      direction,
      status: 'TURUN_1_TINGKAT',
      isAllowed: true,
      requiresWrittenOrder: true,
      akMultiplier: 1,
      akMultiplierPercent: 100,
      baseAkPerJp,
      effectiveAkPerJp,
      jp: safeJp,
      estimatedAk: Number((safeJp * effectiveAkPerJp).toFixed(4)),
      pasalRef: 'Pasal 10 & Pasal 11 ayat (1) huruf b',
      shortLabel: 'Turun 1 Tingkat · 100% AK',
      detailNote: `WI Ahli ${wiGrade} melaksanakan tugas 1 tingkat di bawah (Ahli ${targetGrade}). Diperbolehkan jika tidak ada WI setara, wajib penugasan tertulis pimpinan unit kerja, dinilai 100% AK butir kegiatan target.`,
    };
  }

  if (direction === 'STEP_UP_2') {
    return {
      wiGrade,
      targetGrade,
      taskRelativeToWi,
      direction,
      status: 'DI_LUAR_BATAS_ATAS',
      isAllowed: false,
      requiresWrittenOrder: false,
      akMultiplier: 0,
      akMultiplierPercent: 0,
      baseAkPerJp,
      effectiveAkPerJp: 0,
      jp: safeJp,
      estimatedAk: 0,
      pasalRef: 'Di luar batas Pasal 10',
      shortLabel: `Di Luar Batas (+${taskRelativeToWi})`,
      detailNote: `WI Ahli ${wiGrade} ditugaskan ${taskRelativeToWi} tingkat di atas jenjangnya (Ahli ${targetGrade}). Melampaui batas maksimal ±1 tingkat Pasal 10 — tidak memperoleh AK lintas jenjang dan perlu direalokasi.`,
    };
  }

  const gapDown = Math.abs(taskRelativeToWi);
  return {
    wiGrade,
    targetGrade,
    taskRelativeToWi,
    direction,
    status: 'DI_LUAR_BATAS_BAWAH',
    isAllowed: false,
    requiresWrittenOrder: false,
    akMultiplier: 0,
    akMultiplierPercent: 0,
    baseAkPerJp,
    effectiveAkPerJp: 0,
    jp: safeJp,
    estimatedAk: 0,
    pasalRef: 'Di luar batas Pasal 10',
    shortLabel: `Di Luar Batas (-${gapDown})`,
    detailNote: `WI Ahli ${wiGrade} ditugaskan ${gapDown} tingkat di bawah jenjangnya (Ahli ${targetGrade}). Melampaui batas maksimal ±1 tingkat Pasal 10 — tidak memperoleh AK lintas jenjang dan perlu direalokasi.`,
  };
}

// ============================================================
// Persistensi localStorage (SSR-safe)
// ============================================================

export const STORAGE_KEY_PERMEN42_ORDERS = 'sim_diklat_permen42_written_orders_v1';
export const STORAGE_KEY_PERMEN42_WI_AK = 'sim_diklat_permen42_wi_ak_v1';
export const STORAGE_KEY_PERMEN42_RATES = 'sim_diklat_permen42_ak_rates_v1';

export interface WrittenCrossGradeOrder {
  key: string;
  letterNumber: string;
  signedDate?: string;
  assignedBy?: string;
  reason?: string;
  updatedAt: string;
}

export interface WiAkAdjustment {
  lecturerId: string;
  isMaintenanceMode: boolean; // Pasal 25 (10/20/30/25)
  nonTeachingAk: number; // AK modul, RBPMP, evaluasi, pengembangan pelatihan, penjaminan mutu, profesi
  profesiAk?: number;
  hkmFulfilled?: boolean; // Pasal 24 ayat (3)
  note?: string;
  updatedAt: string;
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getStoredWrittenOrders(): Record<string, WrittenCrossGradeOrder> {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PERMEN42_ORDERS);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, WrittenCrossGradeOrder>;
  } catch {
    return {};
  }
}

export function saveWrittenOrder(
  order: Omit<WrittenCrossGradeOrder, 'updatedAt'>,
): Record<string, WrittenCrossGradeOrder> {
  const current = getStoredWrittenOrders();
  const trimmedNumber = order.letterNumber.trim();
  const next = { ...current };
  if (!trimmedNumber) {
    delete next[order.key];
  } else {
    next[order.key] = {
      key: order.key,
      letterNumber: trimmedNumber.slice(0, 120),
      signedDate: order.signedDate?.trim().slice(0, 20) || undefined,
      assignedBy: order.assignedBy?.trim().slice(0, 100) || undefined,
      reason: order.reason?.trim().slice(0, 240) || undefined,
      updatedAt: new Date().toISOString(),
    };
  }
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY_PERMEN42_ORDERS, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }
  return next;
}

export function deleteWrittenOrder(key: string): Record<string, WrittenCrossGradeOrder> {
  const current = getStoredWrittenOrders();
  const next = { ...current };
  delete next[key];
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY_PERMEN42_ORDERS, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }
  return next;
}

export function resetWrittenOrders(): Record<string, WrittenCrossGradeOrder> {
  if (canUseStorage()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY_PERMEN42_ORDERS);
    } catch {
      // ignore
    }
  }
  return {};
}

export function getStoredWiAkAdjustments(): Record<string, WiAkAdjustment> {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PERMEN42_WI_AK);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, WiAkAdjustment>;
  } catch {
    return {};
  }
}

export function saveWiAkAdjustment(
  lecturerId: string,
  patch: Partial<Omit<WiAkAdjustment, 'lecturerId' | 'updatedAt'>>,
): Record<string, WiAkAdjustment> {
  const current = getStoredWiAkAdjustments();
  const prev = current[lecturerId] ?? {
    lecturerId,
    isMaintenanceMode: false,
    nonTeachingAk: 0,
    updatedAt: '',
  };
  const rawNonTeaching =
    patch.nonTeachingAk !== undefined ? Number(patch.nonTeachingAk) : prev.nonTeachingAk;
  const safeNonTeaching =
    Number.isFinite(rawNonTeaching) && rawNonTeaching >= 0
      ? Math.min(200, Math.round(rawNonTeaching * 100) / 100)
      : 0;
  const nextEntry: WiAkAdjustment = {
    ...prev,
    ...patch,
    lecturerId,
    isMaintenanceMode:
      patch.isMaintenanceMode !== undefined ? Boolean(patch.isMaintenanceMode) : prev.isMaintenanceMode,
    nonTeachingAk: safeNonTeaching,
    updatedAt: new Date().toISOString(),
  };
  const next = { ...current, [lecturerId]: nextEntry };
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY_PERMEN42_WI_AK, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function resetWiAkAdjustments(): Record<string, WiAkAdjustment> {
  if (canUseStorage()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY_PERMEN42_WI_AK);
    } catch {
      // ignore
    }
  }
  return {};
}

function sanitizeRate(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 10) return fallback;
  return Math.round(n * 1000) / 1000;
}

export function getStoredAkJpRates(): AkJpRateTable {
  if (!canUseStorage()) return { ...DEFAULT_AK_JP_RATES };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PERMEN42_RATES);
    if (!raw) return { ...DEFAULT_AK_JP_RATES };
    const parsed = JSON.parse(raw) as Partial<AkJpRateTable>;
    return {
      Pertama: {
        asn: sanitizeRate(parsed.Pertama?.asn, DEFAULT_AK_JP_RATES.Pertama.asn),
        nonAsn: sanitizeRate(parsed.Pertama?.nonAsn, DEFAULT_AK_JP_RATES.Pertama.nonAsn),
      },
      Muda: {
        asn: sanitizeRate(parsed.Muda?.asn, DEFAULT_AK_JP_RATES.Muda.asn),
        nonAsn: sanitizeRate(parsed.Muda?.nonAsn, DEFAULT_AK_JP_RATES.Muda.nonAsn),
      },
      Madya: {
        asn: sanitizeRate(parsed.Madya?.asn, DEFAULT_AK_JP_RATES.Madya.asn),
        nonAsn: sanitizeRate(parsed.Madya?.nonAsn, DEFAULT_AK_JP_RATES.Madya.nonAsn),
      },
      Utama: {
        asn: sanitizeRate(parsed.Utama?.asn, DEFAULT_AK_JP_RATES.Utama.asn),
        nonAsn: sanitizeRate(parsed.Utama?.nonAsn, DEFAULT_AK_JP_RATES.Utama.nonAsn),
      },
    };
  } catch {
    return { ...DEFAULT_AK_JP_RATES };
  }
}

export function saveAkJpRates(rates: AkJpRateTable): AkJpRateTable {
  const clean: AkJpRateTable = {
    Pertama: {
      asn: sanitizeRate(rates.Pertama.asn, DEFAULT_AK_JP_RATES.Pertama.asn),
      nonAsn: sanitizeRate(rates.Pertama.nonAsn, DEFAULT_AK_JP_RATES.Pertama.nonAsn),
    },
    Muda: {
      asn: sanitizeRate(rates.Muda.asn, DEFAULT_AK_JP_RATES.Muda.asn),
      nonAsn: sanitizeRate(rates.Muda.nonAsn, DEFAULT_AK_JP_RATES.Muda.nonAsn),
    },
    Madya: {
      asn: sanitizeRate(rates.Madya.asn, DEFAULT_AK_JP_RATES.Madya.asn),
      nonAsn: sanitizeRate(rates.Madya.nonAsn, DEFAULT_AK_JP_RATES.Madya.nonAsn),
    },
    Utama: {
      asn: sanitizeRate(rates.Utama.asn, DEFAULT_AK_JP_RATES.Utama.asn),
      nonAsn: sanitizeRate(rates.Utama.nonAsn, DEFAULT_AK_JP_RATES.Utama.nonAsn),
    },
  };
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY_PERMEN42_RATES, JSON.stringify(clean));
    } catch {
      // ignore
    }
  }
  return clean;
}

export function resetAkJpRates(): AkJpRateTable {
  if (canUseStorage()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY_PERMEN42_RATES);
    } catch {
      // ignore
    }
  }
  return {
    Pertama: { ...DEFAULT_AK_JP_RATES.Pertama },
    Muda: { ...DEFAULT_AK_JP_RATES.Muda },
    Madya: { ...DEFAULT_AK_JP_RATES.Madya },
    Utama: { ...DEFAULT_AK_JP_RATES.Utama },
  };
}

// ============================================================
// Rekap Target AK Tahunan (Pasal 24, 25, 27) & Format / CSV
// ============================================================

export type WiAnnualAkStatus = 'BELUM_TERCAPAI' | 'TERCAPAI' | 'MELEBIHI_BATAS_150';

export interface WiAnnualAkInput {
  lecturerId: string;
  grade: WiGradeKey;
  jpExact: number;
  jpStepUp1: number;
  jpStepDown1: number;
  jpOutOfLimit: number;
  teachingAk: number;
  sessionCount: number;
  adjustment?: WiAkAdjustment;
}

export interface WiAnnualAkSummary {
  lecturerId: string;
  grade: WiGradeKey;
  sessionCount: number;
  jpExact: number;
  jpStepUp1: number;
  jpStepDown1: number;
  jpOutOfLimit: number;
  totalJp: number;
  eligibleJp: number;
  teachingAk: number;
  nonTeachingAk: number;
  totalAk: number;
  isMaintenanceMode: boolean;
  targetAk: number;
  maxCapAk: number;
  cappedAk: number;
  deltaFromTarget: number;
  progressPercent: number;
  status: WiAnnualAkStatus;
  statusLabel: string;
  hkmFulfilled: boolean;
}

export function computeWiAnnualAkSummary(input: WiAnnualAkInput): WiAnnualAkSummary {
  const spec = PERMEN42_GRADES[input.grade];
  const isMaintenanceMode = Boolean(input.adjustment?.isMaintenanceMode);
  const nonTeachingAk = Number.isFinite(input.adjustment?.nonTeachingAk)
    ? Math.max(0, input.adjustment!.nonTeachingAk)
    : 0;
  const teachingAk = Number.isFinite(input.teachingAk) ? Math.max(0, input.teachingAk) : 0;
  const targetAk = isMaintenanceMode ? spec.targetAkPemeliharaan : spec.targetAkTahunan;
  const maxCapAk = isMaintenanceMode ? spec.maxAkPemeliharaan : spec.maxAkTahunan;
  const totalAk = Number((teachingAk + nonTeachingAk).toFixed(2));
  const cappedAk = Number(Math.min(totalAk, maxCapAk).toFixed(2));
  const deltaFromTarget = Number((totalAk - targetAk).toFixed(2));
  const progressPercent = targetAk > 0 ? Number(((totalAk / targetAk) * 100).toFixed(1)) : 0;

  let status: WiAnnualAkStatus = 'BELUM_TERCAPAI';
  let statusLabel = `Kurang ${formatAkValue(Math.abs(deltaFromTarget))} AK`;
  if (totalAk > maxCapAk) {
    status = 'MELEBIHI_BATAS_150';
    statusLabel = 'Di Atas Batas 150%';
  } else if (totalAk >= targetAk) {
    status = 'TERCAPAI';
    statusLabel = 'Target Tercapai';
  }

  return {
    lecturerId: input.lecturerId,
    grade: input.grade,
    sessionCount: input.sessionCount,
    jpExact: input.jpExact,
    jpStepUp1: input.jpStepUp1,
    jpStepDown1: input.jpStepDown1,
    jpOutOfLimit: input.jpOutOfLimit,
    totalJp: input.jpExact + input.jpStepUp1 + input.jpStepDown1 + input.jpOutOfLimit,
    eligibleJp: input.jpExact + input.jpStepUp1 + input.jpStepDown1,
    teachingAk: Number(teachingAk.toFixed(2)),
    nonTeachingAk: Number(nonTeachingAk.toFixed(2)),
    totalAk,
    isMaintenanceMode,
    targetAk,
    maxCapAk,
    cappedAk,
    deltaFromTarget,
    progressPercent,
    status,
    statusLabel,
    hkmFulfilled: Boolean(input.adjustment?.hkmFulfilled),
  };
}

const akFormatter2 = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const akFormatter3 = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

export function formatAkValue(value: number, maxDecimals: 2 | 3 = 2): string {
  if (!Number.isFinite(value)) return '0';
  return (maxDecimals === 3 ? akFormatter3 : akFormatter2).format(value);
}

/** Escape CSV cell & netralisir potensi CSV formula injection (=, +, -, @, tab, CR) */
export function escapeCsvCell(raw: unknown): string {
  let text = raw === null || raw === undefined ? '' : String(raw);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export interface ComplianceAuditCsvRow {
  sumber: string;
  namaWi: string;
  kategori: string;
  jenjangWi: WiGradeKey;
  diklat: string;
  materi: string;
  jenjangTarget: WiGradeKey;
  statusPasal10: string;
  pengaliAkPersen: number;
  jp: number;
  estimasiAk: number;
  wajibSuratTugas: string;
  nomorSuratTugas: string;
  tanggalSuratTugas: string;
  acuanPasal: string;
}

export function buildComplianceAuditCsv(rows: ComplianceAuditCsvRow[]): string {
  const headers = [
    'Sumber Data',
    'Nama Widyaiswara',
    'Kategori',
    'Jenjang WI',
    'Program Diklat',
    'Materi / Sub-Sub Materi',
    'Jenjang Target Materi',
    'Status Pasal 10',
    'Pengali AK Pasal 11 (%)',
    'JP',
    'Estimasi AK (Simulasi)',
    'Wajib Surat Tugas Tertulis',
    'Nomor Surat Tugas',
    'Tanggal Surat Tugas',
    'Acuan Hukum',
  ];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) =>
      [
        r.sumber,
        r.namaWi,
        r.kategori,
        `Ahli ${r.jenjangWi}`,
        r.diklat,
        r.materi,
        `Ahli ${r.jenjangTarget}`,
        r.statusPasal10,
        r.pengaliAkPersen,
        r.jp,
        r.estimasiAk.toFixed(2),
        r.wajibSuratTugas,
        r.nomorSuratTugas,
        r.tanggalSuratTugas,
        r.acuanPasal,
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}
