import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClearHistory } from "@/components/ClearHistory";
import { currentUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Riwayat", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Riwayat() {
  const user = await currentUser();
  if (!user) redirect("/masuk?next=/riwayat");

  const db = await supabaseServer();
  const [favs, hist] = await Promise.all([
    db.from("favorites").select("id, text, category").order("created_at", { ascending: false }).limit(200),
    db.from("history").select("id, text, category, shown_at").order("shown_at", { ascending: false }).limit(100),
  ]);

  return (
    <main className="page-y min-h-dvh bg-navy text-cream">
      <div className="page-wrap">
        <Link href="/" className="font-serif text-2xl italic text-cream">
          Serasa
        </Link>
        <h1 className="mt-12 font-serif text-5xl italic text-lavender sm:text-6xl">Riwayat.</h1>
        <p className="mt-2 text-sm text-lavender/90">{user.email}</p>

        <section aria-labelledby="fav-title" className="mt-10">
          <h2 id="fav-title" className="font-serif text-3xl italic">
            Favorit ({favs.data?.length ?? 0})
          </h2>
          <List rows={favs.data ?? []} empty="Belum ada favorit. Tekan ♡ di pertanyaan yang kamu suka." />
        </section>

        <section aria-labelledby="hist-title" className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="hist-title" className="font-serif text-3xl italic">
              Pernah muncul
            </h2>
            {(hist.data?.length ?? 0) > 0 && <ClearHistory />}
          </div>
          <List rows={hist.data ?? []} empty="Belum ada riwayat." />
        </section>
      </div>
    </main>
  );
}

function List({ rows, empty }: { rows: { id: string | number; text: string; category: string }[]; empty: string }) {
  if (rows.length === 0) return <p className="mt-4 text-sm text-lavender">{empty}</p>;
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((r) => (
        <li key={r.id} className="min-w-0 break-words rounded-2xl border border-cream/20 px-4 py-3 sm:px-5 sm:py-4">
          <span className="block text-xs font-semibold uppercase tracking-wide text-lavender">{r.category.replace("_", " ")}</span>
          <span className="text-cream">{r.text}</span>
        </li>
      ))}
    </ul>
  );
}
