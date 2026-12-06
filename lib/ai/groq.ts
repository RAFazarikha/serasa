import { env } from "@/lib/env";
import { LLMError, type GenerateRequest } from "./types";

type GroqResponse = { choices?: { message?: { content?: string } }[] };

export async function groqGenerate(req: GenerateRequest): Promise<string> {
  const e = env();
  if (!e.GROQ_API_KEY) throw new LLMError("GROQ_API_KEY belum diisi", "groq");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${e.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: e.GROQ_MODEL,
      temperature: req.temperature ?? 1,
      max_tokens: 200,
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
