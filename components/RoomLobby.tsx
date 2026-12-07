"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveRoomSession } from "@/lib/room-session";
import type { Category, Relationship, RoomMode, RoomSession, RoomState } from "@/lib/schema";
import { ChipGroup } from "./ChipGroup";

const MODES = [
  { value: "ngobrol", label: "Ngobrol gantian" },
  { value: "jodoh", label: "Jodoh (jawab rahasia)" },
] as const satisfies readonly { value: RoomMode; label: string }[];

const RELATIONSHIPS = [
  { value: "pasangan", label: "Pasangan" },
  { value: "gebetan", label: "Gebetan" },
  { value: "teman", label: "Teman" },
  { value: "keluarga", label: "Keluarga" },
] as const satisfies readonly { value: Relationship; label: string }[];

const CATEGORIES = [
  { value: "acak", label: "Acak" },
  { value: "receh", label: "Receh" },
  { value: "deep", label: "Deep" },
  { value: "nostalgia", label: "Nostalgia" },
  { value: "masa_depan", label: "Masa depan" },
  { value: "dilema", label: "Dilema" },
  { value: "seru", label: "Seru" },
] as const satisfies readonly { value: Category | "acak"; label: string }[];

const INTENSITIES = [
  { value: "1", label: "1 · Ringan" },
  { value: "2", label: "2 · Santai" },
  { value: "3", label: "3 · Lumayan" },
  { value: "4", label: "4 · Dalam" },
  { value: "5", label: "5 · Banget" },
] as const;

const inputCls =
  "w-full min-h-12 rounded-2xl border border-cream/30 bg-navy-600 px-4 py-3 text-base text-cream placeholder:text-lavender/60 focus:border-cream";
const ctaCls =
  "rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 active:scale-[0.98] disabled:bg-cream-100/60 disabled:text-navy-400";

type Resp = { state: RoomState; session: RoomSession } | { error?: string };

export function RoomLobby() {
  const router = useRouter();
  const [mode, setMode] = useState<"buat" | "gabung">("buat");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [relationship, setRelationship] = useState<Relationship>("teman");
  const [category, setCategory] = useState<Category | "acak">("acak");
  const [intensity, setIntensity] = useState("2");
  const [roomMode, setRoomMode] = useState<RoomMode>("ngobrol");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const creating = mode === "buat";
      const res = await fetch(creating ? "/api/rooms" : `/api/rooms/${encodeURIComponent(code)}/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          creating
            ? { name, mode: roomMode, relationship, category: category === "acak" ? undefined : category, intensity: Number(intensity) }
            : { name },
        ),
      });
      const data = (await res.json().catch(() => ({}))) as Resp;
      if (!res.ok || !("session" in data)) throw new Error(("error" in data && data.error) || "Gagal masuk room.");
      saveRoomSession(data.state.code, data.session);
      router.push(`/room/${data.state.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk room.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-6 lg:mt-0">
      <div role="tablist" aria-label="Mode room" className="grid grid-cols-2 gap-2 rounded-full border border-cream/20 p-1">
        {(["buat", "gabung"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className="min-h-11 rounded-full px-4 text-sm font-semibold text-lavender transition aria-selected:bg-cream aria-selected:text-navy-700"
          >
            {m === "buat" ? "Bikin room" : "Gabung room"}
          </button>
        ))}
      </div>

      {mode === "gabung" && (
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-lavender">Kode room</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 6))}
            placeholder="ABCDEF"
            required
            minLength={4}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            inputMode="text"
            className={`${inputCls} text-center font-serif text-4xl italic tracking-[0.4em]`}
          />
        </label>
      )}

      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-lavender">Nama kamu</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Raka"
          required
          maxLength={24}
          autoComplete="nickname"
          className={inputCls}
        />
      </label>

      {mode === "buat" && (
        <>
          <ChipGroup legend="Mainnya" name="mode" options={MODES} value={roomMode} onChange={setRoomMode} />
          <ChipGroup legend="Kalian" name="relationship" options={RELATIONSHIPS} value={relationship} onChange={setRelationship} />
          <ChipGroup legend="Topiknya" name="category" options={CATEGORIES} value={category} onChange={setCategory} />
          <ChipGroup legend="Seberapa dalam" name="intensity" options={INTENSITIES} value={intensity} onChange={setIntensity} />
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-cream">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy || !name.trim() || (mode === "gabung" && code.length !== 4 && code.length !== 6)} className={ctaCls}>
        {busy ? "Sebentar…" : mode === "buat" ? "Bikin room" : "Gabung"}
      </button>
    </form>
  );
}
