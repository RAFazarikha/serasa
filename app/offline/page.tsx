import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline · Serasa", robots: { index: false } };

export default function Offline() {
  return (
    <main className="page-y grid min-h-dvh place-items-center bg-navy px-5 text-center text-cream">
      <div className="page-wrap-narrow">
        <p className="font-serif text-2xl italic">Serasa</p>
        <h1 className="mt-10 font-serif text-5xl italic text-lavender sm:text-6xl">Lagi offline.</h1>
        <p className="mx-auto mt-4 max-w-sm text-lavender/90 sm:text-lg">
          Pertanyaan baru butuh internet. Sambungkan lagi, lalu muat ulang halaman ini.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-12 items-center rounded-full bg-cream px-6 text-sm font-bold text-navy-700 transition hover:bg-cream-200"
        >
          Coba lagi
        </Link>
      </div>
    </main>
  );
}
