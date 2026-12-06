import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { generateQuestion } from "@/lib/rag/pipeline";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { generateInputSchema } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = rateLimit(`gen:${clientIp(request.headers)}`, env().RATE_LIMIT_PER_MINUTE);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Kebanyakan request, tunggu sebentar ya." },
      { status: 429, headers: { "retry-after": String(limit.retryAfter) } },
    );
  }

  const parsed = generateInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Input tidak valid", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const result = await generateQuestion(supabaseAdmin(), parsed.data);
    if (!result) return NextResponse.json({ error: "Bank pertanyaan kosong. Jalankan `pnpm seed`." }, { status: 503 });
    return NextResponse.json(result);
  } catch (err) {
    console.error("[generate] fallback bank gagal:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Lagi ada gangguan, coba lagi nanti." }, { status: 503 });
  }
}
