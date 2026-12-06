import { handleRoom } from "@/lib/rooms/http";
import { getRoomState } from "@/lib/rooms/service";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

export function GET(request: Request, { params }: Ctx) {
  const token = request.headers.get("x-member-token") ?? undefined;
  return handleRoom(request, { params, bucket: "read", limit: 120 }, ({ code }) =>
    getRoomState(supabaseAdmin(), code, token),
  );
}
