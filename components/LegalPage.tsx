import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/lib/site";

export const LEGAL_UPDATED = "7 Desember 2026";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="page-y min-h-dvh bg-navy text-cream">
      <div className="page-wrap-narrow">
        <Link href="/" className="font-serif text-2xl italic text-cream">
          Serasa
        </Link>
        <h1 className="mt-12 font-serif text-5xl italic text-lavender sm:text-6xl">{title}</h1>
        <p className="mt-3 text-sm text-lavender/80">Terakhir diperbarui: {LEGAL_UPDATED}</p>
        <div className="mt-10 space-y-8 leading-relaxed text-lavender/90 sm:text-lg">{children}</div>
        <p className="mt-14 text-sm text-lavender/80">
          <Link href="/privasi" className="underline underline-offset-4 hover:text-cream">
            Kebijakan Privasi
          </Link>
          {" · "}
          <Link href="/syarat" className="underline underline-offset-4 hover:text-cream">
            Syarat Layanan
          </Link>
          {" · "}
          {site.displayHost}
        </p>
      </div>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-serif text-2xl italic text-cream sm:text-3xl">{title}</h2>
      <div className="mt-3 space-y-3 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-cream">{children}</div>
    </section>
  );
}

export function Contact() {
  if (!site.contactEmail) return null;
  return (
    <LegalSection title="Kontak">
      <p>
        Pertanyaan atau permintaan terkait halaman ini:{" "}
        <a href={`mailto:${site.contactEmail}`} className="underline underline-offset-4 hover:text-cream">
          {site.contactEmail}
        </a>
        .
      </p>
    </LegalSection>
  );
}
