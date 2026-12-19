import { Activity } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Panel, PanelLink } from "../ui/Panel";
import { EmptyState, Skeleton } from "../ui/StateViews";
import { AssetPicker } from "../sensors/AssetPicker";
import { useSelectedAsset } from "../../hooks/useSelectedAsset";
import { HISTORY_LIMIT, useSensorHistory } from "../../hooks/useSensorHistory";
import { historyTooltipLabel, toHistoryPoint } from "../../lib/sensors";

const TEMPERATURE_COLOR = "#0e7490";
const VIBRATION_COLOR = "#b45309";
const GRID_COLOR = "#e1e7ef";
const AXIS_COLOR = "#8494a9";

function Readout({ label, value, unit, color }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-1.5 text-xs text-ink-muted">
        <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </span>
      <span className="font-mono text-xl font-medium text-ink tabular">
        {value ?? "N/A"}
        {value != null && unit && <span className="ml-1 text-sm text-ink-muted">{unit}</span>}
      </span>
    </div>
  );
}

export function TelemetryTrend({ loading, sensors }) {
  const { assetId, setAssetId, options, latest } = useSelectedAsset(sensors);
  const { history, loading: historyLoading, error: historyError } = useSensorHistory(assetId);
  const points = history.map(toHistoryPoint);
  const assetName = latest?.asset?.name ?? "Unknown Asset";

  return (
    <Panel
      title="Live telemetry"
      description={
        latest
          ? `${assetName} · latest reading #${latest.id} · last ${points.length} of up to ${HISTORY_LIMIT} stored readings`
          : `Last ${HISTORY_LIMIT} stored readings`
      }
      action={
        <div className="flex items-center gap-4">
          <AssetPicker id="telemetry-asset" assets={options} value={assetId} onChange={setAssetId} />
          <PanelLink href="#/sensors">All sensors</PanelLink>
        </div>
      }
    >
      {loading ? (
        <div className="flex flex-col gap-4 p-5">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : !latest ? (
        <EmptyState
          icon={Activity}
          title="No sensor readings yet"
          description="Telemetry will chart here once the backend reports sensor data."
        />
      ) : (
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <Readout label="Temperature" value={latest.temperature} unit="°C" color={TEMPERATURE_COLOR} />
            <Readout label="Vibration" value={latest.vibration} color={VIBRATION_COLOR} />
            <Readout label="Pressure" value={latest.pressure} color={AXIS_COLOR} />
          </div>
          {historyError && (
            <p role="alert" className="text-xs text-crit">
              {historyError}. Showing the last loaded history.
            </p>
          )}
          {historyLoading ? (
            <Skeleton className="h-60 w-full" />
          ) : (
          <div className="h-60" role="img" aria-label={`Temperature and vibration history for ${assetName}, ${points.length} stored readings`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
                <CartesianGrid stroke={GRID_COLOR} vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke={AXIS_COLOR}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: GRID_COLOR }}
                  minTickGap={24}
                />
                <YAxis
                  yAxisId="temperature"
                  stroke={AXIS_COLOR}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  yAxisId="vibration"
                  orientation="right"
                  stroke={AXIS_COLOR}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  labelFormatter={historyTooltipLabel}
                  contentStyle={{
                    borderRadius: 8,
                    border: `1px solid ${GRID_COLOR}`,
                    fontSize: 12,
                  }}
                />
                <Line
                  yAxisId="temperature"
                  type="monotone"
                  dataKey="temperature"
                  name="Temperature (°C)"
                  stroke={TEMPERATURE_COLOR}
                  strokeWidth={2}
                  dot={points.length < 30}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="vibration"
                  type="monotone"
                  dataKey="vibration"
                  name="Vibration"
                  stroke={VIBRATION_COLOR}
                  strokeWidth={2}
                  dot={points.length < 30}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          )}
        </div>
      )}
    </Panel>
  );
}
