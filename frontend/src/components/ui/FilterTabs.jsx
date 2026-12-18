export function FilterTabs({ label, options, value, onChange }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1"
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.id)}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium ${
              selected
                ? "bg-navy-900 text-surface"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            }`}
          >
            {option.label}
            {option.count != null && (
              <span
                className={`font-mono tabular ${selected ? "text-navy-300" : "text-ink-subtle"}`}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
