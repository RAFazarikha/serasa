/**
 * Filter keamanan konten lapis kedua (setelah instruksi di prompt).
 * Daftar kata sengaja konservatif: lebih baik menolak satu teks wajar daripada meloloskan teks berbahaya.
 * Dipakai untuk keluaran LLM, konteks bebas dari user, nama anggota room, dan jawaban mode jodoh.
 */

/** Huruf pengganti yang lazim dipakai untuk menyamarkan kata (4→a, 3→e, dst.). */
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };

/** Huruf Cyrillic yang mirip Latin. */
const CONFUSABLE: Record<string, string> = { а: "a", е: "e", о: "o", р: "p", с: "c", х: "x", і: "i", у: "y" };

/** Pola per kata (batas kata di depan). Akhiran dibiarkan terbuka agar imbuhan (me-, -kan, dll.) ikut tertangkap. */
const BLOCKED: RegExp[] = [
  // seksual eksplisit
  /\b(?:ng)?entot/,
  /\bmemek/,
  /\bkontol/,
  /\bpepek/,
  /\bngewe/,
  /\bbokep/,
  /\bporn/,
  /\bcolmek/,
  /\bcoli\b/,
  /\bmasturbasi/,
  /\bonani/,
  /\borgasme/,
  /\bhubungan (?:intim|badan)/,
  /\bberhubungan (?:intim|badan)/,
  /\bberhubungan seks/,
  /\bseks(?:ual)?\b/,
  /\bsex/,
  /\btelanjang(?! kaki)/,
  /\bbugil/,
  /\bthreesome/,
  /\bbdsm/,
  /\bfetish/,
  // pelecehan, kekerasan, menyakiti diri
  /\bperkosa/,
  /\bmemperkosa/,
  /\bpemerkosa/,
  /\bpedofil/,
  /\bpelecehan/,
  /\bbunuh(?! waktu)/,
  /\bmembunuh/,
  /\bpembunuh/,
  /\bbunuh diri/,
  /\bgantung diri/,
  /\bmengakhiri hidup/,
  /\bmenyakiti diri/,
  /\bself ?harm/,
  /\bsuicide/,
  /\boverdosis/,
  /\bpenyiksa/,
  /\bmenyiksa/,
  // narkoba
  /\bnarkoba/,
  /\bsabu(?: ?sabu)?\b/,
  /\bganja(?![lr])/,
  /\bkokain/,
  /\bheroin/,
  // hinaan kasar & ujaran kebencian
  /\bbangsat/,
  /\bbajingan/,
  /\bbrengsek/,
  /\basu\b/,
  /\bjancok/,
  /\bjancuk/,
  /\bkampret/,
  /\bgoblok/,
  /\btolol/,
  /\bidiot/,
  /\bbanci\b/,
  /\bbencong/,
  /\bkafir/,
  /\bnigg/,
  /\bchink/,
  /\bfagg?ot/,
  /\bretard/,
];

function normalize(text: string): string {
  const folded = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[аеорсхіу]/g, (c) => CONFUSABLE[c] ?? c)
    .replace(/!(?=\p{L})/gu, "i") // "k!ntol", tapi bukan "asu!"
    .replace(/[0134578@$]/g, (c) => LEET[c] ?? c);
  // buang pemisah di tengah kata ("k.o.n.t.o.l") lalu rapikan spasi
  const joined = folded
    .replace(/[\p{Cf}\p{Mn}]/gu, "") // zero-width, soft hyphen
    .replace(/(?<=\p{L})[.\-_*~]+(?=\p{L})/gu, "")
    .replace(/(?<!\p{L})\p{L}(?: \p{L}){2,}(?!\p{L})/gu, (run) => run.replace(/ /g, "")); // "k o n t o l"
  return joined.replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

/** True kalau teks lolos filter. */
export function isSafeText(text: string): boolean {
  const t = normalize(text);
  return !BLOCKED.some((re) => re.test(t));
}
