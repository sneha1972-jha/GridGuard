import { StatusBadge } from "../ui/StatusBadge";

// Displayed health status plus the rule-based score. When the ML signal raised
// HEALTHY to WARNING the score keeps its own value, so both are shown.
export function HealthBadge({ assessment }) {
  if (!assessment) return <span className="text-xs text-ink-subtle">-</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <StatusBadge status={assessment.health} />
      {assessment.score != null && (
        <span
          className="font-mono text-xs text-ink-muted tabular"
          title="Rule-based heuristic score (0-100), not an industrial standard"
        >
          {assessment.score}
          {assessment.ml?.raisedStatus && <span className="text-warn"> · ML</span>}
        </span>
      )}
    </span>
  );
}
