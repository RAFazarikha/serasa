/** Dekorasi globe garis: lingkaran + meridian + paralel. Murni dekoratif. */
export function Globe({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className={className}
    >
      <circle cx="200" cy="200" r="190" />
      <ellipse cx="200" cy="200" rx="140" ry="190" />
      <ellipse cx="200" cy="200" rx="80" ry="190" />
      <ellipse cx="200" cy="200" rx="25" ry="190" />
      <path d="M10 200h380M38 120h324M38 280h324M80 55h240M80 345h240" />
    </svg>
  );
}
