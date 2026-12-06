import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { Generator } from "@/components/Generator";
import { Globe } from "@/components/Globe";
import { InstallPrompt } from "@/components/InstallPrompt";

const STEPS = [
  { n: "01", title: "Pilih suasananya", body: "Sama siapa, topiknya apa, seberapa dalam. Kamu yang atur." },
  { n: "02", title: "AI bikin pertanyaan", body: "Ditulis baru tiap kali, terinspirasi bank pertanyaan pilihan, bukan copy-paste." },
  { n: "03", title: "Geser, jawab, ketawa", body: "Nggak cocok? Geser aja. Suka? Simpan ke favorit." },
];

export default function Home() {
  return (
    <main>
      <div className="overflow-hidden rounded-b-[2.5rem] bg-navy text-cream">
        <header className="relative px-5 pb-12 pt-8">
          <Globe className="pointer-events-none absolute -right-28 -top-16 size-[26rem] text-cream/30" />
          <div className="relative mx-auto max-w-md">
            <div className="flex items-center justify-between gap-3">
              <p className="font-serif text-2xl italic text-cream">Serasa</p>
              <AuthNav />
            </div>
            <h1 className="mt-14 font-serif text-[2.75rem] italic leading-[1.05] text-lavender sm:text-6xl">
              Obrolan yang bikin makin dekat.
            </h1>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-lavender/90">
              Pertanyaan random buat pasangan, gebetan, teman, dan keluarga. Dibuat AI, ditulis kayak orang beneran.
            </p>
            <a
              href="#mulai"
              className="mt-8 inline-block rounded-full bg-cream px-6 py-3 text-sm font-bold text-navy-700 transition hover:bg-cream-200 active:scale-[0.98]"
            >
              Mulai ngobrol ↓
            </a>
            <Link
              href="/room"
              className="ml-3 mt-8 inline-block rounded-full border border-cream/50 px-6 py-3 text-sm font-semibold text-cream transition hover:border-cream active:scale-[0.98]"
            >
              Main bareng
            </Link>
          </div>
        </header>

        <Generator />
      </div>

      <section aria-labelledby="cara-title" className="px-5 py-16">
        <div className="mx-auto max-w-md">
          <h2 id="cara-title" className="font-serif text-4xl italic">
            Cara kerjanya
          </h2>
          <ol className="mt-8 flex flex-col gap-4">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-3xl border border-line bg-lavender/40 p-6 dark:bg-navy-700">
                <span className="font-serif text-2xl italic text-lavender-600 dark:text-cream">{s.n}</span>
                <h3 className="mt-1 font-bold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.body}</p>
              </li>
            ))}
          </ol>
          <InstallPrompt />
          <p className="mt-12 text-center text-xs text-ink-soft">Serasa · bikin obrolan serasa lebih hangat</p>
        </div>
      </section>
    </main>
  );
}
