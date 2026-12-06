import { handleRoom } from "@/lib/rooms/http";
import { advanceRoom } from "@/lib/rooms/service";
import { advanceSchema } from "@/lib/schema";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  return handleRoom(request, { params, body: advanceSchema, bucket: "advance", limit: 15 }, async ({ code, body }) => ({
    state: await advanceRoom(supabaseAdmin(), code, body.token, body.action),
  }));
}
