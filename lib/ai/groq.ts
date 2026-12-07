import { env } from "@/lib/env";
import { LLMError, type GenerateRequest } from "./types";

type GroqResponse = { choices?: { message?: { content?: string } }[] };

export async function groqGenerate(req: GenerateRequest): Promise<string> {
  const e = env();
  if (!e.GROQ_API_KEY) throw new LLMError("GROQ_API_KEY belum diisi", "groq");

  const reasoning = e.GROQ_MODEL.includes("gpt-oss");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${e.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: e.GROQ_MODEL,
      temperature: req.temperature ?? 1,
      // gpt-oss menghitung token reasoning ke dalam batas ini; tanpa ruang cukup `content` kosong.
      max_tokens: reasoning ? 800 : 200,
      ...(reasoning ? { reasoning_effort: "low", include_reasoning: false } : {}),
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: req.prompt },
      ],
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new LLMError(`Groq ${res.status}`, "groq", res.status);

  const data = (await res.json()) as GroqResponse;
  const text = data.choices?.[0]?.message?.content;
  if (!text?.trim()) throw new LLMError("Groq mengembalikan respons kosong", "groq");
  return text;
}
