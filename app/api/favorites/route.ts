import { handleAccount } from "@/lib/account/http";
import { addFavoritesSchema, removeFavoriteSchema } from "@/lib/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLUMNS = "id, text, relationship, category, created_at";

export function GET(request: Request) {
  return handleAccount(request, { bucket: "fav-read", limit: 60 }, async ({ db }) => {
    const { data, error } = await db.from("favorites").select(COLUMNS).order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    return { items: data };
  });
}

/** Simpan satu atau banyak favorit (dipakai juga untuk menyinkronkan favorit lokal saat login). */
export function POST(request: Request) {
  return handleAccount(request, { bucket: "fav-write", limit: 30, body: addFavoritesSchema }, async ({ db, user, body }) => {
    // question_id hanya valid kalau pertanyaan ada di bank (hasil dengan konteks tidak disimpan di sana).
    const ids = [...new Set(body.items.flatMap((i) => (i.questionId ? [i.questionId] : [])))];
    const known = new Set<string>();
    if (ids.length) {
      const { data } = await db.from("questions").select("id").in("id", ids);
      data?.forEach((r) => known.add(r.id));
    }
    const rows = body.items.map((i) => ({
      user_id: user.id,
      text: i.text,
      relationship: i.relationship,
      category: i.category,
      question_id: i.questionId && known.has(i.questionId) ? i.questionId : null,
    }));
    const { error } = await db.from("favorites").upsert(rows, { onConflict: "user_id,text", ignoreDuplicates: true });
    if (error) throw error;
    return { ok: true };
  });
}

export function DELETE(request: Request) {
  return handleAccount(request, { bucket: "fav-write", limit: 30, body: removeFavoriteSchema }, async ({ db, body }) => {
    const { error } = await db.from("favorites").delete().eq("text", body.text);
    if (error) throw error;
    return { ok: true };
  });
}
