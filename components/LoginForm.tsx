"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export function LoginForm({ next, failed }: { next: string; failed: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(failed ? "Link masuk nggak valid atau sudah kedaluwarsa. Coba lagi." : null);

  const redirectTo = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function magicLink(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo() },
    });
    if (error) {
      setStatus("idle");
      setError("Gagal kirim link. Cek emailnya, lalu coba lagi.");
    } else {
      setStatus("sent");
    }
  }

  async function google() {
    setError(null);
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo() },
    });
    if (error) setError("Masuk dengan Google belum bisa dipakai.");
  }

  if (status === "sent") {
    return (
      <p role="status" className="mt-8 rounded-2xl border border-cream/25 px-5 py-4 text-lavender">
        Link masuk dikirim ke <span className="font-semibold text-cream">{email.trim()}</span>. Buka emailnya dan klik linknya.
      </p>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-4">
      <form onSubmit={magicLink} className="flex flex-col gap-3">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-lavender">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kamu@email.com"
            className="w-full min-h-12 rounded-2xl border border-cream/30 bg-navy-600 px-4 py-3 text-base text-cream placeholder:text-lavender/60 focus:border-cream"
          />
        </label>
        <button
          type="submit"
          disabled={status === "sending"}
          className="rounded-full bg-cream px-6 py-4 text-base font-bold text-navy-700 shadow-lg shadow-navy-900/30 transition hover:bg-cream-200 active:scale-[0.98] disabled:bg-cream-100/60 disabled:text-navy-400"
        >
          {status === "sending" ? "Mengirim…" : "Kirim link masuk"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => void google()}
        className="min-h-12 rounded-full border border-lavender/40 px-6 py-4 text-base font-semibold text-lavender transition hover:border-cream hover:text-cream active:scale-[0.98]"
      >
        Masuk dengan Google
      </button>
      <p aria-live="polite" className="min-h-5 text-sm">
        {error && (
          <span role="alert" className="text-cream">
            {error}
          </span>
        )}
      </p>
    </div>
  );
}
