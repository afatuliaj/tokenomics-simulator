"use client";

import { useState, useEffect } from "react";
import { useSimulatorStore } from "@/store/simulator";
import NavButtons from "@/components/NavButtons";

export default function TokenSetup() {
  const { projectName, tokenTicker, totalSupply, listingPrice, setTokenSetup, nextStep } =
    useSimulatorStore();

  // Local string state for listing price so users can type "0.0..." without truncation
  const [priceStr, setPriceStr] = useState(listingPrice > 0 ? String(listingPrice) : "");

  // Sync store → local only when store value changes externally
  useEffect(() => {
    const parsed = parseFloat(priceStr);
    if (!isNaN(parsed) && parsed !== listingPrice) {
      setPriceStr(listingPrice > 0 ? String(listingPrice) : "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingPrice]);

  const fdv = totalSupply * listingPrice;
  const canProceed = projectName.trim() !== "" && tokenTicker.trim() !== "" && totalSupply > 0 && listingPrice > 0;

  return (
    <div className="max-w-3xl mx-auto w-full">
      <h1 className="text-3xl font-bold mb-2">Token & Market Setup</h1>
      <p className="text-sg-muted mb-8">
        Enter your token&apos;s core parameters and expected market conditions at launch.
      </p>

      {/* Protocol Identity */}
      <div className="border border-sg-border rounded-xl p-6 mb-6">
        <h2 className="font-semibold mb-1">Protocol Identity</h2>
        <p className="text-sm text-sg-muted mb-4">Basic details about the asset.</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-sg-muted block mb-1">Project Name</label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setTokenSetup({ projectName: e.target.value, tokenTicker, totalSupply, listingPrice })}
              placeholder="e.g. Euphoria"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none transition-colors"
            />
          </div>
          <div>
            <label className="text-xs text-sg-muted block mb-1">Token Ticker</label>
            <input
              type="text"
              value={tokenTicker}
              onChange={(e) => setTokenSetup({ projectName, tokenTicker: e.target.value.toUpperCase(), totalSupply, listingPrice })}
              placeholder="e.g. EUP"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Supply & Market */}
      <div className="grid grid-cols-2 gap-6">
        <div className="border border-sg-border rounded-xl p-6">
          <h2 className="font-semibold mb-4">Supply Metrics</h2>
          <div>
            <label className="text-xs text-sg-muted block mb-1">Total Supply</label>
            <input
              type="text"
              inputMode="numeric"
              value={totalSupply ? totalSupply.toLocaleString() : ""}
              onChange={(e) => {
                const raw = e.target.value.replace(/,/g, "");
                if (raw === "" || /^\d+$/.test(raw)) {
                  setTokenSetup({ projectName, tokenTicker, totalSupply: raw === "" ? 0 : Number(raw), listingPrice });
                }
              }}
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none transition-colors"
            />
            <p className="text-xs text-sg-muted mt-1">Max tokens that will ever exist.</p>
          </div>
        </div>

        <div className="border border-sg-border rounded-xl p-6">
          <h2 className="font-semibold mb-4">Market Assumptions</h2>
          <div>
            <label className="text-xs text-sg-muted block mb-1">Listing Price ($)</label>
            <input
              type="text"
              inputMode="decimal"
              value={priceStr}
              onChange={(e) => {
                const raw = e.target.value;
                // Allow empty, digits, leading decimal, and trailing decimal/zeros
                if (raw === "" || /^\d*\.?\d*$/.test(raw)) {
                  setPriceStr(raw);
                  const num = parseFloat(raw);
                  setTokenSetup({ projectName, tokenTicker, totalSupply, listingPrice: isNaN(num) ? 0 : num });
                }
              }}
              placeholder="0.01"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none transition-colors"
            />
            <p className="text-xs text-sg-muted mt-1">
              Implies FDV:{" "}
              <span className="text-sg-accent font-medium">
                ${fdv.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </p>
          </div>
        </div>
      </div>

      <NavButtons
        showBack={false}
        onNext={nextStep}
        nextDisabled={!canProceed}
        nextLabel="Next Step"
      />
    </div>
  );
}
