import { env } from "@/lib/env";
import { LLMError, type GenerateRequest } from "./types";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

export async function geminiGenerate(req: GenerateRequest): Promise<string> {
  const e = env();
  if (!e.GEMINI_API_KEY) throw new LLMError("GEMINI_API_KEY belum diisi", "gemini");

  const res = await fetch(`${BASE}/models/${e.GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": e.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: req.system }] },
      contents: [{ role: "user", parts: [{ text: req.prompt }] }],
      generationConfig: {
        temperature: req.temperature ?? 1,
        maxOutputTokens: 200,
        // model "thinking" menghabiskan token output untuk tugas sependek ini
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
    // Produksi pernah butuh ~12 dtk untuk satu panggilan pendek; 15 dtk terlalu mepet.
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new LLMError(`Gemini ${res.status}`, "gemini", res.status);

  const data = (await res.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
  if (!text?.trim()) throw new LLMError("Gemini mengembalikan respons kosong", "gemini");
  return text;
}
