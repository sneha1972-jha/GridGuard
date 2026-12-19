const STATUS_TONE = {
  ACTIVE: "ok",
  HEALTHY: "ok",
  NORMAL: "ok",
  COMPLETED: "ok",
  RESOLVED: "ok",
  MAINTENANCE: "warn",
  PENDING: "warn",
  WARNING: "warn",
  IN_PROGRESS: "info",
  ANOMALY: "crit",
  CRITICAL: "crit",
  HIGH: "crit",
  INACTIVE: "neutral",
  NO_DATA: "neutral",
  NOT_ANALYSED: "neutral",
};

export function toneForStatus(status) {
  return STATUS_TONE[status] ?? "neutral";
}

export function formatStatus(status) {
  if (!status) return "Unknown";
  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
