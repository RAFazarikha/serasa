import { z } from "zod";

const blankToUndefined = (v: unknown) => (v === "" ? undefined : v);

const providerSchema = z.enum(["gemini", "groq"]);

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  LLM_PROVIDER: providerSchema.default("gemini"),
  LLM_FALLBACK_PROVIDER: z.preprocess(blankToUndefined, providerSchema.optional()),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.preprocess(blankToUndefined, z.string().default("gemini-3.1-flash-lite")),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.preprocess(blankToUndefined, z.string().default("openai/gpt-oss-20b")),
  EMBEDDING_MODEL: z.preprocess(blankToUndefined, z.string().default("gemini-embedding-001")),
  EMBEDDING_DIM: z.coerce.number().int().positive().default(768),
  DEDUPE_THRESHOLD: z.coerce.number().min(0).max(1).default(0.88),
  /** Kalau kosong, endpoint /api/cron nonaktif. Minimal 16 karakter. */
  CRON_SECRET: z.preprocess(blankToUndefined, z.string().min(16).optional()),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(20),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Env server-side, divalidasi sekali dan baru dibaca saat dipakai (bukan saat build). */
export function env(): Env {
  // NEXT_PUBLIC_* harus ditulis sebagai `process.env.NAMA` literal agar Next meng-inline-nya saat build.
  // `parse(process.env)` saja tidak: di produksi variabel itu tidak ada di runtime container (hanya build arg).
  cached ??= envSchema.parse({
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  return cached;
}
