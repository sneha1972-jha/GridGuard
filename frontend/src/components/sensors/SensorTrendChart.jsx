import { Activity } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { Panel } from "../ui/Panel";
import { EmptyState, Skeleton } from "../ui/StateViews";
import { historyTooltipLabel } from "../../lib/sensors";

const GRID_COLOR = "#e1e7ef";
const AXIS_COLOR = "#8494a9";
const LIMIT_COLOR = "#b91c1c";

export function SensorTrendChart({
  title,
  description,
  data,
  dataKey,
  name,
  color,
  limit,
  loading,
}) {
  return (
    <Panel title={title} description={description}>
      {loading ? (
        <div className="p-5">
          <Skeleton className="h-60 w-full" />
        </div>
      ) : data.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No stored readings"
          description="This asset has no stored readings yet."
        />
      ) : (
        <div className="h-64 p-5" role="img" aria-label={`${title}, ${data.length} stored readings`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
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
                stroke={AXIS_COLOR}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                domain={[0, (max) => Math.ceil(Math.max(max, limit) * 1.1)]}
                allowDecimals
              />
              <Tooltip
                labelFormatter={historyTooltipLabel}
                contentStyle={{ borderRadius: 8, border: `1px solid ${GRID_COLOR}`, fontSize: 12 }}
              />
              <ReferenceLine
                y={limit}
                stroke={LIMIT_COLOR}
                strokeDasharray="4 4"
                label={{ value: `limit ${limit}`, position: "insideTopRight", fontSize: 11, fill: LIMIT_COLOR }}
              />
              <Line
                type="monotone"
                dataKey={dataKey}
                name={name}
                stroke={color}
                strokeWidth={2}
                dot={data.length < 30}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}
