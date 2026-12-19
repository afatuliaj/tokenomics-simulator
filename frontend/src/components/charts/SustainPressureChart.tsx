"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface DayRow {
  day: number;
  tokens_unlocked: number;
}

const fmtUsd = (v: number) => {
  const abs = Math.abs(v);
  if (abs >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
};

function SustainPressureChart({
  data,
  listingPrice,
}: {
  data: DayRow[];
  listingPrice: number;
}) {
  // Aggregate daily unlocks into monthly buckets, valued at listing price
  const monthlyTokens: Record<number, number> = {};
  for (const d of data) {
    const m = Math.ceil(d.day / 30);
    if (m === 0) continue;
    monthlyTokens[m] = (monthlyTokens[m] || 0) + d.tokens_unlocked;
  }

  const chartData = Object.entries(monthlyTokens).map(([m, tokens]) => ({
    name: `M${Number(m) - 1}`,
    usd: tokens * listingPrice,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2e25" />
        <XAxis dataKey="name" stroke="#8a9b8f" fontSize={11} />
        <YAxis stroke="#8a9b8f" fontSize={12} tickFormatter={fmtUsd} />
        <Tooltip
          contentStyle={{
            backgroundColor: "#111916",
            border: "1px solid #1e2e25",
            borderRadius: "8px",
            fontSize: "12px",
          }}
          formatter={(value) => [fmtUsd(Number(value)), "Required Buy Pressure"]}
        />
        <Bar dataKey="usd" fill="#22c55e" fillOpacity={0.7} name="Required Buy Pressure" isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default React.memo(SustainPressureChart);
