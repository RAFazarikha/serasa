import { handleRoom } from "@/lib/rooms/http";
import { answerInRoom } from "@/lib/rooms/service";
import { answerSchema } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  return handleRoom(request, { params, body: answerSchema, bucket: "answer", limit: 30 }, ({ code, body }) =>
    answerInRoom(supabaseAdmin(), code, body.token, body.text, body.questionId),
  );
}
