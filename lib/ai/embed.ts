import { env } from "@/lib/env";
import { LLMError } from "./types";

const BASE = "https://generativelanguage.googleapis.com/v1beta";
const BATCH = 50;

type BatchResponse = { embeddings?: { values?: number[] }[] };

/** Gemini hanya menormalisasi output 3072 dimensi; untuk dimensi lebih kecil kita normalisasi sendiri. */
function normalize(v: number[]): number[] {
  const norm = Math.hypot(...v) || 1;
  return v.map((x) => x / norm);
}

export async function embedMany(texts: string[]): Promise<number[][]> {
  const e = env();
  if (!e.GEMINI_API_KEY) throw new LLMError("GEMINI_API_KEY belum diisi (dipakai untuk embedding)", "gemini");

  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    const chunk = texts.slice(i, i + BATCH);
    const res = await fetch(`${BASE}/models/${e.EMBEDDING_MODEL}:batchEmbedContents`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": e.GEMINI_API_KEY },
      body: JSON.stringify({
        requests: chunk.map((text) => ({
          model: `models/${e.EMBEDDING_MODEL}`,
          content: { parts: [{ text }] },
          taskType: "SEMANTIC_SIMILARITY",
          outputDimensionality: e.EMBEDDING_DIM,
        })),
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new LLMError(`Gemini embedding ${res.status}`, "gemini", res.status);

    const data = (await res.json()) as BatchResponse;
    const vectors = data.embeddings?.map((x) => x.values);
    if (!vectors || vectors.length !== chunk.length || vectors.some((v) => v?.length !== e.EMBEDDING_DIM)) {
      throw new LLMError(`Respons embedding tidak sesuai (EMBEDDING_DIM=${e.EMBEDDING_DIM})`, "gemini");
    }
    out.push(...vectors.map((v) => normalize(v as number[])));
  }
  return out;
}

export async function embed(text: string): Promise<number[]> {
  const [v] = await embedMany([text]);
  return v;
}
