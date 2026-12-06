import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Client ber-sesi user untuk Server Component / route handler (dipakai mulai Fase 3). */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (items) => {
          try {
            items.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // dipanggil dari Server Component: abaikan, sesi di-refresh di tempat lain
          }
        },
      },
    },
  );
}
