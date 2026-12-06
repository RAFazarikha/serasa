import type { Twist } from "@/lib/twists";

export function TwistCard({ twist }: { twist: Twist }) {
  return (
    <aside
      aria-label="Kartu twist"
      className="animate-rise rounded-3xl border-2 border-dashed border-cream/60 bg-lavender/15 px-5 py-4 text-center sm:px-6 sm:py-5"
    >
      <p className="text-xs font-bold uppercase tracking-widest text-lavender">Kartu twist</p>
      <p className="mt-2 text-lg font-semibold text-cream sm:text-xl">
        <span aria-hidden className="mr-2">
          {twist.icon}
        </span>
        {twist.text}
      </p>
    </aside>
  );
}
