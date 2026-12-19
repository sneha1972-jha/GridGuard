// Chooses which asset's stored history a chart shows.
export function AssetPicker({ id, assets, value, onChange }) {
  if (assets.length === 0) return null;

  return (
    <label htmlFor={id} className="flex items-center gap-2 text-xs text-ink-muted">
      Asset
      <select
        id={id}
        className="rounded-md border border-line-strong bg-surface px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        value={value ?? ""}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {assets.map((asset) => (
          <option key={asset.id} value={asset.id}>
            {asset.name}
          </option>
        ))}
      </select>
    </label>
  );
}
