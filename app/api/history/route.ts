import { handleAccount } from "@/lib/account/http";
import { addHistorySchema } from "@/lib/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_HISTORY = 500;

export function GET(request: Request) {
  return handleAccount(request, { bucket: "hist-read", limit: 60 }, async ({ db }) => {
    const { data, error } = await db
      .from("history")
      .select("id, text, relationship, category, shown_at")
      .order("shown_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    return { items: data };
  });
}

export function POST(request: Request) {
  return handleAccount(request, { bucket: "hist-write", limit: 60, body: addHistorySchema }, async ({ db, user, body }) => {
    // question_id hanya valid kalau pertanyaan memang ada di bank (hasil dengan konteks tidak disimpan di sana).
    let questionId: string | null = null;
    if (body.questionId) {
      const { data } = await db.from("questions").select("id").eq("id", body.questionId).maybeSingle();
      questionId = data?.id ?? null;
    }
    const { error } = await db.from("history").insert({
      user_id: user.id,
      question_id: questionId,
      text: body.text,
      relationship: body.relationship,
      category: body.category,
    });
    if (error) throw error;

    // Batasi ukuran riwayat per user: buang yang paling lama.
    const { data: old } = await db
      .from("history")
      .select("id")
      .eq("user_id", user.id)
      .order("shown_at", { ascending: false })
      .range(MAX_HISTORY, MAX_HISTORY + 200);
    if (old?.length) await db.from("history").delete().in("id", old.map((r) => r.id));
    return { ok: true };
  });
}

export function DELETE(request: Request) {
  return handleAccount(request, { bucket: "hist-clear", limit: 10, shared: true }, async ({ db, user }) => {
    const { error } = await db.from("history").delete().eq("user_id", user.id);
    if (error) throw error;
    return { ok: true };
  });
}
