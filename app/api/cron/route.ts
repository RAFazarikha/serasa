import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request, secret: string): boolean {
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Ping terjadwal: menjaga project Supabase free tier tetap aktif (tidak di-pause karena sepi)
 * sambil membersihkan room kedaluwarsa. Dipanggil oleh GitHub Actions / cron Coolify.
 */
export async function GET(request: Request) {
  const limited = rateLimit(`cron:${clientIp(request.headers)}`, 10);
  if (!limited.ok) return NextResponse.json({ error: "Terlalu sering." }, { status: 429 });

  const secret = env().CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron nonaktif." }, { status: 503 });
  if (!authorized(request, secret)) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });

  const db = supabaseAdmin();
  const ping = await db.from("questions").select("id", { count: "exact", head: true });
  if (ping.error) {
    console.error("[cron] ping gagal:", ping.error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  const cleaned = await db.from("rooms").delete({ count: "exact" }).lt("expires_at", new Date().toISOString());
  if (cleaned.error) console.error("[cron] bersih-bersih room gagal:", cleaned.error.message);

  // retensi 1 jam: jendela rate limit hanya hitungan detik-menit
  const hits = await db.from("rate_hits").delete({ count: "exact" }).lt("window_start", new Date(Date.now() - 3_600_000).toISOString());
  if (hits.error) console.error("[cron] bersih-bersih rate_hits gagal:", hits.error.message);

  return NextResponse.json({ ok: true, questions: ping.count ?? 0, roomsRemoved: cleaned.count ?? 0 });
}
