"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface MonthlyEmissions {
  month: number;
  investors: number;
  teamTreasury: number;
  ecosystem: number;
  other: number;
  liquidity: number;
}

interface Props {
  data: MonthlyEmissions[];
}

// Category colors — shared language with the allocation-page dots
export const CATEGORY_COLORS = {
  investors: "#22c55e",
  teamTreasury: "#ef4444",
  ecosystem: "#eab308",
  other: "#3b82f6",
  liquidity: "#6b7280",
} as const;

const CATEGORY_LABELS: Record<string, string> = {
  investors: "Investors",
  teamTreasury: "Team & Treasury",
  ecosystem: "Ecosystem & Airdrop",
  other: "Other",
  liquidity: "Liquidity",
};

// Display order for legend + tooltip (top of stack first)
const DISPLAY_ORDER = ["investors", "teamTreasury", "ecosystem", "other", "liquidity"];

const fmt = (v: number) =>
  v >= 1e9
    ? `${(v / 1e9).toFixed(1)}B`
    : v >= 1e6
      ? `${(v / 1e6).toFixed(1)}M`
      : v >= 1e3
        ? `${(v / 1e3).toFixed(0)}K`
        : v.toLocaleString();

function EmissionsStackedChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart data={data} barCategoryGap="15%">
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2e25" />
        <XAxis
          dataKey="month"
          stroke="#8a9b8f"
          fontSize={11}
          tickFormatter={(m: number) => `M${m}`}
        />
        <YAxis stroke="#8a9b8f" fontSize={12} tickFormatter={fmt} />
        <Tooltip
          contentStyle={{
            backgroundColor: "#111916",
            border: "1px solid #1e2e25",
            borderRadius: "8px",
            fontSize: "12px",
          }}
          labelFormatter={(m) => `Month ${m}`}
          formatter={(value, name) => [fmt(Number(value)), name]}
          itemSorter={(item) =>
            DISPLAY_ORDER.indexOf(String(item.dataKey))
          }
        />
        <Legend
          content={() => (
            <ul
              style={{
                display: "flex",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: "4px 16px",
                listStyle: "none",
                margin: 0,
                padding: "8px 0 0",
              }}
            >
              {DISPLAY_ORDER.map((key) => {
                const color = CATEGORY_COLORS[key as keyof typeof CATEGORY_COLORS];
                return (
                  <li
                    key={key}
                    style={{
                      color,
                      fontSize: 14,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        backgroundColor: color,
                        display: "inline-block",
                      }}
                    />
                    {CATEGORY_LABELS[key]}
                  </li>
                );
              })}
            </ul>
          )}
        />
        {/* Render order = stack order, bottom first: liquidity sits at the base.
            Animations off: rAF-driven entry animations leave charts stuck empty
            when mounted in a hidden/background window */}
        <Bar dataKey="liquidity" stackId="a" fill={CATEGORY_COLORS.liquidity} name="Liquidity" isAnimationActive={false} />
        <Bar dataKey="other" stackId="a" fill={CATEGORY_COLORS.other} name="Other" isAnimationActive={false} />
        <Bar dataKey="ecosystem" stackId="a" fill={CATEGORY_COLORS.ecosystem} name="Ecosystem & Airdrop" isAnimationActive={false} />
        <Bar dataKey="teamTreasury" stackId="a" fill={CATEGORY_COLORS.teamTreasury} name="Team & Treasury" isAnimationActive={false} />
        <Bar dataKey="investors" stackId="a" fill={CATEGORY_COLORS.investors} name="Investors" isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default React.memo(EmissionsStackedChart);

interface AllocationConfig {
  name: string;
  percent: number;
  tge_unlock: number;
  cliff_months: number;
  vesting_months: number;
  is_sell_pressure: boolean;
}

// Tokens unlocking from a single allocation in a given trading month
// (mirrors engine/simulator.py _alloc_unlock_for_month)
export function monthlyUnlockForAllocation(
  alloc: AllocationConfig,
  totalSupply: number,
  month: number
): number {
  const tokensAllocated = (totalSupply * alloc.percent) / 100;
  if (month === 1) {
    return (tokensAllocated * alloc.tge_unlock) / 100;
  }
  if (
    alloc.vesting_months > 0 &&
    month > alloc.cliff_months + 1 &&
    month <= alloc.cliff_months + 1 + alloc.vesting_months
  ) {
    const remaining = tokensAllocated * (1 - alloc.tge_unlock / 100);
    return remaining / alloc.vesting_months;
  }
  return 0;
}

// Client-side utility: compute cumulative emissions by category from allocation configs
export function computeEmissionsSchedule(
  allocations: AllocationConfig[],
  totalSupply: number,
  months: number = 24
): MonthlyEmissions[] {
  const INVESTOR_NAMES = new Set(["seed investors", "strategic investors", "public investors"]);
  const TEAM_TREASURY_NAMES = new Set(["team", "treasury"]);
  const ECOSYSTEM_NAMES = new Set(["ecosystem", "airdrop"]);

  let cumInvestors = 0;
  let cumTeamTreasury = 0;
  let cumEcosystem = 0;
  let cumOther = 0;
  let cumLiquidity = 0;

  const result: MonthlyEmissions[] = [];

  for (let m = 1; m <= months; m++) {
    for (const alloc of allocations) {
      if (!alloc.is_sell_pressure) {
        // Liquidity: deployed into the pool in full at TGE
        if (m === 1) {
          cumLiquidity += (totalSupply * alloc.percent) / 100;
        }
        continue;
      }

      const unlock = monthlyUnlockForAllocation(alloc, totalSupply, m);

      const nameLower = alloc.name.toLowerCase();
      if (INVESTOR_NAMES.has(nameLower)) {
        cumInvestors += unlock;
      } else if (TEAM_TREASURY_NAMES.has(nameLower)) {
        cumTeamTreasury += unlock;
      } else if (ECOSYSTEM_NAMES.has(nameLower)) {
        cumEcosystem += unlock;
      } else {
        cumOther += unlock;
      }
    }

    result.push({
      month: m,
      investors: cumInvestors,
      teamTreasury: cumTeamTreasury,
      ecosystem: cumEcosystem,
      other: cumOther,
      liquidity: cumLiquidity,
    });
  }

  return result;
}
