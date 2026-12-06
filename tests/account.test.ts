/**
 * Akun (Fase 3) terhadap database LOKAL: RLS favorit/riwayat per user.
 * Memakai client dengan sesi user sungguhan, persis seperti rute API.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { safeNext } from "@/lib/auth";
import { addFavoritesSchema, savedQuestionSchema } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";

const admin = supabaseAdmin();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const PASSWORD = "test-password-123!";
const stamp = Date.now();
const userIds: string[] = [];
let guarded = false;

async function newUser(label: string): Promise<{ id: string; db: SupabaseClient }> {
  const email = `test-${label}-${stamp}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  assert.ifError(error);
  userIds.push(data.user!.id);
  const db = createClient(url, anonKey, { auth: { persistSession: false } });
  const { error: signInErr } = await db.auth.signInWithPassword({ email, password: PASSWORD });
  assert.ifError(signInErr);
  return { id: data.user!.id, db };
}

before(() => {
  const host = new URL(url).hostname;
  assert.ok(host === "127.0.0.1" || host === "localhost", "Test hanya boleh jalan di database lokal.");
  guarded = true;
});

after(async () => {
  if (!guarded) return;
  for (const id of userIds) await admin.auth.admin.deleteUser(id);
});

const fav = (text: string) => ({ text, relationship: "teman", category: "seru" });

test("favorit: tiap user hanya melihat dan menghapus miliknya", async () => {
  const a = await newUser("a");
  const b = await newUser("b");

  const insA = await a.db.from("favorites").insert({ ...fav("Pertanyaan favorit milik A, ya"), user_id: a.id });
  assert.ifError(insA.error);

  // B tidak bisa melihat favorit A
  const seenByB = await b.db.from("favorites").select("id");
  assert.equal(seenByB.data?.length, 0);

  // B tidak bisa menyisipkan atas nama A
  const forged = await b.db.from("favorites").insert({ ...fav("Palsu atas nama A, lho"), user_id: a.id });
  assert.ok(forged.error, "insert atas nama user lain harus ditolak RLS");

  // B tidak bisa menghapus favorit A
  await b.db.from("favorites").delete().eq("text", "Pertanyaan favorit milik A, ya");
  const stillThere = await a.db.from("favorites").select("id");
  assert.equal(stillThere.data?.length, 1);

  // upsert dengan teks sama tidak menggandakan
  const dup = await a.db
    .from("favorites")
    .upsert([{ ...fav("Pertanyaan favorit milik A, ya"), user_id: a.id }], { onConflict: "user_id,text", ignoreDuplicates: true });
  assert.ifError(dup.error);
  assert.equal((await a.db.from("favorites").select("id")).data?.length, 1);

  // A bisa menghapus miliknya
  await a.db.from("favorites").delete().eq("text", "Pertanyaan favorit milik A, ya");
  assert.equal((await a.db.from("favorites").select("id")).data?.length, 0);
});

test("riwayat: terisolasi per user, question_id boleh kosong, teks pendek ditolak", async () => {
  const a = await newUser("ha");
  const b = await newUser("hb");

  const ok = await a.db.from("history").insert({ ...fav("Riwayat tanpa id bank, kok"), user_id: a.id, question_id: null });
  assert.ifError(ok.error);
  assert.equal((await b.db.from("history").select("id")).data?.length, 0);
  assert.equal((await a.db.from("history").select("id")).data?.length, 1);

  const tooShort = await a.db.from("history").insert({ ...fav("x"), user_id: a.id });
  assert.ok(tooShort.error, "teks < 5 karakter harus ditolak constraint");
  const badCategory = await a.db.from("history").insert({ ...fav("Kategori ngawur nih"), category: "ngawur", user_id: a.id });
  assert.ok(badCategory.error);
});

test("anon tidak bisa membaca favorit maupun riwayat", async () => {
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  assert.equal((await anon.from("favorites").select("id")).data?.length ?? 0, 0);
  assert.equal((await anon.from("history").select("id")).data?.length ?? 0, 0);
});

test("safeNext hanya menerima path internal", () => {
  assert.equal(safeNext("/riwayat"), "/riwayat");
  assert.equal(safeNext("/room/ABCD?x=1"), "/room/ABCD?x=1");
  assert.equal(safeNext(["/a", "/b"]), "/riwayat", "next berulang (array) tidak boleh crash");
  for (const bad of ["//evil.com", "https://evil.com", "javascript:alert(1)", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "/..//evil.com", "/%2e//evil.com", "/a/..//evil.com", "/\n/evil.com", "/\r/evil.com", "", null, undefined]) {
    assert.equal(safeNext(bad), "/riwayat", String(bad));
  }
});

test("skema favorit: batas jumlah, teks dan kategori divalidasi", () => {
  assert.ok(savedQuestionSchema.safeParse({ text: "Pertanyaan valid kok", relationship: "teman", category: "seru" }).success);
  assert.ok(!savedQuestionSchema.safeParse({ text: "x", relationship: "teman", category: "seru" }).success);
  assert.ok(!savedQuestionSchema.safeParse({ text: "Pertanyaan valid kok", relationship: "musuh", category: "seru" }).success);
  const many = Array.from({ length: 51 }, () => ({ text: "Pertanyaan valid kok", relationship: "teman", category: "seru" }));
  assert.ok(!addFavoritesSchema.safeParse({ items: many }).success);
});
