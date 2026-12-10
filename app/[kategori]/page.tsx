import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthNav } from "@/components/AuthNav";
import { CategoryLinks } from "@/components/CategoryLinks";
import { CopyButton } from "@/components/CopyButton";
import { Generator } from "@/components/Generator";
import { JsonLd } from "@/components/json-ld";
import { Wordmark } from "@/components/wordmark";
import { findCategory, questionGroups, SEO_CATEGORIES } from "@/lib/seo/categories";
import { site } from "@/lib/site";

type Props = { params: Promise<{ kategori: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => SEO_CATEGORIES.map((c) => ({ kategori: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = findCategory((await params).kategori);
  if (!page) return {};
  const { title, description } = page;
  const url = `${site.url}/${page.slug}`;
  const images = `${site.url}/opengraph-image`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: site.name, locale: site.locale, url, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function CategoryPage({ params }: Props) {
  const page = findCategory((await params).kategori);
  if (!page) notFound();

  const url = `${site.url}/${page.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: site.name,
        url,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        inLanguage: "id",
        offers: { "@type": "Offer", price: 0, priceCurrency: "IDR" },
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: site.url },
          { "@type": "ListItem", position: 2, name: page.name, item: url },
        ],
      },
    ],
  };

  return (
    <main>
      <JsonLd data={jsonLd} />
      <noscript>
        <style>{".js-only{display:none}"}</style>
      </noscript>

      <div className="overflow-hidden rounded-b-[2.5rem] bg-navy text-cream">
        <header className="pb-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
          <div className="page-wrap">
            <div className="flex items-center justify-between gap-3">
              <Link href="/" aria-label={`Beranda ${site.name}`}>
                <Wordmark className="text-cream" />
              </Link>
              <AuthNav />
            </div>
            <nav aria-label="Breadcrumb" className="mt-5 text-xs text-lavender">
              <Link href="/" className="underline underline-offset-4">
                Beranda
              </Link>
              {" / "}
              <span aria-current="page">{page.name}</span>
            </nav>
            <h1 className="mt-3 max-w-3xl font-serif text-4xl italic leading-tight text-lavender sm:text-6xl">{page.h1}</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-lavender/90 sm:text-lg">{page.lead}</p>
          </div>
        </header>
        <Generator key={page.slug} {...page.filter} />
      </div>

      <div className="page-wrap py-14 sm:py-20">
        <section aria-labelledby="intro-title" className="max-w-2xl">
          <h2 id="intro-title" className="font-serif text-3xl italic sm:text-4xl">
            {page.introTitle}
          </h2>
          {page.intro.map((p) => (
            <p key={p} className="mt-4 leading-relaxed text-ink-soft">
              {p}
            </p>
          ))}
        </section>

        {questionGroups(page).map((group) => (
          <section key={group.title} className="mt-12">
            <h2 className="font-serif text-3xl italic sm:text-4xl">{group.title}</h2>
            <ol className="mt-5 grid gap-3 lg:grid-cols-2">
              {group.questions.map((q) => (
                <li key={q} className="flex items-center justify-between gap-3 rounded-3xl border border-line bg-lavender/40 py-3 pl-5 pr-3 dark:bg-navy-700">
                  <span className="text-sm leading-relaxed sm:text-base">{q}</span>
                  <CopyButton text={q} />
                </li>
              ))}
            </ol>
          </section>
        ))}

        <section aria-labelledby="faq-title" className="mt-14 max-w-2xl">
          <h2 id="faq-title" className="font-serif text-3xl italic sm:text-4xl">
            Yang sering ditanyain
          </h2>
          {page.faq.map((f) => (
            <details key={f.q} className="mt-3 rounded-3xl border border-line px-5">
              <summary className="cursor-pointer py-4 font-bold">{f.q}</summary>
              <p className="pb-4 text-sm leading-relaxed text-ink-soft sm:text-base">{f.a}</p>
            </details>
          ))}
        </section>

        <div className="mt-14">
          <CategoryLinks title="Suasana obrolan lainnya" slugs={page.related} />
          <p className="mt-6 flex flex-wrap gap-x-5 gap-y-2 pb-[env(safe-area-inset-bottom)] text-sm">
            <Link href="/" className="underline underline-offset-4">
              Generator pertanyaan random di beranda
            </Link>
            <Link href="/room" className="underline underline-offset-4">
              Main bareng di room
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
