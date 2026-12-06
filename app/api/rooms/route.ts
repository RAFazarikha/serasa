import { handleRoom } from "@/lib/rooms/http";
import { createRoom } from "@/lib/rooms/service";
import { createRoomSchema } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return handleRoom(request, { body: createRoomSchema, bucket: "create", limit: 10 }, ({ body }) =>
    createRoom(supabaseAdmin(), body),
  );
}
