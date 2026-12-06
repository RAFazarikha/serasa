import { handleRoom } from "@/lib/rooms/http";
import { reactInRoom } from "@/lib/rooms/service";
import { reactSchema } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  return handleRoom(request, { params, body: reactSchema, bucket: "react", limit: 60 }, async ({ code, body }) => {
    await reactInRoom(supabaseAdmin(), code, body.token, body.emoji);
    return { ok: true };
  });
}
