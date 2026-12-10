import Link from "next/link";
import { SEO_CATEGORIES } from "@/lib/seo/categories";

export function CategoryLinks({ title, slugs }: { title: string; slugs?: string[] }) {
  const items = slugs ? SEO_CATEGORIES.filter((c) => slugs.includes(c.slug)) : SEO_CATEGORIES;
  return (
    <nav aria-labelledby="suasana-title">
      <h2 id="suasana-title" className="font-serif text-3xl italic sm:text-4xl">
        {title}
      </h2>
      <ul className="mt-5 flex flex-wrap gap-3">
        {items.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/${c.slug}`}
              className="inline-flex min-h-12 items-center rounded-full border border-line px-5 text-sm font-semibold transition hover:bg-lavender/40 dark:hover:bg-navy-700"
            >
              {c.anchor}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
