export interface CurriculumSubMateri {
  id: string;
  title: string;
  jp: number;
  subSubMateris: string[];
  /** Bare legacy catalog/form code (XX_YY) for backward-compatible sync with Google Form TA 2027. */
  linkedSubjectCode?: string;
  /** Optional list when one sub-materi covers multiple legacy catalog/form codes (XX_YY). */
  linkedSubjectCodes?: string[];
  /** Optional per-leaf legacy catalog/form code(s) (XX_YY) aligned 1:1 with subSubMateris. */
  subSubLinkedCodes?: (string | string[] | undefined)[];
}

export interface CurriculumMateriGroup {
  id: string;
  groupType: 'Dasar' | 'Inti' | 'Pendukung' | 'Lain-Lain';
  materiTitle: string;
  totalJp: number;
  subMateris: CurriculumSubMateri[];
}

export interface ProgramCurriculumHierarchy {
  programId: number;
  totalJp: number;
  groups: CurriculumMateriGroup[];
}

/**
 * Kurikulum resmi 43 Program Diklat Puspimjemenhan TA 2027.
 * Seluruh butir materi dipecah per item tunggal sesuai Katalog Pusjemen TA 2027 (91 hlm.)
 * tanpa penggabungan dua materi/sub-sub materi dalam satu pertemuan.
 * Baris cetak ganda pada Katalog (P07 #1/#5, P08 f/g Kebugaran Jasmani, P12 #1/#5, P39 e) telah dideduplikasi.
 * 14 diklat berstruktur 4-level (P9, P10, P11, P15, P16, P18, P20, P23, P27, P31, P32, P33, P38, P39); 29 diklat lainnya berstruktur 3-level.
 */
const RAW_HIERARCHY: Record<number, {
  totalJp: number;
  groups: {
    id: string;
    groupType: 'Dasar' | 'Inti' | 'Pendukung' | 'Lain-Lain';
    materiTitle: string;
    subMateris: CurriculumSubMateri[];
  }[];
}> = {
  "1": {
    "totalJp": 45,
    "groups": [
      {
        "id": "01_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "01_01",
            "title": "Membangun Creative Mindset",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "01_01"
          },
          {
            "id": "01_02",
            "title": "Melihat Masalah Secara Kreatif",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "01_02"
          },
          {
            "id": "01_03",
            "title": "Menghasilkan Gagasan Kreatif & Inovatif",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "01_03"
          },
          {
            "id": "01_04",
            "title": "Pengembangan Solusi dan Perilaku Kerja Inovatif",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "01_04"
          },
          {
            "id": "01_05",
            "title": "Mengubah Ide Menjadi Solusi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "01_05"
          }
        ]
      }
    ]
  },
  "2": {
    "totalJp": 120,
    "groups": [
      {
        "id": "02_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Tema \"Wawasan Kebangsaan\"",
        "subMateris": [
          {
            "id": "02_01",
            "title": "Peran Sinergitas Pentahelix dan Kepemimpinan dalam Aksi Nasional Bela Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_01"
          },
          {
            "id": "02_02",
            "title": "Peran dan Tanggung Jawab Pemerintah Daerah Perwujudan Wawasan Kebangsaan Perspektif Kesejahteraan Masyarakat",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_02"
          },
          {
            "id": "02_03",
            "title": "Optimalisasi Wawasan Kebangsaan Guna Mendukung Pertahanan Negara yang Tangguh",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_03"
          },
          {
            "id": "02_04",
            "title": "Pemberdayaan Sumber Daya Manusia Pertahanan Guna Meningkatkan Wawasan Kebangsaan di Lingkungan Kemhan dan TNI",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_04"
          },
          {
            "id": "02_05",
            "title": "Perwujudan Kesadaran Wawasan Kebangsaan Guna Mendukung Pertahanan Negara yang Tangguh",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_05"
          }
        ]
      },
      {
        "id": "02_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Tema \"Geopolitik dan Ketahanan Nasional\"",
        "subMateris": [
          {
            "id": "02_06",
            "title": "Konsep dasar dan teori geopolitik",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "02_06"
          },
          {
            "id": "02_07",
            "title": "Geopolitik Indonesia",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "02_07"
          },
          {
            "id": "02_08",
            "title": "Dinamika Geopolitik Global dan Regional",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "02_08"
          },
          {
            "id": "02_09",
            "title": "Persaingan kekuatan besar dan dinamika kawasan Indo-Pasifik",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "02_09"
          },
          {
            "id": "02_10",
            "title": "Geopolitik maritim dan kepentingan nasional Indonesia",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "02_10"
          },
          {
            "id": "02_11",
            "title": "Implikasi geopolitik terhadap ketahanan dan pertahanan negara",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "02_11"
          }
        ]
      },
      {
        "id": "02_G3",
        "groupType": "Inti",
        "materiTitle": "Materi Tema \"Kepemimpinan\"",
        "subMateris": [
          {
            "id": "02_12",
            "title": "Kompetensi Kepemimpinan dan Kepemimpinan yang Berkarakter",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_12"
          },
          {
            "id": "02_13",
            "title": "Good Governance dan Perkembangan Lingkungan Strategis",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_13"
          },
          {
            "id": "02_14",
            "title": "Budaya Organisasi dan Tantangan Perubahan",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_14"
          },
          {
            "id": "02_15",
            "title": "Kepemimpinan dalam Reformasi Birokrasi",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_15"
          },
          {
            "id": "02_16",
            "title": "Aktualisasi Kapasitas dan Karakter Pemimpin dalam Pelayanan Publik",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "02_16"
          }
        ]
      }
    ]
  },
  "3": {
    "totalJp": 45,
    "groups": [
      {
        "id": "03_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "03_01",
            "title": "Pengantar Komunikasi Efektif",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "03_01"
          },
          {
            "id": "03_02",
            "title": "Etika dan Dinamika Komunikasi Organisasi",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "03_02"
          },
          {
            "id": "03_03",
            "title": "Keterampilan mendengarkan dan Membangun Pemahaman",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "03_03"
          },
          {
            "id": "03_04",
            "title": "Komunikasi Verbal, Nonverbal, dan Pengelolaan Emosi",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "03_04"
          },
          {
            "id": "03_05",
            "title": "Komunikasi Asertif dan Kolaboratif",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "03_05"
          },
          {
            "id": "03_06",
            "title": "Komunikasi Terstruktur dan Pengambilan Keputusan",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "03_06"
          },
          {
            "id": "03_07",
            "title": "Komunikasi, Konflik, dan Umpan Balik",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "03_07"
          },
          {
            "id": "03_08",
            "title": "Simulasi Terpadu dan Rencana Aksi",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "03_08"
          }
        ]
      }
    ]
  },
  "4": {
    "totalJp": 112,
    "groups": [
      {
        "id": "04_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "04_01",
            "title": "Etikolegal Keperawatan",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "04_01"
          },
          {
            "id": "04_02",
            "title": "Komunikasi Efektif",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "04_02"
          },
          {
            "id": "04_03",
            "title": "Review Anatomi dan Fisiologi Sistem Saraf",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "04_03"
          },
          {
            "id": "04_04",
            "title": "Pemeriksaan penunjang pada kedaruratan kasus neurologi",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "04_04"
          }
        ]
      },
      {
        "id": "04_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "04_05",
            "title": "Pengkajian Keperawatan Neurologi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "04_05"
          },
          {
            "id": "04_06",
            "title": "Tatalaksana kedaruratan pada pasien stroke",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "04_06"
          },
          {
            "id": "04_07",
            "title": "Tatalaksana kedaruratan pada pasien cidera kepala",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "04_07"
          },
          {
            "id": "04_08",
            "title": "Tatalaksana kedaruratan pada pasien trauma medula spinalis",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "04_08"
          },
          {
            "id": "04_09",
            "title": "Tatalaksana kedaruratan pada pasien Infeksi saraf pusat",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "04_09"
          },
          {
            "id": "04_10",
            "title": "Tatalaksana Peningkatan Tekanan Intrakranial",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "04_10"
          },
          {
            "id": "04_11",
            "title": "Tatalaksana kedaruratan pada pasien Guillain-Barre Syndrome dan Myasthenia Gravis",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "04_11"
          },
          {
            "id": "04_12",
            "title": "Tatalaksana kedaruratan pada pasien kejang",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "04_12"
          },
          {
            "id": "04_13",
            "title": "Terapi cairan dan elektrolit pada kedaruratan neurologi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "04_13"
          }
        ]
      },
      {
        "id": "04_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "04_14",
            "title": "Building Learning Commitment (BLC)",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "04_14"
          },
          {
            "id": "04_15",
            "title": "Anti Korupsi",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "04_15"
          },
          {
            "id": "04_16",
            "title": "Evaluasi dan Rencana Tindak Lanjut",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "04_16"
          }
        ]
      }
    ]
  },
  "5": {
    "totalJp": 36,
    "groups": [
      {
        "id": "05_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "05_01",
            "title": "Konsep Dasar Agile Change Management",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "05_01"
          },
          {
            "id": "05_02",
            "title": "Prinsip-Prinsip, Model dan Framework Agile Change Management",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "05_02"
          },
          {
            "id": "05_03",
            "title": "Tools & Praktik Agile untuk Mengelola Perubahan",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "05_03"
          },
          {
            "id": "05_04",
            "title": "Pengelolaan Resistensi terhadap Perubahan",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "05_04"
          },
          {
            "id": "05_05",
            "title": "Studi Kasus dan Tren Masa Depan dalam Agile Change Management",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "05_05"
          }
        ]
      }
    ]
  },
  "6": {
    "totalJp": 80,
    "groups": [
      {
        "id": "06_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "06_01",
            "title": "Kebijakan Manajemen ASN",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_01"
          },
          {
            "id": "06_02",
            "title": "Kebijakan Pembinaan Karier PNS dalam Jabatan Assessor SDM Aparatur",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_02"
          },
          {
            "id": "06_03",
            "title": "Kode Etik PNS dan Kode Etik Assessor SDM Aparatur",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_03"
          },
          {
            "id": "06_04",
            "title": "Manajemen SDM berbasis Kompetensi",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_04"
          },
          {
            "id": "06_05",
            "title": "Organisasi Pemerintah Pusat dan Daerah",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_05"
          }
        ]
      },
      {
        "id": "06_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "06_06",
            "title": "Pengantar Assessment Center dan Psikologi",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "06_06"
          },
          {
            "id": "06_07",
            "title": "Keterampilan Assessor Dasar Teknik Observasi",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "06_07"
          },
          {
            "id": "06_08",
            "title": "Review Kompetensi",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_08"
          },
          {
            "id": "06_09",
            "title": "Administrasi dan Skoring Simulasi LGD (Leaderless Group Discussion), Presentasi, Case Analysis",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "06_09"
          },
          {
            "id": "06_10",
            "title": "Wawancara Kompetensi",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "06_10"
          },
          {
            "id": "06_11",
            "title": "Integrasi Data Assessment",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "06_11"
          },
          {
            "id": "06_12",
            "title": "Penulisan Laporan",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "06_12"
          },
          {
            "id": "06_13",
            "title": "Feedback Assessment",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "06_13"
          },
          {
            "id": "06_14",
            "title": "Evaluasi Kegiatan Assessment",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_14"
          },
          {
            "id": "06_15",
            "title": "Rancangan dan Administrasi Assessment Center",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "06_15"
          },
          {
            "id": "06_16",
            "title": "Ujian/Tes Tulis",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_16"
          },
          {
            "id": "06_17",
            "title": "Persiapan Pemagangan",
            "jp": 2,
            "subSubMateris": [],
            "linkedSubjectCode": "06_17"
          },
          {
            "id": "06_18",
            "title": "Pemagangan",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "06_18"
          },
          {
            "id": "06_19",
            "title": "Uji Kompetensi",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "06_19"
          },
          {
            "id": "06_20",
            "title": "Pengembangan Karier jabatan fungsional Assessor SDM Aparatur",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_20"
          },
          {
            "id": "06_21",
            "title": "Tim Penilaian",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_21"
          },
          {
            "id": "06_22",
            "title": "Karya Tulis Ilmiah",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "06_22"
          }
        ]
      }
    ]
  },
  "7": {
    "totalJp": 80,
    "groups": [
      {
        "id": "07_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Workshop",
        "subMateris": [
          {
            "id": "07_01",
            "title": "Pembelajaran Agenda I, II, dan III",
            "jp": 18,
            "subSubMateris": [],
            "linkedSubjectCode": "07_01"
          },
          {
            "id": "07_02",
            "title": "Ceramah Kebijakan PKP",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "07_02"
          },
          {
            "id": "07_03",
            "title": "Manajemen Penyelenggaraan PKP, Manajemen Workshop, dan Manajemen LMS",
            "jp": 14,
            "subSubMateris": [],
            "linkedSubjectCode": "07_03"
          },
          {
            "id": "07_04",
            "title": "Aktualisasi Kepemimpinan Pelayanan Coaching dan Mentoring",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "07_04"
          },
          {
            "id": "07_05",
            "title": "Penyusunan Produk Pembelajaran Workshop",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "07_05"
          },
          {
            "id": "07_06",
            "title": "Evaluasi",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "07_06"
          }
        ]
      }
    ]
  },
  "8": {
    "totalJp": 160,
    "groups": [
      {
        "id": "08_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "08_01",
            "title": "Pengetahuan Bela Negara",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "08_01"
          },
          {
            "id": "08_02",
            "title": "Tata Kelola Kepemerintahan yang Baik / Good Governance",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "08_02"
          }
        ]
      },
      {
        "id": "08_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "08_03",
            "title": "Kebijakan Pembinaan Widyaiswara dan Angka Kreditnya",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "08_03"
          },
          {
            "id": "08_04",
            "title": "Standar Kompetensi dan Sertifikasi Widyaiswara",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "08_04"
          },
          {
            "id": "08_05",
            "title": "Rancang Bangun Pembelajaran Mata Diklat dan Rencana Pembelajaran",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "08_05"
          },
          {
            "id": "08_06",
            "title": "Komunikasi dalam Pembelajaran",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "08_06"
          },
          {
            "id": "08_07",
            "title": "Pembelajaran Orang Dewasa",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "08_07"
          },
          {
            "id": "08_08",
            "title": "Metode Pembelajaran",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "08_08"
          },
          {
            "id": "08_09",
            "title": "Penyusunan Media Pembelajaran",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "08_09"
          },
          {
            "id": "08_10",
            "title": "Manajemen Kelas",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "08_10"
          },
          {
            "id": "08_11",
            "title": "Evaluasi Pembelajaran dan Tindak Lanjut (Transfer of Learning)",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "08_11"
          },
          {
            "id": "08_12",
            "title": "Praktik Mengajar",
            "jp": 19,
            "subSubMateris": [],
            "linkedSubjectCode": "08_12"
          }
        ]
      },
      {
        "id": "08_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "08_13",
            "title": "Pengarahan Program",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "08_13"
          },
          {
            "id": "08_14",
            "title": "Penjelasan Tata Tertib",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "08_13"
          },
          {
            "id": "08_15",
            "title": "Pengarahan Pimpinan",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "08_13"
          },
          {
            "id": "08_16",
            "title": "Tata Cara Penilaian Daftar Usulan Penetapan Angka Kredit (DUPAK)",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "08_14"
          },
          {
            "id": "08_17",
            "title": "Dinamika Kelompok",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "08_15"
          },
          {
            "id": "08_18",
            "title": "Kebugaran Jasmani",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "08_15"
          }
        ]
      },
      {
        "id": "08_G4",
        "groupType": "Lain-Lain",
        "materiTitle": "Materi Lain-Lain",
        "subMateris": [
          {
            "id": "08_19",
            "title": "Pemeriksaan Administrasi",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "08_16"
          },
          {
            "id": "08_20",
            "title": "Evaluasi Penyelenggaraan",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "08_16"
          }
        ]
      }
    ]
  },
  "9": {
    "totalJp": 490,
    "groups": [
      {
        "id": "09_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "09_01",
            "title": "Pengetahuan Bela Negara",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_01"
          },
          {
            "id": "09_02",
            "title": "Kebijakan Umum Pertahanan Negara",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_02"
          },
          {
            "id": "09_03",
            "title": "Manajemen Perencanaan Strategis Sektor Publik",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_03"
          },
          {
            "id": "09_04",
            "title": "Good Governance",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_04"
          }
        ]
      },
      {
        "id": "09_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "09_05",
            "title": "SBS. Sistem Perencanaan Pembangunan",
            "jp": 69,
            "subSubMateris": [
              "Sistem Perencanaan Pembangunan Pertahanan Negara (SPP Hanneg)",
              "Pengelolaan Program dan Anggaran (PPA)",
              "Perencanaan dan Anggaran melalui Sumber Pinjaman (PLN, PDN dan SBSN)",
              "Sistem Akuntabilitas Kinerja Instansi Pemerintah (SAKIP)",
              "Sistem Pembinaan Keuangan Sektor Pertahanan"
            ],
            "subSubLinkedCodes": [
              "09_05",
              "09_06",
              "09_07",
              "09_08",
              "09_09"
            ],
            "linkedSubjectCode": "09_05",
            "linkedSubjectCodes": [
              "09_05",
              "09_06",
              "09_07",
              "09_08",
              "09_09"
            ]
          },
          {
            "id": "09_06",
            "title": "SBS. Perencanaan dan Pelaksanaan Program Pembangunan",
            "jp": 124,
            "subSubMateris": [
              "Pengantar Manajemen Perencanaan dan Anggaran",
              "Indikator Kinerja",
              "Penyusunan Rencana Kebutuhan",
              "Penyusunan Rencana Strategis (Renstra)",
              "Penyusunan Rencana Kerja (Renja)",
              "Penyusunan Rencana Kerja Anggaran/Kementerian Lembaga (RKA/KL) dan Daftar Isian Pelaksanaan Anggaran (DIPA)",
              "Penyusunan Perjanjian Kinerja",
              "Penyusunan Program Kerja Satker/Sub Satker",
              "Penerimaan Negara Bukan Pajak (PNBP) Yanmasum"
            ],
            "subSubLinkedCodes": [
              "09_10",
              "09_11",
              "09_12",
              "09_13",
              "09_14",
              "09_15",
              "09_16",
              "09_17",
              "09_18"
            ],
            "linkedSubjectCode": "09_10",
            "linkedSubjectCodes": [
              "09_10",
              "09_11",
              "09_12",
              "09_13",
              "09_14",
              "09_15",
              "09_16",
              "09_17",
              "09_18"
            ]
          },
          {
            "id": "09_07",
            "title": "SBS. Pengendalian dan Evaluasi Program Pembangunan",
            "jp": 110,
            "subSubMateris": [
              "Pengendalian Anggaran",
              "E-Monev Pelaksanaan Rencana Pembangunan",
              "Analisis dan Evaluasi Pelaksanaan Program dan Anggaran",
              "Laporan Realisasi Anggaran",
              "Laporan Kinerja Instansi Pemerintah (LKjIP)",
              "Evaluasi Akuntabilitas Kinerja Instansi Pemerintah (AKIP)",
              "Evaluasi Rencana Kerja (Renja) dan Evaluasi Rencana Strategis (Renstra)",
              "Reviu dan Evaluasi Kinerja"
            ],
            "subSubLinkedCodes": [
              "09_19",
              "09_20",
              "09_21",
              "09_22",
              "09_23",
              "09_24",
              "09_25",
              "09_26"
            ],
            "linkedSubjectCode": "09_19",
            "linkedSubjectCodes": [
              "09_19",
              "09_20",
              "09_21",
              "09_22",
              "09_23",
              "09_24",
              "09_25",
              "09_26"
            ]
          },
          {
            "id": "09_08",
            "title": "SBS. Aplikasi",
            "jp": 58,
            "subSubMateris": [
              "Latihan Praktik Penyusunan Perencanaan Program dan Anggaran Pertahanan Negara",
              "Karya Tulis Ilmiah/Esai",
              "Kunjungan Kerja"
            ],
            "subSubLinkedCodes": [
              "09_27",
              "09_28",
              "09_28"
            ],
            "linkedSubjectCode": "09_27",
            "linkedSubjectCodes": [
              "09_27",
              "09_28"
            ]
          }
        ]
      },
      {
        "id": "09_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "09_09",
            "title": "Perbendaharaan Keuangan Negara",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_29"
          },
          {
            "id": "09_10",
            "title": "Moneter dan Perbankan",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_29"
          },
          {
            "id": "09_11",
            "title": "Aplikasi Komputer (Microsoft Office)",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_30"
          },
          {
            "id": "09_12",
            "title": "Teknik Pengambilan Keputusan",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "09_30"
          },
          {
            "id": "09_13",
            "title": "Standar Audit Aparat Pengawasan Intern Pemerintah (APIP)",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "09_31"
          },
          {
            "id": "09_14",
            "title": "Tuntutan Perbendaharaan dan Tuntutan Ganti Rugi (TP/TGR)",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "09_31"
          },
          {
            "id": "09_15",
            "title": "Ceramah",
            "jp": 31,
            "subSubMateris": [
              "Sistem Perencanaan Pembangunan Nasional",
              "Pengawasan Melekat",
              "Kebijakan Perencanaan Pengembangan TNI",
              "Kebijakan Pembangunan Bidang Pertahanan",
              "Kebijakan Manajemen ASN"
            ],
            "subSubLinkedCodes": [
              "09_32",
              "09_32",
              "09_32",
              "09_32",
              "09_32"
            ],
            "linkedSubjectCode": "09_32"
          }
        ]
      }
    ]
  },
  "10": {
    "totalJp": 480,
    "groups": [
      {
        "id": "10_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "10_01",
            "title": "Pengetahuan Bela Negara",
            "jp": 13,
            "subSubMateris": [],
            "linkedSubjectCode": "10_01"
          },
          {
            "id": "10_02",
            "title": "Kebijakan Pertahanan Negara",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "10_01"
          },
          {
            "id": "10_03",
            "title": "Sistem Nasional Ilmu Pengetahuan dan Teknologi",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "10_02"
          },
          {
            "id": "10_04",
            "title": "Kelembagaan Penelitian Pengembangan dan Penerapan IPTEK di Lingkungan Kemhan dan TNI",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "10_02"
          }
        ]
      },
      {
        "id": "10_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "10_05",
            "title": "SBS. Pengetahuan dan Etika Penelitian",
            "jp": 49,
            "subSubMateris": [
              "Manajemen Penelitian",
              "Etika Keilmuan dan Penelitian",
              "Penelusuran Informasi Ilmiah"
            ],
            "subSubLinkedCodes": [
              "10_03",
              "10_04",
              "10_05"
            ],
            "linkedSubjectCode": "10_03",
            "linkedSubjectCodes": [
              "10_03",
              "10_04",
              "10_05"
            ]
          },
          {
            "id": "10_06",
            "title": "SBS. Penelitian",
            "jp": 137,
            "subSubMateris": [
              "Metodologi Penelitian",
              "Penyusunan Proposal dan Usulan Penelitian",
              "Rancangan Penelitian",
              "Sumber dan Koleksi Data",
              "Penyusunan Instrumen Penelitian",
              "Teknik dan Praktik Pengumpulan Data Lapangan",
              "Pengolahan dan Analisis Data",
              "Teknik Penulisan dan Penyusunan Laporan Penelitian"
            ],
            "subSubLinkedCodes": [
              "10_06",
              "10_07",
              "10_08",
              "10_09",
              "10_10",
              "10_11",
              "10_12",
              "10_13"
            ],
            "linkedSubjectCode": "10_06",
            "linkedSubjectCodes": [
              "10_06",
              "10_07",
              "10_08",
              "10_09",
              "10_10",
              "10_11",
              "10_12",
              "10_13"
            ]
          },
          {
            "id": "10_07",
            "title": "SBS. Perangkat Analisis",
            "jp": 65,
            "subSubMateris": [
              "Statistik Penelitian",
              "Probability Litbang",
              "Operations Research System Analysis (ORSA)",
              "Analisis Pengambilan Keputusan"
            ],
            "subSubLinkedCodes": [
              "10_14",
              "10_15",
              "10_16",
              "10_17"
            ],
            "linkedSubjectCode": "10_14",
            "linkedSubjectCodes": [
              "10_14",
              "10_15",
              "10_16",
              "10_17"
            ]
          },
          {
            "id": "10_08",
            "title": "SBS. Pembinaan dan Wawasan Litbang",
            "jp": 70,
            "subSubMateris": [
              "Pembinaan Litbang Materiil dan Nonmateriil",
              "Prosedur dan Mekanisme Kerja Sama Penelitian, Pengkajian dan Pengembangan (Litjianbang)",
              "Teknologi dan Industri Pertahanan",
              "Ceramah: Daya Saing dan Kemandirian Sains dan Teknologi Bangsa",
              "Ceramah: Pengembangan dan Pemanfaatan Industri Strategis untuk Pertahanan Negara",
              "Ceramah: Integritas dan Etos Kerja Peneliti"
            ],
            "subSubLinkedCodes": [
              "10_18",
              "10_19",
              "10_20",
              "10_21",
              "10_21",
              "10_21"
            ],
            "linkedSubjectCode": "10_18",
            "linkedSubjectCodes": [
              "10_18",
              "10_19",
              "10_20",
              "10_21"
            ]
          },
          {
            "id": "10_09",
            "title": "SBS. Aplikasi",
            "jp": 66,
            "subSubMateris": [
              "Tugas Akhir",
              "Seminar Penelitian",
              "Kunjungan Kerja"
            ],
            "subSubLinkedCodes": [
              "10_22",
              "10_22",
              "10_22"
            ],
            "linkedSubjectCode": "10_22"
          }
        ]
      },
      {
        "id": "10_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "10_10",
            "title": "Manajemen Mutu",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "10_23"
          },
          {
            "id": "10_11",
            "title": "Hak Kekayaan Intelektual (HKI)",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "10_23"
          },
          {
            "id": "10_12",
            "title": "Aplikasi Komputer dan Internet",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "10_23"
          },
          {
            "id": "10_13",
            "title": "Teknik Presentasi",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "10_23"
          }
        ]
      }
    ]
  },
  "11": {
    "totalJp": 480,
    "groups": [
      {
        "id": "11_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "11_01",
            "title": "Pengetahuan Bela Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "11_01"
          },
          {
            "id": "11_02",
            "title": "Wawasan Kebangsaan",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "11_01"
          },
          {
            "id": "11_03",
            "title": "Ketahanan Nasional",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "11_01"
          },
          {
            "id": "11_04",
            "title": "Kebijakan Penyelenggaraan Pertahanan Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "11_01"
          }
        ]
      },
      {
        "id": "11_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "11_05",
            "title": "SBS. Kepemimpinan",
            "jp": 60,
            "subSubMateris": [
              "Pengantar Kepemimpinan",
              "Karakter dan Kompetensi Pemimpin",
              "Membangun Tim Efektif",
              "Kepemimpinan dan Membangun Budaya Inovasi",
              "Etika dan Integritas Kepemimpinan Pancasila",
              "Kepemimpinan Berwawasan Bela Negara"
            ],
            "linkedSubjectCode": "11_02",
            "linkedSubjectCodes": [
              "11_02",
              "11_03",
              "11_04"
            ],
            "subSubLinkedCodes": [
              "11_02",
              "11_02",
              "11_03",
              "11_03",
              "11_04",
              "11_04"
            ]
          },
          {
            "id": "11_06",
            "title": "SBS. Wawasan Manajemen",
            "jp": 48,
            "subSubMateris": [
              "Pengantar Manajemen",
              "Pengantar Organisasi",
              "Pengantar Manajemen Kebijakan Publik",
              "Manajemen Perubahan",
              "Manajemen Konflik"
            ],
            "linkedSubjectCode": "11_05",
            "linkedSubjectCodes": [
              "11_05",
              "11_06"
            ],
            "subSubLinkedCodes": [
              "11_05",
              "11_05",
              "11_05",
              "11_06",
              "11_06"
            ]
          },
          {
            "id": "11_07",
            "title": "SBS. Pengembangan Manajerial",
            "jp": 48,
            "subSubMateris": [
              "Teknik Koordinasi",
              "Teknik Komunikasi dan Human Relations",
              "Teknik Presentasi",
              "Teknik Penulisan Laporan",
              "Inovasi dan Kreativitas dalam Organisasi"
            ],
            "linkedSubjectCode": "11_07",
            "linkedSubjectCodes": [
              "11_07",
              "11_08"
            ],
            "subSubLinkedCodes": [
              "11_07",
              "11_07",
              "11_08",
              "11_08",
              "11_08"
            ]
          },
          {
            "id": "11_08",
            "title": "SBS. Analisis Kuantitatif",
            "jp": 40,
            "subSubMateris": [
              "Dasar-Dasar Penalaran",
              "Network Planning",
              "Teknik Analisis Manajemen",
              "Teknik Pengambilan Keputusan"
            ],
            "linkedSubjectCode": "11_09",
            "subSubLinkedCodes": [
              "11_09",
              "11_09",
              "11_09",
              "11_09"
            ]
          },
          {
            "id": "11_09",
            "title": "SBS. Reformasi Birokrasi",
            "jp": 48,
            "subSubMateris": [
              "Budaya Kerja Produktif",
              "Good Governance",
              "Pengetahuan Reformasi Birokrasi",
              "Operasional Pelayanan Prima",
              "Teknologi Informasi Komunikasi dalam Pelayanan"
            ],
            "linkedSubjectCode": "11_10",
            "linkedSubjectCodes": [
              "11_10",
              "11_11"
            ],
            "subSubLinkedCodes": [
              "11_10",
              "11_10",
              "11_10",
              "11_11",
              "11_11"
            ]
          },
          {
            "id": "11_10",
            "title": "SBS. Manajemen Sumber Daya Pertahanan",
            "jp": 44,
            "subSubMateris": [
              "Pengetahuan Manajemen Wilayah Pertahanan Negara",
              "Pengetahuan Manajemen Teknologi dan Industri Pertahanan Negara",
              "Pengetahuan Manajemen Sumber Daya Manusia Pertahanan",
              "Pengetahuan Manajemen Materiil, Fasilitas, dan Jasa Pertahanan"
            ],
            "linkedSubjectCode": "11_12",
            "linkedSubjectCodes": [
              "11_12",
              "11_13"
            ],
            "subSubLinkedCodes": [
              "11_12",
              "11_12",
              "11_13",
              "11_13"
            ]
          },
          {
            "id": "11_11",
            "title": "SBS. Manajemen Fungsi Pertahanan",
            "jp": 90,
            "subSubMateris": [
              "Organisasi dan Tata Kerja, Kemhan, dan TNI",
              "Sistem Perencanaan Pembangunan Pertahanan Negara (SPP Hanneg)",
              "Pengelolaan Program dan Anggaran Pertahanan Negara (PPA Hanneg)",
              "Pembinaan Kepegawaian di Lingkungan Kemhan dan TNI",
              "Pembinaan Keuangan Kemhan dan TNI",
              "Administrasi Umum Kemhan dan TNI",
              "Prosedur Pengadaan Barang dan Jasa di lingkungan Kemhan dan TNI",
              "Penatausahaan Barang Milik Negara",
              "Sistem Pengawasan Pemeriksaan Kemhan dan TNI"
            ],
            "linkedSubjectCode": "11_14",
            "linkedSubjectCodes": [
              "11_14",
              "11_15",
              "11_16"
            ],
            "subSubLinkedCodes": [
              "11_14",
              "11_14",
              "11_14",
              "11_15",
              "11_15",
              "11_15",
              "11_16",
              "11_16",
              "11_16"
            ]
          }
        ]
      },
      {
        "id": "11_G3",
        "groupType": "Pendukung",
        "materiTitle": "Studi Pendukung",
        "subMateris": [
          {
            "id": "11_12",
            "title": "Hukum Humaniter dan Hak Asasi Manusia",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "11_17"
          },
          {
            "id": "11_13",
            "title": "Pengetahuan Tindak Pidana Korupsi",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "11_17"
          },
          {
            "id": "11_14",
            "title": "Keamanan Siber",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "11_17"
          },
          {
            "id": "11_15",
            "title": "Pengenalan Teknologi Kecerdasan Buatan (Artificial Intelligence) AI",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "11_17"
          }
        ]
      },
      {
        "id": "11_G4",
        "groupType": "Lain-Lain",
        "materiTitle": "Lain-Lain",
        "subMateris": [
          {
            "id": "11_16",
            "title": "Upacara Pembukaan/Penutupan",
            "jp": 2,
            "subSubMateris": []
          },
          {
            "id": "11_17",
            "title": "Pengenalan Lembaga",
            "jp": 2,
            "subSubMateris": []
          },
          {
            "id": "11_18",
            "title": "Penjelasan Kurikulum",
            "jp": 2,
            "subSubMateris": []
          },
          {
            "id": "11_19",
            "title": "Penjelasan Tata Tertib",
            "jp": 2,
            "subSubMateris": []
          },
          {
            "id": "11_20",
            "title": "Bimbingan dan Pengasuhan",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "11_21",
            "title": "Pre Test dan Post Test",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "11_22",
            "title": "Pembinaan Jasmani dan Olahraga Bersama",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "11_23",
            "title": "Jam Pimpinan",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "11_24",
            "title": "Evaluasi Penyelenggaraan Pelatihan",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "11_25",
            "title": "Jam Cadangan",
            "jp": 2,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "12": {
    "totalJp": 80,
    "groups": [
      {
        "id": "12_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Workshop",
        "subMateris": [
          {
            "id": "12_01",
            "title": "Pembelajaran Agenda I, II, dan III",
            "jp": 18,
            "subSubMateris": [],
            "linkedSubjectCode": "12_01"
          },
          {
            "id": "12_02",
            "title": "Ceramah Kebijakan PKA",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "12_02"
          },
          {
            "id": "12_03",
            "title": "Manajemen Penyelenggaraan PKA, Manajemen Workshop, dan Manajemen LMS",
            "jp": 14,
            "subSubMateris": [],
            "linkedSubjectCode": "12_03"
          },
          {
            "id": "12_04",
            "title": "Aktualisasi Kepemimpinan Pelayanan Coaching dan Mentoring",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "12_04"
          },
          {
            "id": "12_05",
            "title": "Penyusunan Produk Pembelajaran Workshop",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "12_05"
          },
          {
            "id": "12_06",
            "title": "Evaluasi",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "12_06"
          }
        ]
      }
    ]
  },
  "13": {
    "totalJp": 80,
    "groups": [
      {
        "id": "13_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Workshop",
        "subMateris": [
          {
            "id": "13_01",
            "title": "Pembelajaran Agenda I, II, dan III",
            "jp": 14,
            "subSubMateris": [],
            "linkedSubjectCode": "13_01"
          },
          {
            "id": "13_02",
            "title": "Kebijakan Pelatihan Dasar CPNS",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "13_02"
          },
          {
            "id": "13_03",
            "title": "Manajemen Penyelenggaraan Pelatihan Dasar CPNS, LMS, dan Workshop",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "13_03"
          },
          {
            "id": "13_04",
            "title": "Pembelajaran Agenda Habituasi",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "13_04"
          },
          {
            "id": "13_05",
            "title": "Coaching, Mentoring dan Pola Pendampingan",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "13_05"
          },
          {
            "id": "13_06",
            "title": "Penajaman Mata Pelatihan Agenda I, II, dan III",
            "jp": 14,
            "subSubMateris": [],
            "linkedSubjectCode": "13_06"
          },
          {
            "id": "13_07",
            "title": "Evaluasi Agenda I, II, dan III",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "13_07"
          }
        ]
      }
    ]
  },
  "14": {
    "totalJp": 45,
    "groups": [
      {
        "id": "14_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "14_01",
            "title": "Kebijakan Pembangunan dan Reformasi Birokrasi",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "14_01"
          },
          {
            "id": "14_02",
            "title": "Mindset dan Orientasi Pelayanan Publik",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "14_02"
          },
          {
            "id": "14_03",
            "title": "Konsep Dasar & Kerangka Kerja Manajemen Perubahan",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "14_03"
          },
          {
            "id": "14_04",
            "title": "Perencanaan dan Strategi Komunikasi Perubahan",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "14_04"
          },
          {
            "id": "14_05",
            "title": "Implementasi dan Pengukuran Keberhasilan Perubahan",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "14_05"
          },
          {
            "id": "14_06",
            "title": "Pemanfaatan Teknologi dan Inovasi Digital dalam Perubahan",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "14_06"
          },
          {
            "id": "14_07",
            "title": "Evaluasi dan Rencana Tindak Lanjut (Action Plan)",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "14_07"
          }
        ]
      }
    ]
  },
  "15": {
    "totalJp": 540,
    "groups": [
      {
        "id": "15_G1",
        "groupType": "Dasar",
        "materiTitle": "Pembelajaran Mandiri",
        "subMateris": [
          {
            "id": "15_01",
            "title": "Pembelajaran Agenda I",
            "jp": 21,
            "subSubMateris": [
              "Kepemimpinan Pancasila dan Nasionalisme",
              "Pembuatan Esai Isu-Isu Agenda I"
            ],
            "subSubLinkedCodes": [
              "15_01",
              "15_01"
            ],
            "linkedSubjectCode": "15_01"
          },
          {
            "id": "15_02",
            "title": "Pembelajaran dan Penilaian Sikap Perilaku Mata Pelatihan Dasar: Self Resilience dan Berpikir Kritis",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "15_05"
          },
          {
            "id": "15_03",
            "title": "Pembelajaran Agenda II",
            "jp": 21,
            "subSubMateris": [
              "Kepemimpinan Kinerja",
              "Pembuatan Esai Isu-Isu Agenda II"
            ],
            "subSubLinkedCodes": [
              "15_02",
              "15_02"
            ],
            "linkedSubjectCode": "15_02"
          },
          {
            "id": "15_04",
            "title": "Pembelajaran Agenda III",
            "jp": 21,
            "subSubMateris": [
              "Manajemen Pekerjaan",
              "Pembuatan Esai Isu-Isu Agenda III"
            ],
            "subSubLinkedCodes": [
              "15_03",
              "15_03"
            ],
            "linkedSubjectCode": "15_03"
          },
          {
            "id": "15_05",
            "title": "Pembelajaran dan Penilaian Sikap Perilaku Mata Pelatihan Dasar: Digital Skill dalam Pembuatan Kebijakan",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "15_05"
          },
          {
            "id": "15_06",
            "title": "Pembelajaran Agenda IV: Aktualisasi Kepemimpinan Kinerja Organisasi",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "15_04"
          },
          {
            "id": "15_07",
            "title": "Pembelajaran Mata Pelatihan Pilihan Penunjang Aktualisasi Publik Kepemimpinan Kinerja Organisasi",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "15_04"
          },
          {
            "id": "15_08",
            "title": "Pemetaan Sikap Perilaku Kepemimpinan dan Pengembangan Potensi Diri",
            "jp": 8,
            "subSubMateris": []
          }
        ]
      },
      {
        "id": "15_G2",
        "groupType": "Inti",
        "materiTitle": "Pembelajaran E-Learning",
        "subMateris": [
          {
            "id": "15_09",
            "title": "Overview Kebijakan Pelatihan dan Penjelasan Pemetaan Sikap Perilaku Kepemimpinan dan Strategi Pengembangan Potensi Diri",
            "jp": 8,
            "subSubMateris": []
          },
          {
            "id": "15_10",
            "title": "Pembelajaran Agenda I: Kepemimpinan Pancasila dan Nasionalisme (E-Learning)",
            "jp": 17,
            "subSubMateris": [],
            "linkedSubjectCode": "15_01"
          },
          {
            "id": "15_11",
            "title": "Pembelajaran Agenda II: Kepemimpinan Kinerja (E-Learning)",
            "jp": 19,
            "subSubMateris": [],
            "linkedSubjectCode": "15_02"
          },
          {
            "id": "15_12",
            "title": "Pembelajaran Agenda III: Manajemen Kinerja (E-Learning)",
            "jp": 21,
            "subSubMateris": [],
            "linkedSubjectCode": "15_03"
          },
          {
            "id": "15_13",
            "title": "Pembelajaran Agenda IV: Aktualisasi Kepemimpinan Kinerja (E-Learning)",
            "jp": 17,
            "subSubMateris": [],
            "linkedSubjectCode": "15_04"
          }
        ]
      },
      {
        "id": "15_G3",
        "groupType": "Inti",
        "materiTitle": "Pembelajaran Klasikal Tahap I",
        "subMateris": [
          {
            "id": "15_14",
            "title": "Ceramah Isu Strategis dan Kepemimpinan Kinerja Organisasi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "15_06"
          },
          {
            "id": "15_15",
            "title": "Ceramah Etika dan Integritas Kepemimpinan Pancasila",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "15_06"
          },
          {
            "id": "15_16",
            "title": "Overview Kebijakan Pelatihan dan Pengecekan Kegiatan Pemetaan Sikap Perilaku Kepemimpinan dan Strategi Pengembangan Potensi Diri",
            "jp": 8,
            "subSubMateris": []
          },
          {
            "id": "15_17",
            "title": "Pembelajaran Agenda I: Kepemimpinan Pancasila dan Nasionalisme (Klasikal)",
            "jp": 19,
            "subSubMateris": [],
            "linkedSubjectCode": "15_01"
          },
          {
            "id": "15_18",
            "title": "Ceramah Manajemen Perubahan Sektor Publik",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "15_06"
          },
          {
            "id": "15_19",
            "title": "Pembelajaran Agenda II: Kepemimpinan Kinerja (Klasikal)",
            "jp": 21,
            "subSubMateris": [],
            "linkedSubjectCode": "15_02"
          },
          {
            "id": "15_20",
            "title": "Ceramah Manajemen Kinerja",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "15_06"
          },
          {
            "id": "15_21",
            "title": "Pembelajaran Agenda III: Manajemen Kinerja (Klasikal)",
            "jp": 22,
            "subSubMateris": [],
            "linkedSubjectCode": "15_03"
          },
          {
            "id": "15_22",
            "title": "Pembekalan Studi Lapangan Kinerja Organisasi",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "15_07"
          },
          {
            "id": "15_23",
            "title": "Studi Lapangan Kinerja Organisasi",
            "jp": 28,
            "subSubMateris": [],
            "linkedSubjectCode": "15_07"
          },
          {
            "id": "15_24",
            "title": "Berbagi Pengalaman Hasil Studi Lapangan Kinerja Organisasi",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "15_07"
          },
          {
            "id": "15_25",
            "title": "Ceramah Studi Lapangan Kinerja Organisasi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "15_07"
          },
          {
            "id": "15_26",
            "title": "Penyusunan Rancangan Aksi Perubahan Kinerja Organisasi (Mandiri)",
            "jp": 19,
            "subSubMateris": [],
            "linkedSubjectCode": "15_08"
          },
          {
            "id": "15_27",
            "title": "Evaluasi Akademik",
            "jp": 10,
            "subSubMateris": []
          },
          {
            "id": "15_28",
            "title": "Pembimbingan Merancang Aksi Perubahan Kinerja Organisasi",
            "jp": 17,
            "subSubMateris": [],
            "linkedSubjectCode": "15_08"
          },
          {
            "id": "15_29",
            "title": "Pembekalan Implementasi Aksi Perubahan Kinerja Organisasi",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "15_08"
          },
          {
            "id": "15_30",
            "title": "Seminar Rancangan Aksi Perubahan Kinerja Organisasi",
            "jp": 19,
            "subSubMateris": [],
            "linkedSubjectCode": "15_08"
          }
        ]
      },
      {
        "id": "15_G4",
        "groupType": "Inti",
        "materiTitle": "Aktualisasi dan Pembelajaran Klasikal Tahap II",
        "subMateris": [
          {
            "id": "15_31",
            "title": "Aktualisasi Kepemimpinan Kinerja",
            "jp": 32,
            "subSubMateris": [],
            "linkedSubjectCode": "15_08"
          },
          {
            "id": "15_32",
            "title": "Pembimbingan Aksi Perubahan",
            "jp": 17,
            "subSubMateris": [],
            "linkedSubjectCode": "15_08"
          },
          {
            "id": "15_33",
            "title": "Seminar Aksi Perubahan",
            "jp": 19,
            "subSubMateris": [],
            "linkedSubjectCode": "15_08"
          },
          {
            "id": "15_34",
            "title": "Ceramah Kebijakan dan Tindak Lanjut Hasil Pelatihan",
            "jp": 9,
            "subSubMateris": []
          }
        ]
      },
      {
        "id": "15_G5",
        "groupType": "Pendukung",
        "materiTitle": "Komitmen Belajar dan Evaluasi Sikap",
        "subMateris": [
          {
            "id": "15_35",
            "title": "Pembangunan Komitmen Bersama",
            "jp": 8,
            "subSubMateris": []
          },
          {
            "id": "15_36",
            "title": "Dinamika Kelompok",
            "jp": 9,
            "subSubMateris": []
          },
          {
            "id": "15_37",
            "title": "Sosiometri",
            "jp": 7,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "16": {
    "totalJp": 320,
    "groups": [
      {
        "id": "16_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "16_01",
            "title": "Pengetahuan Bela Negara dalam Sistem Pertahanan Negara",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "16_01"
          },
          {
            "id": "16_02",
            "title": "Manajemen Infrastruktur TI",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "16_01"
          },
          {
            "id": "16_03",
            "title": "Manajemen Risiko TI",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "16_01"
          }
        ]
      },
      {
        "id": "16_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "16_04",
            "title": "Pengenalan Keamanan Siber (Cyber Security Basics)",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "16_02"
          },
          {
            "id": "16_05",
            "title": "Jaringan Komputer dan Internet",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "16_02"
          },
          {
            "id": "16_06",
            "title": "Enkripsi dan Keamanan Data",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "16_02"
          },
          {
            "id": "16_07",
            "title": "Sistem Operasi dan Keamanan",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "16_02"
          },
          {
            "id": "16_08",
            "title": "Manajemen Risiko Keamanan Siber",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "16_02"
          },
          {
            "id": "16_09",
            "title": "Perkembangan Teknologi Keamanan Terbaru",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "16_02"
          },
          {
            "id": "16_10",
            "title": "Laboratorium Class Activity",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "16_02"
          },
          {
            "id": "16_11",
            "title": "Dasar-Dasar Cyber Defence",
            "jp": 79,
            "subSubMateris": [
              "Konsep Dasar Keamanan dan Ketahanan Siber",
              "Identifikasi Ancaman Siber",
              "Prinsip-Prinsip Pertahanan Siber",
              "Analisis Lalu Lintas Jaringan (Wireshark)",
              "Windows Security",
              "Kali Linux untuk Keamanan Siber",
              "Pengamanan Data/Kriptografi",
              "Pengantar Digital Forensik",
              "Computer Security Incident Response Team (CSIRT)",
              "Security Operations Center (SOC)",
              "Ujian Dasar-Dasar Cyber Defence"
            ],
            "subSubLinkedCodes": [
              "16_03",
              "16_03",
              "16_03",
              "16_03",
              "16_03",
              "16_03",
              "16_04",
              "16_04",
              "16_04",
              "16_04",
              "16_04"
            ],
            "linkedSubjectCode": "16_03",
            "linkedSubjectCodes": [
              "16_03",
              "16_04"
            ]
          },
          {
            "id": "16_12",
            "title": "Junior Penetration Tester (JPT)",
            "jp": 60,
            "subSubMateris": [
              "Mengumpulkan Informasi yang Diperlukan untuk Pengujian Keamanan Siber (Information Gathering) #UK1 JPT",
              "Mencari Kerentanan sesuai Ruang Lingkup Pengujian",
              "Menguji Kerentanan pada Objek Pengujian (Exploitation)",
              "Melakukan Kompilasi Temuan Hasil Pengujian Keamanan",
              "Menyusun Laporan Hasil Pengujian Keamanan Siber",
              "Melaksanakan dan Menjaga Etika Profesi",
              "Workshop Uji Kompetensi JPT",
              "Uji Kompetensi/Sertifikasi JPT"
            ],
            "subSubLinkedCodes": [
              "16_05",
              "16_05",
              "16_05",
              "16_05",
              "16_05",
              "16_05",
              "16_05",
              "16_05"
            ],
            "linkedSubjectCode": "16_05"
          },
          {
            "id": "16_13",
            "title": "Associate Digital Evidence First Responder (ADEFR)",
            "jp": 72,
            "subSubMateris": [
              "Mempersiapkan Penanganan Pertama Bukti Elektronik",
              "Mencari Bukti Elektronik Fisik Mandiri (Stand Alone Devices)",
              "Mencari Bukti Elektronik Fisik yang Terkoneksi ke Jaringan (Networked Devices)",
              "Mengumpulkan Informasi Non-Elektronik",
              "Memilih Opsi untuk Koleksi atau Akuisisi",
              "Mengumpulkan Bukti Elektronik dalam Kondisi Masih Hidup/On",
              "Mengumpulkan Bukti Elektronik dalam Kondisi Sudah Mati/Off",
              "Mengumpulkan Bukti Elektronik yang Terkoneksi ke Jaringan (Networked Devices)",
              "Mengumpulkan Bukti Elektronik dari Sistem Closed Circuit Television (CCTV)",
              "Ujian ADEFR"
            ],
            "subSubLinkedCodes": [
              "16_06",
              "16_06",
              "16_06",
              "16_06",
              "16_06",
              "16_06",
              "16_06",
              "16_06",
              "16_06",
              "16_06"
            ],
            "linkedSubjectCode": "16_06"
          },
          {
            "id": "16_14",
            "title": "Kebijakan dan Strategi Perang Informasi",
            "jp": 28,
            "subSubMateris": [
              "Kebijakan Siber Nasional",
              "Information Security Management System (ISMS) ISO 27001",
              "Doktrin dan Perang Informasi di Dunia Maya",
              "Ujian Kebijakan dan Strategi Perang Informasi"
            ],
            "subSubLinkedCodes": [
              "16_07",
              "16_07",
              "16_07",
              "16_07"
            ],
            "linkedSubjectCode": "16_07"
          },
          {
            "id": "16_15",
            "title": "Cyber Attack and Defense Simulation",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "16_07"
          }
        ]
      }
    ]
  },
  "17": {
    "totalJp": 160,
    "groups": [
      {
        "id": "17_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "17_01",
            "title": "Bela Negara dalam Sistem Pertahanan Negara",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "17_01"
          },
          {
            "id": "17_02",
            "title": "Anti Korupsi",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "17_01"
          },
          {
            "id": "17_03",
            "title": "Reformasi Birokrasi Kemhan dan TNI",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "17_01"
          }
        ]
      },
      {
        "id": "17_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "17_04",
            "title": "Sasaran Kinerja Pegawai",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "17_02"
          },
          {
            "id": "17_05",
            "title": "Pelayanan Publik",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "17_02"
          },
          {
            "id": "17_06",
            "title": "Pengelolaan Administrasi Umum Kemhan dan TNI",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "17_02"
          },
          {
            "id": "17_07",
            "title": "Etika Profesi ASN",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "17_03"
          },
          {
            "id": "17_08",
            "title": "Akuntabilitas Kinerja",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "17_03"
          },
          {
            "id": "17_09",
            "title": "Disiplin PNS",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_03"
          },
          {
            "id": "17_10",
            "title": "Manajemen Kepegawaian Negara",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_03"
          },
          {
            "id": "17_11",
            "title": "Manajemen Perkantoran Modern",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_04"
          },
          {
            "id": "17_12",
            "title": "Komunikasi dalam Organisasi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_04"
          },
          {
            "id": "17_13",
            "title": "Pemanfaatan Teknologi Informasi (TI)",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_04"
          },
          {
            "id": "17_14",
            "title": "Teknik Presentasi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_05"
          },
          {
            "id": "17_15",
            "title": "Dasar-Dasar Kepemimpinan",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_05"
          },
          {
            "id": "17_16",
            "title": "Peraturan Baris Berbaris dan Penghormatan",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "17_05"
          },
          {
            "id": "17_17",
            "title": "Ujian Komprehensif",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "17_06"
          }
        ]
      },
      {
        "id": "17_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "17_18",
            "title": "Outbound",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "17_06"
          }
        ]
      }
    ]
  },
  "18": {
    "totalJp": 160,
    "groups": [
      {
        "id": "18_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "18_01",
            "title": "Bela Negara dalam Sistem Pertahanan Negara",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "18_01"
          },
          {
            "id": "18_02",
            "title": "Organisasi Kemhan dan TNI",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "18_01"
          },
          {
            "id": "18_03",
            "title": "Manajemen Perkantoran Modern",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "18_01"
          },
          {
            "id": "18_04",
            "title": "Anti Korupsi",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "18_01"
          }
        ]
      },
      {
        "id": "18_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "18_05",
            "title": "Jenis, Bentuk dan Format Naskah Dinas",
            "jp": 57,
            "subSubMateris": [
              "Naskah Dinas Arahan",
              "Naskah Dinas Korespondensi",
              "Naskah Dinas Khusus",
              "Naskah Dinas Umum",
              "Naskah Dinas Laporan",
              "Naskah Dinas Telaahan Staf",
              "Naskah Dinas Perubahan, Pencabutan, Pembatalan dan Ralat"
            ],
            "subSubLinkedCodes": [
              "18_02",
              "18_02",
              "18_02",
              "18_02",
              "18_02",
              "18_02",
              "18_02"
            ],
            "linkedSubjectCode": "18_02"
          },
          {
            "id": "18_06",
            "title": "Pembuatan Naskah Dinas",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "18_03"
          },
          {
            "id": "18_07",
            "title": "Penandatanganan Naskah Dinas",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "18_03"
          },
          {
            "id": "18_08",
            "title": "Pengendalian Naskah Dinas",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "18_03"
          },
          {
            "id": "18_09",
            "title": "Tata Naskah",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "18_04"
          },
          {
            "id": "18_10",
            "title": "Pemanfaatan Teknologi Informasi",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "18_04"
          },
          {
            "id": "18_11",
            "title": "Manajemen Kearsipan",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "18_04"
          },
          {
            "id": "18_12",
            "title": "Simulasi Administrasi Umum",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "18_05"
          },
          {
            "id": "18_13",
            "title": "Ujian Komprehensif",
            "jp": 7,
            "subSubMateris": []
          }
        ]
      },
      {
        "id": "18_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "18_14",
            "title": "Outbound",
            "jp": 5,
            "subSubMateris": []
          },
          {
            "id": "18_15",
            "title": "Administrasi Perkantoran dan Koordinasi",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "18_05"
          }
        ]
      }
    ]
  },
  "19": {
    "totalJp": 80,
    "groups": [
      {
        "id": "19_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "19_01",
            "title": "Pengetahuan Bela Negara dalam Sistem Hanneg",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "19_01"
          },
          {
            "id": "19_02",
            "title": "Etika dan Kode Etik Profesi Tenaga Kesehatan",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "19_01"
          },
          {
            "id": "19_03",
            "title": "Perlindungan Hukum Kesehatan bagi Nakes",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "19_01"
          },
          {
            "id": "19_04",
            "title": "Kearifan Lokal Pelayanan Prima di Bidang Kesehatan",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "19_01"
          },
          {
            "id": "19_05",
            "title": "Kebijakan K3",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "19_01"
          },
          {
            "id": "19_06",
            "title": "Implementasi K3 dalam Standar Akreditasi",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "19_01"
          }
        ]
      },
      {
        "id": "19_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "19_07",
            "title": "Penerapan Sistem Manajemen K3 di Fasyankes",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "19_02"
          },
          {
            "id": "19_08",
            "title": "Identifikasi Potensi Bahaya dan Manajemen Risiko K3",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "19_03"
          },
          {
            "id": "19_09",
            "title": "Upaya Promotif Preventif Kesehatan Kerja bagi SDM",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "19_04"
          },
          {
            "id": "19_10",
            "title": "Penerapan Sistem Ergonomi",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "19_04"
          },
          {
            "id": "19_11",
            "title": "Pengelolaan Sarana, Prasarana, dan Peralatan Medis dari Aspek Keselamatan dan Kesehatan Kerja",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "19_05"
          },
          {
            "id": "19_12",
            "title": "Pengelolaan B3, Limbah B3, dan Limbah Domestik dari Aspek Keselamatan dan Kesehatan Kerja",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "19_06"
          },
          {
            "id": "19_13",
            "title": "Kesiapsiagaan Menghadapi Kondisi Darurat atau Bencana, Termasuk Kebakaran",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "19_07"
          }
        ]
      },
      {
        "id": "19_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "19_14",
            "title": "Dinamika Kelompok",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "19_15",
            "title": "Rencana Tindak Lanjut (RTL)",
            "jp": 4,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "20": {
    "totalJp": 560,
    "groups": [
      {
        "id": "20_G1",
        "groupType": "Dasar",
        "materiTitle": "Mata Pelatihan pada Kelompok Pelatihan Dasar",
        "subMateris": [
          {
            "id": "20_01",
            "title": "Rumpun Penguatan Pola Pikir (Mindset)",
            "jp": 33,
            "subSubMateris": [
              "Resiliensi Diri",
              "Gender Equality, Disability and Social Inclusion (GEDSI)"
            ],
            "subSubLinkedCodes": [
              "20_06",
              "20_06"
            ],
            "linkedSubjectCode": "20_06"
          },
          {
            "id": "20_02",
            "title": "Keterampilan Digital dalam Penyusunan Kebijakan",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "20_06"
          }
        ]
      },
      {
        "id": "20_G2",
        "groupType": "Inti",
        "materiTitle": "Agenda Kepemimpinan Pancasila dan Bela Negara",
        "subMateris": [
          {
            "id": "20_03",
            "title": "Etika dan Integritas Kepemimpinan Pancasila",
            "jp": 25,
            "subSubMateris": [],
            "linkedSubjectCode": "20_01"
          },
          {
            "id": "20_04",
            "title": "Bela Negara Kepemimpinan Pancasila",
            "jp": 25,
            "subSubMateris": [],
            "linkedSubjectCode": "20_01"
          }
        ]
      },
      {
        "id": "20_G3",
        "groupType": "Inti",
        "materiTitle": "Agenda Kepemimpinan Pelayanan",
        "subMateris": [
          {
            "id": "20_05",
            "title": "Diagnosa Organisasi",
            "jp": 25,
            "subSubMateris": [],
            "linkedSubjectCode": "20_02"
          },
          {
            "id": "20_06",
            "title": "Berpikir Kreatif dalam Pelayanan",
            "jp": 25,
            "subSubMateris": [],
            "linkedSubjectCode": "20_02"
          },
          {
            "id": "20_07",
            "title": "Membangun Tim Efektif di Era New Normal",
            "jp": 25,
            "subSubMateris": [],
            "linkedSubjectCode": "20_02"
          },
          {
            "id": "20_08",
            "title": "Kepemimpinan dalam Pelaksanaan Pekerjaan",
            "jp": 25,
            "subSubMateris": [],
            "linkedSubjectCode": "20_02"
          }
        ]
      },
      {
        "id": "20_G4",
        "groupType": "Inti",
        "materiTitle": "Agenda Pengendalian Pekerjaan",
        "subMateris": [
          {
            "id": "20_09",
            "title": "Komunikasi dalam Pelayanan Publik",
            "jp": 24,
            "subSubMateris": [],
            "linkedSubjectCode": "20_03"
          },
          {
            "id": "20_10",
            "title": "Perencanaan Kegiatan Pelayanan Publik",
            "jp": 24,
            "subSubMateris": [],
            "linkedSubjectCode": "20_03"
          },
          {
            "id": "20_11",
            "title": "Penyusunan RKA Pelayanan Publik",
            "jp": 24,
            "subSubMateris": [],
            "linkedSubjectCode": "20_03"
          },
          {
            "id": "20_12",
            "title": "Pelayanan Publik Digital",
            "jp": 24,
            "subSubMateris": [],
            "linkedSubjectCode": "20_03"
          },
          {
            "id": "20_13",
            "title": "Manajemen Mutu",
            "jp": 24,
            "subSubMateris": [],
            "linkedSubjectCode": "20_04"
          },
          {
            "id": "20_14",
            "title": "Manajemen Pengawasan",
            "jp": 24,
            "subSubMateris": [],
            "linkedSubjectCode": "20_04"
          },
          {
            "id": "20_15",
            "title": "Pengendalian Pelaksanaan Kegiatan",
            "jp": 24,
            "subSubMateris": [],
            "linkedSubjectCode": "20_04"
          }
        ]
      },
      {
        "id": "20_G5",
        "groupType": "Inti",
        "materiTitle": "Agenda Aktualisasi Kepemimpinan Pelayanan",
        "subMateris": [
          {
            "id": "20_16",
            "title": "Studi Lapangan Pelayanan Publik",
            "jp": 44,
            "subSubMateris": [],
            "linkedSubjectCode": "20_05"
          },
          {
            "id": "20_17",
            "title": "Aksi Perubahan Kualitas Pelayanan Publik",
            "jp": 53,
            "subSubMateris": [],
            "linkedSubjectCode": "20_05"
          }
        ]
      },
      {
        "id": "20_G6",
        "groupType": "Pendukung",
        "materiTitle": "Mata Pelatihan dalam Kelompok Mata Pelatihan Pilihan",
        "subMateris": [
          {
            "id": "20_18",
            "title": "Manajemen Pemerintahan",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "20_06"
          },
          {
            "id": "20_19",
            "title": "Hak Asasi Manusia",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "20_06"
          },
          {
            "id": "20_20",
            "title": "Pengadaan Barang dan Jasa",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "20_06"
          },
          {
            "id": "20_21",
            "title": "Pertumbuhan Ekonomi Hijau",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "20_06"
          },
          {
            "id": "20_22",
            "title": "Pengawasan Berbasis Risiko",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "20_06"
          },
          {
            "id": "20_23",
            "title": "Pencegahan dan Penanggulangan Ekstremisme Berbasis Kekerasan yang Mengarah pada Terorisme",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "20_06"
          }
        ]
      }
    ]
  },
  "21": {
    "totalJp": 45,
    "groups": [
      {
        "id": "21_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "21_01",
            "title": "Pengetahuan Bela Negara dalam Sishanneg",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "21_01"
          },
          {
            "id": "21_02",
            "title": "Good Governance",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "21_01"
          },
          {
            "id": "21_03",
            "title": "Keselarasan Strategis Organisasi (Strategic Alignment)",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "21_02"
          },
          {
            "id": "21_04",
            "title": "Manajemen Siklus Kinerja (Performance Management Cycle)",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "21_03"
          },
          {
            "id": "21_05",
            "title": "Penilaian Kinerja Objektif (E-Kinerja & Dokumen Penilaian)",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "21_04"
          },
          {
            "id": "21_06",
            "title": "Tindak Lanjut Hasil Penilaian (Reward & Punishment)",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "21_05"
          }
        ]
      }
    ]
  },
  "22": {
    "totalJp": 80,
    "groups": [
      {
        "id": "22_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "22_01",
            "title": "Ceramah Substantif (Pembukaan dan Penutupan)",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "22_01"
          },
          {
            "id": "22_02",
            "title": "Pengarahan Program",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "22_01"
          },
          {
            "id": "22_03",
            "title": "Melaksanakan dan Menjaga Etika Profesi",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "22_01"
          },
          {
            "id": "22_04",
            "title": "Melakukan Analisis Keamanan Siber terhadap Insiden Keamanan Siber untuk Menentukan Kendali",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "22_02"
          },
          {
            "id": "22_05",
            "title": "Melakukan Deteksi Kerentanan Aset Teknologi Informasi (TI)",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "22_03"
          },
          {
            "id": "22_06",
            "title": "Melakukan Pemantauan Aset Teknologi Informasi (TI) terhadap Aktivitas Ancaman Siber",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "22_04"
          },
          {
            "id": "22_07",
            "title": "Memberikan Tiket terhadap Insiden Keamanan Siber",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "22_05"
          },
          {
            "id": "22_08",
            "title": "Menganalisis Log pada Security Operations Center (SOC)",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "22_06"
          },
          {
            "id": "22_09",
            "title": "Menganalisis Dampak Insiden Keamanan Siber",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "22_07"
          },
          {
            "id": "22_10",
            "title": "Review Penyelenggaraan Pelatihan",
            "jp": 3,
            "subSubMateris": []
          },
          {
            "id": "22_11",
            "title": "Workshop Uji Kompetensi",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "22_07"
          }
        ]
      }
    ]
  },
  "23": {
    "totalJp": 80,
    "groups": [
      {
        "id": "23_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "23_01",
            "title": "Pengetahuan Kewarganegaraan Indonesia",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "23_01"
          },
          {
            "id": "23_02",
            "title": "Pengetahuan Pertahanan Negara",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "23_01"
          }
        ]
      },
      {
        "id": "23_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "23_03",
            "title": "Substansi Bidang Design Pembelajaran",
            "jp": 11,
            "subSubMateris": [
              "Rancang Bangun Pembelajaran",
              "Metode Pembelajaran",
              "Pembelajaran Orang Dewasa"
            ],
            "subSubLinkedCodes": [
              "23_02",
              "23_02",
              "23_02"
            ],
            "linkedSubjectCode": "23_02"
          },
          {
            "id": "23_04",
            "title": "Substansi Manajemen PNS",
            "jp": 15,
            "subSubMateris": [
              "Pengetahuan tentang Jabatan PNS",
              "Teknik Penyusunan Sasaran Kinerja Pegawai (SKP)",
              "Ketentuan tentang Disiplin dan Kinerja Pegawai",
              "Etika Profesi PNS"
            ],
            "subSubLinkedCodes": [
              "23_03",
              "23_03",
              "23_03",
              "23_03"
            ],
            "linkedSubjectCode": "23_03"
          },
          {
            "id": "23_05",
            "title": "Substansi Tata Kelola Pemerintahan",
            "jp": 14,
            "subSubMateris": [
              "Manajemen Perkantoran Modern",
              "Sistem Penyelenggaraan Pemerintahan NKRI",
              "Dasar-Dasar Kepemimpinan",
              "Anti Korupsi"
            ],
            "subSubLinkedCodes": [
              "23_04",
              "23_04",
              "23_04",
              "23_04"
            ],
            "linkedSubjectCode": "23_04"
          },
          {
            "id": "23_06",
            "title": "Substansi Etos Kerja PNS",
            "jp": 14,
            "subSubMateris": [
              "Membangun Kerjasama Tim (Team Building)",
              "Komunikasi dalam Organisasi",
              "Membangun Budaya Kerja Berorientasi Mutu",
              "Pelayanan Publik"
            ],
            "subSubLinkedCodes": [
              "23_05",
              "23_05",
              "23_05",
              "23_05"
            ],
            "linkedSubjectCode": "23_05"
          },
          {
            "id": "23_07",
            "title": "Substansi Pengetahuan Administrasi Umum dan TI",
            "jp": 14,
            "subSubMateris": [
              "Pengurusan dan Pengelolaan Naskah Dinas Kemhan dan TNI",
              "Pengetahuan Administrasi Keuangan dan Materiil",
              "Pengetahuan dan Keterampilan Teknologi Informasi",
              "Dasar-Dasar Pembuatan Naskah dan Presentasi"
            ],
            "subSubLinkedCodes": [
              "23_06",
              "23_06",
              "23_06",
              "23_06"
            ],
            "linkedSubjectCode": "23_06"
          },
          {
            "id": "23_08",
            "title": "Praktik Mengajar (Micro Teaching)",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "23_07"
          }
        ]
      }
    ]
  },
  "24": {
    "totalJp": 36,
    "groups": [
      {
        "id": "24_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "24_01",
            "title": "Konsep Dasar Mastering Effective Communication",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "24_01"
          },
          {
            "id": "24_02",
            "title": "Future-Ready Workplace Culture (Budaya Kerja Siap Masa Depan)",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "24_02"
          },
          {
            "id": "24_03",
            "title": "Hubungan antara Komunikasi Efektif dan Budaya Kerja Future-Ready",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "24_03"
          },
          {
            "id": "24_04",
            "title": "Strategi Membangun Future-Ready Workplace Culture",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "24_04"
          },
          {
            "id": "24_05",
            "title": "Implementasi Mastering Effective Communication: Building a Future-Ready Workplace Culture",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "24_05"
          }
        ]
      }
    ]
  },
  "25": {
    "totalJp": 45,
    "groups": [
      {
        "id": "25_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "25_01",
            "title": "Kebijakan Statistik Sektoral dan Satu Data Indonesia",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "25_01"
          },
          {
            "id": "25_02",
            "title": "Konsep Dasar dan Proses Bisnis Statistik (GSBPM)",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "25_02"
          },
          {
            "id": "25_03",
            "title": "Perencanaan dan Pengumpulan Data Statistik",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "25_03"
          },
          {
            "id": "25_04",
            "title": "Standar Data, Metadata, dan Kode Referensi",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "25_04"
          },
          {
            "id": "25_05",
            "title": "Pengolahan, Validasi, dan Pemeriksaan Kualitas Data",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "25_05"
          },
          {
            "id": "25_06",
            "title": "Analisis dan Interpretasi Data Statistik",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "25_06"
          },
          {
            "id": "25_07",
            "title": "Visualisasi, Penyajian, dan Diseminasi Data",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "25_07"
          },
          {
            "id": "25_08",
            "title": "Praktik Pengelolaan Data Statistik Sektoral",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "25_08"
          },
          {
            "id": "25_09",
            "title": "Evaluasi dan Presentasi Hasil Praktik",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "25_08"
          }
        ]
      }
    ]
  },
  "26": {
    "totalJp": 80,
    "groups": [
      {
        "id": "26_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "26_01",
            "title": "Pengarahan Program",
            "jp": 3,
            "subSubMateris": []
          },
          {
            "id": "26_02",
            "title": "Building Learning Commitment (BLC)",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "26_03",
            "title": "Pengantar Keamanan Jaringan",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "26_01"
          },
          {
            "id": "26_04",
            "title": "Konsep Pertahanan dan Tipe Serangan Siber",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "26_01"
          },
          {
            "id": "26_05",
            "title": "Manajemen Risiko Keamanan Siber",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "26_02"
          },
          {
            "id": "26_06",
            "title": "Kriptografi",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "26_02"
          },
          {
            "id": "26_07",
            "title": "Tanggapan Insiden Siber",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "26_03"
          },
          {
            "id": "26_08",
            "title": "Keamanan Sistem Operasi Windows",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "26_04"
          },
          {
            "id": "26_09",
            "title": "Keamanan Sistem Operasi Linux",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "26_04"
          },
          {
            "id": "26_10",
            "title": "Substantif",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "26_05"
          },
          {
            "id": "26_11",
            "title": "Visitasi",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "26_05"
          },
          {
            "id": "26_12",
            "title": "Review Penyelenggaraan Pelatihan",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "26_05"
          },
          {
            "id": "26_13",
            "title": "Pembukaan dan Penutupan Pelatihan",
            "jp": 3,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "27": {
    "totalJp": 320,
    "groups": [
      {
        "id": "27_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "27_01",
            "title": "Pre Test dan Building Learning Commitment (BLC)",
            "jp": 6,
            "subSubMateris": []
          },
          {
            "id": "27_02",
            "title": "Pengetahuan Bela Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "27_01"
          },
          {
            "id": "27_03",
            "title": "Pengetahuan Pertahanan Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "27_01"
          },
          {
            "id": "27_04",
            "title": "Rencana Umum Pengadaan Barang/Jasa di Lingkungan Kemhan dan TNI",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "27_01"
          },
          {
            "id": "27_05",
            "title": "Akuntabilitas dan Good Governance",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "27_01"
          }
        ]
      },
      {
        "id": "27_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "27_06",
            "title": "SBS. Manajemen Penganggaran",
            "jp": 42,
            "subSubMateris": [
              "Perencanaan Kebutuhan Barang/Jasa Pertahanan",
              "Kebijakan Akuntansi Berbasis Akrual",
              "Penyusunan Rencana Kerja Anggaran Kementerian/Lembaga",
              "Pokok-Pokok Pengelolaan Keuangan Negara"
            ],
            "subSubLinkedCodes": [
              "27_02",
              "27_02",
              "27_02",
              "27_02"
            ],
            "linkedSubjectCode": "27_02"
          },
          {
            "id": "27_07",
            "title": "SBS. Manajemen Pengadaan Barang/Jasa Pemerintah",
            "jp": 95,
            "subSubMateris": [
              "Pengantar Pengadaan Barang/Jasa Pemerintah",
              "Perencanaan Pengadaan Barang/Jasa Pemerintah Level-1",
              "Pemilihan Penyedia Pengadaan Barang/Jasa Pemerintah Level-1",
              "Pengelolaan Kontrak Pengadaan Barang/Jasa Pemerintah Level-1",
              "Pengelolaan Pengadaan Barang/Jasa Pemerintah secara Swakelola Level-1",
              "Pengantar Manajemen Rantai Pasok (Supply Chain Management)",
              "Synchronous",
              "Pengerjaan Try Out",
              "Pembahasan Try Out",
              "Pendalaman Materi"
            ],
            "subSubLinkedCodes": [
              "27_03",
              "27_03",
              "27_03",
              "27_03",
              "27_04",
              "27_04",
              undefined,
              undefined,
              undefined,
              undefined
            ],
            "linkedSubjectCode": "27_03",
            "linkedSubjectCodes": [
              "27_03",
              "27_04"
            ]
          },
          {
            "id": "27_08",
            "title": "SBS. Administrasi Materiil",
            "jp": 53,
            "subSubMateris": [
              "Verifikasi, Penerimaan, Penyimpanan, Pendistribusian dan Pengamanan Barang BMN",
              "Pemeliharaan Khusus Materiil Pertahanan (Bahan Peledak, Obat-Obatan, Elektronika)",
              "Aspek Perpajakan dalam Pengadaan Barang/Jasa",
              "Tatalaksana Ekspor-Impor dan Prosedur Kebijakan Kepabeanan",
              "Pengadaan Khusus"
            ],
            "subSubLinkedCodes": [
              "27_05",
              "27_05",
              "27_06",
              "27_06",
              "27_06"
            ],
            "linkedSubjectCode": "27_05",
            "linkedSubjectCodes": [
              "27_05",
              "27_06"
            ]
          },
          {
            "id": "27_09",
            "title": "SBS. Aplikasi",
            "jp": 38,
            "subSubMateris": [
              "Latihan Praktik/Simulasi Pengadaan Barang/Jasa Pemerintah",
              "Ujian Sertifikasi Keahlian Pengadaan Barang/Jasa",
              "Kunjungan Kerja"
            ],
            "subSubLinkedCodes": [
              "27_07",
              "27_07",
              undefined
            ],
            "linkedSubjectCode": "27_07"
          }
        ]
      },
      {
        "id": "27_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "27_10",
            "title": "Aplikasi Excel",
            "jp": 7,
            "subSubMateris": []
          },
          {
            "id": "27_11",
            "title": "Tuntutan Perbendaharaan dan Tuntutan Ganti Rugi",
            "jp": 7,
            "subSubMateris": []
          },
          {
            "id": "27_12",
            "title": "Sistem Akuntansi Instansi (SAI)",
            "jp": 7,
            "subSubMateris": []
          },
          {
            "id": "27_13",
            "title": "Sistem Informasi Manajemen Aset Negara (SIMAN)",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "27_07"
          },
          {
            "id": "27_14",
            "title": "Manajemen Risiko dalam Pengadaan Barang/Jasa",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "27_07"
          },
          {
            "id": "27_15",
            "title": "Ceramah",
            "jp": 19,
            "subSubMateris": [
              "Komisi Pemberantasan Korupsi (KPK): Tindak Pidana Korupsi Terkait Pengadaan Barang/Jasa",
              "Aparat Pengawas Internal Pemerintah (APIP): Pengadaan Barang/Jasa Kaitannya dalam Penyerapan Anggaran",
              "Transparansi dan Akuntabilitas Pengelolaan Keuangan Negara",
              "Integritas dan Etos Kerja Pegawai/Personel"
            ],
            "subSubLinkedCodes": [
              "27_07",
              "27_07",
              "27_07",
              undefined
            ],
            "linkedSubjectCode": "27_07"
          }
        ]
      }
    ]
  },
  "28": {
    "totalJp": 112,
    "groups": [
      {
        "id": "28_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "28_01",
            "title": "Kebijakan Kementerian Kesehatan tentang Kegawatdaruratan",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "28_01"
          },
          {
            "id": "28_02",
            "title": "Kebijakan Pengembangan Keprofesian Berkelanjutan bagi Perawat",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "28_01"
          },
          {
            "id": "28_03",
            "title": "Konsep Kegawatdaruratan",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "28_01"
          }
        ]
      },
      {
        "id": "28_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "28_04",
            "title": "Asuhan Keperawatan Gawat Darurat",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "28_02"
          },
          {
            "id": "28_05",
            "title": "Initial Assessment",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "28_02"
          },
          {
            "id": "28_06",
            "title": "Pengelolaan Jalan Nafas dan Pernafasan pada Kondisi Gawat Darurat",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "28_03"
          },
          {
            "id": "28_07",
            "title": "Bantuan Hidup Dasar (BHD)",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "28_04"
          },
          {
            "id": "28_08",
            "title": "Asuhan Keperawatan Gawat Darurat Dasar Syok Hipovolemik",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "28_05"
          },
          {
            "id": "28_09",
            "title": "Asuhan Keperawatan Gawat Darurat Dasar pada Sindrom Koroner Akut (SKA) atau Acute Coronary Syndrome (ACS)",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "28_06"
          },
          {
            "id": "28_10",
            "title": "Asuhan Keperawatan Gawat Darurat Dasar pada Trauma",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "28_06"
          }
        ]
      },
      {
        "id": "28_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "28_11",
            "title": "Building Learning Commitment (BLC)",
            "jp": 6,
            "subSubMateris": []
          },
          {
            "id": "28_12",
            "title": "Anti Korupsi",
            "jp": 6,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "29": {
    "totalJp": 45,
    "groups": [
      {
        "id": "29_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "29_01",
            "title": "Kebijakan Satu Data Indonesia dan Tata Kelola Statistik Sektoral",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "29_01"
          },
          {
            "id": "29_02",
            "title": "Konsep, Fungsi, dan Prinsip Metadata Statistik",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "29_02"
          },
          {
            "id": "29_03",
            "title": "Penyusunan Metadata Kegiatan Statistik (MS-Keg)",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "29_03"
          },
          {
            "id": "29_04",
            "title": "Penyusunan Metadata Variabel Statistik (MS-Var)",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "29_04"
          },
          {
            "id": "29_05",
            "title": "Penyusunan Metadata Indikator Statistik (MS-Ind)",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "29_05"
          },
          {
            "id": "29_06",
            "title": "Konsep dan Penerapan Standar Data Statistik (SDS)",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "29_06"
          },
          {
            "id": "29_07",
            "title": "Standardisasi Konsep, Definisi, Klasifikasi, Ukuran, dan Satuan",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "29_07"
          },
          {
            "id": "29_08",
            "title": "Validasi, Verifikasi, dan Pengelolaan Kualitas Metadata",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "29_08"
          },
          {
            "id": "29_09",
            "title": "Praktik Penyusunan Metadata dan Standardisasi Data",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "29_09"
          },
          {
            "id": "29_10",
            "title": "Evaluasi dan Presentasi Hasil Praktik",
            "jp": 3,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "30": {
    "totalJp": 80,
    "groups": [
      {
        "id": "30_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "30_01",
            "title": "Kebijakan Diklat Aparatur",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "30_01"
          },
          {
            "id": "30_02",
            "title": "Widyaiswara dan Peranannya",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "30_01"
          },
          {
            "id": "30_03",
            "title": "Psikologi Belajar Orang Dewasa",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "30_01"
          }
        ]
      },
      {
        "id": "30_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "30_04",
            "title": "Manajemen Kelas",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "30_02"
          },
          {
            "id": "30_05",
            "title": "Metode Pelajaran",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "30_02"
          },
          {
            "id": "30_06",
            "title": "Media Pembelajaran",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "30_02"
          },
          {
            "id": "30_07",
            "title": "Pengembangan Bahan Ajar, GBPP/RBPMD dan SAP/RP",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "30_03"
          },
          {
            "id": "30_08",
            "title": "Evaluasi Pembelajaran Diklat",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "30_04"
          },
          {
            "id": "30_09",
            "title": "Komunikasi dan Teknik Presentasi dalam Pembelajaran",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "30_04"
          },
          {
            "id": "30_10",
            "title": "Pelayanan Prima dalam Pembelajaran",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "30_04"
          }
        ]
      },
      {
        "id": "30_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "30_11",
            "title": "Ceramah Integritas dan Etos Kerja",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "30_05"
          },
          {
            "id": "30_12",
            "title": "Praktik Mengajar / Micro Teaching",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "30_05"
          }
        ]
      }
    ]
  },
  "31": {
    "totalJp": 480,
    "groups": [
      {
        "id": "31_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "31_01",
            "title": "Building Learning Commitment (BLC)",
            "jp": 8,
            "subSubMateris": []
          },
          {
            "id": "31_02",
            "title": "Pengetahuan Bela Negara",
            "jp": 13,
            "subSubMateris": [],
            "linkedSubjectCode": "31_01"
          },
          {
            "id": "31_03",
            "title": "Kebijakan Umum Pertahanan Negara",
            "jp": 13,
            "subSubMateris": [],
            "linkedSubjectCode": "31_01"
          },
          {
            "id": "31_04",
            "title": "Pokok-Pokok Kebijakan Pengelolaan Keuangan Negara",
            "jp": 13,
            "subSubMateris": [],
            "linkedSubjectCode": "31_01"
          },
          {
            "id": "31_05",
            "title": "Reformasi Birokrasi Kementerian Pertahanan",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "31_01"
          }
        ]
      },
      {
        "id": "31_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "31_06",
            "title": "SBS. Perencanaan Anggaran",
            "jp": 50,
            "subSubMateris": [
              "Sistem Perencanaan Pembangunan Pertahanan Negara (SPP Hanneg)",
              "Struktur Program dan Anggaran (SPA)",
              "Rencana Kerja Anggaran Kementerian/Lembaga (RKA-K/L)"
            ],
            "subSubLinkedCodes": [
              "31_02",
              "31_02",
              "31_02"
            ],
            "linkedSubjectCode": "31_02"
          },
          {
            "id": "31_07",
            "title": "SBS. Pelaksanaan Anggaran",
            "jp": 50,
            "subSubMateris": [
              "Sistem Pelaksanaan Anggaran",
              "Pembiayaan",
              "Kredit Ekspor (KE)/Devisa"
            ],
            "subSubLinkedCodes": [
              "31_03",
              "31_03",
              "31_03"
            ],
            "linkedSubjectCode": "31_03"
          },
          {
            "id": "31_08",
            "title": "SBS. Laporan Anggaran",
            "jp": 33,
            "subSubMateris": [
              "Sistem Akuntabilitas Kinerja Instansi Pemerintah (SAKIP)/Laporan Akuntabilitas Kinerja Instansi Pemerintah (LAKIP)",
              "Laporan Pelaksanaan Anggaran"
            ],
            "subSubLinkedCodes": [
              "31_04",
              "31_04"
            ],
            "linkedSubjectCode": "31_04"
          },
          {
            "id": "31_09",
            "title": "SBS. Pelaksanaan dan Pembinaan Keuangan",
            "jp": 100,
            "subSubMateris": [
              "Perpajakan",
              "Penghasilan",
              "Perjalanan Dinas",
              "Kelengkapan Pertanggungjawaban Keuangan",
              "Penerimaan Negara Bukan Pajak (PNBP) Yanmasum",
              "Pengadaan Barang dan Jasa"
            ],
            "subSubLinkedCodes": [
              "31_05",
              "31_05",
              "31_05",
              "31_05",
              "31_05",
              "31_05"
            ],
            "linkedSubjectCode": "31_05"
          },
          {
            "id": "31_10",
            "title": "SBS. Penatabukuan",
            "jp": 66,
            "subSubMateris": [
              "Dasar-Dasar Akuntansi",
              "Sistem Akuntansi Instansi",
              "Sistem Akuntansi Instansi Berbasis Akrual (SAIBA)",
              "SIMAK BMN"
            ],
            "subSubLinkedCodes": [
              "31_06",
              "31_06",
              "31_06",
              "31_06"
            ],
            "linkedSubjectCode": "31_06"
          },
          {
            "id": "31_11",
            "title": "SBS. Pengendalian dan Evaluasi",
            "jp": 50,
            "subSubMateris": [
              "Pengendalian Keuangan",
              "Laporan Keuangan (LRA, CaLK, dan Neraca)",
              "Pengantar Laporan dan Evaluasi Kinerja"
            ],
            "subSubLinkedCodes": [
              "31_07",
              "31_07",
              "31_07"
            ],
            "linkedSubjectCode": "31_07"
          },
          {
            "id": "31_12",
            "title": "SBS. Aplikasi",
            "jp": 39,
            "subSubMateris": [
              "Aplikasi Penyelenggaraan Administrasi Keuangan",
              "Kunjungan Kerja"
            ],
            "subSubLinkedCodes": [
              "31_08",
              undefined
            ],
            "linkedSubjectCode": "31_08"
          }
        ]
      },
      {
        "id": "31_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "31_13",
            "title": "Sistem Komputerisasi Laporan Keuangan (Siskomlapku)",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "31_08"
          },
          {
            "id": "31_14",
            "title": "Organisasi Badan Keuangan",
            "jp": 11,
            "subSubMateris": []
          },
          {
            "id": "31_15",
            "title": "Organisasi Badan Anggaran",
            "jp": 11,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "32": {
    "totalJp": 480,
    "groups": [
      {
        "id": "32_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "32_01",
            "title": "Building Learning Commitment (BLC)",
            "jp": 8,
            "subSubMateris": []
          },
          {
            "id": "32_02",
            "title": "Pengetahuan Bela Negara",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_01"
          },
          {
            "id": "32_03",
            "title": "Kebijakan Umum Pertahanan Negara",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_01"
          },
          {
            "id": "32_04",
            "title": "Kebijakan Keuangan Negara",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_01"
          },
          {
            "id": "32_05",
            "title": "Reformasi Birokrasi Kemhan dan TNI",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_01"
          }
        ]
      },
      {
        "id": "32_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "32_06",
            "title": "SBS. Manajemen Perbendaharaan dan Anggaran",
            "jp": 92,
            "subSubMateris": [
              "Sistem Perbendaharaan dan Anggaran Negara dan Sistem Aplikasi Keuangan Tingkat Instansi (SPAN dan SAKTI)",
              "Pelaksanaan Anggaran Belanja Negara di Lingkungan Kemhan dan TNI",
              "RKA-KL dan DIPA (Modul Perencanaan)",
              "Manajemen Pembayaran (Modul PPK dan PPSPM)",
              "Manajemen Penerimaan Negara Bukan Pajak",
              "Manajemen Pengeluaran dan Belanja Negara"
            ],
            "subSubLinkedCodes": [
              "32_02",
              "32_02",
              "32_02",
              "32_03",
              "32_03",
              "32_03"
            ],
            "linkedSubjectCode": "32_02",
            "linkedSubjectCodes": [
              "32_02",
              "32_03"
            ]
          },
          {
            "id": "32_07",
            "title": "SBS. Akuntansi Instansi",
            "jp": 122,
            "subSubMateris": [
              "Sistem Akuntansi Instansi (SAI)",
              "SIMAK BMN/Sistem Akuntansi Barang Milik Negara (SABMN) (Modul Persediaan dan Modul Aset)",
              "Pelaksanaan Anggaran Satuan Kerja",
              "Akuntansi Bendahara Penerimaan",
              "Akuntansi Bendahara Pengeluaran",
              "Akuntansi Bendahara Pengeluaran Pembantu (BPP)",
              "Laporan Pertanggungjawaban Bendahara (LPJ Bendahara)",
              "Rekonsiliasi dan Verifikasi Laporan Pertanggungjawaban Bendahara"
            ],
            "subSubLinkedCodes": [
              "32_04",
              "32_04",
              undefined,
              "32_05",
              "32_05",
              "32_05",
              "32_05",
              "32_05"
            ],
            "linkedSubjectCode": "32_04",
            "linkedSubjectCodes": [
              "32_04",
              "32_05"
            ]
          },
          {
            "id": "32_08",
            "title": "SBS. Pembinaan Keuangan",
            "jp": 76,
            "subSubMateris": [
              "Analisa Laporan Keuangan",
              "Standarisasi Kelengkapan Pertanggungjawaban Keuangan di Lingkungan Kemhan dan TNI",
              "Perpajakan",
              "Penghasilan (Gaji, Tukin, Uang Makan)",
              "Biaya Jaldis Dalam Negeri dan Luar Negeri di Lingkungan Kemhan dan TNI"
            ],
            "subSubLinkedCodes": [
              "32_06",
              "32_06",
              "32_06",
              "32_06",
              "32_06"
            ],
            "linkedSubjectCode": "32_06"
          },
          {
            "id": "32_09",
            "title": "SBS. Aplikasi Akuntansi dan Laporan Keuangan",
            "jp": 60,
            "subSubMateris": [
              "Lattik Aplikasi Sistem Akuntansi Instansi Berbasis Akrual (Aplikasi SAIBA)",
              "Lattik Sistem Aplikasi Satker (Aplikasi SAS)",
              "Kunjungan Kerja"
            ],
            "subSubLinkedCodes": [
              "32_07",
              "32_07",
              undefined
            ],
            "linkedSubjectCode": "32_07"
          }
        ]
      },
      {
        "id": "32_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "32_10",
            "title": "Pengelola Keuangan Badan Layanan Umum (PK. BLU)",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_07"
          },
          {
            "id": "32_11",
            "title": "Laporan Keuangan BLU",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_07"
          },
          {
            "id": "32_12",
            "title": "Perbankan",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_07"
          },
          {
            "id": "32_13",
            "title": "Tuntutan Perbendaharaan dan Tuntutan Ganti Rugi",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "32_07"
          },
          {
            "id": "32_14",
            "title": "Pengetahuan Tindak Pidana Korupsi",
            "jp": 11,
            "subSubMateris": []
          },
          {
            "id": "32_15",
            "title": "Aplikasi Excel",
            "jp": 10,
            "subSubMateris": []
          },
          {
            "id": "32_16",
            "title": "Ceramah",
            "jp": 13,
            "subSubMateris": [
              "Tindak Pidana Pencucian Uang (TPPU)",
              "Integritas dan Etos Kerja Aparatur"
            ]
          }
        ]
      }
    ]
  },
  "33": {
    "totalJp": 480,
    "groups": [
      {
        "id": "33_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "33_01",
            "title": "Building Learning Commitment (BLC)",
            "jp": 7,
            "subSubMateris": []
          },
          {
            "id": "33_02",
            "title": "Pengetahuan Bela Negara",
            "jp": 10,
            "subSubMateris": []
          },
          {
            "id": "33_03",
            "title": "Konsep dan Hakikat Pembangunan Nasional",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "33_01"
          },
          {
            "id": "33_04",
            "title": "Reformasi Birokrasi Kemhan dan TNI",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "33_01"
          },
          {
            "id": "33_05",
            "title": "Doktrin, Strategi, dan Kebijakan Pertahanan Negara",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "33_01"
          },
          {
            "id": "33_06",
            "title": "Pembekalan Isu Strategis Pertahanan Negara",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "33_01"
          }
        ]
      },
      {
        "id": "33_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "33_07",
            "title": "SBS. Perencanaan Program Pembangunan Nasional",
            "jp": 79,
            "subSubMateris": [
              "Sistem Perencanaan Pembangunan Nasional",
              "Sistem Perencanaan Pembangunan Pertahanan Negara (SPP Hanneg)",
              "Pembangunan Postur Pertahanan Negara",
              "Integrasi Komponen Pertahanan Negara",
              "Penataan Wilayah Pertahanan Negara",
              "Pembinaan Potensi Pertahanan Negara (Komduk, Komcad, TIK, dan Industri Pertahanan)"
            ],
            "subSubLinkedCodes": [
              "33_02",
              "33_02",
              "33_02",
              "33_02",
              "33_02",
              "33_02"
            ],
            "linkedSubjectCode": "33_02"
          },
          {
            "id": "33_08",
            "title": "SBS. Perencanaan Jangka Panjang dan Jangka Menengah",
            "jp": 92,
            "subSubMateris": [
              "Rancangan RPJPN (Rencana Pembangunan Jangka Panjang Nasional 20 Tahunan)",
              "Rancangan RPJMN (Rencana Pembangunan Jangka Menengah Nasional 5 Tahunan)",
              "Kebijakan Strategis Bidang Pertahanan Negara",
              "Rancangan Teknokratik Renstra",
              "Rancangan Rencana Strategis Unit Organisasi (Renstra UO Kemhan, Mabes TNI, dan Angkatan TNI AD, AL, AU)",
              "Perencanaan Kebutuhan Materiil Pertahanan",
              "Evaluasi Renstra"
            ],
            "subSubLinkedCodes": [
              "33_03",
              "33_03",
              "33_03",
              "33_03",
              "33_04",
              "33_04",
              "33_04"
            ],
            "linkedSubjectCode": "33_03",
            "linkedSubjectCodes": [
              "33_03",
              "33_04"
            ]
          },
          {
            "id": "33_09",
            "title": "SBS. Perencanaan Jangka Pendek",
            "jp": 132,
            "subSubMateris": [
              "Penyusunan Rencana Kebutuhan",
              "Rancangan Rencana Kerja (Renja)",
              "Rencana Kerja Anggaran Kementerian/Lembaga (RKA-K/L) dan DIPA",
              "RAPBN/APBN",
              "Perencanaan dan Anggaran melalui Sumber Pinjaman (PLN, PDN, dan SBSN)",
              "Sistem Akuntabilitas Kinerja Instansi Pemerintah (SAKIP)",
              "Indikator Kinerja Utama (IKU)",
              "Perjanjian Kinerja (Perkin)",
              "Pengelolaan Program dan Anggaran",
              "Penyusunan Program Kerja dan Laporan Program Kerja"
            ],
            "subSubLinkedCodes": [
              "33_05",
              "33_05",
              "33_05",
              "33_05",
              "33_05",
              "33_06",
              "33_06",
              "33_06",
              "33_06",
              "33_06"
            ],
            "linkedSubjectCode": "33_05",
            "linkedSubjectCodes": [
              "33_05",
              "33_06"
            ]
          },
          {
            "id": "33_10",
            "title": "SBS. Aplikasi",
            "jp": 35,
            "subSubMateris": [
              "Latihan Praktik Penyusunan Dokumen Renstra",
              "Kunjungan Kerja"
            ],
            "subSubLinkedCodes": [
              "33_07",
              undefined
            ],
            "linkedSubjectCode": "33_07"
          }
        ]
      },
      {
        "id": "33_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "33_11",
            "title": "Manajemen Kinerja",
            "jp": 9,
            "subSubMateris": []
          },
          {
            "id": "33_12",
            "title": "Manajemen Strategis",
            "jp": 9,
            "subSubMateris": []
          },
          {
            "id": "33_13",
            "title": "Manajemen Sumber Daya untuk Rencana Strategis Pertahanan",
            "jp": 9,
            "subSubMateris": []
          },
          {
            "id": "33_14",
            "title": "Ekonomi Pertahanan",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "33_07"
          },
          {
            "id": "33_15",
            "title": "Manajemen Risiko",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "33_07"
          },
          {
            "id": "33_16",
            "title": "Ceramah",
            "jp": 40,
            "subSubMateris": [
              "Kebijakan Perencanaan Pembangunan Nasional",
              "Kebijakan Perencanaan Pembangunan Pertahanan Negara",
              "Kebijakan Perencanaan Pembangunan TNI",
              "Kebijakan Perencanaan Pembangunan TNI AD",
              "Kebijakan Perencanaan Pembangunan TNI AL",
              "Kebijakan Perencanaan Pembangunan TNI AU",
              "Integritas dan Etos Kerja Aparatur",
              "Manajemen ASN"
            ]
          }
        ]
      }
    ]
  },
  "34": {
    "totalJp": 160,
    "groups": [
      {
        "id": "34_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "34_01",
            "title": "Kebijakan Pertahanan Negara",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "34_01"
          },
          {
            "id": "34_02",
            "title": "Perkembangan Lingkungan Strategis",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "34_01"
          },
          {
            "id": "34_03",
            "title": "Pembinaan Jabatan Fungsional APN",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "34_01"
          },
          {
            "id": "34_04",
            "title": "Kode Etik Profesi APN",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "34_01"
          }
        ]
      },
      {
        "id": "34_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "34_05",
            "title": "Pengelolaan Sumber Daya Nasional",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_02"
          },
          {
            "id": "34_06",
            "title": "Pengintegrasian Komponen Pertahanan",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_02"
          },
          {
            "id": "34_07",
            "title": "Manajemen Strategi Pertahanan",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_03"
          },
          {
            "id": "34_08",
            "title": "Manajemen Krisis dan Konflik",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_03"
          },
          {
            "id": "34_09",
            "title": "Ancaman dan Risiko terhadap Pertahanan Negara",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_04"
          },
          {
            "id": "34_10",
            "title": "Kerja Sama di Bidang Pertahanan",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_05"
          },
          {
            "id": "34_11",
            "title": "Pengelolaan Industri Pertahanan",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_05"
          },
          {
            "id": "34_12",
            "title": "Teknik Pengumpulan Data dan Analisis Data",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_06"
          },
          {
            "id": "34_13",
            "title": "Analisis Intelijen",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "34_06"
          },
          {
            "id": "34_14",
            "title": "Karya Tulis Ilmiah",
            "jp": 16,
            "subSubMateris": [],
            "linkedSubjectCode": "34_06"
          },
          {
            "id": "34_15",
            "title": "Seminar",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "34_06"
          }
        ]
      }
    ]
  },
  "35": {
    "totalJp": 36,
    "groups": [
      {
        "id": "35_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "35_01",
            "title": "Konsep Dasar Strategic Management",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "35_01"
          },
          {
            "id": "35_02",
            "title": "Konsep Creative Thinking dalam Manajemen",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "35_02"
          },
          {
            "id": "35_03",
            "title": "Integrasi Strategic Management dan Creative Thinking",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "35_03"
          },
          {
            "id": "35_04",
            "title": "Tantangan Integrasi Strategi dan Kreativitas",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "35_04"
          },
          {
            "id": "35_05",
            "title": "Implementasi Strategic Management and Creative Thinking dalam Organisasi",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "35_05"
          }
        ]
      }
    ]
  },
  "36": {
    "totalJp": 240,
    "groups": [
      {
        "id": "36_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "36_01",
            "title": "Kebijakan Manajemen ASN",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "36_01"
          },
          {
            "id": "36_02",
            "title": "Kebijakan Pembinaan Karier PNS dalam Jabatan Assessor SDM Aparatur",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "36_01"
          },
          {
            "id": "36_03",
            "title": "Kode Etik PNS dan Kode Etik Assessor SDM Aparatur",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "36_01"
          },
          {
            "id": "36_04",
            "title": "Manajemen SDM Berbasis Kompetensi",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "36_02"
          },
          {
            "id": "36_05",
            "title": "Organisasi Pemerintah Pusat dan Daerah",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "36_02"
          }
        ]
      },
      {
        "id": "36_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "36_06",
            "title": "Pengantar Assessment Center dan Psikologi",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_03"
          },
          {
            "id": "36_07",
            "title": "Keterampilan Assessor Dasar Teknik Observasi",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_03"
          },
          {
            "id": "36_08",
            "title": "Review Kompetensi",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_03"
          },
          {
            "id": "36_09",
            "title": "Administrasi dan Skoring Simulasi LGD (Leaderless Group Discussion), Presentasi, Case Analysis",
            "jp": 15,
            "subSubMateris": [],
            "linkedSubjectCode": "36_04"
          },
          {
            "id": "36_10",
            "title": "Wawancara Kompetensi",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_04"
          },
          {
            "id": "36_11",
            "title": "Integrasi Data Assessment",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_05"
          },
          {
            "id": "36_12",
            "title": "Penulisan Laporan",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_05"
          },
          {
            "id": "36_13",
            "title": "Feedback Assessment",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_05"
          },
          {
            "id": "36_14",
            "title": "Evaluasi Kegiatan Assessment",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_05"
          },
          {
            "id": "36_15",
            "title": "Rancangan dan Administrasi Assessment Center",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          },
          {
            "id": "36_16",
            "title": "Ujian/Tes Tulis",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          },
          {
            "id": "36_17",
            "title": "Persiapan Pemagangan",
            "jp": 15,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          },
          {
            "id": "36_18",
            "title": "Pemagangan",
            "jp": 15,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          },
          {
            "id": "36_19",
            "title": "Uji Kompetensi",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          },
          {
            "id": "36_20",
            "title": "Pengembangan Karier Jabatan Fungsional Assessor SDM Aparatur",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          },
          {
            "id": "36_21",
            "title": "Tim Penilaian",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          },
          {
            "id": "36_22",
            "title": "Karya Tulis Ilmiah",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "36_06"
          }
        ]
      }
    ]
  },
  "37": {
    "totalJp": 320,
    "groups": [
      {
        "id": "37_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "37_01",
            "title": "Bela Negara dalam Perspektif Pertahanan Negara",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "37_01"
          },
          {
            "id": "37_02",
            "title": "Standar Manajemen Keamanan Informasi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "37_01"
          },
          {
            "id": "37_03",
            "title": "Etika Profesi di Bidang Teknologi Informasi",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "37_01"
          }
        ]
      },
      {
        "id": "37_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "37_04",
            "title": "Sistem Penilaian dan Administrasi Pranata Komputer",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_02"
          },
          {
            "id": "37_05",
            "title": "Manajemen Layanan IT",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_02"
          },
          {
            "id": "37_06",
            "title": "Pengelolaan Data",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_03"
          },
          {
            "id": "37_07",
            "title": "Sistem Jaringan Komputer",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_03"
          },
          {
            "id": "37_08",
            "title": "Manajemen Infrastruktur IT",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_03"
          },
          {
            "id": "37_09",
            "title": "Audit IT",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_04"
          },
          {
            "id": "37_10",
            "title": "Sistem Informasi",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_04"
          },
          {
            "id": "37_11",
            "title": "Pengolahan Data",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_04"
          },
          {
            "id": "37_12",
            "title": "Area TI Spesial",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_05"
          },
          {
            "id": "37_13",
            "title": "IT Enterprise",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_05"
          },
          {
            "id": "37_14",
            "title": "Manajemen Risiko IT",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_05"
          },
          {
            "id": "37_15",
            "title": "Pembuatan Dokumentasi dan Laporan",
            "jp": 12,
            "subSubMateris": [],
            "linkedSubjectCode": "37_06"
          },
          {
            "id": "37_16",
            "title": "Pengembangan Profesi dan Penunjang",
            "jp": 12,
            "subSubMateris": []
          },
          {
            "id": "37_17",
            "title": "Implementasi di Tempat Kerja",
            "jp": 17,
            "subSubMateris": [],
            "linkedSubjectCode": "37_06"
          }
        ]
      },
      {
        "id": "37_G3",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "37_18",
            "title": "Penjelasan dan Praktik LMS",
            "jp": 5,
            "subSubMateris": []
          },
          {
            "id": "37_19",
            "title": "Overview Kebijakan Program Diklat",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "37_20",
            "title": "Muatan Teknis Substansi Lembaga",
            "jp": 7,
            "subSubMateris": []
          },
          {
            "id": "37_21",
            "title": "Penjelasan Laboratorium Prakom",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "37_06"
          },
          {
            "id": "37_22",
            "title": "Pembekalan Laboratorium Prakom",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "37_06"
          },
          {
            "id": "37_23",
            "title": "Coaching Laboratorium Prakom",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "37_06"
          },
          {
            "id": "37_24",
            "title": "Review Penyelenggaraan Prakom",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "37_06"
          },
          {
            "id": "37_25",
            "title": "Penguatan Materi Utama",
            "jp": 8,
            "subSubMateris": []
          },
          {
            "id": "37_26",
            "title": "Pre-Post Test",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "37_27",
            "title": "Ujian Komprehensif",
            "jp": 10,
            "subSubMateris": []
          },
          {
            "id": "37_28",
            "title": "Seminar Laboratorium Prakom",
            "jp": 11,
            "subSubMateris": [],
            "linkedSubjectCode": "37_06"
          },
          {
            "id": "37_29",
            "title": "Pengarahan Program",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "37_30",
            "title": "Penjelasan Tata Tertib",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "37_31",
            "title": "Pengarahan Pimpinan",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "37_32",
            "title": "Ceramah Kebijakan Siber",
            "jp": 5,
            "subSubMateris": []
          },
          {
            "id": "37_33",
            "title": "Ceramah Kebijakan Keamanan Data dan Informasi",
            "jp": 5,
            "subSubMateris": []
          },
          {
            "id": "37_34",
            "title": "Dinamika Kelompok / Outbound",
            "jp": 7,
            "subSubMateris": []
          },
          {
            "id": "37_35",
            "title": "Kunjungan",
            "jp": 7,
            "subSubMateris": []
          },
          {
            "id": "37_36",
            "title": "Kebugaran Jasmani",
            "jp": 5,
            "subSubMateris": []
          },
          {
            "id": "37_37",
            "title": "Evaluasi Penyelenggaraan Pelatihan",
            "jp": 4,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "38": {
    "totalJp": 240,
    "groups": [
      {
        "id": "38_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "38_01",
            "title": "Pengetahuan Bela Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "38_01"
          },
          {
            "id": "38_02",
            "title": "Kebijakan Umum Pertahanan Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "38_01"
          },
          {
            "id": "38_03",
            "title": "Kebijakan Anggaran Pendapatan dan Belanja Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "38_01"
          },
          {
            "id": "38_04",
            "title": "Kebijakan Penatausahaan Barang Milik Negara",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "38_01"
          }
        ]
      },
      {
        "id": "38_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "38_05",
            "title": "SBS. Manajemen Keuangan",
            "jp": 32,
            "subSubMateris": [
              "Pengelolaan dan Tanggung Jawab Keuangan Negara",
              "Perbendaharaan Negara",
              "Sistem Akuntansi Instansi"
            ],
            "subSubLinkedCodes": [
              "38_02",
              "38_02",
              "38_02"
            ],
            "linkedSubjectCode": "38_02"
          },
          {
            "id": "38_06",
            "title": "SBS. Manajemen Barang Milik Negara",
            "jp": 107,
            "subSubMateris": [
              "Perencanaan Kebutuhan Barang Milik Negara",
              "Penggunaan dan Pemanfaatan Barang Milik Negara",
              "Penatausahaan Barang Milik Negara",
              "Kodefikasi dan Registrasi Barang Milik Negara",
              "Pengamanan dan Pemeliharaan Barang Milik Negara",
              "Penilaian Barang Milik Negara",
              "SIMAK BMN",
              "Hibah Barang Milik Negara",
              "Penghapusan dan Pemindahtanganan Barang Milik Negara",
              "Pengawasan, Pengendalian dan Monitoring Barang Milik Negara"
            ],
            "subSubLinkedCodes": [
              "38_03",
              "38_03",
              "38_03",
              "38_04",
              "38_04",
              "38_04",
              "38_05",
              "38_05",
              "38_05",
              "38_05"
            ],
            "linkedSubjectCode": "38_03",
            "linkedSubjectCodes": [
              "38_03",
              "38_04",
              "38_05"
            ]
          },
          {
            "id": "38_07",
            "title": "SBS. Aplikasi",
            "jp": 32,
            "subSubMateris": [
              "Latihan Praktik Aplikasi Persediaan",
              "Latihan Praktik SIMAK Barang Milik Negara"
            ],
            "subSubLinkedCodes": [
              "38_06",
              "38_06"
            ],
            "linkedSubjectCode": "38_06"
          }
        ]
      },
      {
        "id": "38_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "38_08",
            "title": "Aplikasi Microsoft Office",
            "jp": 8,
            "subSubMateris": []
          },
          {
            "id": "38_09",
            "title": "Sistem Informasi Manajemen Aset Negara (SIMAN)",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "38_06"
          },
          {
            "id": "38_10",
            "title": "Ceramah",
            "jp": 15,
            "subSubMateris": [
              "DJKN tentang Current Issue Pengelolaan BMN",
              "Current Issue Pengelolaan BMN di Lingkungan Kemhan dan TNI atas Permasalahannya",
              "Integritas dan Anti Korupsi"
            ]
          },
          {
            "id": "38_11",
            "title": "Kunjungan Kerja",
            "jp": 7,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "39": {
    "totalJp": 240,
    "groups": [
      {
        "id": "39_G1",
        "groupType": "Dasar",
        "materiTitle": "Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "39_01",
            "title": "Kebijakan Kearsipan Nasional",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "39_01"
          },
          {
            "id": "39_02",
            "title": "Pengantar Kearsipan",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "39_01"
          },
          {
            "id": "39_03",
            "title": "Penyelenggaraan Kearsipan",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "39_01"
          },
          {
            "id": "39_04",
            "title": "Sejarah dan Organisasi Kearsipan",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "39_01"
          },
          {
            "id": "39_05",
            "title": "Regulasi dan Aspek Hukum Kearsipan",
            "jp": 5,
            "subSubMateris": [],
            "linkedSubjectCode": "39_01"
          }
        ]
      },
      {
        "id": "39_G2",
        "groupType": "Inti",
        "materiTitle": "Bidang Studi Inti",
        "subMateris": [
          {
            "id": "39_06",
            "title": "Tata Kelola Arsip Dinamis",
            "jp": 74,
            "subSubMateris": [
              "Tata Kelola Arsip Dinamis",
              "Penyusunan Tata Naskah Dinas",
              "Penyusunan Klasifikasi Arsip",
              "Penyusunan Sistem Klasifikasi Keamanan dan Akses Arsip Dinamis",
              "Penyusunan Jadwal Retensi Arsip",
              "Manajemen Persuratan",
              "Pengelolaan Arsip Aktif",
              "Pengelolaan Arsip Inaktif",
              "Penyusutan Arsip",
              "Program Arsip Vital",
              "Program Arsip Terjaga"
            ],
            "subSubLinkedCodes": [
              "39_02",
              "39_02",
              "39_02",
              "39_02",
              "39_02",
              "39_03",
              "39_03",
              "39_03",
              "39_03",
              "39_03",
              "39_03"
            ],
            "linkedSubjectCode": "39_02",
            "linkedSubjectCodes": [
              "39_02",
              "39_03"
            ]
          },
          {
            "id": "39_07",
            "title": "Tata Kelola Arsip Statis",
            "jp": 54,
            "subSubMateris": [
              "Tata Kelola Arsip Statis",
              "Penilaian dan Akuisisi Arsip",
              "Deskripsi dan Penataan Arsip Statis",
              "Manajemen Penyimpanan dan Preservasi Arsip",
              "Layanan Kearsipan",
              "Diseminasi dan Publikasi Arsip",
              "Literasi Arsip sebagai Memori Kolektif Bangsa",
              "Arsip sebagai Sumber Penelitian dan Penyusunan Kebijakan"
            ],
            "subSubLinkedCodes": [
              "39_04",
              "39_04",
              "39_04",
              "39_04",
              "39_05",
              "39_05",
              "39_05",
              "39_05"
            ],
            "linkedSubjectCode": "39_04",
            "linkedSubjectCodes": [
              "39_04",
              "39_05"
            ]
          },
          {
            "id": "39_08",
            "title": "Pengelolaan Arsip Elektronik",
            "jp": 14,
            "subSubMateris": [
              "Pengelolaan Arsip Elektronik",
              "Alih Media Arsip"
            ],
            "subSubLinkedCodes": [
              "39_06",
              "39_06"
            ],
            "linkedSubjectCode": "39_06"
          },
          {
            "id": "39_09",
            "title": "Pembinaan dan Pengawasan Kearsipan",
            "jp": 14,
            "subSubMateris": [
              "Pembinaan Kearsipan",
              "Pengawasan Kearsipan"
            ],
            "subSubLinkedCodes": [
              "39_06",
              "39_06"
            ],
            "linkedSubjectCode": "39_06"
          },
          {
            "id": "39_10",
            "title": "Jabatan Fungsional Arsiparis",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "39_07"
          },
          {
            "id": "39_11",
            "title": "Program Pengembangan Wawasan Kearsipan",
            "jp": 20,
            "subSubMateris": [
              "Metode Komunikasi dan Presentasi Kearsipan",
              "Observasi Penyelenggaraan Kearsipan",
              "Presentasi Observasi Penyelenggaraan Kearsipan"
            ],
            "subSubLinkedCodes": [
              "39_07",
              "39_07",
              "39_07"
            ],
            "linkedSubjectCode": "39_07"
          }
        ]
      },
      {
        "id": "39_G3",
        "groupType": "Pendukung",
        "materiTitle": "Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "39_12",
            "title": "Building Learning Commitment (BLC)",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "39_13",
            "title": "Rancangan Praktik Kerja Lapangan atau Magang",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "39_07"
          }
        ]
      },
      {
        "id": "39_G4",
        "groupType": "Lain-Lain",
        "materiTitle": "Praktik Kerja Lapangan/Magang",
        "subMateris": [
          {
            "id": "39_14",
            "title": "Praktik Kerja Lapangan atau Magang",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "39_07"
          },
          {
            "id": "39_15",
            "title": "Pembimbingan (I, II, III)",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "39_07"
          },
          {
            "id": "39_16",
            "title": "Presentasi Praktik Kerja Lapangan atau Magang",
            "jp": 6,
            "subSubMateris": [],
            "linkedSubjectCode": "39_07"
          }
        ]
      }
    ]
  },
  "40": {
    "totalJp": 45,
    "groups": [
      {
        "id": "40_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "40_01",
            "title": "Pengantar dan Kerangka Kerja Manajemen Risiko",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "40_01"
          },
          {
            "id": "40_02",
            "title": "Metodologi Identifikasi Risiko (Risk Identification)",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "40_02"
          },
          {
            "id": "40_03",
            "title": "Analisis dan Penilaian Risiko (Risk Analysis & Evaluation)",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "40_03"
          },
          {
            "id": "40_04",
            "title": "Strategi Mitigasi dan Respons Risiko",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "40_04"
          },
          {
            "id": "40_05",
            "title": "Manajemen Krisis dan Perencanaan Kontinjensi (Crisis & Contingency Planning)",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "40_05"
          },
          {
            "id": "40_06",
            "title": "Monitoring, Evaluasi, dan Pelaporan Kinerja Risiko",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "40_06"
          }
        ]
      }
    ]
  },
  "41": {
    "totalJp": 112,
    "groups": [
      {
        "id": "41_G1",
        "groupType": "Dasar",
        "materiTitle": "Materi Bidang Studi Dasar",
        "subMateris": [
          {
            "id": "41_01",
            "title": "Pengetahuan Bela Negara dalam Sistem Pertahanan Negara",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "41_01"
          },
          {
            "id": "41_02",
            "title": "Cyber Security Awareness",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "41_01"
          }
        ]
      },
      {
        "id": "41_G2",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "41_03",
            "title": "Pengenalan Big Data dan R",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "41_02"
          },
          {
            "id": "41_04",
            "title": "Manajemen Data dengan R",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "41_03"
          },
          {
            "id": "41_05",
            "title": "Analisis Data Eksploratif",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "41_04"
          },
          {
            "id": "41_06",
            "title": "Pengenalan Analisis Prediktif",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "41_05"
          },
          {
            "id": "41_07",
            "title": "Teknik-Teknik Machine Learning",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "41_06"
          },
          {
            "id": "41_08",
            "title": "Teknik-Teknik Lanjutan Machine Learning",
            "jp": 10,
            "subSubMateris": [],
            "linkedSubjectCode": "41_06"
          },
          {
            "id": "41_09",
            "title": "Proyek Akhir",
            "jp": 15,
            "subSubMateris": [],
            "linkedSubjectCode": "41_07"
          }
        ]
      },
      {
        "id": "41_G3",
        "groupType": "Lain-Lain",
        "materiTitle": "Materi Lain-Lain",
        "subMateris": [
          {
            "id": "41_10",
            "title": "Building Learning Commitment (BLC)",
            "jp": 5,
            "subSubMateris": []
          },
          {
            "id": "41_11",
            "title": "Pre Test dan Post Test",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "41_12",
            "title": "Pengarahan Program",
            "jp": 3,
            "subSubMateris": []
          },
          {
            "id": "41_13",
            "title": "Penjelasan Tata Tertib",
            "jp": 3,
            "subSubMateris": []
          },
          {
            "id": "41_14",
            "title": "Pengarahan Pimpinan",
            "jp": 4,
            "subSubMateris": []
          },
          {
            "id": "41_15",
            "title": "Evaluasi Penyelenggaraan Pelatihan",
            "jp": 4,
            "subSubMateris": []
          }
        ]
      }
    ]
  },
  "42": {
    "totalJp": 36,
    "groups": [
      {
        "id": "42_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Pelatihan",
        "subMateris": [
          {
            "id": "42_01",
            "title": "Digital Transformation in Defense Governance",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "42_01"
          },
          {
            "id": "42_02",
            "title": "Digital Innovation for Modern Defense Administration",
            "jp": 8,
            "subSubMateris": [],
            "linkedSubjectCode": "42_02"
          },
          {
            "id": "42_03",
            "title": "ASN Core Values (BerAKHLAK) in the Digital Era",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "42_03"
          },
          {
            "id": "42_04",
            "title": "Digital Mindset and Adaptive ASN",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "42_04"
          },
          {
            "id": "42_05",
            "title": "Data-Driven Defense Governance",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "42_05"
          }
        ]
      }
    ]
  },
  "43": {
    "totalJp": 80,
    "groups": [
      {
        "id": "43_G1",
        "groupType": "Inti",
        "materiTitle": "Materi Bidang Studi Inti",
        "subMateris": [
          {
            "id": "43_01",
            "title": "Pengenalan Adobe Premiere",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "43_01"
          },
          {
            "id": "43_02",
            "title": "Mengenal dan Menggunakan Transisi dan Teks",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "43_02"
          },
          {
            "id": "43_03",
            "title": "Mengenal dan Menggunakan Efek Video",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "43_03"
          },
          {
            "id": "43_04",
            "title": "Membuat Title",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "43_04"
          },
          {
            "id": "43_05",
            "title": "Mengedit Audio",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "43_05"
          },
          {
            "id": "43_06",
            "title": "Export Movie",
            "jp": 7,
            "subSubMateris": [],
            "linkedSubjectCode": "43_05"
          },
          {
            "id": "43_07",
            "title": "Praktik Editing Video",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "43_06"
          },
          {
            "id": "43_08",
            "title": "Praktik Editing Video Tahap Lanjut",
            "jp": 9,
            "subSubMateris": [],
            "linkedSubjectCode": "43_06"
          },
          {
            "id": "43_09",
            "title": "Pre Test dan Post Test",
            "jp": 3,
            "subSubMateris": []
          }
        ]
      },
      {
        "id": "43_G2",
        "groupType": "Pendukung",
        "materiTitle": "Materi Bidang Studi Pendukung",
        "subMateris": [
          {
            "id": "43_10",
            "title": "Pengarahan Program",
            "jp": 3,
            "subSubMateris": []
          },
          {
            "id": "43_11",
            "title": "Penjelasan Tata Tertib",
            "jp": 2,
            "subSubMateris": []
          },
          {
            "id": "43_12",
            "title": "Pengarahan Pimpinan",
            "jp": 3,
            "subSubMateris": []
          },
          {
            "id": "43_13",
            "title": "Dinamika Kelompok",
            "jp": 4,
            "subSubMateris": [],
            "linkedSubjectCode": "43_07"
          }
        ]
      },
      {
        "id": "43_G3",
        "groupType": "Lain-Lain",
        "materiTitle": "Materi Lain-Lain",
        "subMateris": [
          {
            "id": "43_14",
            "title": "Pemeriksaan Administrasi Peserta",
            "jp": 2,
            "subSubMateris": []
          },
          {
            "id": "43_15",
            "title": "Evaluasi Penyelenggaraan Pelatihan",
            "jp": 3,
            "subSubMateris": [],
            "linkedSubjectCode": "43_07"
          }
        ]
      }
    ]
  }
};

export const PROGRAM_CURRICULUM_HIERARCHY: Record<number, ProgramCurriculumHierarchy> = Object.fromEntries(
  Object.entries(RAW_HIERARCHY).map(([idStr, data]) => {
    const programId = Number(idStr);
    const groups: CurriculumMateriGroup[] = data.groups.map((g) => ({
      id: g.id,
      groupType: g.groupType,
      materiTitle: g.materiTitle,
      totalJp: g.subMateris.reduce((s, sm) => s + sm.jp, 0),
      subMateris: g.subMateris
    }));
    const totalJp = groups.reduce((s, g) => s + g.totalJp, 0);
    return [programId, { programId, totalJp, groups }];
  })
);
