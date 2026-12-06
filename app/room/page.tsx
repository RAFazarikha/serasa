import type { Metadata } from "next";
import Link from "next/link";
import { RoomLobby } from "@/components/RoomLobby";

export const metadata: Metadata = { title: "Room — Serasa" };

export default function RoomPage() {
  return (
    <main className="min-h-dvh bg-navy px-5 pb-16 pt-8 text-cream">
      <div className="mx-auto max-w-md">
        <Link href="/" className="font-serif text-2xl italic text-cream">
          Serasa
        </Link>
        <h1 className="mt-10 font-serif text-5xl italic leading-[1.05] text-lavender">Ngobrol bareng, gantian.</h1>
        <p className="mt-4 text-base leading-relaxed text-lavender/90">
          Bikin room, bagikan kode 4 huruf, lalu gantian dapat pertanyaan yang sama di layar masing-masing.
        </p>
        <RoomLobby />
      </div>
    </main>
  );
}
