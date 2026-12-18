import { CheckCircle, ShieldCheck } from "lucide-react";
import { Panel, PanelLink } from "../ui/Panel";
import { EmptyState, Skeleton } from "../ui/StateViews";
import { StatusBadge } from "../ui/StatusBadge";

function formatTimestamp(value) {
  if (!value) return "N/A";
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ActiveAlertsPanel({ loading, activeAlerts, resolvingId, onResolve }) {
  const sorted = [...activeAlerts].sort(
    (a, b) => new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0)
  );

  return (
    <Panel
      title="Active alerts"
      description={
        loading ? "Loading alerts" : `${activeAlerts.length} awaiting resolution`
      }
      action={<PanelLink href="#/alerts">View all</PanelLink>}
    >
      {loading ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No active alerts"
          description="All automatically generated alerts have been resolved."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {sorted.slice(0, 5).map((alert) => (
            <li
              key={alert.id}
              className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm font-medium text-ink text-pretty">{alert.message}</p>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                  <span>{alert.asset?.name ?? "Unknown Asset"}</span>
                  <span aria-hidden="true" className="text-line-strong">·</span>
                  <span className="font-mono tabular">{formatTimestamp(alert.createdAt)}</span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <StatusBadge status={alert.severity} label={alert.severity} />
                <button
                  type="button"
                  onClick={() => onResolve(alert.id)}
                  disabled={resolvingId === alert.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-ink hover:border-ok/40 hover:bg-ok-soft hover:text-ok disabled:opacity-50"
                >
                  <CheckCircle size={14} aria-hidden="true" />
                  {resolvingId === alert.id ? "Resolving..." : "Resolve"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
