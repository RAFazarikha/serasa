import { z } from "zod";

const providerSchema = z.enum(["gemini", "groq"]);

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  LLM_PROVIDER: providerSchema.default("gemini"),
  LLM_FALLBACK_PROVIDER: z.preprocess((v) => (v === "" ? undefined : v), providerSchema.optional()),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default("llama-3.3-70b-versatile"),
  EMBEDDING_MODEL: z.string().default("gemini-embedding-001"),
  EMBEDDING_DIM: z.coerce.number().int().positive().default(768),
  DEDUPE_THRESHOLD: z.coerce.number().min(0).max(1).default(0.88),
  /** Kalau kosong, endpoint /api/cron nonaktif. Minimal 16 karakter. */
  CRON_SECRET: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(16).optional()),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(20),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Env server-side, divalidasi sekali dan baru dibaca saat dipakai (bukan saat build). */
export function env(): Env {
  cached ??= envSchema.parse(process.env);
  return cached;
}
