"use client";

import React from "react";
import {
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface DayRow {
  day: number;
  month: number;
  tokens_unlocked: number;
  buy_pressure_usd: number;
}

function PressureChart({
  data,
}: {
  data: DayRow[];
}) {
  // Aggregate daily data into monthly buckets
  // Buy pressure = $ flowing into token buys
  // Sell pressure = number of tokens being sold
  const monthlyBuckets: Record<number, { sellTokens: number; buyUsd: number }> = {};
  for (const d of data) {
    const m = Math.ceil(d.day / 30);
    if (m === 0) continue;
    if (!monthlyBuckets[m]) monthlyBuckets[m] = { sellTokens: 0, buyUsd: 0 };
    monthlyBuckets[m].sellTokens += d.tokens_unlocked;
    monthlyBuckets[m].buyUsd += d.buy_pressure_usd;
  }

  const chartData = Object.entries(monthlyBuckets).map(([m, v]) => ({
    name: `M${Number(m) - 1}`,
    buy: v.buyUsd,
    sell: v.sellTokens,
  }));

  const fmtUsd = (v: number) => {
    const abs = Math.abs(v);
    if (abs >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
    if (abs >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
    return `$${v.toFixed(0)}`;
  };

  const fmtTokens = (v: number) => {
    const abs = Math.abs(v);
    if (abs >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
    if (abs >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
    return v.toFixed(0);
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2e25" />
        <XAxis dataKey="name" stroke="#8a9b8f" fontSize={11} />
        <YAxis
          yAxisId="usd"
          orientation="left"
          stroke="#22c55e"
          fontSize={12}
          tickFormatter={fmtUsd}
          label={{ value: "Buy ($)", angle: -90, position: "insideLeft", fill: "#22c55e", fontSize: 11 }}
        />
        <YAxis
          yAxisId="tokens"
          orientation="right"
          stroke="#ef4444"
          fontSize={12}
          tickFormatter={fmtTokens}
          label={{ value: "Sell (tokens)", angle: 90, position: "insideRight", fill: "#ef4444", fontSize: 11 }}
        />
        <Tooltip
          contentStyle={{ backgroundColor: "#111916", border: "1px solid #1e2e25", borderRadius: "8px", fontSize: "12px" }}
          formatter={(value, name) => {
            const v = Number(value);
            if (name === "Buy Pressure") {
              return [fmtUsd(v), name];
            }
            return [`${fmtTokens(v)} tokens`, name];
          }}
        />
        <Legend />
        <Bar yAxisId="usd" dataKey="buy" fill="#22c55e" fillOpacity={0.7} name="Buy Pressure" isAnimationActive={false} />
        <Bar yAxisId="tokens" dataKey="sell" fill="#ef4444" fillOpacity={0.7} name="Sell Pressure" isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export default React.memo(PressureChart);
