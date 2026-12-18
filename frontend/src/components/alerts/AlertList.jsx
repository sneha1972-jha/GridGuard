import { CheckCircle } from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";
import { formatDateTime } from "../../lib/sensors";

export function AlertList({ alerts, selectedId, onSelect, resolvingId, onResolve }) {
  return (
    <ul className="divide-y divide-line">
      {alerts.map((alert) => {
        const selected = alert.id === selectedId;
        const isActive = alert.status === "ACTIVE";
        return (
          <li
            key={alert.id}
            className={`flex items-center gap-3 px-5 py-3 ${
              selected ? "bg-accent-soft" : "hover:bg-surface-muted"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(alert.id)}
              aria-current={selected ? "true" : undefined}
              className="flex min-w-0 flex-1 flex-col gap-1.5 text-left"
            >
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge status={alert.severity} />
                <span className="font-mono text-xs text-ink-subtle">#{alert.id}</span>
              </span>
              <span className="text-sm font-medium text-ink text-pretty">{alert.message}</span>
              <span className="text-xs text-ink-muted">
                {alert.asset?.name ?? "Unknown Asset"} · {formatDateTime(alert.createdAt)}
              </span>
            </button>
            {isActive ? (
              <button
                type="button"
                onClick={() => onResolve(alert.id)}
                disabled={resolvingId === alert.id}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-ok/30 bg-surface px-3 py-1.5 text-xs font-medium text-ok hover:bg-ok-soft disabled:opacity-50"
              >
                <CheckCircle size={14} aria-hidden="true" />
                {resolvingId === alert.id ? "Resolving..." : "Resolve"}
                <span className="sr-only"> alert {alert.id}</span>
              </button>
            ) : (
              <StatusBadge status={alert.status} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
