import { CalendarCheck } from "lucide-react";
import { Panel, PanelLink } from "../ui/Panel";
import { EmptyState, Skeleton } from "../ui/StateViews";
import { StatusBadge } from "../ui/StatusBadge";

function isOverdue(dateString) {
  if (!dateString) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateString < today;
}

export function UpcomingMaintenancePanel({ loading, maintenance }) {
  const open = maintenance
    .filter((item) => item.status !== "COMPLETED")
    .sort((a, b) => String(a.scheduledDate ?? "").localeCompare(String(b.scheduledDate ?? "")));

  return (
    <Panel
      title="Open maintenance"
      description={
        loading
          ? "Loading schedule"
          : `${open.length} open of ${maintenance.length} scheduled`
      }
      action={<PanelLink href="#/maintenance">Schedule</PanelLink>}
    >
      {loading ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      ) : open.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="Nothing scheduled"
          description="Pending and in-progress maintenance will be listed here."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {open.slice(0, 5).map((item) => {
            const overdue = isOverdue(item.scheduledDate);
            return (
              <li key={item.id} className="flex items-start justify-between gap-3 px-5 py-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="truncate text-sm font-medium text-ink">{item.description}</p>
                  <p className="text-xs text-ink-muted">
                    {item.asset?.name ?? "Unknown Asset"}
                    <span aria-hidden="true" className="text-line-strong"> · </span>
                    <span className={`font-mono tabular ${overdue ? "text-crit" : ""}`}>
                      {item.scheduledDate ?? "N/A"}
                      {overdue && " overdue"}
                    </span>
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
