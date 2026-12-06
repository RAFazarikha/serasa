"use client";

import { useRef, useState } from "react";
import type { Question } from "@/lib/schema";
import { Globe } from "./Globe";

const LABEL: Record<string, string> = {
  pasangan: "Pasangan",
  gebetan: "Gebetan",
  teman: "Teman",
  keluarga: "Keluarga",
  umum: "Umum",
  receh: "Receh",
  deep: "Deep",
  nostalgia: "Nostalgia",
  masa_depan: "Masa depan",
  dilema: "Dilema",
  seru: "Seru",
};

const SWIPE_THRESHOLD = 90;

type Props = {
  question: Question | null;
  loading: boolean;
  animationKey: number;
  onNext: () => void;
  /** false = kartu hanya tampilan (mis. bukan giliranmu di room). */
  interactive?: boolean;
  /** Teks kecil di bawah kartu; default mengikuti mode interaktif. */
  hint?: string;
};

export function QuestionCard({ question, loading, animationKey, onNext, interactive = true, hint }: Props) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; moved: boolean } | null>(null);

  function onPointerDown(e: React.PointerEvent) {
    if (!interactive || e.button !== 0) return;
    start.current = { x: e.clientX, moved: false };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!start.current) return;
    const delta = e.clientX - start.current.x;
    if (Math.abs(delta) > 6) start.current.moved = true;
    setDx(delta);
  }
  function onPointerUp() {
    const s = start.current;
    start.current = null;
    setDragging(false);
    if (s && (Math.abs(dx) > SWIPE_THRESHOLD || !s.moved) && !loading) onNext();
    setDx(0);
  }

  return (
    <div
      className="relative mx-auto w-full max-w-md select-none sm:max-w-xl lg:max-w-none touch-pan-y"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        start.current = null;
        setDragging(false);
        setDx(0);
      }}
    >
      {/* kartu tumpukan di belakang */}
      <div aria-hidden className="absolute inset-x-5 -bottom-3 h-full rounded-card bg-lavender-300/70" />
      <div aria-hidden className="absolute inset-x-2.5 -bottom-1.5 h-full rounded-card bg-lavender-300" />

      <div
        className={`relative flex min-h-[26rem] flex-col overflow-hidden rounded-card bg-lavender p-7 sm:min-h-[30rem] sm:p-10 lg:min-h-[34rem] lg:p-12 text-navy-700 shadow-xl shadow-navy-900/30 ${interactive ? "cursor-grab active:cursor-grabbing" : ""} ${
          dragging ? "" : "transition-transform duration-300"
        }`}
        style={{ transform: `translateX(${dx}px) rotate(${dx / 25}deg)` }}
      >
        <Globe className="pointer-events-none absolute -right-24 -top-24 size-72 text-cream-500/40" />

        <div key={animationKey} className="relative flex flex-1 flex-col animate-flip-in">
          {question ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold">
                  {LABEL[question.category]}
                </span>
                <span className="rounded-full border border-navy-500/30 px-3 py-1 text-xs font-medium">
                  {LABEL[question.relationship]}
                </span>
                <span
                  className="ml-auto flex gap-1"
                  role="img"
                  aria-label={`Intensitas ${question.intensity} dari 5`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`size-2 rounded-full ${n <= question.intensity ? "bg-navy-500" : "bg-navy-500/20"}`}
                    />
                  ))}
                </span>
              </div>

              <p className="flex flex-1 items-center py-8 font-serif text-[2rem] italic leading-[1.15] sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                {question.text}
              </p>
            </>
          ) : (
            <p className="flex flex-1 items-center font-serif text-3xl italic">Siap ngobrol?</p>
          )}
        </div>

        <p className="relative text-center text-xs font-medium text-navy-600 sm:text-sm">
          {loading ? "Lagi mikirin pertanyaan…" : (hint ?? "Geser atau ketuk kartu buat lanjut")}
        </p>
      </div>
    </div>
  );
}
