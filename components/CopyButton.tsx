"use client";

import { useRef, useState } from "react";

export function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"Tersalin" | "Gagal" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Tersalin");
    } catch {
      setStatus("Gagal");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(null), 1600);
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="js-only min-h-11 min-w-20 shrink-0 rounded-full border border-line px-3 text-xs font-semibold transition hover:bg-lavender/40 dark:hover:bg-navy-700"
      >
        {status ?? "Salin"}
        <span className="sr-only">: {text}</span>
      </button>
      {/* Di luar button supaya diumumkan pembaca layar. */}
      <span aria-live="polite" className="sr-only">
        {status}
      </span>
    </>
  );
}
