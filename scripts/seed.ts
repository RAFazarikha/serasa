/**
 * pnpm seed [file]
 *  - Tanpa argumen: validasi data/seed/questions.json, buat embedding, upsert (teks sama di-update).
 *  - Dengan file (mis. `pnpm seed data/seed/questions-batch-2.json`): hanya MENAMBAH. Entri yang teksnya sudah
 *    ada di tabel, atau terlalu mirip secara embedding (DEDUPE_THRESHOLD), dilewati dan dilaporkan. Embedding
 *    dibuat per batch kecil dengan jeda dan retry; kalau terhenti, jalankan ulang: yang sudah masuk dilewati.
 */
import { config } from "dotenv";
import { readFile } from "node:fs/promises";
import path from "node:path";

config({ path: [".env.local", ".env"], quiet: true });

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EMBED_CHUNK = 10;
const EMBED_PAUSE_MS = 1500;

async function loadItems(file: string) {
  const { seedFileSchema } = await import("@/lib/schema");
  const parsed = seedFileSchema.safeParse(JSON.parse(await readFile(path.resolve(process.cwd(), file), "utf8")));
  if (!parsed.success) {
    console.error(`Seed tidak valid (${file}):`);
    for (const i of parsed.error.issues) console.error(`  [${i.path.join(".")}] ${i.message}`);
    process.exit(1);
  }
  const seen = new Set<string>();
  const items = parsed.data.filter((q) => {
    const key = norm(q.text);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  console.log(`✓ ${items.length} pertanyaan valid (${parsed.data.length - items.length} duplikat dalam file dibuang)`);
  return items;
}

/** Embed satu chunk kecil dengan retry + backoff untuk 429/5xx. */
async function embedWithRetry(texts: string[]): Promise<number[][]> {
  const { embedMany } = await import("@/lib/ai/embed");
  for (let attempt = 0; ; attempt++) {
    try {
      return await embedMany(texts);
    } catch (err) {
      const status = (err as { status?: number }).status;
      const retriable = status === 429 || (status !== undefined && status >= 500) || status === undefined;
      if (!retriable || attempt >= 5) throw err;
      const wait = Math.min(60_000, 2000 * 2 ** attempt);
      console.warn(`! embedding gagal (${status ?? "jaringan"}), coba lagi dalam ${wait / 1000}s`);
      await sleep(wait);
    }
  }
}

async function seedDefault(file: string) {
  const { embedMany } = await import("@/lib/ai/embed");
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const items = await loadItems(file);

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

async function seedAdditive(file: string) {
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { nearestInBank } = await import("@/lib/rag/search");
  const { env } = await import("@/lib/env");
  const items = await loadItems(file);
  const db = supabaseAdmin();
  const hasKey = !!process.env.GEMINI_API_KEY;

  // Teks yang sudah ada (dinormalisasi). Tanpa key, baris tanpa embedding tetap dianggap ada supaya idempotent.
  const { data: existing, error } = await db.from("questions").select("text, embedding");
  if (error) throw new Error(`baca questions: ${error.message}`);
  const have = new Map((existing ?? []).map((r) => [norm(r.text as string), r.embedding != null]));

  const skipped: string[] = [];
  const todo = items.filter((q) => {
    const embedded = have.get(norm(q.text));
    if (embedded === undefined) return true;
    skipped.push(`[teks sama] ${q.text}`);
    return false;
  });
  if (!hasKey) console.warn("! GEMINI_API_KEY kosong: masuk tanpa embedding dan tanpa cek cosine (hanya untuk testing lokal)");

  let inserted = 0;
  for (let i = 0; i < todo.length; i += EMBED_CHUNK) {
    const chunk = todo.slice(i, i + EMBED_CHUNK);
    const vectors: (number[] | null)[] = hasKey ? await embedWithRetry(chunk.map((q) => q.text)) : chunk.map(() => null);
    const rows = [];
    for (const [j, q] of chunk.entries()) {
      const v = vectors[j];
      if (v) {
        const near = await nearestInBank(db, v, env().DEDUPE_THRESHOLD);
        if (near) {
          skipped.push(`[mirip ${near.similarity.toFixed(2)}] ${q.text}  ≈  ${near.text}`);
          continue;
        }
      }
      rows.push({ ...q, source: "seed" as const, embedding: v });
    }
    if (rows.length) {
      const { error: upErr } = await db.from("questions").upsert(rows, { onConflict: "text", ignoreDuplicates: true });
      if (upErr) {
        console.error(`Gagal upsert (${inserted} sudah masuk, jalankan ulang untuk melanjutkan):`, upErr.message);
        process.exit(1);
      }
      inserted += rows.length;
    }
    console.log(`  … ${Math.min(i + EMBED_CHUNK, todo.length)}/${todo.length}`);
    if (hasKey) await sleep(EMBED_PAUSE_MS);
  }

  console.log(`✓ ${inserted} pertanyaan baru masuk, ${skipped.length} dilewati`);
  for (const s of skipped) console.log(`  - ${s}`);
}

async function main() {
  const file = process.argv[2];
  if (file) await seedAdditive(file);
  else await seedDefault("data/seed/questions.json");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
