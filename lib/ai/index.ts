import { env } from "@/lib/env";
import { geminiGenerate } from "./gemini";
import { groqGenerate } from "./groq";
import { LLMError, type GenerateRequest, type Provider } from "./types";

export { LLMError } from "./types";
export { embed, embedMany } from "./embed";

const providers: Record<Provider, (req: GenerateRequest) => Promise<string>> = {
  gemini: geminiGenerate,
  groq: groqGenerate,
};

/**
 * Satu pintu ke LLM. Coba provider utama (LLM_PROVIDER); kalau gagal
 * (rate limit, key kosong, error jaringan) coba LLM_FALLBACK_PROVIDER.
 * Melempar LLMError kalau semuanya gagal.
 */
export async function generate(req: GenerateRequest): Promise<string> {
  const { LLM_PROVIDER, LLM_FALLBACK_PROVIDER } = env();
  const order = [LLM_PROVIDER, LLM_FALLBACK_PROVIDER].filter(
    (p, i, all): p is Provider => !!p && all.indexOf(p) === i,
  );

  let last: unknown;
  for (const name of order) {
    try {
      return await providers[name](req);
    } catch (err) {
      last = err;
      console.warn(`[ai] ${name} gagal:`, err instanceof Error ? err.message : err);
    }
  }
  throw last instanceof LLMError ? last : new LLMError("Semua provider LLM gagal", order[0] ?? "gemini");
}
