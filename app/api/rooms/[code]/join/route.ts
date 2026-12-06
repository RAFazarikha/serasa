import { handleRoom } from "@/lib/rooms/http";
import { joinRoom } from "@/lib/rooms/service";
import { joinRoomSchema } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  return handleRoom(request, { params, body: joinRoomSchema, bucket: "join", limit: 20 }, ({ code, body }) =>
    joinRoom(supabaseAdmin(), code, body.name),
  );
}
