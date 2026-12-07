/** Rate limit bersama (RPC rate_hit) terhadap database LOKAL. */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { sharedRateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase/admin";

const db = supabaseAdmin();
const PREFIX = `test-rl-${crypto.randomUUID()}`;

before(() => {
  const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid").hostname;
  assert.ok(host === "127.0.0.1" || host === "localhost", "Test hanya boleh jalan di database lokal.");
});
after(async () => {
  await db.from("rate_hits").delete().like("key", `${PREFIX}%`);
});

test("rate_hit: menolak setelah melewati batas, hitungan ada di Postgres", async () => {
  const key = `${PREFIX}-a`;
  const rpc = async () => (await db.rpc("rate_hit", { p_key: key, p_limit: 2, p_window_seconds: 60 })).data[0];
  assert.equal((await rpc()).allowed, true);
  assert.equal((await rpc()).allowed, true);
  const third = await rpc();
  assert.equal(third.allowed, false);
  assert.ok(third.retry_after >= 1 && third.retry_after <= 60);
});

test("sharedRateLimit: batas bersama berlaku walau memori proses kosong lagi", async () => {
  const key = `${PREFIX}-b`;
  await db.rpc("rate_hit", { p_key: key, p_limit: 1, p_window_seconds: 60 });
  await db.rpc("rate_hit", { p_key: key, p_limit: 1, p_window_seconds: 60 }); // sudah melewati batas di DB
  assert.equal((await sharedRateLimit(key, 1)).ok, false);
});

test("rate_hit: anon tidak boleh memanggil dan tabel tidak terbaca anon", async () => {
  const { createClient } = await import("@supabase/supabase-js");
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const r = await anon.rpc("rate_hit", { p_key: `${PREFIX}-c`, p_limit: 1, p_window_seconds: 60 });
  assert.ok(r.error);
  const t = await anon.from("rate_hits").select("key");
  assert.ok(t.error || t.data?.length === 0);
});
