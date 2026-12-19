// Status values must match the strings the backend stores (Maintenance.status).
export const MAINTENANCE_STATUSES = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
];

function pad(value) {
  return String(value).padStart(2, "0");
}

// Calendar date in the browser's local timezone as "YYYY-MM-DD".
// Date#toISOString() uses UTC, which reports the previous day between local
// midnight and the UTC offset (00:00–05:30 in IST).
export function toLocalDateString(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayLocal() {
  return toLocalDateString(new Date());
}

// scheduledDate arrives from the backend as an ISO LocalDate ("YYYY-MM-DD"),
// so plain string comparison orders dates correctly.
export function isOverdue(item, today = todayLocal()) {
  if (!item?.scheduledDate || item.status === "COMPLETED") return false;
  return item.scheduledDate < today;
}

export function compareByScheduledDate(a, b) {
  return String(a.scheduledDate ?? "").localeCompare(String(b.scheduledDate ?? ""));
}
