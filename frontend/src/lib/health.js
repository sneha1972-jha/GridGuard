// Display helpers for the backend's rule-based asset health assessment
// (GET /api/assets/health). The rules live in the backend's HealthPolicy;
// nothing here re-computes a score.

export const HEALTH_STATUSES = ["CRITICAL", "WARNING", "HEALTHY", "NO_DATA"];

const SEVERITY = { CRITICAL: 0, WARNING: 1, HEALTHY: 2, NO_DATA: 3 };

export const HEURISTIC_LABEL = "Heuristic score, not an industrial standard";

// Worst first; within a status, lower score first.
export function compareHealth(a, b) {
  const bySeverity = SEVERITY[a.health] - SEVERITY[b.health];
  if (bySeverity !== 0) return bySeverity;
  return (a.score ?? 101) - (b.score ?? 101);
}

export function healthByAssetId(assessments) {
  return new Map(assessments.map((assessment) => [assessment.assetId, assessment]));
}

export function countByHealth(assessments) {
  const counts = Object.fromEntries(HEALTH_STATUSES.map((status) => [status, 0]));
  for (const assessment of assessments) counts[assessment.health] += 1;
  return counts;
}

// "5 min ago" style age; null when the reading has no stored time.
export function formatAge(recordedAt, now = Date.now()) {
  if (!recordedAt) return null;
  const seconds = Math.max(0, Math.round((now - new Date(recordedAt).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}
