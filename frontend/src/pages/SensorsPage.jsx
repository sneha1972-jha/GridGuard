import { useState } from "react";
import { Activity, Filter } from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { EmptyState, Skeleton } from "../components/ui/StateViews";
import { FilterTabs } from "../components/ui/FilterTabs";
import { SensorTable } from "../components/sensors/SensorTable";
import { SensorTrendChart } from "../components/sensors/SensorTrendChart";
import { AssetPicker } from "../components/sensors/AssetPicker";
import { useSelectedAsset } from "../hooks/useSelectedAsset";
import { HISTORY_LIMIT, useSensorHistory } from "../hooks/useSensorHistory";
import {
  TEMPERATURE_LIMIT,
  VIBRATION_LIMIT,
  aiStatusOf,
  isOverThreshold,
  toHistoryPoint,
} from "../lib/sensors";

const FILTERS = [
  { id: "ALL", label: "All", test: () => true },
  { id: "ANOMALY", label: "Anomaly", test: (s) => aiStatusOf(s) === "ANOMALY" },
  { id: "NORMAL", label: "Normal", test: (s) => aiStatusOf(s) === "NORMAL" },
  { id: "NOT_ANALYSED", label: "Not analysed", test: (s) => aiStatusOf(s) === "NOT_ANALYSED" },
  { id: "THRESHOLD", label: "Over threshold", test: isOverThreshold },
];

export function SensorsPage({ data }) {
  const { sensors, loading } = data;
  const { assetId, setAssetId, options: assetOptions, latest } = useSelectedAsset(sensors);
  const { history, loading: historyLoading, error: historyError } = useSensorHistory(assetId);
  const points = history.map(toHistoryPoint);
  const [filter, setFilter] = useState("ALL");

  const options = FILTERS.map((option) => ({
    id: option.id,
    label: option.label,
    count: sensors.filter(option.test).length,
  }));
  const activeFilter = FILTERS.find((option) => option.id === filter);
  const visibleSensors = sensors.filter(activeFilter.test);

  const trendDescription = latest
    ? `${latest.asset.name} · last ${points.length} of up to ${HISTORY_LIMIT} stored readings`
    : `Last ${HISTORY_LIMIT} stored readings`;
  const chartLoading = loading || historyLoading;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <AssetPicker id="sensors-asset" assets={assetOptions} value={assetId} onChange={setAssetId} />
        {historyError && (
          <p role="alert" className="text-xs text-crit">
            {historyError}. Showing the last loaded history.
          </p>
        )}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <SensorTrendChart
          title="Temperature trend"
          description={trendDescription}
          data={points}
          dataKey="temperature"
          name="Temperature (°C)"
          color="#0e7490"
          limit={TEMPERATURE_LIMIT}
          loading={chartLoading}
        />
        <SensorTrendChart
          title="Vibration trend"
          description={trendDescription}
          data={points}
          dataKey="vibration"
          name="Vibration"
          color="#b45309"
          limit={VIBRATION_LIMIT}
          loading={chartLoading}
        />
      </div>

      <Panel
        title="Live sensor readings"
        description={`AI status and anomaly scores are stored by the backend. Readings above ${TEMPERATURE_LIMIT} °C or vibration ${VIBRATION_LIMIT} are highlighted.`}
      >
        <div className="border-b border-line px-5 py-3">
          <FilterTabs
            label="Filter sensors"
            options={options}
            value={filter}
            onChange={setFilter}
          />
        </div>
        {loading ? (
          <div className="flex flex-col gap-3 p-5">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-10 w-full" />
            ))}
          </div>
        ) : sensors.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No sensor readings yet"
            description="Readings appear here once the backend starts reporting sensor data."
          />
        ) : visibleSensors.length === 0 ? (
          <EmptyState
            icon={Filter}
            title="No sensors in this view"
            description="No readings currently match this filter."
          />
        ) : (
          <SensorTable sensors={visibleSensors} />
        )}
      </Panel>
    </div>
  );
}
