import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { currentUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk · Serasa" };
export const dynamic = "force-dynamic";

export default async function Masuk({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const { next, error } = await searchParams;
  const target = safeNext(Array.isArray(next) ? next[0] : next);
  if (await currentUser()) redirect(target);

  return (
    <main className="min-h-dvh bg-navy px-5 pb-16 pt-8 text-cream">
      <div className="mx-auto max-w-md">
        <Link href="/" className="font-serif text-2xl italic text-cream">
          Serasa
        </Link>
        <h1 className="mt-14 font-serif text-5xl italic text-lavender">Masuk.</h1>
        <p className="mt-4 text-lavender/90">
          Simpan favorit dan riwayat pertanyaan supaya ada di semua perangkat. Nggak perlu password.
        </p>
        <LoginForm next={target} failed={error === "1"} />
      </div>
    </main>
  );
}
