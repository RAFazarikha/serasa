/** Sumber tunggal identitas situs. NEXT_PUBLIC_SITE_URL ikut ter-inline saat build (isi sebagai Build Argument). */
function resolveUrl(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin;
  } catch {
    return "http://localhost:3000";
  }
}

const url = resolveUrl();

export const site = {
  name: "Serasa",
  url,
  host: new URL(url).host,
  description:
    "Generator pertanyaan random dan deep talk bahasa Indonesia buat pasangan, gebetan, teman, dan keluarga. Gratis, tanpa daftar.",
  tagline: "Obrolan yang bikin serasa dekat",
  locale: "id_ID",
  /** Domain produksi, untuk tampilan footer. */
  displayHost: "serasa-kita.my.id",
  /** Email kontak untuk halaman privasi/syarat. Kosong = baris kontak tidak ditampilkan. */
  contactEmail: "fazarikha923@gmail.com",
} as const;
