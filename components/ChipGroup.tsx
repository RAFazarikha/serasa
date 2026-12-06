type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  legend: string;
  name: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (v: T) => void;
};

/** Radio group bergaya chip: native input supaya keyboard & screen reader jalan. */
export function ChipGroup<T extends string>({ legend, name, options, value, onChange }: Props<T>) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-lavender">{legend}</legend>
      <div className="flex flex-wrap gap-2 sm:gap-2.5">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 items-center rounded-full border border-cream/30 px-4 text-sm sm:px-5 text-lavender transition peer-checked:border-cream peer-checked:bg-cream peer-checked:font-semibold peer-checked:text-navy-700 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cream-400 hover:border-cream/70">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
