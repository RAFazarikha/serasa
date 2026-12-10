import type { Metadata } from "next";
import Link from "next/link";
import { RoomLobby } from "@/components/RoomLobby";
import { site } from "@/lib/site";

const title = "Main Bareng: Kartu Pertanyaan Online";
const description = "Bikin room, bagikan kodenya, lalu jawab kartu pertanyaan bareng dari HP masing-masing. Gratis, tanpa daftar.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", siteName: site.name, locale: site.locale, url: "./", title, description, images: "/opengraph-image" },
  twitter: { card: "summary_large_image", title, description, images: "/opengraph-image" },
};

export default function RoomPage() {
  return (
    <main className="page-y min-h-dvh bg-navy text-cream">
      <div className="page-wrap">
        <Link href="/" className="font-serif text-2xl italic text-cream">
          Serasa
        </Link>
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-20 lg:pt-10">
          <div className="lg:sticky lg:top-12">
            <h1 className="mt-10 font-serif text-5xl italic leading-[1.05] text-lavender sm:text-6xl lg:mt-0 lg:text-7xl">
              Ngobrol bareng, gantian.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-lavender/90 sm:text-lg">
              Bikin room, bagikan kode 6 huruf, lalu gantian dapat pertanyaan yang sama di layar masing-masing.
            </p>
          </div>
          <RoomLobby />
        </div>
      </div>
    </main>
  );
}
