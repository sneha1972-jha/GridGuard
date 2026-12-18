import { Bell, Menu, RefreshCw } from "lucide-react";

export function Topbar({
  title,
  onOpenMenu,
  onRefresh,
  lastUpdated,
  isLive,
  activeAlertCount,
}) {
  const updatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur md:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        className="-ml-1 flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink md:hidden"
        aria-label="Open navigation"
      >
        <Menu size={20} aria-hidden="true" />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <span className="hidden text-ink-subtle sm:inline">GridGuard</span>
        <span className="hidden text-line-strong sm:inline" aria-hidden="true">
          /
        </span>
        <span className="truncate font-medium text-ink">{title}</span>
      </div>

      <div
        className="hidden items-center gap-2 rounded-full border border-line px-3 py-1 sm:flex"
        aria-live="polite"
      >
        <span className="relative flex size-2" aria-hidden="true">
          {isLive && (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-60" />
          )}
          <span
            className={`relative inline-flex size-2 rounded-full ${
              isLive ? "bg-ok" : "bg-crit"
            }`}
          />
        </span>
        <span className="text-xs text-ink-muted">
          {isLive ? "Live" : "Offline"}
          <span className="text-ink-subtle"> · updated </span>
          <span className="font-mono text-ink tabular">{updatedLabel}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink"
        aria-label="Refresh data now"
        title="Refresh data now"
      >
        <RefreshCw size={18} aria-hidden="true" />
      </button>

      <a
        href="#/alerts"
        className="relative flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink"
        aria-label={`Alerts, ${activeAlertCount} active`}
      >
        <Bell size={18} aria-hidden="true" />
        {activeAlertCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 size-2 rounded-full bg-crit ring-2 ring-surface"
          />
        )}
      </a>
    </header>
  );
}
