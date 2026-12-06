import type { User } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

/** User dari sesi (diverifikasi ke server Auth). Null kalau belum masuk. */
export async function currentUser(): Promise<User | null> {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

/** Hanya path internal yang boleh jadi tujuan redirect setelah login (cegah open redirect). */
export function safeNext(value: unknown, fallback = "/riwayat"): string {
  if (typeof value !== "string" || !value.startsWith("/") || /[\x00-\x1f\\]/.test(value)) return fallback;
  try {
    const base = "http://internal.invalid";
    const u = new URL(value, base); // validasi hasil parse: parser URL membuang tab/newline
    if (u.origin !== base || u.pathname.startsWith("//")) return fallback; // "/.//x" dinormalisasi jadi "//x"
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}

/** Origin publik request; di balik proxy (Traefik) `request.url` bisa berisi host internal. */
export function originOf(request: Request): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL; // opsional: kunci origin publik, abaikan header forwarded
  if (site) {
    try {
      return new URL(site).origin;
    } catch {}
  }
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  // host dari header hanya diterima kalau berbentuk hostname[:port] biasa; selain itu pakai origin request
  const validHost = host && /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(host);
  return validHost && (proto === "https" || proto === "http") ? `${proto}://${host}` : url.origin;
}
