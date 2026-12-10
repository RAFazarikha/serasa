"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFavorites } from "@/lib/favorites";
import { randomTwist, TWIST_EVERY, type Twist } from "@/lib/twists";
import { useUser } from "@/lib/use-user";
import type { Category, GenerateResponse, Question, Relationship } from "@/lib/schema";
import { ChipGroup } from "./ChipGroup";
import { QuestionCard } from "./QuestionCard";
import { TwistCard } from "./TwistCard";

const RELATIONSHIP_OPTIONS = [
  { value: "pasangan", label: "Pasangan" },
  { value: "gebetan", label: "Gebetan" },
  { value: "teman", label: "Teman" },
  { value: "keluarga", label: "Keluarga" },
] as const satisfies readonly { value: Relationship; label: string }[];

const CATEGORY_OPTIONS = [
  { value: "acak", label: "Acak" },
  { value: "receh", label: "Receh" },
  { value: "deep", label: "Deep" },
  { value: "nostalgia", label: "Nostalgia" },
  { value: "masa_depan", label: "Masa depan" },
  { value: "dilema", label: "Dilema" },
  { value: "seru", label: "Seru" },
] as const satisfies readonly { value: Category | "acak"; label: string }[];

const INTENSITY_OPTIONS = [
  { value: "1", label: "1 · Ringan" },
  { value: "2", label: "2 · Santai" },
  { value: "3", label: "3 · Lumayan" },
  { value: "4", label: "4 · Dalam" },
  { value: "5", label: "5 · Banget" },
] as const;

const SEEN_LIMIT = 30;

/** Props = pilihan awal, dipakai halaman topik. */
export function Generator(preset: { relationship?: Relationship; category?: Category; intensity?: number }) {
  const [relationship, setRelationship] = useState<Relationship>(preset.relationship ?? "pasangan");
  const [category, setCategory] = useState<Category | "acak">(preset.category ?? "acak");
  const [intensity, setIntensity] = useState<string>(String(preset.intensity ?? 2));
  const [context, setContext] = useState("");

  const [started, setStarted] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [origin, setOrigin] = useState<GenerateResponse["origin"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardKey, setCardKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [twist, setTwist] = useState<Twist | null>(null);

  const seen = useRef<string[]>([]);
  const shown = useRef(0);
  const busy = useRef(false);
  const { favorites, toggle } = useFavorites();
  const userId = useUser()?.id;

  const next = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          relationship,
          category: category === "acak" ? undefined : category,
          intensity: Number(intensity),
          context: context.trim() || undefined,
          exclude: seen.current,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as GenerateResponse | { error?: string };
      if (!res.ok || !("question" in data)) {
        throw new Error(("error" in data && data.error) || "Gagal ambil pertanyaan.");
      }
      seen.current = [...seen.current, data.question.id].slice(-SEEN_LIMIT);
      if (userId) {
        // riwayat akun: tidak perlu ditunggu, gagal pun tidak mengganggu
        void fetch("/api/history", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            text: data.question.text,
            relationship: data.question.relationship,
            category: data.question.category,
            questionId: data.question.id,
          }),
        }).catch(() => {});
      }
      setQuestion(data.question);
      setOrigin(data.origin);
      shown.current += 1;
      // otomatis tiap pertanyaan ke-N; selain itu kartu hilang saat pertanyaan baru
      setTwist(shown.current % TWIST_EVERY === 0 ? randomTwist() : null);
      setCardKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal ambil pertanyaan.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [relationship, category, intensity, context, userId]);

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && !(e.target instanceof HTMLInputElement)) void next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, next]);

  async function copy() {
    if (!question) return;
    try {
      await navigator.clipboard.writeText(question.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Browser nggak ngizinin salin otomatis.");
    }
  }

  function start() {
    setStarted(true);
    void next();
  }

  const isFav = !!question && favorites.some((f) => f.text === question.text);

  return (
    <section id="mulai" aria-labelledby="mulai-title" className="scroll-mt-4 pb-16 pt-4 sm:pb-20 lg:pb-24">
      <div className="page-wrap">
        <h2 id="mulai-title" className="font-serif text-4xl italic text-lavender sm:text-5xl">
          {started ? "Yuk, ngobrol." : "Mau ngobrol sama siapa?"}
        </h2>

        {!started ? (
          <form
            className="mt-6 grid animate-rise gap-6 sm:mt-8 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-8 lg:max-w-4xl"
            onSubmit={(e) => {
              e.preventDefault();
              start();
            }}
          >
            <ChipGroup legend="Sama siapa" name="relationship" options={RELATIONSHIP_OPTIONS} value={relationship} onChange={setRelationship} />
            <ChipGroup legend="Topiknya" name="category" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
            <div className="sm:col-span-2">
              <ChipGroup legend="Seberapa dalam" name="intensity" options={INTENSITY_OPTIONS} value={intensity} onChange={setIntensity} />
            </div>

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-semibold text-lavender">
                Lagi mood apa? <span className="font-normal text-lavender/80">(opsional)</span>
              </span>
              <input
                value={context}
                onChange={(e) => setContext(e.target.value)}
                maxLength={140}
                placeholder="mis. lagi road trip, habis hujan-hujanan"
                className="w-full min-h-12 rounded-2xl border border-cream/30 bg-navy-600 px-4 py-3 text-base text-cream placeholder:text-lavender/60 focus:border-cream"
              />
            </label>

            <button
              type="submit"
              className="min-h-12 sm:col-span-2 lg:justify-self-start lg:px-14 rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 active:scale-[0.98]"
            >
              Mulai ngobrol
            </button>
          </form>
        ) : (
          <div className="mt-6 grid gap-8 sm:mt-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-12">
            <QuestionCard question={question} loading={loading} animationKey={cardKey} onNext={() => void next()} />

            <div className="flex flex-col gap-6 mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none">
              {twist && <TwistCard twist={twist} />}

              <div className="mx-auto flex w-full max-w-md flex-col gap-3 sm:max-w-xl lg:mx-0 lg:max-w-none">
                <button
                  type="button"
                  onClick={() => void next()}
                  disabled={loading}
                  className="min-h-12 rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 active:scale-[0.98] disabled:bg-cream-100/60 disabled:text-navy-400"
                >
                  {loading ? "Sebentar…" : "Acak lagi"}
                </button>
                <SecondaryButton onClick={() => setTwist((t) => randomTwist(t?.text))}>🎴 Kartu twist</SecondaryButton>
                <div className="grid grid-cols-3 gap-3">
                  <SecondaryButton onClick={() => void copy()} disabled={!question}>
                    {copied ? "Tersalin ✓" : "Salin"}
                  </SecondaryButton>
                  <SecondaryButton onClick={() => question && toggle(question)} disabled={!question} pressed={isFav}>
                    {isFav ? "♥ Favorit" : "♡ Favorit"}
                  </SecondaryButton>
                  <SecondaryButton onClick={() => setStarted(false)}>Ubah</SecondaryButton>
                </div>
              </div>

              <div aria-live="polite" className="min-h-5 text-center text-sm text-lavender lg:text-left">
                {error ? (
                  <span role="alert" className="text-cream">
                    {error}
                  </span>
                ) : origin === "bank" && !loading ? (
                  "Diambil dari bank pertanyaan."
                ) : null}
              </div>
            </div>
          </div>
        )}

        {favorites.length > 0 && (
          <details className="mt-10 rounded-2xl border border-cream/20 p-4 text-lavender sm:p-5">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Favorit kamu ({favorites.length})</summary>
            <ul className="mt-3 grid gap-3 lg:grid-cols-2 lg:gap-x-10">
              {favorites.map((f) => (
                <li key={f.id} className="flex items-start justify-between gap-3 text-sm text-cream">
                  <span>{f.text}</span>
                  <button
                    type="button"
                    onClick={() => toggle(f)}
                    aria-label="Hapus dari favorit"
                    className="grid size-11 shrink-0 place-items-center rounded-full text-lavender hover:text-cream"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}

function SecondaryButton({
  children,
  pressed,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      {...props}
      className="min-h-12 rounded-full border border-lavender/40 px-3 py-3 text-sm font-semibold text-lavender transition hover:border-cream hover:text-cream active:scale-[0.97] disabled:opacity-40 aria-pressed:border-cream aria-pressed:bg-cream/15 aria-pressed:text-cream"
    >
      {children}
    </button>
  );
}
