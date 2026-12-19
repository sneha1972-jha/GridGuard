import { ScatterChart as ScatterIcon } from "lucide-react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { Panel } from "../ui/Panel";
import { EmptyState, Skeleton } from "../ui/StateViews";
import { TEMPERATURE_LIMIT, VIBRATION_LIMIT, aiStatusOf, formatScore } from "../../lib/sensors";
import { formatStatus } from "../../lib/status";

const GRID_COLOR = "#e1e7ef";
const AXIS_COLOR = "#8494a9";
const LIMIT_COLOR = "#b91c1c";

// Drawn in this order, so analysed points sit on top of unanalysed readings
// that share the same values.
const SERIES = [
  { status: "NOT_ANALYSED", name: "Not analysed", color: "#8494a9" },
  { status: "NORMAL", name: "Normal", color: "#15803d" },
  { status: "ANOMALY", name: "Anomaly", color: "#b91c1c" },
];

function PointTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const sensor = payload[0].payload;
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-sm">
      <span className="font-medium text-ink">{sensor.asset?.name ?? "Unknown Asset"}</span>
      <span className="font-mono text-ink-subtle">sensor #{sensor.id}</span>
      <span className="font-mono text-ink tabular">
        {sensor.temperature} °C · vib {sensor.vibration} · pres {sensor.pressure ?? "N/A"}
      </span>
      <span className="text-ink-muted">
        {formatStatus(aiStatusOf(sensor))} · score {formatScore(sensor.anomalyScore)}
      </span>
    </div>
  );
}

export function StoredReadingsScatter({ sensors, loading }) {
  const points = sensors.filter((s) => s.temperature != null && s.vibration != null);

  return (
    <Panel
      title="Stored readings by prediction"
      description={`Temperature against vibration for every stored reading, coloured by the prediction saved with it. Dashed lines mark the ${TEMPERATURE_LIMIT} °C and ${VIBRATION_LIMIT} vibration alert limits.`}
    >
      {loading ? (
        <div className="p-5">
          <Skeleton className="h-64 w-full" />
        </div>
      ) : points.length === 0 ? (
        <EmptyState
          icon={ScatterIcon}
          title="No readings to plot"
          description="Points appear once the backend stores sensor readings."
        />
      ) : (
        <div className="flex flex-col gap-3 p-5">
          <ul className="flex flex-wrap gap-4 text-xs text-ink-muted" aria-label="Legend">
            {SERIES.map((series) => (
              <li key={series.status} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: series.color }}
                />
                {series.name}
                <span className="font-mono tabular text-ink-subtle">
                  {points.filter((s) => aiStatusOf(s) === series.status).length}
                </span>
              </li>
            ))}
          </ul>
          <div
            className="h-72"
            role="img"
            aria-label={`Scatter plot of ${points.length} stored readings, temperature against vibration`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 16, bottom: 16, left: -4 }}>
                <CartesianGrid stroke={GRID_COLOR} />
                <XAxis
                  type="number"
                  dataKey="temperature"
                  name="Temperature"
                  unit=" °C"
                  stroke={AXIS_COLOR}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: GRID_COLOR }}
                  domain={["auto", (max) => Math.max(max, TEMPERATURE_LIMIT) + 5]}
                  label={{ value: "Temperature (°C)", position: "insideBottom", offset: -8, fontSize: 11, fill: AXIS_COLOR }}
                />
                <YAxis
                  type="number"
                  dataKey="vibration"
                  name="Vibration"
                  stroke={AXIS_COLOR}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, (max) => Math.ceil(Math.max(max, VIBRATION_LIMIT) * 1.15)]}
                  allowDecimals
                />
                <Tooltip content={<PointTooltip />} cursor={{ strokeDasharray: "3 3" }} />
                <ReferenceLine x={TEMPERATURE_LIMIT} stroke={LIMIT_COLOR} strokeDasharray="4 4" />
                <ReferenceLine y={VIBRATION_LIMIT} stroke={LIMIT_COLOR} strokeDasharray="4 4" />
                {SERIES.map((series) => (
                  <Scatter
                    key={series.status}
                    name={series.name}
                    data={points.filter((s) => aiStatusOf(s) === series.status)}
                    fill={series.color}
                    fillOpacity={series.status === "NOT_ANALYSED" ? 0.6 : 0.9}
                    isAnimationActive={false}
                  />
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </Panel>
  );
}
