import assert from "node:assert/strict";
import { test } from "node:test";

process.env.CRON_SECRET = "test-secret-0123456789abcdef";

const call = async (auth?: string, ip = "9.9.9.9") => {
  const { GET } = await import("@/app/api/cron/route");
  return GET(new Request("http://localhost/api/cron", { headers: { ...(auth ? { authorization: auth } : {}), "x-forwarded-for": ip } }));
};

test("cron: tanpa/dengan token salah ditolak 401", async () => {
  assert.equal((await call(undefined, "1.1.1.1")).status, 401);
  assert.equal((await call("Bearer salah", "1.1.1.2")).status, 401);
  assert.equal((await call("Bearer test-secret-0123456789abcdeX", "1.1.1.3")).status, 401);
});

test("cron: token benar memanggil DB lokal dan melapor ok", async () => {
  const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid").hostname;
  assert.ok(host === "127.0.0.1" || host === "localhost", "Test hanya boleh jalan di database lokal.");
  const res = await call("Bearer test-secret-0123456789abcdef", "2.2.2.2");
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; questions: number };
  assert.equal(body.ok, true);
  assert.equal(typeof body.questions, "number");
});

test("cron: dibatasi per IP", async () => {
  let last = 200;
  for (let i = 0; i < 12; i++) last = (await call(undefined, "3.3.3.3")).status;
  assert.equal(last, 429);
});
