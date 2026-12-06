import type { SupabaseClient } from "@supabase/supabase-js";
import { embed, generate } from "@/lib/ai";
import { buildPrompt, cleanQuestion, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { isSafeText } from "@/lib/safety";
import { env } from "@/lib/env";
import { CATEGORIES, type GenerateInput, type GenerateResponse, type Question } from "@/lib/schema";
import { findExamples, nearestInBank, pickFromBank, saveAiQuestion } from "./search";

const MAX_RETRIES = 2;

/**
 * Pipeline RAG ringan: contoh terdekat → LLM → dedupe → simpan.
 * Gagal di titik mana pun → fallback ke bank. Mengembalikan null kalau bank kosong.
 */
export async function generateQuestion(db: SupabaseClient, input: GenerateInput): Promise<GenerateResponse | null> {
  const category = input.category ?? CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];

  try {
    const queryText = `Pertanyaan obrolan ${category} untuk ${input.relationship}. ${input.context ?? ""}`.trim();
    const queryEmbedding = await embed(queryText);
    const examples = await findExamples(
      db,
      queryEmbedding,
      { relationship: input.relationship, category, intensity: input.intensity, excludeIds: [] },
      7,
    );

    if (examples.length > 0) {
      const exampleTexts = examples.map((x) => x.text).filter(isSafeText);
      const rejected: string[] = [];

      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        const raw = await generate({
          system: SYSTEM_PROMPT,
          prompt: buildPrompt({
            relationship: input.relationship,
            category,
            intensity: input.intensity,
            context: input.context,
            examples: exampleTexts,
            avoid: rejected,
          }),
          temperature: 1 + attempt * 0.1,
        });
        const text = cleanQuestion(raw);
        if (!text) continue;
        if (!isSafeText(text)) continue; // jangan pernah masuk bank/room, dan jangan diulang ke prompt

        const textEmbedding = await embed(text);
        if (await nearestInBank(db, textEmbedding, env().DEDUPE_THRESHOLD)) {
          rejected.push(text);
          continue;
        }

        if (input.context) {
          // Hasil yang dipengaruhi teks bebas user tidak masuk bank bersama.
          const q: Question = {
            id: crypto.randomUUID(),
            text,
            source: "ai",
            relationship: input.relationship,
            category,
            intensity: input.intensity,
            tags: [],
          };
          return { question: q, origin: "ai" };
        }

        const saved = await saveAiQuestion(
          db,
          { text, relationship: input.relationship, category, intensity: input.intensity },
          textEmbedding,
        );
        if (saved) return { question: saved, origin: "ai" };
      }
    }
  } catch (err) {
    console.error("[generate] pipeline gagal, pakai bank:", err instanceof Error ? err.message : err);
  }

  const q = await pickFromBank(db, { ...input, excludeIds: input.exclude });
  return q ? { question: q, origin: "bank" } : null;
}
