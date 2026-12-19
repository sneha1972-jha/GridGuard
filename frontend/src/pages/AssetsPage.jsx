import { useMemo, useState } from "react";
import { Boxes, Plus, Search } from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { EmptyState, Skeleton } from "../components/ui/StateViews";
import { FilterTabs } from "../components/ui/FilterTabs";
import { FlashMessage } from "../components/ui/FlashMessage";
import { Drawer } from "../components/ui/Drawer";
import { AssetTable } from "../components/assets/AssetTable";
import { AssetForm } from "../components/assets/AssetForm";
import { AssetHealthDetail } from "../components/health/AssetHealthDetail";
import { ASSET_STATUSES } from "../lib/assets";
import { latestSensorByAsset } from "../lib/sensors";
import { healthByAssetId } from "../lib/health";
import { fieldClass, primaryButtonClass } from "../lib/formStyles";

export function AssetsPage({ data }) {
  const {
    assets,
    sensors,
    assetHealth,
    healthError,
    loading,
    newAsset,
    setNewAsset,
    editAsset,
    setEditAsset,
    editingId,
    saving,
    formMessage,
    handleAddAsset,
    startEditing,
    cancelEditing,
    handleUpdateAsset,
    handleDeleteAsset,
  } = data;

  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [healthAssetId, setHealthAssetId] = useState(null);

  const latestByAsset = useMemo(() => latestSensorByAsset(sensors), [sensors]);
  const healthByAsset = useMemo(() => healthByAssetId(assetHealth), [assetHealth]);
  const healthAssessment = healthAssetId != null ? healthByAsset.get(healthAssetId) : null;

  const isEditing = editingId !== null;
  const drawerOpen = isEditing || createOpen;
  const editingAsset = isEditing ? assets.find((asset) => asset.id === editingId) : null;

  const filterOptions = [
    { id: "ALL", label: "All", count: assets.length },
    ...ASSET_STATUSES.map((status) => ({
      id: status.value,
      label: status.label,
      count: assets.filter((asset) => asset.status === status.value).length,
    })),
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const visibleAssets = assets.filter((asset) => {
    if (statusFilter !== "ALL" && asset.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    return [asset.name, asset.location, asset.type].some((field) =>
      field?.toLowerCase().includes(normalizedQuery)
    );
  });

  function openCreate() {
    if (isEditing) cancelEditing();
    setHealthAssetId(null);
    setCreateOpen(true);
  }

  function openEdit(asset) {
    setCreateOpen(false);
    setHealthAssetId(null);
    startEditing(asset);
  }

  function openHealth(assetId) {
    setCreateOpen(false);
    if (isEditing) cancelEditing();
    setHealthAssetId(assetId);
  }

  function closeDrawer() {
    setCreateOpen(false);
    if (isEditing) cancelEditing();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          label="Filter assets by status"
          options={filterOptions}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex sm:w-64">
            <span className="sr-only">Search assets</span>
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, type or location"
              className={`${fieldClass} pl-9`}
            />
          </label>
          <button type="button" onClick={openCreate} className={primaryButtonClass}>
            <Plus size={16} aria-hidden="true" />
            Register asset
          </button>
        </div>
      </div>

      {!drawerOpen && <FlashMessage message={formMessage} />}
      {healthError && (
        <p role="alert" className="text-xs text-crit">
          {healthError}. Health shows the last loaded assessment.
        </p>
      )}

      <Panel
        title="Registered assets"
        description="Health is a rule-based heuristic score from stored readings and alerts (not an industrial standard). Latest reading and AI status come from each asset's most recent sensor record."
      >
        {loading ? (
          <div className="flex flex-col gap-3 p-5">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-10 w-full" />
            ))}
          </div>
        ) : assets.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No assets registered"
            description="Register a transformer, motor, pump or generator to start monitoring it."
          />
        ) : visibleAssets.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No assets match"
            description="Try a different search term or status filter."
          />
        ) : (
          <AssetTable
            assets={visibleAssets}
            latestByAsset={latestByAsset}
            healthByAsset={healthByAsset}
            onViewHealth={openHealth}
            editingId={editingId}
            onEdit={openEdit}
            onDelete={handleDeleteAsset}
          />
        )}
      </Panel>

      <Drawer
        open={drawerOpen}
        onClose={closeDrawer}
        title={isEditing ? "Edit asset" : "Register new asset"}
        description={
          isEditing
            ? `Updating ${editingAsset?.name ?? `asset #${editingId}`}`
            : "The asset becomes available for sensor monitoring and maintenance."
        }
      >
        {isEditing ? (
          <AssetForm
            key={`edit-${editingId}`}
            idPrefix="edit-asset"
            value={editAsset}
            onChange={setEditAsset}
            onSubmit={handleUpdateAsset}
            onCancel={closeDrawer}
            saving={saving}
            submitLabel="Save changes"
            savingLabel="Updating..."
            message={formMessage}
          />
        ) : (
          <AssetForm
            key="create"
            idPrefix="new-asset"
            value={newAsset}
            onChange={setNewAsset}
            onSubmit={handleAddAsset}
            onCancel={closeDrawer}
            saving={saving}
            submitLabel="Register asset"
            savingLabel="Saving..."
            message={formMessage}
          />
        )}
      </Drawer>

      <Drawer
        open={healthAssessment != null}
        onClose={() => setHealthAssetId(null)}
        title={healthAssessment ? `${healthAssessment.assetName} health` : "Asset health"}
        description={
          healthAssessment
            ? `${healthAssessment.assetType?.toLowerCase()} · assessed ${new Date(healthAssessment.assessedAt).toLocaleTimeString()}`
            : undefined
        }
      >
        {healthAssessment && <AssetHealthDetail assessment={healthAssessment} />}
      </Drawer>
    </div>
  );
}
