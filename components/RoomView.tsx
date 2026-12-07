"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveRoomSession, useRoomSession } from "@/lib/room-session";
import {
  REACTION_EMOJIS,
  type ReactionEmoji,
  type ReactionEvent,
  type RoomSession,
  type RoomState,
} from "@/lib/schema";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { roomTwist } from "@/lib/twists";
import { QuestionCard } from "./QuestionCard";
import { TwistCard } from "./TwistCard";

type Floating = ReactionEvent & { left: number };

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || "Terjadi gangguan.");
  return data;
}

export function RoomView({ code }: { code: string }) {
  const session = useRoomSession(code);
  const [state, setState] = useState<RoomState | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cardKey, setCardKey] = useState(0);
  const [floating, setFloating] = useState<Floating[]>([]);
  const [copied, setCopied] = useState(false);
  const version = useRef(-1);
  const questionId = useRef<string | null>(null);

  const apply = useCallback((next: RoomState) => {
    if (next.version < version.current) return; // broadcast basi
    if ((next.question?.id ?? null) !== questionId.current) setCardKey((k) => k + 1);
    questionId.current = next.question?.id ?? null;
    version.current = next.version;
    // siaran publik (tanpa jawaban) bisa tiba setelah respons yang sudah memuat jawaban pada versi yang sama
    setState((prev) => (prev && prev.version === next.version && !next.answers && prev.answers ? { ...next, answers: prev.answers } : next));
  }, []);

  const token = session?.token;
  const refetch = useCallback(async () => {
    try {
      const { state: s, me } = await api<{ state: RoomState; me: string | null }>(`/api/rooms/${code}`, {
        headers: token ? { "x-member-token": token } : {},
      });
      if (token && !me) saveRoomSession(code, null); // token tidak dikenal lagi
      apply(s);
    } catch (err) {
      if (version.current >= 0) return; // sudah punya state: kegagalan sesaat (mis. 429) tidak fatal
      setFatal(err instanceof Error ? err.message : "Room nggak bisa dibuka.");
    }
  }, [code, token, apply]);

  useEffect(() => {
    const sb = supabaseBrowser();
    const channel = sb
      .channel(`room:${code}`, { config: { private: true } })
      .on("broadcast", { event: "state" }, ({ payload }) => {
        const s = payload as RoomState;
        apply(s);
        // siaran publik tidak memuat jawaban; anggota mengambilnya lewat GET ber-token
        if (s.revealed && !s.answers) void refetch();
      })
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        const r = payload as ReactionEvent;
        const item: Floating = { ...r, left: 10 + Math.random() * 80 };
        setFloating((f) => [...f.slice(-14), item]);
        setTimeout(() => setFloating((f) => f.filter((x) => x.id !== r.id)), 2300);
      })
      .subscribe((status) => {
        // setiap (re)connect: ambil state terbaru supaya tidak ketinggalan
        if (status === "SUBSCRIBED") void refetch();
      });
    return () => {
      void sb.removeChannel(channel);
    };
  }, [code, apply, refetch]);

  const me = useMemo(() => state?.members.find((m) => m.id === session?.memberId) ?? null, [state, session]);
  const isHost = !!me && state?.hostId === me.id;
  const myTurn = !!me && state?.turnMemberId === me.id;
  const turnName = state?.members.find((m) => m.id === state.turnMemberId)?.name;
  const canAct = !!state && !!me && (state.question ? isHost || myTurn : isHost);

  const jodoh = state?.mode === "jodoh";

  async function answer(text: string) {
    if (!session || busy || !state?.question) return;
    setBusy(true);
    setError(null);
    try {
      const s = await api<RoomState>(`/api/rooms/${code}/answer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: session.token, text, questionId: state.question.id }),
      });
      apply(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal kirim jawaban.");
    } finally {
      setBusy(false);
    }
  }

  async function advance(action: "next" | "skip" | "reveal") {
    if (!session || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { state: s } = await api<{ state: RoomState }>(`/api/rooms/${code}/advance`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: session.token, action }),
      });
      apply(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal lanjut.");
    } finally {
      setBusy(false);
    }
  }

  async function react(emoji: ReactionEmoji) {
    if (!session) return;
    await api(`/api/rooms/${code}/react`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: session.token, emoji }),
    }).catch(() => {});
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/room/${code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Browser nggak ngizinin salin otomatis.");
    }
  }

  const shell = (children: React.ReactNode) => (
    <main className="page-y min-h-dvh overflow-hidden bg-navy text-cream">
      <div className="page-wrap">
        <Link href="/room" className="font-serif text-2xl italic text-cream">
          Serasa
        </Link>
        {children}
      </div>
    </main>
  );

  if (fatal) {
    return shell(
      <div className="mt-16">
        <h1 className="font-serif text-4xl italic text-lavender">Yah, {fatal.toLowerCase()}</h1>
        <Link href="/room" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-cream px-6 text-sm font-bold text-navy-700">
          Balik ke lobi
        </Link>
      </div>,
    );
  }
  if (!state) return shell(<p className="mt-16 text-lavender">Lagi masuk room…</p>);
  if (!session || !me) return shell(<JoinHere code={code} />);

  return shell(
    <div className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none lg:col-start-2 lg:row-start-1">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div>
            <p className="text-sm font-semibold text-lavender">Kode room</p>
            <p className="font-serif text-5xl italic leading-none tracking-[0.15em] text-cream sm:text-7xl" aria-label={`Kode ${code.split("").join(" ")}`}>
              {code}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyLink()}
            className="min-h-11 shrink-0 rounded-full border border-lavender/40 px-4 text-sm font-semibold text-lavender transition hover:border-cream hover:text-cream"
          >
            {copied ? "Tersalin ✓" : "Salin link"}
          </button>
        </div>

        <ul aria-label="Anggota room" className="mt-5 flex flex-wrap gap-2">
          {state.members.map((m) => (
            <li
              key={m.id}
              aria-current={!jodoh && m.id === state.turnMemberId ? "true" : undefined}
              className="rounded-full border border-cream/25 px-3 py-1 text-sm text-lavender aria-[current=true]:border-cream aria-[current=true]:bg-cream aria-[current=true]:font-semibold aria-[current=true]:text-navy-700"
            >
              {m.name}
              {m.id === state.hostId && " ★"}
              {m.id === me.id && " (kamu)"}
            </li>
          ))}
        </ul>
      </div>

      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <QuestionCard
          question={state.question}
          loading={busy}
          animationKey={cardKey}
          interactive={!jodoh && canAct && !!state.question}
          onNext={() => void advance("next")}
          hint={
            !state.question
              ? isHost
                ? "Tunggu teman gabung, lalu mulai."
                : "Menunggu host memulai…"
              : jodoh
                ? state.revealed
                  ? "Jawaban terbuka!"
                  : "Jawab diam-diam, dibuka bareng."
                : myTurn
                ? "Giliran kamu menjawab!"
                : `Giliran ${turnName ?? "…"} menjawab`
          }
        />

        {(() => {
          const twist = state.question ? roomTwist(code, state.questionCount) : null;
          return twist ? (
            <div key={state.questionCount} className="mx-auto mt-5 max-w-md sm:max-w-xl lg:max-w-none">
              <TwistCard twist={twist} />
            </div>
          ) : null;
        })()}
      </div>

      <div className="mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none lg:col-start-2 lg:row-start-2">
        <div aria-live="polite" className="min-h-5 text-center text-sm">
          {error && (
            <span role="alert" className="text-cream">
              {error}
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-col gap-3">
          {jodoh && state.question ? (
            <JodohPanel
              key={state.question.id}
              state={state}
              meId={me.id}
              isHost={isHost}
              busy={busy}
              onAnswer={(t) => void answer(t)}
              onReveal={() => void advance("reveal")}
              onNext={() => void advance("next")}
            />
          ) : !state.question ? (
            isHost && (
              <button
                type="button"
                onClick={() => void advance("next")}
                disabled={busy}
                className="min-h-12 rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 active:scale-[0.98] disabled:bg-cream-100/60 disabled:text-navy-400"
              >
                {busy ? "Sebentar…" : "Mulai ngobrol"}
              </button>
            )
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void advance("next")}
                disabled={!canAct || busy}
                className="min-h-12 rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 active:scale-[0.98] disabled:bg-cream-100/40 disabled:text-navy-400"
              >
                Selesai, lanjut
              </button>
              <button
                type="button"
                onClick={() => void advance("skip")}
                disabled={!canAct || busy}
                className="min-h-12 rounded-full border border-lavender/40 px-6 py-4 text-base font-semibold text-lavender transition hover:border-cream hover:text-cream active:scale-[0.98] disabled:opacity-40"
              >
                Skip
              </button>
            </div>
          )}

          <div role="group" aria-label="Reaksi" className="mt-3 flex justify-between gap-2 sm:gap-3">
            {REACTION_EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => void react(e)}
                aria-label={`Kirim reaksi ${e}`}
                className="flex-1 rounded-2xl border border-cream/20 py-3 text-2xl transition hover:border-cream active:scale-90"
              >
                {e}
              </button>
            ))}
          </div>
        </div>

      </div>

      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-24 h-0">
        {floating.map((f) => (
          <span key={f.id} style={{ left: `${f.left}%` }} className="animate-float-up absolute text-4xl">
            {f.emoji}
          </span>
        ))}
      </div>
    </div>,
  );
}

/** Orang yang buka link room tanpa sesi: cukup isi nama. */
function JoinHere({ code }: { code: string }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { session } = await api<{ session: RoomSession }>(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      saveRoomSession(code, session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal gabung.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={join} className="mt-12 flex max-w-md flex-col gap-5">
      <h1 className="font-serif text-4xl italic text-lavender sm:text-5xl">Gabung room {code}</h1>
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-lavender">Nama kamu</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={24}
          autoComplete="nickname"
          className="w-full min-h-12 rounded-2xl border border-cream/30 bg-navy-600 px-4 py-3 text-base text-cream placeholder:text-lavender/60 focus:border-cream"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-cream">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !name.trim()}
        className="min-h-12 rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 disabled:bg-cream-100/60 disabled:text-navy-400"
      >
        {busy ? "Sebentar…" : "Gabung"}
      </button>
    </form>
  );
}

function JodohPanel({
  state,
  meId,
  isHost,
  busy,
  onAnswer,
  onReveal,
  onNext,
}: {
  state: RoomState;
  meId: string;
  isHost: boolean;
  busy: boolean;
  onAnswer: (text: string) => void;
  onReveal: () => void;
  onNext: () => void;
}) {
  const [draft, setDraft] = useState("");
  const answered = state.answeredIds.includes(meId);
  const btn =
    "min-h-12 rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 active:scale-[0.98] disabled:bg-cream-100/40 disabled:text-navy-400";

  if (state.revealed && state.answers) {
    return (
      <div className="flex flex-col gap-4">
        <ul aria-label="Jawaban semua anggota" className="flex flex-col gap-2">
          {state.members.map((m) => (
            <li key={m.id} className="rounded-2xl border border-cream/25 px-4 py-3">
              <span className="block text-xs font-semibold text-lavender">{m.name}</span>
              <span className="text-cream">{state.answers?.[m.id] ?? "— nggak jawab —"}</span>
            </li>
          ))}
        </ul>
        {isHost ? (
          <button type="button" onClick={onNext} disabled={busy} className={btn}>
            Pertanyaan berikutnya
          </button>
        ) : (
          <p className="text-center text-sm text-lavender">Host yang lanjut ke pertanyaan berikutnya.</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {answered ? (
        <p className="rounded-2xl border border-cream/25 px-4 py-3 text-center text-sm text-lavender">
          Jawabanmu terkunci. Nunggu yang lain…
        </p>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) onAnswer(draft);
          }}
        >
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-lavender">Jawabanmu (rahasia dulu)</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={80}
              className="w-full min-h-12 rounded-2xl border border-cream/30 bg-navy-600 px-4 py-3 text-base text-cream placeholder:text-lavender/60 focus:border-cream"
            />
          </label>
          <button type="submit" disabled={busy || !draft.trim()} className={btn}>
            Kunci jawaban
          </button>
        </form>
      )}
      <p className="text-center text-sm text-lavender" aria-live="polite">
        {state.answeredIds.length}/{state.members.length} sudah menjawab
      </p>
      {isHost && (
        <button
          type="button"
          onClick={onReveal}
          disabled={busy || state.answeredIds.length === 0}
          className="min-h-11 rounded-full border border-lavender/40 px-6 py-3 text-sm font-semibold text-lavender transition hover:border-cream hover:text-cream disabled:opacity-40"
        >
          Buka sekarang
        </button>
      )}
    </div>
  );
}
