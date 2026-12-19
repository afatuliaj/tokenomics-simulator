"use client";

import React from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";

interface DayRow {
  day: number;
  month: number;
  green: { price: number; upper: number; lower: number };
  yellow: { price: number; upper: number; lower: number };
  red: { price: number; upper: number; lower: number };
}

interface InjectionMarker {
  id: string;
  month: number;
  tokens_added: number;
  usdc_added: number;
}

function PriceChart({
  data,
  listingPrice,
  totalSupply,
  liquidityInjections = [],
}: {
  data: DayRow[];
  listingPrice: number;
  totalSupply: number;
  liquidityInjections?: InjectionMarker[];
}) {
  // Band edges are clamped so the ribbon always encloses the center line even
  // if a data glitch ever inverts lower/upper
  const band = (s: { price: number; upper: number; lower: number }) => [
    Math.min(s.lower, s.price, s.upper),
    Math.max(s.upper, s.price, s.lower),
  ];
  const chartData = data.map((d) => ({
    day: d.day,
    month: d.month,
    greenPrice: d.green.price,
    greenBand: band(d.green),
    bluePrice: d.yellow.price,
    blueBand: band(d.yellow),
    redPrice: d.red.price,
    redBand: band(d.red),
  }));

  // Y-axis with nice round ticks — domain covers the band extremes, not just
  // the center lines, so the uncertainty ribbons never clip at the chart edge
  const greenHighs = data.map((d) => Math.max(d.green.upper, d.green.price));
  const redLows = data.map((d) => Math.min(d.red.lower, d.red.price));
  const rawMax = Math.max(...greenHighs) * 1.05;
  const rawMin = Math.max(0, Math.min(...redLows) * 0.85);

  // Pick a "nice" step: round to 1, 2, or 5 × 10^n
  const niceStep = (range: number, targetTicks: number) => {
    const rough = range / targetTicks;
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const normalized = rough / pow;
    let nice: number;
    if (normalized <= 1.5) nice = 1;
    else if (normalized <= 3.5) nice = 2;
    else if (normalized <= 7.5) nice = 5;
    else nice = 10;
    return nice * pow;
  };

  const step = niceStep(rawMax - rawMin, 5);
  const yMin = Math.floor(rawMin / step) * step;
  const yMax = Math.ceil(rawMax / step) * step;

  // Generate tick values, skipping the very first (bottom) for FDV to avoid overlap with "Listing Price"
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + step * 0.01; v += step) {
    ticks.push(parseFloat(v.toPrecision(10)));
  }

  // Decimal places = listing price significant decimals + 1
  // e.g. $0.03 → 2 significant decimals → show 3; $0.3 → 1 → show 2; $3 → 0 → show 1
  const listingDecimals = listingPrice >= 1
    ? 0
    : Math.ceil(-Math.log10(listingPrice));
  const priceDecimals = listingDecimals + 1;

  const fmtPrice = (v: number) => `$${v.toFixed(priceDecimals)}`;

  const fmtFdv = (price: number) => {
    const fdv = price * totalSupply;
    if (fdv >= 1e9) return `$${(fdv / 1e9).toFixed(1)}B`;
    if (fdv >= 1e6) return `$${(fdv / 1e6).toFixed(1)}M`;
    if (fdv >= 1e3) return `$${(fdv / 1e3).toFixed(0)}K`;
    return `$${fdv.toFixed(0)}`;
  };

  return (
    <ResponsiveContainer width="100%" height={400}>
      <ComposedChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2e25" />
        <XAxis
          dataKey="day"
          stroke="#8a9b8f"
          fontSize={11}
          ticks={Array.from({ length: 25 }, (_, i) => i * 30)}
          tickFormatter={(day: number) => `M${Math.round(day / 30)}`}
        />
        <YAxis
          yAxisId="price"
          stroke="#8a9b8f"
          fontSize={12}
          domain={[yMin, yMax]}
          ticks={ticks}
          allowDataOverflow={true}
          tickFormatter={fmtPrice}
        />
        <YAxis
          yAxisId="fdv"
          orientation="right"
          stroke="#8a9b8f"
          fontSize={12}
          domain={[yMin, yMax]}
          ticks={ticks.slice(1)}
          allowDataOverflow={true}
          tickFormatter={fmtFdv}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#111916",
            border: "1px solid #1e2e25",
            borderRadius: "8px",
            fontSize: "12px",
          }}
          labelFormatter={(day) => {
            const month = (day / 30).toFixed(1);
            return `Day ${day} (Month ${month})`;
          }}
          formatter={(value) => {
            if (Array.isArray(value)) {
              return [`$${Number(value[0]).toFixed(6)} — $${Number(value[1]).toFixed(6)}`, "Band"];
            }
            return [`$${Number(value).toFixed(6)}`];
          }}
        />
        <Legend />

        <ReferenceLine
          yAxisId="price"
          y={listingPrice}
          stroke="#8a9b8f"
          strokeDasharray="6 4"
        />

        {/* Liquidity injection markers */}
        {liquidityInjections.map((inj) => (
          <ReferenceLine
            key={inj.id}
            yAxisId="price"
            x={inj.month * 30}
            stroke="#ffffff"
            strokeDasharray="4 3"
            strokeOpacity={0.6}
            label={{ value: `+Liq M${inj.month}`, position: "top", fill: "#ffffff", fontSize: 10 }}
          />
        ))}

        {/* Bands */}
        <Area yAxisId="price" dataKey="greenBand" fill="#22c55e" fillOpacity={0.3} stroke="none" name="Optimistic Band" legendType="none" isAnimationActive={false} />
        <Area yAxisId="price" dataKey="blueBand" fill="#3b82f6" fillOpacity={0.3} stroke="none" name="Baseline Band" legendType="none" isAnimationActive={false} />
        <Area yAxisId="price" dataKey="redBand" fill="#ef4444" fillOpacity={0.3} stroke="none" name="Pessimistic Band" legendType="none" isAnimationActive={false} />

        {/* Center lines */}
        <Line yAxisId="price" type="monotone" dataKey="greenPrice" stroke="#22c55e" strokeWidth={2} dot={false} name="Optimistic" isAnimationActive={false} />
        <Line yAxisId="price" type="monotone" dataKey="bluePrice" stroke="#3b82f6" strokeWidth={2} dot={false} name="Baseline" isAnimationActive={false} />
        <Line yAxisId="price" type="monotone" dataKey="redPrice" stroke="#ef4444" strokeWidth={2} dot={false} name="Pessimistic" isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export default React.memo(PriceChart);
