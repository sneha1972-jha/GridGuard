import { AlertOctagon, RefreshCw } from "lucide-react";

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      {Icon && (
        <span className="flex size-9 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
      <p className="text-sm font-medium text-ink">{title}</p>
      {description && (
        <p className="max-w-xs text-xs leading-relaxed text-ink-muted text-pretty">
          {description}
        </p>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-line/70 ${className}`}
    />
  );
}

export function ErrorBanner({ message, onRetry, hasData }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-card border border-crit/25 bg-crit-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertOctagon
          size={18}
          className="mt-0.5 shrink-0 text-crit"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-crit">
            Unable to reach the GridGuard backend
          </p>
          <p className="text-xs leading-relaxed text-ink-muted">
            {message}.{" "}
            {hasData
              ? "Showing the last successful data while retrying every 5 seconds."
              : "Retrying automatically every 5 seconds."}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-crit/30 bg-surface px-3 py-1.5 text-xs font-medium text-crit hover:bg-crit-soft sm:self-auto"
      >
        <RefreshCw size={14} aria-hidden="true" />
        Retry now
      </button>
    </div>
  );
}
