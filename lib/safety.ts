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

/**
 * Simbol penyamar huruf di tengah kata ("k!ntol", "b*j*ngan", "kon%ol"). Huruf aslinya tidak diketahui, jadi
 * simbol menjadi placeholder WILD yang cocok dengan satu huruf apa pun di versi wildcard tiap pola BLOCKED.
 * Satu varian lagi mengganti simbol dengan spasi ("iya!tolol" tanpa spasi setelah tanda seru).
 * Simbol di akhir/awal kata ("asu!", "wow!") tidak tersentuh sehingga kalimat wajar tetap lolos.
 */
const MASK = "!*#?+^%&/|\\\\"; // dipakai di dalam kelas karakter regex, backslash di-escape
const WILD = "9"; // digit asli sudah dibuang normalisasi, dan tetap karakter kata untuk \b

/** Ubah pola: tiap huruf literal a-z menjadi [huruf9]. Kelas karakter, escape, dan awalan grup dibiarkan. */
function wildcard(re: RegExp): RegExp {
  const src = re.source;
  let out = "";
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "\\") out += c + src[++i];
    else if (c === "[") {
      const j = src.indexOf("]", i);
      out += src.slice(i, j + 1);
      i = j;
    } else if (c === "(" && src[i + 1] === "?") {
      out += src.slice(i, i + 3);
      i += 2;
    } else out += /[a-z]/.test(c) ? `[${c}${WILD}]` : c;
  }
  return new RegExp(out);
}
const BLOCKED_WILD = BLOCKED.map(wildcard);

function normalize(text: string, mask: " " | "" | "wild"): string {
  const folded = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[аеорсхіу]/g, (c) => CONFUSABLE[c] ?? c)
    .replace(/[0134578@$]/g, (c) => LEET[c] ?? c);
  // buang pemisah di tengah kata ("k.o.n.t.o.l") lalu rapikan spasi
  const joined = folded
    .replace(/[\p{Cf}\p{Mn}]/gu, "") // zero-width, soft hyphen
    .replace(/(?<=\p{L})[.\-_~]+(?=\p{L})/gu, "")
    .replace(/(?<!\p{L})\p{L}(?: \p{L}){2,}(?!\p{L})/gu, (run) => run.replace(/ /g, "")); // "k o n t o l"
  return joined
    .replace(/(?<!\p{L})!(?=\p{L}{2})/gu, "i") // "!diot": "!" di awal kata jadi i
    .replace(new RegExp(`(?<=\\p{L})[${MASK}]+(?=\\p{L})`, "gu"), mask === "wild" ? "\u0001" : mask)
    .replace(/[^\p{L}\s\u0001]/gu, " ")
    .replace(/\u0001/g, WILD)
    .replace(/\s+/g, " ")
    .trim();
}

/** True kalau teks lolos filter. */
export function isSafeText(text: string): boolean {
  // simbol jadi spasi, atau dibuang ("kon*tol")
  if ([" ", ""].some((m) => BLOCKED.some((re) => re.test(normalize(text, m as " " | ""))))) return false;
  const wild = normalize(text, "wild");
  return !BLOCKED_WILD.some((re) => re.test(wild));
}
