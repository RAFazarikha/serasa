// pnpm db:env — tulis .env.test.local dari `supabase status` (database lokal untuk testing).
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const out = execFileSync("pnpm", ["exec", "supabase", "status", "-o", "env"], { encoding: "utf8" });
const vars = Object.fromEntries(
  out
    .split("\n")
    .map((l) => l.match(/^([A-Z0-9_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);

const url = vars.API_URL;
const anon = vars.ANON_KEY ?? vars.PUBLISHABLE_KEY;
const service = vars.SERVICE_ROLE_KEY ?? vars.SECRET_KEY;
if (!url || !anon || !service) {
  console.error("Gagal membaca kunci lokal. Pastikan `pnpm db:start` sudah jalan.\n", Object.keys(vars));
  process.exit(1);
}

writeFileSync(
  ".env.test.local",
  [
    "# Dibuat otomatis oleh `pnpm db:env` — database LOKAL, aman untuk testing. Tidak di-commit.",
    `NEXT_PUBLIC_SUPABASE_URL=${url}`,
    `NEXT_PUBLIC_SUPABASE_ANON_KEY=${anon}`,
    `SUPABASE_SERVICE_ROLE_KEY=${service}`,
    "# Kosongkan = tanpa LLM; pipeline jatuh ke bank. Isi kalau mau tes AI sungguhan.",
    "GEMINI_API_KEY=",
    "GROQ_API_KEY=",
    "EMBEDDING_DIM=768",
    "",
  ].join("\n"),
);
console.log("✓ .env.test.local ditulis untuk", url);
