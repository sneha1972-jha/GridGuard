import { useState } from "react";
import { CalendarPlus, Search, Wrench } from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { EmptyState, Skeleton } from "../components/ui/StateViews";
import { FilterTabs } from "../components/ui/FilterTabs";
import { FlashMessage } from "../components/ui/FlashMessage";
import { Drawer } from "../components/ui/Drawer";
import { StatStrip } from "../components/ui/StatStrip";
import { MaintenanceTable } from "../components/maintenance/MaintenanceTable";
import { MaintenanceForm } from "../components/maintenance/MaintenanceForm";
import {
  MAINTENANCE_STATUSES,
  compareByScheduledDate,
  isOverdue,
  todayLocal,
} from "../lib/maintenance";
import { fieldClass, primaryButtonClass } from "../lib/formStyles";

const EMPTY_COPY = {
  ALL: {
    title: "No maintenance scheduled",
    description: "Schedule an inspection or repair for any registered asset.",
  },
  PENDING: { title: "Nothing pending", description: "Pending work will be listed here." },
  IN_PROGRESS: { title: "Nothing in progress", description: "Work in progress will be listed here." },
  COMPLETED: { title: "Nothing completed yet", description: "Completed work will be listed here." },
  OVERDUE: { title: "Nothing overdue", description: "All open work is scheduled for today or later." },
};

export function MaintenancePage({ data }) {
  const {
    assets,
    maintenance,
    loading,
    newMaintenance,
    setNewMaintenance,
    maintenanceSaving,
    maintenanceMessage,
    maintenanceActionId,
    handleAddMaintenance,
    handleMaintenanceStatusChange,
    handleDeleteMaintenance,
  } = data;

  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  const today = todayLocal();
  const countStatus = (status) => maintenance.filter((item) => item.status === status).length;
  const overdueCount = maintenance.filter((item) => isOverdue(item, today)).length;

  const stats = [
    { label: "Total", value: maintenance.length, detail: "All scheduled maintenance" },
    { label: "Pending", value: countStatus("PENDING"), tone: "warn", detail: "Not yet started" },
    { label: "In progress", value: countStatus("IN_PROGRESS"), tone: "info", detail: "Work underway" },
    { label: "Completed", value: countStatus("COMPLETED"), tone: "ok", detail: "Closed out" },
    {
      label: "Overdue",
      value: overdueCount,
      tone: overdueCount > 0 ? "crit" : "ink",
      detail: "Open and past scheduled date",
    },
  ];

  const filterOptions = [
    { id: "ALL", label: "All", count: maintenance.length },
    ...MAINTENANCE_STATUSES.map((status) => ({
      id: status.value,
      label: status.label,
      count: countStatus(status.value),
    })),
    { id: "OVERDUE", label: "Overdue", count: overdueCount },
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const visibleItems = maintenance
    .filter((item) => {
      if (filter === "OVERDUE") return isOverdue(item, today);
      return filter === "ALL" || item.status === filter;
    })
    .filter((item) => {
      if (!normalizedQuery) return true;
      return [item.description, item.asset?.name, item.asset?.location].some((field) =>
        field?.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort(compareByScheduledDate);

  return (
    <div className="flex flex-col gap-4">
      <StatStrip loading={loading} stats={stats} />

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <FilterTabs
          label="Filter maintenance by status"
          options={filterOptions}
          value={filter}
          onChange={setFilter}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex sm:w-64">
            <span className="sr-only">Search maintenance</span>
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search description or asset"
              className={`${fieldClass} pl-9`}
            />
          </label>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className={`${primaryButtonClass} whitespace-nowrap`}
          >
            <CalendarPlus size={16} aria-hidden="true" />
            Schedule maintenance
          </button>
        </div>
      </div>

      {!createOpen && <FlashMessage message={maintenanceMessage} />}

      <Panel
        title="Maintenance schedule"
        description="Sorted by scheduled date. Change a status from the dropdown in each row."
      >
        {loading ? (
          <div className="flex flex-col gap-3 p-5">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : maintenance.length === 0 ? (
          <EmptyState icon={Wrench} {...EMPTY_COPY.ALL} />
        ) : visibleItems.length === 0 ? (
          normalizedQuery ? (
            <EmptyState
              icon={Search}
              title="No records match"
              description="Try a different search term or status filter."
            />
          ) : (
            <EmptyState icon={Wrench} {...EMPTY_COPY[filter]} />
          )
        ) : (
          <MaintenanceTable
            items={visibleItems}
            today={today}
            actionId={maintenanceActionId}
            onStatusChange={handleMaintenanceStatusChange}
            onDelete={handleDeleteMaintenance}
          />
        )}
      </Panel>

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule maintenance"
        description="Plan an inspection or repair for a registered asset."
      >
        <MaintenanceForm
          assets={assets}
          value={newMaintenance}
          onChange={setNewMaintenance}
          onSubmit={handleAddMaintenance}
          onCancel={() => setCreateOpen(false)}
          saving={maintenanceSaving}
          message={maintenanceMessage}
        />
      </Drawer>
    </div>
  );
}
