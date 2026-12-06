/**
 * pnpm seed — validasi data/seed/questions.json, generate embedding, upsert ke Supabase.
 * Aman dijalankan ulang: baris dengan teks sama di-update (embedding diisi ulang).
 */
import { config } from "dotenv";
import { readFile } from "node:fs/promises";
import path from "node:path";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  // import dinamis supaya env sudah terbaca sebelum modul lib dipakai
  const { embedMany } = await import("@/lib/ai/embed");
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { seedFileSchema } = await import("@/lib/schema");

  const file = path.join(process.cwd(), "data/seed/questions.json");
  const parsed = seedFileSchema.safeParse(JSON.parse(await readFile(file, "utf8")));
  if (!parsed.success) {
    console.error("Seed tidak valid:");
    for (const i of parsed.error.issues) console.error(`  [${i.path.join(".")}] ${i.message}`);
    process.exit(1);
  }

  const seen = new Set<string>();
  const items = parsed.data.filter((q) => {
    const key = q.text.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  console.log(`✓ ${items.length} pertanyaan valid (${parsed.data.length - items.length} duplikat dibuang)`);

  let vectors: (number[] | null)[];
  if (process.env.GEMINI_API_KEY) {
    console.log("… membuat embedding");
    vectors = await embedMany(items.map((q) => q.text));
  } else {
    // Cukup untuk testing lokal: fallback bank jalan, vector search/dedupe baru aktif setelah di-seed ulang dengan key.
    console.warn("! GEMINI_API_KEY kosong: seed tanpa embedding (hanya untuk testing lokal)");
    vectors = items.map(() => null);
  }

  const db = supabaseAdmin();
  const rows = items.map((q, i) => ({ ...q, source: "seed" as const, embedding: vectors[i] }));
  for (let i = 0; i < rows.length; i += 50) {
    const { error } = await db.from("questions").upsert(rows.slice(i, i + 50), { onConflict: "text" });
    if (error) {
      console.error("Gagal upsert:", error.message);
      process.exit(1);
    }
  }
  console.log(`✓ ${rows.length} pertanyaan masuk ke tabel questions`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
