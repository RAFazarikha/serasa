/** Kartu twist: tantangan kecil yang mengubah cara menjawab pertanyaan. */
export const TWISTS = [
  { icon: "🤫", text: "Jawab sambil berbisik." },
  { icon: "⏱️", text: "Kamu punya 15 detik. Jawab tanpa mikir panjang." },
  { icon: "🎭", text: "Jawab seolah kamu tokoh film favoritmu." },
  { icon: "🔁", text: "Tukar peran: jawab sebagai orang di sebelahmu." },
  { icon: "1️⃣", text: "Jawab dalam satu kalimat saja, nggak boleh lebih." },
  { icon: "🎬", text: "Jawab sambil berdiri dan kasih gaya dramatis." },
  { icon: "🙈", text: "Jawab tanpa pakai kata “aku”." },
  { icon: "🎲", text: "Jawab setengah bohong, yang lain tebak bagian bohongnya." },
  { icon: "🗣️", text: "Jawab pakai logat daerah pilihanmu." },
  { icon: "🤝", text: "Minta satu orang lain menjawab pertanyaan yang sama, lalu bandingkan." },
  { icon: "📖", text: "Ceritakan jawabanmu sebagai dongeng pendek." },
  { icon: "🎁", text: "Setelah menjawab, kasih satu pertanyaan balik ke siapa pun." },
] as const;

export type Twist = (typeof TWISTS)[number];

/** Twist muncul tiap pertanyaan ke-N supaya terasa kejutan, bukan rutinitas. */
export const TWIST_EVERY = 4;

export function randomTwist(exceptText?: string): Twist {
  const pool = TWISTS.filter((t) => t.text !== exceptText);
  return pool[Math.floor(Math.random() * pool.length)];
}

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Twist room: deterministik dari kode room + nomor pertanyaan, jadi semua anggota
 * melihat kartu yang sama tanpa perlu menyimpannya di database.
 */
export function roomTwist(code: string, questionCount: number): Twist | null {
  if (questionCount < TWIST_EVERY || questionCount % TWIST_EVERY !== 0) return null;
  return TWISTS[hash(`${code}:${questionCount}`) % TWISTS.length];
}
