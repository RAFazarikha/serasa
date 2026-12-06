import { NextResponse } from "next/server";
import { originOf, safeNext } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Tujuan redirect magic link dan OAuth Google (PKCE): tukar `code` jadi sesi. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));

  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, originOf(request)));
  }
  return NextResponse.redirect(new URL("/masuk?error=1", originOf(request)));
}
