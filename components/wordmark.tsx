import { site } from "@/lib/site";

/** Wordmark: "Serasa" serif italic, "kita" kecil sebagai pendamping (bukan bagian dari nama). */
export function Wordmark({ className = "", size = "text-2xl" }: { className?: string; size?: string }) {
  return (
    <p className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className={`font-serif italic ${size}`}>{site.name}</span>
      <span className="text-[0.7rem] font-semibold tracking-wide opacity-80">kita</span>
    </p>
  );
}
