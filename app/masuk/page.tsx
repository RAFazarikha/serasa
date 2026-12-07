import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { currentUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Masuk({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const { next, error } = await searchParams;
  const target = safeNext(Array.isArray(next) ? next[0] : next);
  if (await currentUser()) redirect(target);

  return (
    <main className="page-y min-h-dvh bg-navy text-cream">
      <div className="page-wrap">
        <Link href="/" className="font-serif text-2xl italic text-cream">
          Serasa
        </Link>
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-20 lg:pt-16">
          <div>
            <h1 className="mt-14 font-serif text-5xl italic text-lavender sm:text-6xl lg:mt-0 lg:text-7xl">Masuk.</h1>
            <p className="mt-4 max-w-lg text-lavender/90 sm:text-lg">
              Simpan favorit dan riwayat pertanyaan supaya ada di semua perangkat. Nggak perlu password.
            </p>
          </div>
          <div className="lg:max-w-md lg:[&>*]:mt-0">
            <LoginForm next={target} failed={error === "1"} />
          </div>
        </div>
      </div>
    </main>
  );
}
