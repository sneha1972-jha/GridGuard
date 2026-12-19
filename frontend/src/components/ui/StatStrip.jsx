import { Skeleton } from "./StateViews";

const VALUE_TONES = {
  ink: "text-ink",
  ok: "text-ok",
  warn: "text-warn",
  crit: "text-crit",
  info: "text-accent",
};

// Read-only figures row, styled like the Overview KPI strip.
export function StatStrip({ loading, stats }) {
  const columns = stats.length >= 5 ? "lg:grid-cols-5" : "lg:grid-cols-4";
  // With two columns on small screens, an odd last item fills its row.
  const lastSpan = stats.length % 2 === 1 ? "last:col-span-2 lg:last:col-span-1" : "";

  return (
    <dl
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line ${columns}`}
    >
      {stats.map((stat) => (
        <div key={stat.label} className={`flex flex-col gap-2 bg-surface px-5 py-4 ${lastSpan}`}>
          <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {stat.label}
          </dt>
          <dd className="flex flex-col gap-2">
            {loading ? (
              <>
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-28" />
              </>
            ) : (
              <>
                <span
                  className={`font-mono text-3xl font-medium tabular ${VALUE_TONES[stat.tone ?? "ink"]}`}
                >
                  {stat.value}
                </span>
                {stat.detail && (
                  <span className="text-xs leading-relaxed text-ink-muted">{stat.detail}</span>
                )}
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
