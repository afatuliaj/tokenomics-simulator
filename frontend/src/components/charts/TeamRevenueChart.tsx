"use client";

import React from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export interface TeamRevenueRow {
  name: string;
  team: number;
  ecosystem: number;
}

const CUMULATIVE_GREEN = "#22c55e";

const fmtUsd = (v: number) => {
  const abs = Math.abs(v);
  if (abs >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
};

function TeamRevenueChart({ data }: { data: TeamRevenueRow[] }) {
  const hasRevenue = data.some((r) => r.team > 0 || r.ecosystem > 0);
  if (!hasRevenue) {
    return (
      <div className="h-[300px] flex items-center justify-center text-sm text-sg-muted italic">
        No Team or Ecosystem tokens unlock within the simulation window, so
        there is no sale revenue to display.
      </div>
    );
  }

  let running = 0;
  const chartData = data.map((r) => {
    running += r.team + r.ecosystem;
    return { ...r, cumulative: running };
  });

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2e25" />
        <XAxis dataKey="name" stroke="#8a9b8f" fontSize={11} />
        <YAxis
          yAxisId="monthly"
          orientation="left"
          stroke="#8a9b8f"
          fontSize={12}
          tickFormatter={fmtUsd}
        />
        <YAxis
          yAxisId="cumulative"
          orientation="right"
          stroke={CUMULATIVE_GREEN}
          fontSize={12}
          tickFormatter={fmtUsd}
          label={{
            value: "Cumulative ($)",
            angle: 90,
            position: "insideRight",
            fill: CUMULATIVE_GREEN,
            fontSize: 11,
          }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#111916",
            border: "1px solid #1e2e25",
            borderRadius: "8px",
            fontSize: "12px",
          }}
          formatter={(value, name) => [fmtUsd(Number(value)), name]}
        />
        <Legend />
        <Bar yAxisId="monthly" dataKey="team" stackId="a" fill="#ef4444" fillOpacity={0.85} name="Team" isAnimationActive={false} />
        <Bar yAxisId="monthly" dataKey="ecosystem" stackId="a" fill="#eab308" fillOpacity={0.85} name="Ecosystem" isAnimationActive={false} />
        <Line
          yAxisId="cumulative"
          type="monotone"
          dataKey="cumulative"
          stroke={CUMULATIVE_GREEN}
          strokeWidth={2.5}
          dot={false}
          name="Cumulative Revenue"
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export default React.memo(TeamRevenueChart);
