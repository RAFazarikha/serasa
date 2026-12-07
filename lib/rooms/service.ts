import type { SupabaseClient } from "@supabase/supabase-js";
import { generateQuestion } from "@/lib/rag/pipeline";
import {
  MAX_ROOM_MEMBERS,
  type Category,
  type Question,
  type ReactionEmoji,
  type Relationship,
  type RoomMode,
  type RoomMember,
  type RoomSession,
  type RoomState,
} from "@/lib/schema";

/** Tanpa I dan O supaya tidak tertukar dengan 1 dan 0 saat dibacakan. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_LENGTH = 6;
const SEEN_LIMIT = 30;

/** Error yang aman ditampilkan ke klien, lengkap dengan status HTTP. */
export class RoomError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 403 | 404 | 409 | 410 | 503,
  ) {
    super(message);
  }
}

type RoomRow = {
  code: string;
  mode: RoomMode;
  answers: Record<string, string>;
  revealed: boolean;
  relationship: Relationship;
  category: Category | null;
  intensity: number;
  host_id: string | null;
  turn_member_id: string | null;
  question: Question | null;
  seen_ids: string[];
  question_count: number;
  version: number;
  expires_at: string;
};

type MemberRow = RoomMember & { token: string };

const ROOM_COLUMNS =
  "code, mode, answers, revealed, relationship, category, intensity, host_id, turn_member_id, question, seen_ids, question_count, version, expires_at";

function randomCode(): string {
  const n = CODE_ALPHABET.length;
  const limit = 256 - (256 % n); // rejection sampling: tanpa modulo bias
  let out = "";
  while (out.length < CODE_LENGTH) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b < limit) out += CODE_ALPHABET[b % n];
  }
  return out;
}

async function loadRoom(db: SupabaseClient, code: string): Promise<RoomRow> {
  const { data, error } = await db.from("rooms").select(ROOM_COLUMNS).eq("code", code).maybeSingle();
  if (error) throw new Error(`room: ${error.message}`);
  if (!data) throw new RoomError("Room nggak ketemu. Cek lagi kodenya.", 404);
  if (new Date((data as RoomRow).expires_at) < new Date()) throw new RoomError("Room ini sudah kedaluwarsa.", 410);
  return data as RoomRow;
}

async function loadMembers(db: SupabaseClient, code: string): Promise<MemberRow[]> {
  const { data, error } = await db
    .from("room_members")
    .select("id, name, token")
    .eq("room_code", code)
    .order("joined_at", { ascending: true });
  if (error) throw new Error(`members: ${error.message}`);
  return (data ?? []) as MemberRow[];
}

function toState(room: RoomRow, members: MemberRow[], withAnswers = false): RoomState {
  return {
    code: room.code,
    mode: room.mode,
    answeredIds: Object.keys(room.answers ?? {}),
    revealed: room.revealed,
    answers: withAnswers && room.revealed ? room.answers : null,
    relationship: room.relationship,
    category: room.category,
    intensity: room.intensity,
    hostId: room.host_id,
    turnMemberId: room.turn_member_id,
    question: room.question,
    questionCount: room.question_count,
    version: room.version,
    members: members.map(({ id, name }) => ({ id, name })),
  };
}

function authenticate(members: MemberRow[], token: string): MemberRow {
  const me = members.find((m) => m.token === token);
  if (!me) throw new RoomError("Kamu bukan anggota room ini.", 403);
  return me;
}

/** Siarkan ke semua klien yang subscribe channel room. Gagal siaran tidak menggagalkan aksi. */
async function broadcast(db: SupabaseClient, code: string, event: "state" | "reaction", payload: unknown) {
  const channel = db.channel(`room:${code}`, { config: { private: true } });
  try {
    const res = await channel.httpSend(event, payload);
    if (!res.success) console.warn(`[rooms] broadcast ${event} gagal:`, res.status, res.error);
  } catch (err) {
    console.warn(`[rooms] broadcast ${event} error:`, err instanceof Error ? err.message : err);
  } finally {
    await db.removeChannel(channel);
  }
}

export async function getRoomState(db: SupabaseClient, code: string, token?: string) {
  const room = await loadRoom(db, code);
  const members = await loadMembers(db, code);
  const me = token ? (members.find((m) => m.token === token)?.id ?? null) : null;
  return { state: toState(room, members, me !== null), me };
}

export async function createRoom(
  db: SupabaseClient,
  input: { name: string; mode: RoomMode; relationship: Relationship; category?: Category; intensity: number },
): Promise<{ state: RoomState; session: RoomSession }> {
  // bersih-bersih sederhana; cron-nya menyusul di Fase 4
  await db.from("rooms").delete().lt("expires_at", new Date().toISOString());

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = randomCode();
    const { error } = await db.from("rooms").insert({
      code,
      mode: input.mode,
      relationship: input.relationship,
      category: input.category ?? null,
      intensity: input.intensity,
    });
    if (error?.code === "23505") continue; // kode bentrok, coba lagi
    if (error) throw new Error(`buat room: ${error.message}`);

    const { data: member, error: memberErr } = await db
      .from("room_members")
      .insert({ room_code: code, name: input.name })
      .select("id, name, token")
      .single();
    const m = member as MemberRow | null;
    const { error: hostErr } = m
      ? await db.from("rooms").update({ host_id: m.id, turn_member_id: m.id }).eq("code", code)
      : { error: memberErr };
    if (!m || hostErr) {
      await db.from("rooms").delete().eq("code", code); // jangan tinggalkan room yatim
      throw new Error(`buat room: ${(memberErr ?? hostErr)?.message}`);
    }
    const { state } = await getRoomState(db, code);
    return { state, session: { memberId: m.id, token: m.token } };
  }
  throw new RoomError("Gagal bikin kode room, coba lagi.", 503);
}

export async function joinRoom(db: SupabaseClient, code: string, name: string) {
  const { data, error } = await db.rpc("join_room", { p_code: code, p_name: name, p_max: MAX_ROOM_MEMBERS });
  if (error) {
    const known: Record<string, RoomError> = {
      room_not_found: new RoomError("Room nggak ketemu. Cek lagi kodenya.", 404),
      room_expired: new RoomError("Room ini sudah kedaluwarsa.", 410),
      room_full: new RoomError(`Room penuh (maks ${MAX_ROOM_MEMBERS} orang).`, 409),
    };
    throw known[error.message] ?? new Error(`gabung: ${error.message}`);
  }
  const { member_id, member_token } = (data as { member_id: string; member_token: string }[])[0];

  const { state } = await getRoomState(db, code);
  await broadcast(db, code, "state", state);
  return { state, session: { memberId: member_id, token: member_token } satisfies RoomSession };
}

/**
 * `next`: selesai menjawab → giliran pindah ke anggota berikutnya + pertanyaan baru.
 * `skip`: pertanyaan diganti, giliran tetap. Hanya yang sedang giliran atau host yang boleh;
 * pertanyaan pertama hanya oleh host.
 */
export async function advanceRoom(db: SupabaseClient, code: string, token: string, action: "next" | "skip" | "reveal") {
  const room = await loadRoom(db, code);
  const members = await loadMembers(db, code);
  const me = authenticate(members, token);

  const isHost = me.id === room.host_id;

  if (action === "reveal") {
    if (room.mode !== "jodoh" || !room.question) throw new RoomError("Belum ada jawaban untuk dibuka.", 400);
    if (!isHost) throw new RoomError("Cuma host yang bisa buka jawaban.", 403);
    return saveAndBroadcast(db, code, room, members, { revealed: true });
  }

  const myTurn = me.id === room.turn_member_id;
  // Mode jodoh: semua menjawab bersamaan, jadi hanya host yang menggerakkan sesi.
  if (room.mode === "jodoh" ? !isHost : !room.question ? !isHost : !(isHost || myTurn)) {
    throw new RoomError(room.question ? "Bukan giliranmu." : "Cuma host yang bisa mulai.", 403);
  }
  if (!room.question && action === "skip") throw new RoomError("Belum ada pertanyaan untuk di-skip.", 400);

  const result = await generateQuestion(db, {
    relationship: room.relationship,
    category: room.category ?? undefined,
    intensity: room.intensity,
    exclude: room.seen_ids,
  });
  if (!result) throw new RoomError("Bank pertanyaan kosong. Jalankan `pnpm seed`.", 503);

  const currentIdx = members.findIndex((m) => m.id === room.turn_member_id);
  const nextTurn =
    !room.question || action === "skip" || currentIdx === -1
      ? (room.turn_member_id ?? members[0].id)
      : members[(currentIdx + 1) % members.length].id;

  const patch = {
    question: result.question,
    turn_member_id: nextTurn,
    seen_ids: [...room.seen_ids, result.question.id].slice(-SEEN_LIMIT),
    question_count: room.question_count + 1,
    answers: {},
    revealed: false,
  };
  try {
    return await saveAndBroadcast(db, code, room, members, patch);
  } catch (err) {
    // Ada perubahan (mis. jawaban jodoh) selama LLM berjalan: jangan buang hasil yang sudah dibayar.
    if (!(err instanceof RoomError && err.status === 409)) throw err;
    const fresh = await loadRoom(db, code);
    if (fresh.question?.id !== room.question?.id) throw err; // pertanyaan sudah diganti pihak lain
    const freshMembers = await loadMembers(db, code); // ada yang mungkin join selama LLM berjalan
    const idx = freshMembers.findIndex((m) => m.id === fresh.turn_member_id);
    const turn =
      !fresh.question || action === "skip" || idx === -1
        ? (fresh.turn_member_id ?? freshMembers[0].id)
        : freshMembers[(idx + 1) % freshMembers.length].id;
    return saveAndBroadcast(db, code, fresh, freshMembers, { ...patch, turn_member_id: turn });
  }
}

/** Update dengan optimistic lock (version); kalau ada yang lebih dulu mengubah room → 409. */
async function saveAndBroadcast(
  db: SupabaseClient,
  code: string,
  room: RoomRow,
  members: MemberRow[],
  patch: Record<string, unknown>,
) {
  const { data, error } = await db
    .from("rooms")
    .update({ ...patch, version: room.version + 1, updated_at: new Date().toISOString() })
    .eq("code", code)
    .eq("version", room.version)
    .select(ROOM_COLUMNS);
  if (error) throw new Error(`update room: ${error.message}`);
  if (!data?.length) throw new RoomError("Room barusan berubah, coba lagi.", 409);

  const row = data[0] as RoomRow;
  await broadcast(db, code, "state", toState(row, members)); // siaran publik: tanpa isi jawaban
  return toState(row, members, true); // hanya pemanggil (anggota terautentikasi) yang melihat jawaban
}

/** Mode jodoh: simpan jawaban rahasia (atomik di DB), lalu siarkan state tanpa isi jawaban. */
export async function answerInRoom(db: SupabaseClient, code: string, token: string, text: string, questionId: string) {
  const { error } = await db.rpc("answer_room", { p_code: code, p_token: token, p_text: text, p_question_id: questionId });
  if (error) {
    const known: Record<string, RoomError> = {
      room_not_found: new RoomError("Room nggak ketemu.", 404),
      room_expired: new RoomError("Room ini sudah kedaluwarsa.", 410),
      not_member: new RoomError("Kamu bukan anggota room ini.", 403),
      no_question: new RoomError("Belum ada pertanyaan jodoh.", 400),
      already_revealed: new RoomError("Jawaban sudah dibuka.", 409),
      stale_question: new RoomError("Pertanyaannya sudah ganti, jawab yang baru ya.", 409),
    };
    throw known[error.message] ?? new Error(`jawab: ${error.message}`);
  }
  const { state } = await getRoomState(db, code, token);
  await broadcast(db, code, "state", { ...state, answers: null });
  return state;
}

export async function reactInRoom(db: SupabaseClient, code: string, token: string, emoji: ReactionEmoji) {
  await loadRoom(db, code);
  const me = authenticate(await loadMembers(db, code), token);
  await broadcast(db, code, "reaction", { memberId: me.id, emoji, id: crypto.randomUUID() });
}
