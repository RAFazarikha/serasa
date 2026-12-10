/** Satu-satunya sumber konfigurasi halaman kategori (/pasangan, /deep-talk, dst.). */
import batch2 from "@/data/seed/questions-batch-2.json";
import batch1 from "@/data/seed/questions.json";
import type { Category, Relationship } from "@/lib/schema";

export type SeoCategory = {
  slug: string;
  name: string;
  /** Akhiran "| Serasa" ditambahkan template di layout. */
  title: string;
  /** Maksimal 155 karakter. */
  description: string;
  h1: string;
  lead: string;
  introTitle: string;
  intro: string[];
  /** Panduan penulisan saja, tidak dipakai sebagai meta keywords. */
  keywords: { primary: string[]; secondary: string[] };
  filter: { relationship: Relationship } | { category: Category };
  faq: { q: string; a: string }[];
  /** Teks anchor tautan menuju halaman ini. */
  anchor: string;
  related: string[];
};

export const SEO_CATEGORIES: SeoCategory[] = [
  {
    slug: "pasangan",
    name: "Pasangan",
    title: "Pertanyaan Deep Talk Pasangan: Generator Gratis",
    description:
      "Kehabisan topik obrolan pasangan? Bikin pertanyaan buat pacar, dari yang receh sampai deep talk. Gratis, plus daftar pertanyaan siap salin.",
    h1: "Generator Pertanyaan Deep Talk untuk Pasangan",
    lead: "Atur topik dan kedalamannya, lalu geser kartunya bareng pacar.",
    introTitle: "Biar obrolan berdua nggak itu-itu aja",
    intro: [
      "Udah lama bareng kadang bikin obrolan muter di situ-situ aja: udah makan belum, lagi apa, besok jadi nggak. Alat ini buat momen kayak gitu. Pas lagi kencan di rumah, nunggu pesanan datang, di perjalanan jauh, atau telponan malam-malam waktu LDR.",
      "Cara pakainya gampang. Pilih topiknya, atur seberapa dalam, terus tekan mulai. Kalau pertanyaannya kurang pas, geser aja buat ganti. Kalau suka, simpan ke favorit biar bisa dibahas lagi lain waktu.",
      "Tips dari kami: jangan langsung loncat ke level paling dalam. Mulai dari yang receh atau nostalgia dulu sampai dua-duanya santai. Gantian jawab, dengerin sampai selesai, dan nggak usah buru-buru ngasih solusi. Kalau pasanganmu belum mau jawab, lewati aja. Nggak ada pertanyaan yang wajib. Yang penting bukan jawabannya sempurna, tapi kalian sama-sama punya ruang buat cerita.",
    ],
    keywords: {
      primary: ["pertanyaan deep talk pasangan", "topik obrolan pasangan", "pertanyaan buat pacar"],
      secondary: ["topik pembicaraan sama pacar", "pertanyaan random ke pacar"],
    },
    filter: { relationship: "pasangan" },
    faq: [
      { q: "Gimana cara mulai deep talk sama pasangan?", a: "Cari waktu yang santai, bilang kalau kamu pengin ngobrol, lalu mulai dari pertanyaan ringan. Naikkan kedalamannya pelan-pelan kalau suasananya udah enak." },
      { q: "Kapan waktu yang pas buat deep talk?", a: "Waktu dua-duanya nggak capek banget dan nggak lagi buru-buru. Kalau lagi berantem panas, tunggu reda dulu." },
      { q: "Bisa dipakai buat pasangan LDR?", a: "Bisa. Bacain pertanyaannya waktu telpon, atau pakai fitur Main bareng supaya kalian lihat kartu yang sama dari HP masing-masing." },
      { q: "Apakah gratis?", a: "Gratis dan nggak wajib punya akun. Masuk cuma diperlukan kalau kamu mau favorit dan riwayat tersimpan di akun." },
    ],
    anchor: "Pertanyaan deep talk untuk pasangan",
    related: ["deep-talk", "gebetan", "keluarga"],
  },
  {
    slug: "gebetan",
    name: "Gebetan",
    title: "Pertanyaan buat Gebetan Biar Obrolan Nggak Garing",
    description:
      "Bingung mau ngomong apa pas PDKT? Cari topik obrolan gebetan biar nggak garing lewat generator pertanyaan gratis ini, buat chat atau ketemuan.",
    h1: "Generator Pertanyaan buat Gebetan",
    lead: "Buat yang lagi PDKT dan nggak mau mentok di “lagi apa”.",
    introTitle: "Anti mati gaya pas PDKT",
    intro: [
      "Fase PDKT itu seru sekaligus bikin deg-degan. Pengin kenal lebih jauh, tapi takut kedengeran kayak wawancara kerja. Alat ini bisa jadi contekan waktu chat mulai sepi, pas jalan pertama kali, atau waktu kalian lagi sama-sama bengong nunggu antrean.",
      "Pilih topiknya, atur kedalamannya di level ringan atau santai dulu, lalu tekan mulai. Nemu yang cocok? Salin dan kirim, atau tanyain langsung dengan gayamu sendiri. Nemu yang kurang sreg, geser buat ganti.",
      "Beberapa tips: satu pertanyaan cukup, jangan diberondong. Setelah dia jawab, tanggapi dulu dan ceritain versimu juga biar obrolannya dua arah. Topik berat soal masa lalu atau komitmen lebih enak disimpan sampai kalian beneran nyaman. Kalau balasannya pendek terus, santai aja, mungkin dia lagi sibuk. Nggak usah dipaksa, coba lagi di waktu lain dengan topik yang beda.",
    ],
    keywords: {
      primary: ["pertanyaan buat gebetan", "topik obrolan gebetan biar nggak garing"],
      secondary: ["pertanyaan random buat gebetan", "topik chat PDKT"],
    },
    filter: { relationship: "gebetan" },
    faq: [
      { q: "Pertanyaan apa yang aman buat awal PDKT?", a: "Yang ringan soal selera dan keseharian: tontonan, makanan, musik, atau rencana akhir pekan. Pilih intensitas 1 atau 2." },
      { q: "Gimana biar nggak kayak interogasi?", a: "Selingi dengan cerita kamu sendiri dan tanggapi jawabannya sebelum lanjut ke pertanyaan berikutnya." },
      { q: "Boleh dikirim lewat chat?", a: "Boleh. Tiap pertanyaan di daftar punya tombol salin, tinggal tempel di aplikasi chat." },
      { q: "Perlu daftar dulu?", a: "Nggak. Generatornya gratis dan bisa dipakai tanpa akun." },
    ],
    anchor: "Pertanyaan buat gebetan biar nggak garing",
    related: ["pasangan", "teman", "deep-talk"],
  },
  {
    slug: "teman",
    name: "Teman",
    title: "Pertanyaan Random untuk Teman: Seru Buat Nongkrong",
    description:
      "Pertanyaan seru buat teman biar tongkrongan rame lagi. Bikin pertanyaan random sendiri, main bareng lewat room, atau salin dari daftarnya.",
    h1: "Generator Pertanyaan Random untuk Teman",
    lead: "Buat tongkrongan yang mulai sibuk sama HP masing-masing.",
    introTitle: "Bikin tongkrongan rame lagi",
    intro: [
      "Pernah nongkrong rame-rame tapi ujungnya semua nunduk liat layar? Nah, lempar satu pertanyaan random. Cocok buat di kafe, di mobil waktu roadtrip, malam keakraban, atau grup chat yang udah lama nggak ada yang nongol.",
      "Kalau cuma satu HP, pilih topiknya, tekan mulai, lalu bacain bergiliran. Kalau mau masing-masing pegang HP, bikin room lewat menu Main bareng, bagikan kodenya, dan semua lihat kartu yang sama. Ada juga mode jawab rahasia, jawabannya baru dibuka bareng.",
      "Tips biar seru: mulai dari kategori receh atau seru buat pemanasan, baru geser ke nostalgia kalau udah cair. Bikin aturan simpel, misalnya yang ditanya boleh lewat sekali. Jaga juga biar nggak ada yang dipojokin, apalagi soal hal yang sensitif buat dia. Seru itu kalau semua ikut ketawa, bukan cuma sebagian.",
    ],
    keywords: {
      primary: ["pertanyaan random untuk teman", "pertanyaan seru buat teman"],
      secondary: ["topik pembicaraan seru", "pertanyaan buat nongkrong"],
    },
    filter: { relationship: "teman" },
    faq: [
      { q: "Bisa dimainin berapa orang?", a: "Satu HP dibacain bergiliran bisa berapa aja. Kalau pakai room, maksimal 8 orang." },
      { q: "Gimana cara main bareng dari HP masing-masing?", a: "Buka Main bareng, bikin room, lalu bagikan kodenya ke teman. Mereka gabung pakai nama aja, tanpa akun." },
      { q: "Pertanyaannya bakal itu-itu aja?", a: "Generator menulis pertanyaan baru pakai AI dan berusaha nggak mengulang yang barusan muncul. Kalau AI lagi nggak bisa diakses, pertanyaan diambil dari bank yang sudah ada." },
      { q: "Apakah gratis?", a: "Iya, gratis. Cuma ada batas jumlah permintaan per menit supaya layanannya tetap jalan." },
    ],
    anchor: "Pertanyaan random untuk teman",
    related: ["gebetan", "keluarga", "deep-talk"],
  },
  {
    slug: "keluarga",
    name: "Keluarga",
    title: "Pertanyaan Seru Kumpul Keluarga dan Topik Obrolan",
    description:
      "Biar kumpul keluarga nggak canggung, bikin pertanyaan seru dan topik obrolan keluarga buat orang tua, anak, dan saudara. Gratis.",
    h1: "Generator Pertanyaan Seru Kumpul Keluarga",
    lead: "Buat meja makan, lebaran, atau perjalanan mudik.",
    introTitle: "Ngobrol lintas generasi tanpa canggung",
    intro: [
      "Kumpul keluarga sering mentok di pertanyaan yang bikin males: kapan lulus, kapan nikah, kerja di mana. Padahal banyak cerita yang belum pernah keluar. Alat ini bantu cari topik obrolan keluarga yang lebih enak, buat makan malam, lebaran, liburan, atau waktu macet di perjalanan mudik.",
      "Tunjuk satu orang jadi pembaca, pilih topik dan kedalamannya, lalu tekan mulai. Yang lain jawab gantian. Anak-anak bisa diajak lewat kategori receh dan seru, sementara nostalgia biasanya enak buat orang tua dan kakek-nenek.",
      "Tipsnya: kasih ruang buat yang jawabnya pelan, jangan dipotong atau dikoreksi di tengah cerita. Hindari menjadikan jawaban seseorang bahan sindiran nanti. Kalau ada topik yang bikin suasana tegang, geser aja ke pertanyaan berikutnya dan balik lagi di waktu yang lebih tenang. Kadang satu cerita lama sudah cukup buat isi satu malam.",
    ],
    keywords: {
      primary: ["pertanyaan seru kumpul keluarga", "topik obrolan keluarga"],
      secondary: ["pertanyaan untuk orang tua", "games ngobrol keluarga"],
    },
    filter: { relationship: "keluarga" },
    faq: [
      { q: "Cocok buat anak-anak?", a: "Pertanyaannya disaring dari konten yang nggak pantas, tapi tetap sebaiknya dibacakan orang dewasa. Pakai intensitas ringan buat anak-anak." },
      { q: "Gimana kalau orang tua nggak terbiasa ngobrol begini?", a: "Mulai dari nostalgia, misalnya cerita masa kecil mereka. Nggak perlu diumumkan sebagai permainan." },
      { q: "Perlu semua orang pegang HP?", a: "Nggak. Satu HP cukup, tinggal dibacakan." },
      { q: "Apakah gratis?", a: "Iya, gratis dan bisa langsung dipakai tanpa akun." },
    ],
    anchor: "Pertanyaan seru buat kumpul keluarga",
    related: ["teman", "pasangan", "deep-talk"],
  },
  {
    slug: "deep-talk",
    name: "Deep talk",
    title: "Generator Pertanyaan Deep Talk dan Topiknya",
    description:
      "Generator pertanyaan deep talk bahasa Indonesia. Pilih sama siapa dan seberapa dalam, atau salin topik deep talk dari daftar. Gratis.",
    h1: "Generator Pertanyaan Deep Talk",
    lead: "Pilih sama siapa dan seberapa dalam, sisanya tinggal ngobrol.",
    introTitle: "Kapan pengin ngobrol lebih dari basa-basi",
    intro: [
      "Kadang pengin ngobrol yang lebih dari sekadar kabar, tapi bingung mulainya dari mana. Di sini kamu bisa dapat topik deep talk tanpa harus nyusun sendiri. Cocok buat malam yang tenang, perjalanan panjang, atau momen ketika kamu ngerasa udah lama nggak beneran dengerin seseorang.",
      "Pilih dulu lawan ngobrolmu: pasangan, gebetan, teman, atau keluarga. Topiknya sudah diatur ke Deep dan bisa kamu ganti kapan aja. Kalau lagi ada suasana tertentu, tulis di kolom mood, lalu tekan mulai.",
      "Supaya nyaman, sepakati dulu bahwa boleh nggak jawab. Taruh HP lain, kasih jeda setelah orangnya selesai bicara, dan jangan buru-buru menilai. Jawab juga pertanyaan yang sama biar terasa setara. Kalau obrolannya mulai menyentuh hal yang berat banget, pelan-pelan aja, dan nggak apa-apa berhenti dulu. Nggak ada target berapa pertanyaan yang harus selesai.",
    ],
    keywords: {
      primary: ["generator pertanyaan deep talk", "topik deep talk"],
      secondary: ["pertanyaan deep talk", "pertanyaan deep talk bahasa Indonesia"],
    },
    filter: { category: "deep" },
    faq: [
      { q: "Apa bedanya deep talk sama ngobrol biasa?", a: "Deep talk mengajak orang cerita soal perasaan, pengalaman, atau hal yang dia anggap penting, bukan cuma kabar harian." },
      { q: "Gimana cara memulai deep talk?", a: "Tanya dulu apakah dia lagi pengin ngobrol, mulai dari pertanyaan yang nggak terlalu berat, dan kamu juga siap cerita." },
      { q: "Kalau lawan ngobrol nggak mau jawab?", a: "Lewati aja. Deep talk nggak bisa dipaksa, dan pertanyaan lain selalu ada." },
      { q: "Apakah gratis?", a: "Gratis, tanpa wajib daftar." },
    ],
    anchor: "Generator pertanyaan deep talk",
    related: ["pasangan", "teman", "keluarga", "gebetan"],
  },
];

export const findCategory = (slug: string) => SEO_CATEGORIES.find((c) => c.slug === slug);

const CATEGORY_HEADING: Record<Category, string> = {
  receh: "Receh dan lucu",
  seru: "Seru-seruan",
  nostalgia: "Nostalgia",
  masa_depan: "Soal masa depan",
  dilema: "Dilema",
  deep: "Deep talk",
};

const RELATIONSHIP_HEADING: Record<Relationship, string> = {
  pasangan: "Deep talk sama pasangan",
  gebetan: "Deep talk sama gebetan",
  teman: "Deep talk sama teman",
  keluarga: "Deep talk sama keluarga",
  umum: "Deep talk sama siapa aja",
};

export const SEED_BANK = [...batch1, ...batch2] as {
  text: string;
  relationship: Relationship;
  category: Category;
  intensity: number;
}[];

const MAX_QUESTIONS = 30;

/**
 * Maksimal 30 pertanyaan seed, diambil merata dari intensitas rendah ke tinggi, lalu dikelompokkan per kategori
 * (halaman deep talk: per hubungan). Urutan intensitas tetap naik di dalam tiap kelompok.
 */
export function questionGroups({ filter }: SeoCategory) {
  const matched = SEED_BANK.filter((q) =>
    "relationship" in filter ? q.relationship === filter.relationship : q.category === filter.category,
  ).sort((a, b) => a.intensity - b.intensity);
  const count = Math.min(MAX_QUESTIONS, matched.length);
  const picked = Array.from({ length: count }, (_, i) => matched[Math.floor((i * matched.length) / count)]);

  const headings = "relationship" in filter ? CATEGORY_HEADING : RELATIONSHIP_HEADING;
  const key = "relationship" in filter ? "category" : "relationship";
  return Object.entries(headings)
    .map(([value, title]) => ({ title, questions: picked.filter((q) => q[key] === value).map((q) => q.text) }))
    .filter((g) => g.questions.length > 0);
}
