"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ClearHistory() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <>
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        setFailed(false);
        const res = await fetch("/api/history", { method: "DELETE" }).catch(() => null);
        setFailed(!res?.ok);
        setBusy(false);
        router.refresh();
      }}
      className="inline-flex min-h-11 items-center rounded-full border border-lavender/40 px-4 text-sm font-semibold text-lavender transition hover:border-cream hover:text-cream disabled:opacity-40"
    >
      {busy ? "Menghapus…" : "Hapus riwayat"}
    </button>
    {failed && <span role="alert" className="ml-3 text-sm text-cream">Gagal menghapus, coba lagi sebentar.</span>}
    </>
  );
}
