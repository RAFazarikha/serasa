"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import type { Question, SavedRow } from "@/lib/schema";
import { useUser } from "@/lib/use-user";

const KEY = "serasa:favorites";

export type Favorite = Pick<Question, "id" | "text" | "relationship" | "category">;

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

const getSnapshot = () => localStorage.getItem(KEY) ?? "[]";
const getServerSnapshot = () => "[]";

function write(items: Favorite[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((cb) => cb());
}

function read(): Favorite[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as Favorite[]) : [];
  } catch {
    return [];
  }
}

/** Dipanggil saat keluar: jangan tinggalkan favorit akun di perangkat bersama. */
export function clearLocalFavorites() {
  synced.clear();
  localStorage.removeItem(OWNER);
  write([]);
}

const payload = (q: Favorite) => ({ text: q.text, relationship: q.relationship, category: q.category, questionId: q.id });

async function call(method: "POST" | "DELETE", body: unknown): Promise<boolean> {
  try {
    const res = await fetch("/api/favorites", {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Sinkron sekali per user per muatan halaman. Favorit lokal hanya diunggah kalau dibuat saat anonim
 * (belum ada pemilik); setelah itu server jadi sumber kebenaran, jadi hapusan dari perangkat lain ikut
 * tersebar dan favorit akun lain di perangkat bersama tidak pernah masuk ke akun ini.
 */
const OWNER = "serasa:favorites:owner";
const synced = new Set<string>();
async function sync(userId: string) {
  if (synced.has(userId)) return;
  const before = new Set(read().map((f) => f.text));
  const res = await fetch("/api/favorites").catch(() => null);
  if (!res?.ok) return;
  const { items } = (await res.json()) as { items: SavedRow[] };
  const remote: Favorite[] = items.map((r) => ({ id: r.id, text: r.text, relationship: r.relationship, category: r.category }));
  const remoteTexts = new Set(remote.map((r) => r.text));
  const owner = localStorage.getItem(OWNER);
  const localOnly = owner ? [] : read().filter((f) => !remoteTexts.has(f.text));
  for (let i = 0; i < localOnly.length; i += 50) {
    if (!(await call("POST", { items: localOnly.slice(i, i + 50).map(payload) }))) return;
  }
  localStorage.setItem(OWNER, userId);
  synced.add(userId);
  // toggle yang terjadi selama sync (fetch menunggu) jangan tertimpa
  const added = read().filter((f) => !before.has(f.text) && !remoteTexts.has(f.text));
  write([...added, ...localOnly, ...remote]);
}

/** Favorit disimpan lokal dulu; kalau sudah masuk, disinkronkan ke tabel `favorites`. */
export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const user = useUser();
  const userId = user?.id;

  useEffect(() => {
    if (userId) void sync(userId);
    else if (user === null && localStorage.getItem(OWNER)) clearLocalFavorites(); // sesi sudah habis: cache milik akun lain
  }, [userId, user]);

  const favorites = useMemo<Favorite[]>(() => {
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Favorite[]) : [];
    } catch {
      return [];
    }
  }, [raw]);

  const toggle = useCallback(
    (q: Favorite) => {
      const exists = favorites.some((f) => f.text === q.text);
      write(exists ? favorites.filter((f) => f.text !== q.text) : [{ id: q.id, text: q.text, relationship: q.relationship, category: q.category }, ...favorites]);
      if (userId) void (exists ? call("DELETE", { text: q.text }) : call("POST", { items: [payload(q)] }));
    },
    [favorites, userId],
  );

  return { favorites, toggle };
}
