"use client";

import { useMemo } from "react";
import { useSimulatorStore } from "@/store/simulator";
import NavButtons from "@/components/NavButtons";
import EmissionsStackedChart, { computeEmissionsSchedule } from "@/components/charts/EmissionsStackedChart";
import ChartWatermark from "@/components/ChartWatermark";

// Category dot colors — must match the Cumulative Circulating Supply chart series
const CIRCLE_COLORS: Record<string, string> = {
  seed: "#22c55e",
  strategic: "#22c55e",
  public: "#22c55e",
  team: "#ef4444",
  treasury: "#ef4444",
  ecosystem: "#eab308",
  airdrop: "#eab308",
  other: "#3b82f6",
  liquidity: "#6b7280",
};
const INACTIVE_CIRCLE = "#374151"; // darker gray for tranches at 0%

export default function Allocations() {
  const {
    allocations,
    selectedAllocationId,
    selectAllocation,
    updateAllocation,
    totalSupply,
    listingPrice,
    prevStep,
    nextStep,
  } = useSimulatorStore();

  const totalPercent = allocations.reduce((sum, a) => sum + a.percent, 0);
  const selected = allocations.find((a) => a.id === selectedAllocationId);
  const isLiquidity = selected?.id === "liquidity";

  // Liquidity pool calculations
  const liqTokens = totalSupply * (selected?.percent || 0) / 100;
  const poolTokens = liqTokens * 0.33;
  const poolUSDC = poolTokens * listingPrice;
  const poolK = poolTokens * poolUSDC;

  const isValid = Math.abs(totalPercent - 100) < 0.1;

  const emissionsData = useMemo(
    () => computeEmissionsSchedule(allocations, totalSupply, 24),
    [allocations, totalSupply]
  );

  return (
    <div className="max-w-5xl mx-auto w-full">
      <h1 className="text-3xl font-bold mb-2">Allocations & Vesting</h1>
      <p className="text-sg-muted mb-6">
        Define who gets tokens and when they unlock.
      </p>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium">TOTAL ALLOCATION</span>
          <span
            className={`text-sm font-semibold ${
              isValid ? "text-sg-accent" : "text-red-400"
            }`}
          >
            {totalPercent.toFixed(1)}%
          </span>
        </div>
        <div className="w-full bg-sg-card rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${
              isValid ? "bg-sg-accent" : totalPercent > 100 ? "bg-red-400" : "bg-yellow-400"
            }`}
            style={{ width: `${Math.min(totalPercent, 100)}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-5 gap-6">
        {/* Left panel: category list */}
        <div className="col-span-2 space-y-1">
          {allocations.map((alloc) => {
            const inactive = alloc.percent === 0;
            return (
              <button
                key={alloc.id}
                onClick={() => selectAllocation(alloc.id)}
                className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                  selectedAllocationId === alloc.id
                    ? "border-sg-green bg-sg-card"
                    : "border-transparent hover:bg-sg-card"
                } ${inactive ? "opacity-40" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: inactive
                          ? INACTIVE_CIRCLE
                          : CIRCLE_COLORS[alloc.id] ?? "#6b7280",
                      }}
                    />
                    <span className="text-sm font-medium">{alloc.name}</span>
                  </div>
                  <span className="text-sm text-sg-muted">{alloc.percent}%</span>
                </div>
                <div className="text-xs text-sg-muted mt-1 ml-5">
                  {alloc.id === "liquidity" ? (
                    "Pool asset"
                  ) : (
                    <>
                      Cliff: {alloc.cliff_months}m &middot; Vest: {alloc.vesting_months}m
                      {alloc.is_sell_pressure && (
                        <span className="ml-2 text-red-400">Sell Pressure</span>
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right panel: config */}
        <div className="col-span-3 border border-sg-border rounded-xl p-6">
          {selected ? (
            <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">{selected.name}</h2>
                {selected.is_sell_pressure && (
                  <span className="text-xs bg-red-400/20 text-red-400 px-3 py-1 rounded-full">
                    Sell Pressure
                  </span>
                )}
                {!selected.is_sell_pressure && (
                  <span className="text-xs bg-sg-accent/20 text-sg-accent px-3 py-1 rounded-full">
                    Pool Asset
                  </span>
                )}
              </div>

              {isLiquidity ? (
                /* Liquidity special UI */
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-sg-muted block mb-1">
                      ALLOCATION (%)
                    </label>
                    <input
                      type="number"
                      value={selected.percent || ""}
                      placeholder="0"
                      onChange={(e) =>
                        updateAllocation(selected.id, {
                          percent: Number(e.target.value),
                        })
                      }
                      className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none placeholder:italic placeholder:text-gray-600"
                    />
                  </div>
                  <div className="bg-sg-card border border-sg-border rounded-lg p-4 space-y-2">
                    <p className="text-xs text-sg-muted">Pool Initialization (33% of allocation)</p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-sg-muted">Tokens in pool (x):</span>
                        <p className="font-medium text-sg-accent">
                          {poolTokens.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </p>
                      </div>
                      <div>
                        <span className="text-sg-muted">USDC in pool (y):</span>
                        <p className="font-medium text-sg-accent">
                          ${poolUSDC.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <span className="text-sg-muted">Constant product (k):</span>
                        <p className="font-medium text-sg-accent">
                          {poolK.toExponential(4)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Standard allocation UI */
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-sg-muted block mb-1">
                        ALLOCATION (%)
                      </label>
                      <input
                        type="number"
                        value={selected.percent || ""}
                        placeholder="0"
                        onChange={(e) =>
                          updateAllocation(selected.id, {
                            percent: Number(e.target.value),
                          })
                        }
                        className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none placeholder:italic placeholder:text-gray-600"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-sg-muted block mb-1">
                        TGE UNLOCK (%)
                      </label>
                      <input
                        type="number"
                        value={selected.tge_unlock || ""}
                        placeholder="0"
                        onChange={(e) =>
                          updateAllocation(selected.id, {
                            tge_unlock: Number(e.target.value),
                          })
                        }
                        className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none placeholder:italic placeholder:text-gray-600"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-sg-muted block mb-1">
                        CLIFF (MONTHS)
                      </label>
                      <input
                        type="number"
                        value={selected.cliff_months || ""}
                        placeholder="0"
                        onChange={(e) =>
                          updateAllocation(selected.id, {
                            cliff_months: Number(e.target.value),
                          })
                        }
                        className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none placeholder:italic placeholder:text-gray-600"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-sg-muted block mb-1">
                        VESTING DURATION (MONTHS)
                      </label>
                      <input
                        type="number"
                        value={selected.vesting_months || ""}
                        placeholder="0"
                        onChange={(e) =>
                          updateAllocation(selected.id, {
                            vesting_months: Number(e.target.value),
                          })
                        }
                        className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none placeholder:italic placeholder:text-gray-600"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-sg-muted">Select a category to configure.</p>
          )}
        </div>
      </div>

      {/* Cumulative Emissions Preview */}
      <div className="relative overflow-hidden border border-sg-border rounded-xl p-6 mt-8">
        <ChartWatermark />
        <h2 className="font-semibold mb-1">Cumulative Circulating Supply</h2>
        <p className="text-xs text-sg-muted mb-4">
          Projected token emissions by category over 24 months based on your vesting schedules.
        </p>
        <EmissionsStackedChart data={emissionsData} />
      </div>

      <NavButtons
        onBack={prevStep}
        onNext={nextStep}
        nextDisabled={!isValid}
        nextLabel="Next Step"
      />
    </div>
  );
}
