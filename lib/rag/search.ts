import { isSafeText } from "@/lib/safety";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, Question, Relationship } from "@/lib/schema";

const COLUMNS = "id, text, source, relationship, category, intensity, tags";

type Filters = {
  relationship: Relationship;
  category?: Category;
  intensity: number;
  excludeIds?: string[];
};

type Match = Question & { similarity: number };

/** Ambil contoh terdekat (cosine) dengan filter metadata. Intensitas ±1 dari yang diminta. */
export async function findExamples(
  db: SupabaseClient,
  embedding: number[],
  f: Filters,
  count = 6,
): Promise<Match[]> {
  const { data, error } = await db.rpc("match_questions", {
    query_embedding: embedding,
    match_count: count,
    filter_relationship: f.relationship,
    filter_category: f.category ?? null,
    min_intensity: Math.max(1, f.intensity - 1),
    max_intensity: Math.min(5, f.intensity + 1),
    exclude_ids: f.excludeIds ?? [],
  });
  if (error) throw new Error(`match_questions: ${error.message}`);
  return (data ?? []) as Match[];
}

/** Pertanyaan paling mirip di seluruh bank (tanpa filter) — dipakai untuk dedupe. */
export async function nearestInBank(db: SupabaseClient, embedding: number[], minSimilarity: number) {
  const { data, error } = await db.rpc("match_questions", {
    query_embedding: embedding,
    match_count: 1,
    min_similarity: minSimilarity,
  });
  if (error) throw new Error(`match_questions: ${error.message}`);
  return ((data ?? []) as Match[])[0] ?? null;
}

/** Fallback tanpa LLM: pilih acak dari bank sesuai kriteria, menghindari yang baru dipakai. */
export async function pickFromBank(db: SupabaseClient, f: Filters): Promise<Question | null> {
  const exclude = new Set(f.excludeIds ?? []);
  const tries = [
    { category: f.category, spread: 1 },
    { category: undefined, spread: 1 }, // longgarkan kategori
    { category: undefined, spread: 4 }, // longgarkan intensitas
  ];
  for (const t of tries) {
    let q = db
      .from("questions")
      .select(COLUMNS)
      .in("relationship", [f.relationship, "umum"])
      .gte("intensity", Math.max(1, f.intensity - t.spread))
      .lte("intensity", Math.min(5, f.intensity + t.spread))
      .limit(60);
    if (t.category) q = q.eq("category", t.category);

    const { data, error } = await q;
    if (error) throw new Error(`bank: ${error.message}`);
    const pool = ((data ?? []) as Question[]).filter((x) => !exclude.has(x.id) && isSafeText(x.text));
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  }
  return null;
}

export async function saveAiQuestion(
  db: SupabaseClient,
  q: Pick<Question, "text" | "relationship" | "category" | "intensity">,
  embedding: number[],
): Promise<Question | null> {
  const { data, error } = await db
    .from("questions")
    .insert({ ...q, source: "ai", tags: [], embedding })
    .select(COLUMNS)
    .single();
  if (error) {
    if (error.code === "23505") return null; // teks sama persis sudah ada
    throw new Error(`simpan: ${error.message}`);
  }
  return data as Question;
}
