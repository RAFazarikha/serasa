import type { SupabaseClient, User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { clientIp, rateLimit, sharedRateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * Pembungkus rute akun: rate limit per IP, wajib login, validasi body (zod), error → JSON.
 * Query berjalan dengan sesi user, jadi RLS di database yang menegakkan kepemilikan data.
 */
export async function handleAccount<T = undefined>(
  request: Request,
  opts: { bucket: string; limit: number; shared?: boolean; body?: ZodType<T> },
  run: (ctx: { db: SupabaseClient; user: User; body: T }) => Promise<unknown>,
): Promise<NextResponse> {
  const key = `acct-${opts.bucket}:${clientIp(request.headers)}`;
  const rl = opts.shared ? await sharedRateLimit(key, opts.limit) : rateLimit(key, opts.limit);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Kebanyakan request, tunggu sebentar ya." },
      { status: 429, headers: { "retry-after": String(rl.retryAfter) } },
    );
  }

  const db = await supabaseServer();
  const { data } = await db.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Masuk dulu ya." }, { status: 401 });

  let body = undefined as T;
  if (opts.body) {
    const parsed = opts.body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Input tidak valid." }, { status: 400 });
    body = parsed.data;
  }

  try {
    return NextResponse.json(await run({ db, user: data.user, body }));
  } catch (err) {
    console.error(`[account:${opts.bucket}]`, err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Terjadi gangguan, coba lagi." }, { status: 500 });
  }
}
