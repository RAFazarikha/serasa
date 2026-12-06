type Bucket = { count: number; resetAt: number };

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, Bucket>();

/**
 * Rate limit sederhana di memori: cukup untuk satu instance (Coolify/Docker).
 * Kalau nanti scale ke banyak instance, pindahkan ke tabel Supabase atau Redis.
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

export function clientIp(headers: Headers): string {
  // Entri paling kiri x-forwarded-for bisa dipalsukan klien; proxy tepercaya (Traefik/Coolify)
  // menambahkan IP asli di ujung kanan.
  const forwarded = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}
