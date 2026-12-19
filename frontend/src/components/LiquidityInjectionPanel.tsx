"use client";

import { useState } from "react";
import { useSimulatorStore, type SimulationResult } from "@/store/simulator";

export default function LiquidityInjectionPanel({
  dailyData,
  simulationMonths,
  initialPoolX,
  initialPoolY,
  onRerun,
}: {
  dailyData: SimulationResult["daily_data"];
  simulationMonths: number;
  initialPoolX: number;
  initialPoolY: number;
  onRerun: () => void;
}) {
  const {
    liquidityInjections,
    addLiquidityInjection,
    removeLiquidityInjection,
  } = useSimulatorStore();

  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [tokensInput, setTokensInput] = useState("");
  const [usdcInput, setUsdcInput] = useState("");
  const [usdcGreen, setUsdcGreen] = useState("");
  const [usdcRed, setUsdcRed] = useState("");
  const [lastEdited, setLastEdited] = useState<"tokens" | "usdc" | null>(null);

  const usedMonths = new Set(liquidityInjections.map((i) => i.month));
  const canAdd = liquidityInjections.length < 2;

  const addCommas = (raw: string, decimals: number) => {
    if (!raw) return "";
    const num = Number(raw);
    if (isNaN(num)) return raw;
    return num.toLocaleString(undefined, { maximumFractionDigits: decimals });
  };

  const getScenarioPrices = (month: number) => {
    const dayIndex = month * 30;
    const entry = dailyData.find((d) => d.day === dayIndex);
    if (entry) return { green: entry.green.price, yellow: entry.yellow.price, red: entry.red.price };
    const closest = dailyData.reduce((prev, curr) =>
      Math.abs(curr.day - dayIndex) < Math.abs(prev.day - dayIndex) ? curr : prev
    );
    return { green: closest.green.price, yellow: closest.yellow.price, red: closest.red.price };
  };

  const updateAllUsdc = (tokens: number, month: number) => {
    const prices = getScenarioPrices(month);
    setUsdcInput(addCommas(String(tokens * prices.yellow), 2));
    setUsdcGreen(addCommas(String(tokens * prices.green), 2));
    setUsdcRed(addCommas(String(tokens * prices.red), 2));
  };

  const handleTokensChange = (value: string) => {
    const raw = value.replace(/,/g, "");
    if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
    setTokensInput(addCommas(raw, 0));
    setLastEdited("tokens");
    if (selectedMonth !== null && raw !== "" && Number(raw) > 0) {
      updateAllUsdc(Number(raw), selectedMonth);
    } else {
      setUsdcInput("");
      setUsdcGreen("");
      setUsdcRed("");
    }
  };

  const handleUsdcChange = (value: string) => {
    const raw = value.replace(/,/g, "");
    if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
    setUsdcInput(addCommas(raw, 2));
    setLastEdited("usdc");
    if (selectedMonth !== null && raw !== "" && Number(raw) > 0) {
      const prices = getScenarioPrices(selectedMonth);
      const tokens = Number(raw) / prices.yellow;
      setTokensInput(addCommas(String(Math.round(tokens)), 0));
      setUsdcGreen(addCommas(String(tokens * prices.green), 2));
      setUsdcRed(addCommas(String(tokens * prices.red), 2));
    } else {
      setTokensInput("");
      setUsdcGreen("");
      setUsdcRed("");
    }
  };

  const handleSelectMonth = (month: number) => {
    setSelectedMonth(month);
    if (lastEdited === "usdc" && usdcInput) {
      const raw = usdcInput.replace(/,/g, "");
      const prices = getScenarioPrices(month);
      const tokens = Number(raw) / prices.yellow;
      setTokensInput(addCommas(String(Math.round(tokens)), 0));
      setUsdcGreen(addCommas(String(tokens * prices.green), 2));
      setUsdcRed(addCommas(String(tokens * prices.red), 2));
    } else if (lastEdited === "tokens" && tokensInput) {
      const raw = tokensInput.replace(/,/g, "");
      updateAllUsdc(Number(raw), month);
    }
  };

  const handleAdd = () => {
    if (selectedMonth === null || !canAdd) return;
    const tokens = Number(tokensInput.replace(/,/g, ""));
    const usdc = Number(usdcInput.replace(/,/g, ""));
    const usdcG = Number(usdcGreen.replace(/,/g, ""));
    const usdcR = Number(usdcRed.replace(/,/g, ""));
    if (tokens <= 0 && usdc <= 0) return;

    addLiquidityInjection({
      id: `inj-${Date.now()}`,
      month: selectedMonth,
      tokens_added: tokens,
      usdc_added: usdc,
      usdc_added_green: usdcG || usdc,
      usdc_added_red: usdcR || usdc,
    });

    setSelectedMonth(null);
    setTokensInput("");
    setUsdcInput("");
    setUsdcGreen("");
    setUsdcRed("");
    setLastEdited(null);
  };

  const fmtNum = (n: number) =>
    n.toLocaleString(undefined, { maximumFractionDigits: 2 });

  const poolK = initialPoolX * initialPoolY;
  const disabled = selectedMonth === null;

  return (
    <div className="border border-sg-border rounded-xl p-6 mb-6 transition-all">
      {/* Month selector */}
      <p className="text-sm font-semibold mb-2">Select Month</p>
      <div className="flex gap-1 mb-4 overflow-x-auto pb-2">
        {Array.from({ length: simulationMonths }, (_, i) => i).map((m) => {
          const isUsed = usedMonths.has(m);
          const isSelected = selectedMonth === m;
          return (
            <button
              key={m}
              onClick={() => !isUsed && handleSelectMonth(m)}
              disabled={isUsed}
              className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex-shrink-0 ${
                isSelected
                  ? "bg-amber-500 text-white"
                  : isUsed
                    ? "bg-sg-card text-sg-muted/40 cursor-not-allowed"
                    : "bg-sg-card text-sg-muted hover:bg-amber-500/20 hover:text-sg-text"
              }`}
            >
              M{m}
            </button>
          );
        })}
      </div>

      {/* Everything below stays dimmed until a month is selected */}
      <div
        className={`transition-opacity ${
          disabled ? "opacity-40 pointer-events-none" : "opacity-100"
        }`}
      >
      {/* Pool info at launch */}
      <div className="bg-sg-card border border-sg-border rounded-lg p-4 mb-4">
        <p className="text-xs text-sg-muted mb-2">Pool at Launch (33% of liquidity allocation)</p>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-sg-muted text-xs">Tokens in pool (x)</span>
            <p className="font-medium text-sg-accent">
              {initialPoolX.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div>
            <span className="text-sg-muted text-xs">USDC in pool (y)</span>
            <p className="font-medium text-sg-accent">
              ${initialPoolY.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div>
            <span className="text-sg-muted text-xs">Constant product (k)</span>
            <p className="font-medium text-sg-accent">
              {poolK.toExponential(4)}
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-6 items-start">
        {/* Tokens + 3 USDC rows */}
        <div className="flex gap-4 flex-1">
          {/* Tokens column */}
          <div className="flex-1">
            <label className="text-xs text-sg-muted block mb-1">Tokens to add</label>
            <input
              type="text"
              inputMode="numeric"
              value={tokensInput}
              onChange={(e) => handleTokensChange(e.target.value)}
              placeholder="0"
              disabled={disabled}
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-amber-400 focus:outline-none placeholder:italic placeholder:text-gray-600 disabled:opacity-40"
            />
          </div>

          {/* USDC column — 3 stacked rows */}
          <div className="flex-1 space-y-2">
            {/* Green (optimistic) USDC — read-only */}
            <div>
              <label className="text-xs text-green-400/70 block mb-1">USDC (Optimistic)</label>
              <div className="w-full bg-green-950/30 border border-green-800/40 rounded-lg px-4 py-3 text-sm text-green-400/70">
                {usdcGreen || <span className="italic text-gray-600">0</span>}
              </div>
            </div>

            {/* Baseline USDC — editable, bright */}
            <div>
              <label className="text-xs text-amber-400 block mb-1">USDC to add (Baseline)</label>
              <input
                type="text"
                inputMode="numeric"
                value={usdcInput}
                onChange={(e) => handleUsdcChange(e.target.value)}
                placeholder="0"
                disabled={disabled}
                className="w-full bg-sg-input border border-amber-400/60 rounded-lg px-4 py-3 text-sg-text focus:border-amber-400 focus:outline-none placeholder:italic placeholder:text-gray-600 disabled:opacity-40"
              />
            </div>

            {/* Red (pessimistic) USDC — read-only */}
            <div>
              <label className="text-xs text-red-400/70 block mb-1">USDC (Pessimistic)</label>
              <div className="w-full bg-red-950/30 border border-red-800/40 rounded-lg px-4 py-3 text-sm text-red-400/70">
                {usdcRed || <span className="italic text-gray-600">0</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Note */}
        <div className="text-xs text-sg-muted max-w-[220px] leading-relaxed pt-5">
          Note: this is a CPMM V2 model. V3 models, and market makers, use different liquidity profiles.
          <br /><br />
          Each scenario uses its own price to calculate the correct USDC ratio, keeping the token price unchanged at injection.
        </div>
      </div>
      </div>

      {/* Add button */}
      {canAdd && selectedMonth !== null && (
        <button
          onClick={handleAdd}
          disabled={
            !tokensInput || !usdcInput ||
            Number(tokensInput.replace(/,/g, "")) <= 0 ||
            Number(usdcInput.replace(/,/g, "")) <= 0
          }
          className="mt-4 px-4 py-2 bg-amber-500/20 border border-amber-400 text-amber-400 rounded-lg text-sm hover:bg-amber-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Add Injection at M{selectedMonth}
        </button>
      )}

      {/* Existing injections */}
      {liquidityInjections.length > 0 && (
        <div className="mt-5 space-y-2">
          <p className="text-xs text-sg-muted font-medium">Scheduled Injections</p>
          {liquidityInjections.map((inj) => (
            <div
              key={inj.id}
              className="flex items-center justify-between bg-sg-card border border-sg-border rounded-lg px-4 py-3"
            >
              <div className="text-sm space-y-0.5">
                <div>
                  <span className="font-medium text-amber-400">M{inj.month}</span>
                  <span className="text-sg-muted mx-2">&middot;</span>
                  <span className="text-sg-muted">{fmtNum(inj.tokens_added)} tokens</span>
                </div>
                <div className="text-xs space-x-3">
                  <span className="text-green-400/70">${fmtNum(inj.usdc_added_green)}</span>
                  <span className="text-blue-400">${fmtNum(inj.usdc_added)}</span>
                  <span className="text-red-400/70">${fmtNum(inj.usdc_added_red)}</span>
                </div>
              </div>
              <button
                onClick={() => removeLiquidityInjection(inj.id)}
                className="text-red-400 hover:text-red-300 text-xs ml-4"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Rerun button */}
      {liquidityInjections.length > 0 && (
        <button
          onClick={onRerun}
          className="mt-4 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-black font-medium rounded-lg text-sm transition-colors"
        >
          Rerun Simulation
        </button>
      )}

      {!canAdd && selectedMonth === null && (
        <p className="mt-4 text-xs text-sg-muted italic">
          Maximum of 2 liquidity injections reached.
        </p>
      )}
    </div>
  );
}
