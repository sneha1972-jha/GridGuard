import { BrainCircuit } from "lucide-react";
import { Panel, PanelLink } from "../ui/Panel";
import { EmptyState, Skeleton } from "../ui/StateViews";
import { StatusBadge } from "../ui/StatusBadge";

export function AiConditionPanel({ loading, sensors }) {
  const anomalies = sensors.filter((sensor) => sensor.aiPrediction === "ANOMALY");
  const normal = sensors.filter((sensor) => sensor.aiPrediction === "NORMAL").length;
  const unanalysed = sensors.length - anomalies.length - normal;

  const segments = [
    { label: "Anomaly", count: anomalies.length, barClass: "bg-crit", tone: "crit" },
    { label: "Normal", count: normal, barClass: "bg-ok", tone: "ok" },
    { label: "Not analysed", count: unanalysed, barClass: "bg-line-strong", tone: "neutral" },
  ];

  return (
    <Panel
      title="AI condition assessment"
      description="Stored Isolation Forest predictions per sensor"
      action={<PanelLink href="#/ai">AI Analytics</PanelLink>}
    >
      {loading ? (
        <div className="flex flex-col gap-4 p-5">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : sensors.length === 0 ? (
        <EmptyState
          icon={BrainCircuit}
          title="No sensors to assess"
          description="AI predictions appear once sensor readings are stored."
        />
      ) : (
        <div className="flex flex-1 flex-col gap-5 p-5">
          <div
            className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-surface-muted"
            role="img"
            aria-label={segments.map((s) => `${s.count} ${s.label}`).join(", ")}
          >
            {segments
              .filter((segment) => segment.count > 0)
              .map((segment) => (
                <span
                  key={segment.label}
                  className={segment.barClass}
                  style={{ width: `${(segment.count / sensors.length) * 100}%` }}
                />
              ))}
          </div>

          <dl className="grid grid-cols-3 gap-3">
            {segments.map((segment) => (
              <div key={segment.label} className="flex flex-col gap-1">
                <dt className="text-xs text-ink-muted">{segment.label}</dt>
                <dd className="font-mono text-lg font-medium text-ink tabular">
                  {segment.count}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Flagged sensors
            </p>
            {anomalies.length === 0 ? (
              <p className="text-sm text-ink-muted">No anomalies in stored predictions.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {anomalies.slice(0, 4).map((sensor) => (
                  <li key={sensor.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="truncate text-sm text-ink">
                      {sensor.asset?.name ?? "Unknown Asset"}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-xs text-ink-muted tabular">
                        {sensor.anomalyScore != null ? sensor.anomalyScore.toFixed(4) : "N/A"}
                      </span>
                      <StatusBadge status="ANOMALY" />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}
