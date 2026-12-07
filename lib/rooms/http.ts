import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { env } from "@/lib/env";
import { clientIp, rateLimit, sharedRateLimit } from "@/lib/rate-limit";
import { roomCodeSchema } from "@/lib/schema";
import { RoomError } from "./service";

/** Bucket sensitif yang juga dihitung di Postgres (lintas instance). */
const SHARED_BUCKETS = new Set(["create", "join", "answer", "advance"]);

/** Jalankan handler room: validasi kode & body, rate limit per IP, terjemahkan RoomError. */
export async function handleRoom<T>(
  request: Request,
  opts: {
    params?: Promise<{ code: string }>;
    body?: ZodType<T>;
    /** Bucket rate limit; `react` lebih longgar karena murah. */
    bucket: "create" | "join" | "advance" | "react" | "read" | "answer";
    limit?: number;
  },
  run: (ctx: { code: string; body: T }) => Promise<unknown>,
): Promise<NextResponse> {
  const limit = opts.limit ?? env().RATE_LIMIT_PER_MINUTE;
  const key = `room-${opts.bucket}:${clientIp(request.headers)}`;
  const rl = SHARED_BUCKETS.has(opts.bucket) ? await sharedRateLimit(key, limit) : rateLimit(key, limit);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Kebanyakan request, tunggu sebentar ya." },
      { status: 429, headers: { "retry-after": String(rl.retryAfter) } },
    );
  }

  let code = "";
  if (opts.params) {
    const parsed = roomCodeSchema.safeParse((await opts.params).code);
    if (!parsed.success) return NextResponse.json({ error: "Kode room harus 4 atau 6 huruf." }, { status: 400 });
    code = parsed.data;
    // Batas per room (bukan hanya per IP): menahan biaya LLM dari satu room.
    if (opts.bucket === "advance" && !rateLimit(`room-advance-code:${code}`, 12).ok) {
      return NextResponse.json({ error: "Pelan-pelan, room ini terlalu cepat ganti pertanyaan." }, { status: 429 });
    }
  }

  let body = undefined as T;
  if (opts.body) {
    const parsed = opts.body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Input tidak valid." }, { status: 400 });
    body = parsed.data;
  }

  try {
    return NextResponse.json(await run({ code, body }));
  } catch (err) {
    if (err instanceof RoomError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[rooms]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Lagi ada gangguan, coba lagi nanti." }, { status: 503 });
  }
}
