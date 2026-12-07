import { isIP } from "node:net";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Bucket = { count: number; resetAt: number };

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, Bucket>();

/**
 * Rate limit sederhana di memori: cukup untuk satu instance (Coolify/Docker).
 * Untuk bucket sensitif pakai `sharedRateLimit` (lapis kedua di Postgres).
 */
export function rateLimit(key: string, limit: number, windowMs = 60_000): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (buckets.size >= MAX_BUCKETS) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    if (!b && buckets.size >= MAX_BUCKETS) {
      // map penuh: buang bucket tertua (urutan insert), jangan menolak klien baru
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.count += 1;
  return { ok: b.count <= limit, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
}

const SHARED_TIMEOUT_MS = 1_500;
let lastSharedErrorAt = 0; // throttle log fail-open: maks sekali per 60 detik

/**
 * Lapis kedua untuk bucket sensitif: cek memori dulu (murah), lalu hitungan bersama di Postgres (`rate_hit`)
 * supaya batas berlaku lintas instance/restart. RPC gagal atau lambat → fail open ke hasil memori.
 */
export async function sharedRateLimit(key: string, limit: number, windowMs = 60_000): Promise<{ ok: boolean; retryAfter: number }> {
  const local = rateLimit(key, limit, windowMs);
  if (!local.ok) return local;
  try {
    const { data, error } = await supabaseAdmin()
      .rpc("rate_hit", { p_key: key, p_limit: limit, p_window_seconds: Math.max(1, Math.ceil(windowMs / 1000)) })
      .abortSignal(AbortSignal.timeout(SHARED_TIMEOUT_MS));
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row) throw new Error(error?.message ?? "respons kosong");
    return row.allowed ? local : { ok: false, retryAfter: Number(row.retry_after) || 1 };
  } catch (err) {
    const now = Date.now();
    if (now - lastSharedErrorAt >= 60_000) {
      lastSharedErrorAt = now;
      console.error("[rate-limit] penyimpan bersama gagal, pakai memori:", err instanceof Error ? err.message : err);
    }
    return local;
  }
}

/** Kunci rate limit dari alamat: IPv4 apa adanya, IPv6 per /64 (satu pelanggan memegang seluruh /64), lainnya "unknown". */
function normalizeIp(raw: string | null | undefined): string | null {
  const ip = raw?.trim().split("%")[0] ?? ""; // buang zone id
  const kind = isIP(ip);
  if (kind === 4) return ip;
  if (kind !== 6) return null;
  const lower = ip.toLowerCase();
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
  if (mapped && isIP(mapped[1]) === 4) return mapped[1];
  const [head, rest = ""] = lower.split("::");
  let tail = rest;
  if (tail.includes(".")) {
    // IPv6 dengan ekor IPv4 ("64:ff9b::1.2.3.4"): ubah ke dua grup hex
    const o = tail.split(".").map(Number);
    tail = `${tail.slice(0, tail.lastIndexOf(":") + 1)}${((o[0] << 8) | o[1]).toString(16)}:${((o[2] << 8) | o[3]).toString(16)}`;
  }
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const groups = lower.includes("::") ? [...h, ...Array<string>(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export function clientIp(headers: Headers): string {
  // Entri paling kiri x-forwarded-for bisa dipalsukan klien; proxy tepercaya (Traefik/Coolify)
  // menambahkan IP asli di ujung kanan. Nilai yang bukan IP valid jadi "unknown" (tidak jadi kunci bebas).
  return normalizeIp(headers.get("x-forwarded-for")?.split(",").at(-1)) ?? normalizeIp(headers.get("x-real-ip")) ?? "unknown";
}
