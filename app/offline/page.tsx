import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline · Serasa", robots: { index: false } };

export default function Offline() {
  return (
    <main className="grid min-h-dvh place-items-center bg-navy px-5 text-center text-cream">
      <div className="max-w-sm">
        <p className="font-serif text-2xl italic">Serasa</p>
        <h1 className="mt-10 font-serif text-5xl italic text-lavender">Lagi offline.</h1>
        <p className="mt-4 text-lavender/90">
          Pertanyaan baru butuh internet. Sambungkan lagi, lalu muat ulang halaman ini.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-full bg-cream px-6 py-3 text-sm font-bold text-navy-700 transition hover:bg-cream-200"
        >
          Coba lagi
        </Link>
      </div>
    </main>
  );
}
