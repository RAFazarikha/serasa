/**
 * Integrasi room terhadap database LOKAL (pnpm db:start && pnpm db:env).
 * Menjalankan service room sungguhan + Realtime Broadcast sungguhan.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { advanceRoom, answerInRoom, createRoom, getRoomState, joinRoom, reactInRoom, RoomError } from "@/lib/rooms/service";
import type { RoomState } from "@/lib/schema";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";

const db = supabaseAdmin();
const FIXTURE_TAG = "[test-room]";
const createdRooms: string[] = [];

let guarded = false;

before(async () => {
  const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid").hostname;
  assert.ok(
    host === "127.0.0.1" || host === "localhost",
    "Test hanya boleh jalan di database lokal. Jalankan `pnpm db:env` dulu.",
  );
  guarded = true;
  const categories = ["receh", "deep", "nostalgia", "masa_depan", "dilema", "seru"] as const;
  const rows = categories.flatMap((category) =>
    [1, 2, 3].map((n) => ({
      text: `${FIXTURE_TAG} ${category} pertanyaan nomor ${n}, kamu pilih yang mana?`,
      source: "seed" as const,
      relationship: "umum" as const,
      category,
      intensity: 2,
      tags: [],
    })),
  );
  const { error } = await db.from("questions").upsert(rows, { onConflict: "text" });
  assert.ifError(error);
});

after(async () => {
  if (!guarded) return; // jangan menyentuh DB yang tidak lolos guard
  for (const code of createdRooms) await db.from("rooms").delete().eq("code", code);
  await db.from("questions").delete().like("text", `${FIXTURE_TAG}%`);
});

async function newRoom(name = "Host", mode: "ngobrol" | "jodoh" = "ngobrol") {
  const r = await createRoom(db, { name, mode, relationship: "teman", intensity: 2 });
  createdRooms.push(r.state.code);
  return r;
}

const rejects = (p: Promise<unknown>, status: number) =>
  assert.rejects(p, (e: unknown) => e instanceof RoomError && e.status === status);

test("bikin room: kode 4 huruf, host jadi anggota pertama & giliran pertama", async () => {
  const { state, session } = await newRoom("Raka");
  assert.match(state.code, /^[A-Z]{4}$/);
  assert.equal(state.hostId, session.memberId);
  assert.equal(state.turnMemberId, session.memberId);
  assert.equal(state.question, null);
  assert.deepEqual(state.members.map((m) => m.name), ["Raka"]);
  assert.equal(JSON.stringify(state).includes(session.token), false, "token tidak boleh bocor di state publik");
});

test("gabung, mulai oleh host, giliran bergantian, skip menahan giliran", async () => {
  const host = await newRoom("Host");
  const code = host.state.code;
  const a = await joinRoom(db, code, "Ani");
  const b = await joinRoom(db, code, "Budi");

  await rejects(advanceRoom(db, code, a.session.token, "next"), 403); // bukan host, belum mulai
  await rejects(advanceRoom(db, code, host.session.token, "skip"), 400); // belum ada pertanyaan

  const started = await advanceRoom(db, code, host.session.token, "next");
  assert.ok(started.question);
  assert.equal(started.turnMemberId, host.session.memberId);

  await rejects(advanceRoom(db, code, b.session.token, "next"), 403); // bukan giliran Budi

  const second = await advanceRoom(db, code, host.session.token, "next");
  assert.equal(second.turnMemberId, a.session.memberId, "giliran pindah ke Ani");
  assert.notEqual(second.question?.id, started.question?.id);

  const skipped = await advanceRoom(db, code, a.session.token, "skip");
  assert.equal(skipped.turnMemberId, a.session.memberId, "skip tidak memindahkan giliran");
  assert.notEqual(skipped.question?.id, second.question?.id);

  const third = await advanceRoom(db, code, a.session.token, "next");
  assert.equal(third.turnMemberId, b.session.memberId);
  const wrap = await advanceRoom(db, code, host.session.token, "next"); // host boleh paksa lanjut
  assert.equal(wrap.turnMemberId, host.session.memberId, "kembali ke host");
  assert.equal(wrap.questionCount, 5);
});

test("room penuh pada 8 anggota; room tak dikenal 404; kedaluwarsa 410", async () => {
  const { state } = await newRoom();
  for (let i = 1; i < 8; i++) await joinRoom(db, state.code, `P${i}`);
  await rejects(joinRoom(db, state.code, "Kelebihan"), 409);
  await rejects(getRoomState(db, "ZZZZ"), 404);

  await db.from("rooms").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("code", state.code);
  await rejects(getRoomState(db, state.code), 410);
});

test("token salah ditolak untuk advance dan react", async () => {
  const { state } = await newRoom();
  await rejects(advanceRoom(db, state.code, crypto.randomUUID(), "next"), 403);
  await rejects(reactInRoom(db, state.code, crypto.randomUUID(), "😂"), 403);
});

test("getRoomState mengenali anggota lewat token", async () => {
  const { state, session } = await newRoom();
  assert.equal((await getRoomState(db, state.code, session.token)).me, session.memberId);
  assert.equal((await getRoomState(db, state.code, crypto.randomUUID())).me, null);
});

test("Realtime: anggota lain menerima broadcast state & reaksi", async () => {
  const host = await newRoom("Host");
  const code = host.state.code;

  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const states: RoomState[] = [];
  const reactions: { emoji: string; memberId: string }[] = [];
  const channel = anon.channel(`room:${code}`, { config: { private: true } });
  channel.on("broadcast", { event: "state" }, ({ payload }) => states.push(payload as RoomState));
  channel.on("broadcast", { event: "reaction" }, ({ payload }) => reactions.push(payload));
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("subscribe timeout; Realtime lokal jalan?")), 8000);
    channel.subscribe((s) => {
      if (s === "SUBSCRIBED") {
        clearTimeout(t);
        resolve();
      }
    });
  });

  try {
    await joinRoom(db, code, "Ani");
    await advanceRoom(db, code, host.session.token, "next");
    await reactInRoom(db, code, host.session.token, "🔥");

    const until = async (cond: () => boolean) => {
      for (let i = 0; i < 40 && !cond(); i++) await new Promise((r) => setTimeout(r, 100));
      assert.ok(cond(), "broadcast tidak diterima tepat waktu");
    };
    await until(() => states.length >= 2 && reactions.length >= 1);
    assert.equal(states.at(-1)?.members.length, 2);
    assert.ok(states.at(-1)?.question);
    assert.equal(reactions[0].emoji, "🔥");
    assert.equal(reactions[0].memberId, host.session.memberId);
  } finally {
    await anon.removeChannel(channel);
  }
});

test("Realtime: klien anon tidak bisa memalsukan siaran di channel room", async () => {
  const host = await newRoom("Host");
  const code = host.state.code;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const victim = createClient(url, key);
  const attacker = createClient(url, key);
  const received: unknown[] = [];
  const sub = (c: typeof victim) =>
    new Promise<ReturnType<typeof victim.channel>>((resolve, reject) => {
      const ch = c.channel(`room:${code}`, { config: { private: true } });
      const t = setTimeout(() => reject(new Error("subscribe timeout")), 8000);
      ch.subscribe((s) => {
        if (s === "SUBSCRIBED") {
          clearTimeout(t);
          resolve(ch);
        }
      });
      if (c === victim) ch.on("broadcast", { event: "state" }, ({ payload }) => received.push(payload));
    });

  const vch = await sub(victim);
  const ach = await sub(attacker);
  try {
    await ach.send({ type: "broadcast", event: "state", payload: { version: 1e9, forged: true } });
    await ach.httpSend("state", { version: 1e9, forged: true }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(received.length, 0, "siaran palsu dari anon tidak boleh sampai ke anggota");

    await joinRoom(db, code, "Ani"); // siaran asli dari server tetap sampai
    for (let i = 0; i < 40 && received.length === 0; i++) await new Promise((r) => setTimeout(r, 100));
    assert.equal(received.length, 1);
  } finally {
    await victim.removeChannel(vch);
    await attacker.removeChannel(ach);
  }
});

test("join paralel tidak melewati batas 8 anggota dan versi selalu unik", async () => {
  const { state } = await newRoom();
  const results = await Promise.allSettled(Array.from({ length: 12 }, (_, i) => joinRoom(db, state.code, `P${i}`)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 7);
  const after = await getRoomState(db, state.code);
  assert.equal(after.state.members.length, 8);
  assert.equal(after.state.version, 7);
});

test("mode jodoh: jawaban rahasia, terbuka otomatis saat semua menjawab, hanya host yang lanjut", async () => {
  const host = await newRoom("Host", "jodoh");
  const code = host.state.code;
  const ani = await joinRoom(db, code, "Ani");

  await rejects(answerInRoom(db, code, host.session.token, "belum ada pertanyaan", "x"), 400);
  await rejects(advanceRoom(db, code, ani.session.token, "next"), 403); // bukan host
  const q1 = (await advanceRoom(db, code, host.session.token, "next")).question!.id;

  const s1 = await answerInRoom(db, code, host.session.token, "pantai", q1);
  assert.deepEqual(s1.answeredIds, [host.session.memberId]);
  assert.equal(s1.revealed, false);
  assert.equal(s1.answers, null, "jawaban tidak boleh bocor sebelum dibuka");
  assert.ok(!JSON.stringify(s1).includes("pantai"));

  await rejects(answerInRoom(db, code, "00000000-0000-4000-8000-000000000000", "x", q1), 403);
  await rejects(advanceRoom(db, code, ani.session.token, "reveal"), 403);

  const s2 = await answerInRoom(db, code, ani.session.token, "gunung", q1);
  assert.equal(s2.revealed, true);
  assert.deepEqual(s2.answers, { [host.session.memberId]: "pantai", [ani.session.memberId]: "gunung" });
  const anon = await getRoomState(db, code);
  assert.equal(anon.state.answers, null, "tanpa token, jawaban tidak dikembalikan");
  assert.deepEqual((await getRoomState(db, code, ani.session.token)).state.answers, s2.answers);
  await rejects(answerInRoom(db, code, ani.session.token, "ganti", q1), 409);

  const s3 = await advanceRoom(db, code, host.session.token, "next");
  assert.equal(s3.revealed, false);
  assert.deepEqual(s3.answeredIds, []);
});

test("mode jodoh: host bisa membuka jawaban lebih awal", async () => {
  const host = await newRoom("Host", "jodoh");
  const code = host.state.code;
  await joinRoom(db, code, "Ani");
  const q = (await advanceRoom(db, code, host.session.token, "next")).question!.id;
  await answerInRoom(db, code, host.session.token, "satu", q);
  const s = await advanceRoom(db, code, host.session.token, "reveal");
  assert.equal(s.revealed, true);
  assert.equal(s.answers?.[host.session.memberId], "satu");
});

test("mode jodoh: jawaban untuk pertanyaan lama ditolak", async () => {
  const host = await newRoom("Host", "jodoh");
  const code = host.state.code;
  await joinRoom(db, code, "Ani");
  const old = (await advanceRoom(db, code, host.session.token, "next")).question!.id;
  await advanceRoom(db, code, host.session.token, "next");
  await rejects(answerInRoom(db, code, host.session.token, "telat", old), 409);
});
