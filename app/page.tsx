import type { Metadata } from "next";
import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { Generator } from "@/components/Generator";
import { CategoryLinks } from "@/components/CategoryLinks";
import { Globe } from "@/components/Globe";
import { InstallPrompt } from "@/components/InstallPrompt";
import { JsonLd } from "@/components/json-ld";
import { Wordmark } from "@/components/wordmark";
import { SEO_CATEGORIES } from "@/lib/seo/categories";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Generator Pertanyaan Random & Deep Talk | ${site.name}` },
};

// Nama situs yang ditampilkan Google di hasil pencarian.
const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: site.url,
  inLanguage: "id",
  description: site.description,
};

const STEPS = [
  { n: "01", title: "Pilih suasananya", body: "Sama siapa, topiknya apa, seberapa dalam. Kamu yang atur." },
  { n: "02", title: "AI bikin pertanyaan", body: "Ditulis baru tiap kali, terinspirasi bank pertanyaan pilihan, bukan copy-paste." },
  { n: "03", title: "Geser, jawab, ketawa", body: "Nggak cocok? Geser aja. Suka? Simpan ke favorit." },
];

export default function Home() {
  return (
    <main>
      <JsonLd data={WEBSITE_LD} />
      <div className="overflow-hidden rounded-b-[2.5rem] bg-navy text-cream">
        <header className="relative pb-12 pt-[max(2rem,env(safe-area-inset-top))] sm:pb-16 lg:pb-20">
          <Globe className="pointer-events-none absolute -right-28 -top-16 size-[26rem] text-cream/25 sm:-right-80 sm:-top-44 sm:size-[26rem] sm:text-cream/15 lg:hidden" />
          <div className="page-wrap relative">
            <div className="flex items-center justify-between gap-3">
              <Wordmark className="text-cream" />
              <AuthNav />
            </div>
            <div className="lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-12">
              <div>
                <h1 className="mt-14 font-serif text-[2.75rem] italic leading-[1.05] text-lavender sm:text-6xl lg:mt-16 lg:text-7xl xl:text-8xl">
                  Serasa kita ngobrol.
                </h1>
                <p className="mt-5 max-w-sm text-base leading-relaxed text-lavender/90 sm:max-w-md sm:text-lg lg:max-w-lg lg:text-xl">
                  {site.tagline}. Pertanyaan random dan deep talk buat pasangan, gebetan, teman, dan keluarga, dibuat AI dan ditulis kayak orang beneran.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a
                    href="#mulai"
                    className="inline-flex min-h-12 items-center rounded-full bg-cream px-6 text-sm font-bold text-navy-700 transition hover:bg-cream-200 active:scale-[0.98]"
                  >
                    Mulai ngobrol ↓
                  </a>
                  <Link
                    href="/room"
                    className="inline-flex min-h-12 items-center rounded-full border border-cream/50 px-6 text-sm font-semibold text-cream transition hover:border-cream active:scale-[0.98]"
                  >
                    Main bareng
                  </Link>
                </div>
              </div>
              <Globe className="pointer-events-none mx-auto hidden aspect-square w-full max-w-md text-cream/40 lg:block" />
            </div>
          </div>
        </header>

        <Generator />
      </div>

      <section aria-labelledby="cara-title" className="py-16 sm:py-20 lg:py-24">
        <div className="page-wrap">
          <h2 id="cara-title" className="font-serif text-4xl italic sm:text-5xl">
            Cara kerjanya
          </h2>
          <ol className="mt-8 grid gap-4 sm:gap-5 lg:grid-cols-3 lg:mt-12 lg:gap-6">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-3xl border border-line bg-lavender/40 p-6 sm:p-7 lg:p-8 dark:bg-navy-700">
                <span className="font-serif text-2xl italic text-lavender-600 dark:text-cream">{s.n}</span>
                <h3 className="mt-1 font-bold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft sm:text-base">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14">
            <CategoryLinks title="Pilih suasana obrolan" />
          </div>
          <InstallPrompt />
          <footer className="mt-12 flex flex-col items-center gap-1 pb-[env(safe-area-inset-bottom)] text-xs text-ink-soft">
            <Wordmark size="text-xl" className="text-navy dark:text-cream" />
            <nav aria-label="Halaman suasana obrolan" className="flex flex-wrap justify-center gap-x-4 gap-y-1">
              {SEO_CATEGORIES.map((c) => (
                <Link key={c.slug} href={`/${c.slug}`} className="underline underline-offset-4">
                  {c.name}
                </Link>
              ))}
            </nav>
            <p>
              <Link href="/privasi" className="underline underline-offset-4">
                Privasi
              </Link>
              {" · "}
              <Link href="/syarat" className="underline underline-offset-4">
                Syarat
              </Link>
            </p>
            <p>
              {site.displayHost} · © {new Date().getFullYear()}
            </p>
          </footer>
        </div>
      </section>
    </main>
  );
}
