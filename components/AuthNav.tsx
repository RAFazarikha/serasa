"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearLocalFavorites } from "@/lib/favorites";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useUser } from "@/lib/use-user";

/** Tautan kecil di header: Masuk, atau Riwayat + Keluar. */
export function AuthNav() {
  const user = useUser();
  const router = useRouter();
  const cls = "inline-flex min-h-11 items-center rounded-full border border-cream/40 px-4 text-sm font-semibold text-cream transition hover:border-cream";

  if (user === undefined) return <span className="h-11" aria-hidden />;
  if (!user) {
    return (
      <Link href="/masuk" className={cls}>
        Masuk
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Link href="/riwayat" className={cls}>
        Riwayat
      </Link>
      <button
        type="button"
        className={cls}
        onClick={async () => {
          await supabaseBrowser().auth.signOut();
          clearLocalFavorites();
          router.refresh();
        }}
      >
        Keluar
      </button>
    </div>
  );
}
