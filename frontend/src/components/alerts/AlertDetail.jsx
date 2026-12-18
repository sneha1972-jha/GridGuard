import { CheckCircle, MousePointerClick } from "lucide-react";
import { Panel } from "../ui/Panel";
import { EmptyState } from "../ui/StateViews";
import { StatusBadge } from "../ui/StatusBadge";
import { formatStatus } from "../../lib/status";
import { aiStatusOf, formatDateTime, formatScore } from "../../lib/sensors";

function Field({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-right text-sm text-ink">{children}</dd>
    </div>
  );
}

export function AlertDetail({ alert, latestSensor, resolvingId, onResolve }) {
  if (!alert) {
    return (
      <Panel title="Alert details">
        <EmptyState
          icon={MousePointerClick}
          title="No alert selected"
          description="Choose an alert from the list to see its asset and the latest sensor reading."
        />
      </Panel>
    );
  }

  const isActive = alert.status === "ACTIVE";

  return (
    <Panel title="Alert details" description={`Alert #${alert.id}`}>
      <div className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={alert.severity} />
            <StatusBadge status={alert.status} />
          </div>
          <p className="text-sm font-medium leading-relaxed text-ink text-pretty">
            {alert.message}
          </p>
        </div>

        <dl className="flex flex-col divide-y divide-line border-y border-line">
          <Field label="Created">{formatDateTime(alert.createdAt)}</Field>
          <Field label="Asset">{alert.asset?.name ?? "Unknown Asset"}</Field>
          {alert.asset?.type && <Field label="Type">{formatStatus(alert.asset.type)}</Field>}
          {alert.asset?.location && <Field label="Location">{alert.asset.location}</Field>}
        </dl>

        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-ink-muted">Latest sensor reading</h3>
          {latestSensor ? (
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-surface-muted p-3">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-ink-muted">Temperature</dt>
                <dd className="font-mono text-sm text-ink tabular">
                  {latestSensor.temperature ?? "N/A"} °C
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-ink-muted">Vibration</dt>
                <dd className="font-mono text-sm text-ink tabular">
                  {latestSensor.vibration ?? "N/A"}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-ink-muted">AI status</dt>
                <dd>
                  <StatusBadge status={aiStatusOf(latestSensor)} />
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-ink-muted">Anomaly score</dt>
                <dd className="font-mono text-sm text-ink tabular">
                  {formatScore(latestSensor.anomalyScore)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-ink-subtle">No sensor readings for this asset.</p>
          )}
        </div>

        {isActive && (
          <button
            type="button"
            onClick={() => onResolve(alert.id)}
            disabled={resolvingId === alert.id}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-ok px-4 py-2 text-sm font-medium text-surface hover:opacity-90 disabled:opacity-50"
          >
            <CheckCircle size={16} aria-hidden="true" />
            {resolvingId === alert.id ? "Resolving..." : "Mark as resolved"}
          </button>
        )}
      </div>
    </Panel>
  );
}
