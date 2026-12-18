import { formatStatus, toneForStatus } from "../../lib/status";

const TONES = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  crit: "bg-crit-soft text-crit",
  info: "bg-accent-soft text-accent",
  neutral: "bg-surface-muted text-ink-muted",
};

const DOT_TONES = {
  ok: "bg-ok",
  warn: "bg-warn",
  crit: "bg-crit",
  info: "bg-accent",
  neutral: "bg-ink-subtle",
};

export function StatusBadge({ status, tone, label }) {
  const resolvedTone = tone ?? toneForStatus(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[resolvedTone]}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${DOT_TONES[resolvedTone]}`}
      />
      {label ?? formatStatus(status)}
    </span>
  );
}
