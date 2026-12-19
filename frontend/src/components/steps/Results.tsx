"use client";

import { useEffect, useMemo, useState } from "react";
import { useSimulatorStore } from "@/store/simulator";
import NavButtons from "@/components/NavButtons";
import PriceChart from "@/components/charts/PriceChart";
import EmissionsStackedChart, {
  computeEmissionsSchedule,
  monthlyUnlockForAllocation,
} from "@/components/charts/EmissionsStackedChart";
import PressureChart from "@/components/charts/PressureChart";
import SustainPressureChart from "@/components/charts/SustainPressureChart";
import TeamRevenueChart from "@/components/charts/TeamRevenueChart";
import LiquidityInjectionPanel from "@/components/LiquidityInjectionPanel";
import ChartWatermark from "@/components/ChartWatermark";

export default function Results() {
  const {
    totalSupply,
    listingPrice,
    allocations,
    monthlyBuyers,
    avgSpendPerBuyer,
    userGrowthRate,
    launchBuyPressurePct,
    teamBuyMonth1,
    teamBuyMonth2,
    teamBuyMonth3,
    simulationMonths,
    setSimulationMonths,
    result,
    setResult,
    isSimulating,
    setIsSimulating,
    prevStep,
    liquidityInjections,
    showInjectionPanel,
    setShowInjectionPanel,
  } = useSimulatorStore();

  const [error, setError] = useState<string | null>(null);

  const runSimulation = async () => {
    const store = useSimulatorStore.getState();
    store.setIsSimulating(true);
    setError(null);

    const liqAlloc = store.allocations.find((a) => a.id === "liquidity");

    const body = {
      total_supply: store.totalSupply,
      listing_price: store.listingPrice,
      allocations: store.allocations.map((a) => ({
        name: a.name,
        percent: a.percent,
        tge_unlock: a.tge_unlock,
        cliff_months: a.cliff_months,
        vesting_months: a.vesting_months,
        is_sell_pressure: a.is_sell_pressure,
      })),
      liquidity_allocation_percent: liqAlloc?.percent || 5,
      monthly_buyers: store.monthlyBuyers,
      avg_spend_per_buyer: store.avgSpendPerBuyer,
      user_growth_rate: store.userGrowthRate,
      simulation_months: store.simulationMonths,
      launch_buy_pressure_usd: store.totalSupply * store.listingPrice * (store.launchBuyPressurePct / 100),
      team_buy_month_1: store.teamBuyMonth1,
      team_buy_month_2: store.teamBuyMonth2,
      team_buy_month_3: store.teamBuyMonth3,
      liquidity_injections: store.liquidityInjections
        .filter((i) => i.month < store.simulationMonths)
        .map((i) => ({
          month: i.month + 1,
          tokens_added: i.tokens_added,
          usdc_added: i.usdc_added,
          usdc_added_green: i.usdc_added_green,
          usdc_added_red: i.usdc_added_red,
        })),
    };

    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      useSimulatorStore.getState().setResult(data);
    } catch (err) {
      console.error("Simulation failed:", err);
      setError(err instanceof Error ? err.message : "Simulation failed. Please try again.");
    } finally {
      useSimulatorStore.getState().setIsSimulating(false);
    }
  };

  useEffect(() => {
    runSimulation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const worstScenario = result?.scenarios.find((s) => s.color === "red");

  const emissionsData = useMemo(
    () => computeEmissionsSchedule(allocations, totalSupply, simulationMonths),
    [allocations, totalSupply, simulationMonths]
  );

  // Monthly revenue if the Team and Ecosystem tranches sold their unlocks at
  // the baseline simulated price for that month
  const teamRevenueData = useMemo(() => {
    if (!result) return [];
    const rows = [];
    for (let m = 1; m <= simulationMonths; m++) {
      const dayIdx = Math.min(m * 30, result.daily_data.length - 1);
      const price = result.daily_data[dayIdx]?.yellow.price ?? result.listing_price;
      let teamTokens = 0;
      let ecosystemTokens = 0;
      for (const alloc of allocations) {
        const nameLower = alloc.name.toLowerCase();
        if (nameLower === "team") {
          teamTokens += monthlyUnlockForAllocation(alloc, totalSupply, m);
        } else if (nameLower === "ecosystem") {
          ecosystemTokens += monthlyUnlockForAllocation(alloc, totalSupply, m);
        }
      }
      rows.push({
        name: `M${m - 1}`,
        team: teamTokens * price,
        ecosystem: ecosystemTokens * price,
      });
    }
    return rows;
  }, [result, allocations, totalSupply, simulationMonths]);

  return (
    <div className="max-w-6xl mx-auto w-full">
      <h1 className="text-3xl font-bold mb-2">Simulation Results</h1>
      <p className="text-sg-muted mb-4">
        Hypothetical price impact based on your inputs and the constant product
        market maker model.
      </p>

      {error && (
        <div className="border border-red-400/30 rounded-xl p-6 mb-6 text-center">
          <p className="text-red-400 font-semibold mb-2">Simulation Failed</p>
          <p className="text-sm text-sg-muted mb-4">{error}</p>
          <button
            onClick={runSimulation}
            className="px-4 py-2 bg-sg-green hover:bg-sg-green-light text-white rounded-lg text-sm transition-colors"
          >
            Retry Simulation
          </button>
        </div>
      )}

      {result && (
        <>
          {/* Metric cards */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="border border-sg-border rounded-xl p-5">
              <p className="text-xs text-sg-muted mb-1">LISTING PRICE</p>
              <p className="text-2xl font-bold">
                ${result.listing_price.toFixed(4)}
              </p>
              <p className="text-xs text-sg-muted">
                FDV: ${result.fdv.toLocaleString()}
              </p>
            </div>
            <div className="border border-red-400/30 rounded-xl p-5">
              <p className="text-xs text-sg-muted mb-1">
                MAX DRAWDOWN (PESSIMISTIC)
              </p>
              <p className="text-2xl font-bold text-red-400">
                {worstScenario?.max_drawdown_pct.toFixed(1)}%
              </p>
              <p className="text-xs text-sg-muted">
                Worst at month {worstScenario?.worst_drawdown_month}
              </p>
            </div>
            <div className="border border-sg-accent/30 rounded-xl p-5">
              <p className="text-xs text-sg-muted mb-1">
                TOTAL BUY PRESSURE
              </p>
              <p className="text-2xl font-bold text-sg-accent">
                ${result.total_buy_pressure_usd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
              <p className="text-xs text-sg-muted">
                Over {simulationMonths} months
              </p>
            </div>
          </div>

          {/* Strategic insight */}
          <div className="border border-red-400/30 rounded-xl p-6 mb-8">
            <h3 className="font-semibold mb-2">Strategic Insight</h3>
            <StrategicInsight result={result} months={simulationMonths} />
          </div>

            {/* Duration selector */}
            <div className="flex items-center gap-3 mb-4">
              <label className="text-sm text-sg-muted">Simulation Duration:</label>
              <select
                value={simulationMonths}
                onChange={(e) => {
                  setSimulationMonths(Number(e.target.value));
                  setTimeout(runSimulation, 0);
                }}
                className="bg-sg-input border border-sg-border rounded-lg px-3 py-2 text-sm text-sg-text focus:border-sg-green focus:outline-none"
              >
                {[6, 12, 18, 24].map((m) => (
                  <option key={m} value={m}>
                    {m} months
                  </option>
                ))}
              </select>
              {isSimulating && (
                <span className="text-sm text-sg-accent animate-pulse">
                  Running simulation...
                </span>
              )}
            </div>

          {/* Price chart */}
          <div className="relative overflow-hidden border border-sg-border rounded-xl p-6 mb-6">
            <ChartWatermark />
            <div className="flex items-start justify-between mb-1">
              <div>
                <h2 className="font-semibold">Price Impact Simulation</h2>
                <p className="text-xs text-sg-muted mb-2">
                  Three sell-through scenarios with growth rate uncertainty bands (&plusmn;3%).
                </p>
                <p className="text-xs text-sg-muted mb-4">
                  <span className="text-blue-400">Blue</span> = baseline scenario &middot;{" "}
                  <span className="text-green-400">Green</span> = more optimistic &middot;{" "}
                  <span className="text-red-400">Red</span> = more pessimistic
                </p>
              </div>
              <button
                onClick={() => setShowInjectionPanel(!showInjectionPanel)}
                className="px-4 py-2 bg-amber-500/20 border border-amber-400 text-amber-400 rounded-lg text-sm hover:bg-amber-500/30 transition-colors flex-shrink-0"
              >
                {showInjectionPanel ? "Hide Liquidity" : "Add Liquidity"}
              </button>
            </div>
            <PriceChart
              data={result.daily_data}
              listingPrice={result.listing_price}
              totalSupply={totalSupply}
              liquidityInjections={liquidityInjections}
            />
          </div>

          {/* Liquidity Injection Panel */}
          {showInjectionPanel && (
            <LiquidityInjectionPanel
              dailyData={result.daily_data}
              simulationMonths={simulationMonths}
              initialPoolX={result.initial_pool_x}
              initialPoolY={result.initial_pool_y}
              onRerun={runSimulation}
            />
          )}

          {/* Sell vs Buy pressure */}
          <div className="relative overflow-hidden border border-sg-border rounded-xl p-6 mb-6">
            <ChartWatermark />
            <h2 className="font-semibold mb-1">Monthly Buy & Sell Pressure</h2>
            <p className="text-xs text-sg-muted mb-4">
              <span className="text-green-400">Buy</span> in USD (left axis) &middot;{" "}
              <span className="text-red-400">Sell</span> in tokens (right axis)
            </p>
            <PressureChart data={result.daily_data} />
          </div>

          {/* Necessary buy pressure to sustain price */}
          <div className="relative overflow-hidden border border-sg-border rounded-xl p-6 mb-6">
            <ChartWatermark />
            <h2 className="font-semibold mb-1">Necessary Buy Pressure to Sustain Price</h2>
            <p className="text-xs text-sg-muted mb-4">
              Dollars of demand required each month to absorb 100% of unlocking
              tokens at the listing price.
            </p>
            <SustainPressureChart
              data={result.daily_data}
              listingPrice={result.listing_price}
            />
          </div>

          {/* Team token sale revenue */}
          <div className="relative overflow-hidden border border-sg-border rounded-xl p-6 mb-6">
            <ChartWatermark />
            <h2 className="font-semibold mb-1">Team Token Sale Revenue</h2>
            <p className="text-xs text-sg-muted mb-4">
              Potential monthly revenue if the{" "}
              <span className="text-red-400">Team</span> and{" "}
              <span className="text-yellow-400">Ecosystem</span> tranches sold
              their unlocks at the baseline simulated price.
            </p>
            <TeamRevenueChart data={teamRevenueData} />
          </div>

          {/* Supply chart */}
          <div className="relative overflow-hidden border border-sg-border rounded-xl p-6 mb-6">
            <ChartWatermark />
            <h2 className="font-semibold mb-1">Cumulative Circulating Supply</h2>
            <p className="text-xs text-sg-muted mb-4">
              Token emissions by category, stacked month by month.
            </p>
            <EmissionsStackedChart data={emissionsData} />
          </div>

        </>
      )}

      <NavButtons onBack={prevStep} showBack={true} />
    </div>
  );
}

function StrategicInsight({
  result,
  months,
}: {
  result: NonNullable<ReturnType<typeof useSimulatorStore.getState>["result"]>;
  months: number;
}) {
  const red = result.scenarios.find((s) => s.color === "red")!;
  const baseline = result.scenarios.find((s) => s.color === "yellow")!;

  // Find first day where baseline price exceeds listing price (after initial dip)
  const dailyData = result.daily_data;
  let recoveryMonth: number | null = null;
  let foundDip = false;
  for (let i = 1; i < dailyData.length; i++) {
    if (dailyData[i].yellow.price < result.listing_price) foundDip = true;
    if (foundDip && dailyData[i].yellow.price >= result.listing_price) {
      recoveryMonth = Math.ceil(dailyData[i].month);
      break;
    }
  }

  return (
    <div className="text-sm text-sg-muted space-y-3">
      <p>
        In the <strong className="text-blue-400">Baseline</strong> scenario,
        your token price could see a maximum drawdown of{" "}
        <strong className="text-blue-400">
          {baseline.max_drawdown_pct.toFixed(1)}%
        </strong>{" "}
        from listing price in month {Math.round(baseline.worst_drawdown_month)}. In the{" "}
        <strong className="text-red-400">Pessimistic</strong> scenario, that
        worsens to{" "}
        <strong className="text-red-400">
          {red.max_drawdown_pct.toFixed(1)}%
        </strong>
        , which, given current market conditions, is more probable.
      </p>
      {recoveryMonth !== null ? (
        <p>
          On the plus side, it takes you{" "}
          <strong className="text-sg-accent">
            {recoveryMonth} month{recoveryMonth !== 1 ? "s" : ""}
          </strong>{" "}
          to get the token above listing price after its initial dip, assuming
          your growth rate is accurate and doesn&apos;t plateau.
        </p>
      ) : (
        <p>
          Based on current inputs, the token does not recover above listing
          price within {months} months. Consider increasing token utility,
          reducing TGE unlock percentages, or extending vesting cliffs.
        </p>
      )}
    </div>
  );
}
