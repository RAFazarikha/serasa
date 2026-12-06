"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { RoomSession } from "@/lib/schema";

const key = (code: string) => `serasa:room:${code}`;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function saveRoomSession(code: string, session: RoomSession | null) {
  if (session) localStorage.setItem(key(code), JSON.stringify(session));
  else localStorage.removeItem(key(code));
  listeners.forEach((cb) => cb());
}

/** Sesi anggota (id + token rahasia) per kode room, disimpan di perangkat ini. */
export function useRoomSession(code: string): RoomSession | null {
  const raw = useSyncExternalStore(
    subscribe,
    useCallback(() => localStorage.getItem(key(code)), [code]),
    () => null,
  );
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<RoomSession>;
    return s.memberId && s.token ? { memberId: s.memberId, token: s.token } : null;
  } catch {
    return null;
  }
}
