import { HeartPulse } from "lucide-react";
import { Panel, PanelLink } from "../ui/Panel";
import { EmptyState, Skeleton } from "../ui/StateViews";
import { StatusBadge } from "../ui/StatusBadge";
import { HealthBadge } from "../health/HealthBadge";
import { HEALTH_STATUSES, HEURISTIC_LABEL, compareHealth, countByHealth } from "../../lib/health";

export function AssetHealthPanel({ loading, assetHealth, healthError }) {
  const counts = countByHealth(assetHealth);
  const worst = [...assetHealth].sort(compareHealth).slice(0, 4);

  return (
    <Panel
      title="Asset health"
      description={`Rule-based assessment from stored readings and alerts · ${HEURISTIC_LABEL.toLowerCase()}`}
      action={<PanelLink href="#/assets">All assets</PanelLink>}
    >
      {healthError && (
        <p role="alert" className="px-5 pt-3 text-xs text-crit">
          {healthError}. {assetHealth.length > 0 ? "Showing the last loaded assessment." : ""}
        </p>
      )}
      {loading ? (
        <div className="flex flex-col gap-3 p-5">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-10 w-full" />
          ))}
        </div>
      ) : assetHealth.length === 0 ? (
        <EmptyState
          icon={HeartPulse}
          title="No health assessments"
          description="Assessments appear once assets are registered."
        />
      ) : (
        <>
          <ul className="flex flex-wrap gap-2 px-5 pt-4" aria-label="Assets per health status">
            {HEALTH_STATUSES.map((status) => (
              <li key={status} className="flex items-center gap-1.5">
                <StatusBadge status={status} />
                <span className="font-mono text-sm text-ink tabular">{counts[status]}</span>
              </li>
            ))}
          </ul>
          <ul className="mt-2 flex flex-col divide-y divide-line">
            {worst.map((assessment) => (
              <li key={assessment.assetId} className="flex items-start justify-between gap-3 px-5 py-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="truncate text-sm font-medium text-ink">{assessment.assetName}</p>
                  <p className="line-clamp-2 text-xs text-ink-muted">
                    {assessment.factors.length > 0
                      ? assessment.factors.map((factor) => factor.label).join(" · ")
                      : assessment.statusExplanation}
                  </p>
                </div>
                <HealthBadge assessment={assessment} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
