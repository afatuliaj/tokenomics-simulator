"use client";

import { useSimulatorStore } from "@/store/simulator";
import NavButtons from "@/components/NavButtons";

export default function BuyPressure() {
  const {
    monthlyBuyers,
    avgSpendPerBuyer,
    userGrowthRate,
    launchBuyPressurePct,
    teamBuyMonth1,
    teamBuyMonth2,
    teamBuyMonth3,
    totalSupply,
    listingPrice,
    setBuyPressure,
    prevStep,
    nextStep,
  } = useSimulatorStore();

  const fdv = totalSupply * listingPrice;
  const monthlyTotal = monthlyBuyers * avgSpendPerBuyer;
  const launchBuyUsd = fdv * (launchBuyPressurePct / 100);
  const canProceed = monthlyBuyers > 0 && avgSpendPerBuyer > 0;

  return (
    <div className="max-w-3xl mx-auto w-full">
      <h1 className="text-3xl font-bold mb-2">Buy Pressure</h1>
      <p className="text-sg-muted mb-8">
        Estimate the demand side of your token economy.
      </p>

      {/* Explainer */}
      <div className="bg-sg-card border border-sg-border rounded-xl p-6 mb-6">
        <p className="text-sm text-sg-muted leading-relaxed">
          How much demand will your token have from real usage? For example, if
          you&apos;re a trading protocol with 1 million monthly users who each pay
          $10/month in trading fees that are automatically converted from
          stablecoins into buy pressure for the token, that&apos;s{" "}
          <span className="text-sg-accent font-medium">
            $10 million/month
          </span>{" "}
          of buy pressure.
        </p>
      </div>

      {/* Launch Buy Pressure */}
      <div className="border border-sg-border rounded-xl p-6 mb-6">
        <h2 className="font-semibold mb-1">Launch Buy Pressure</h2>
        <p className="text-xs text-sg-muted mb-4">
          How much buy pressure do you expect at launch? Select as a percentage of your FDV (${fdv.toLocaleString()}).
        </p>
        <div className="flex items-center gap-3">
          <select
            value={launchBuyPressurePct}
            onChange={(e) =>
              setBuyPressure({ launchBuyPressurePct: Number(e.target.value) })
            }
            className="bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none"
          >
            <option value={1}>1% of FDV</option>
            <option value={3}>3% of FDV</option>
            <option value={5}>5% of FDV</option>
          </select>
          <div className="bg-sg-card border border-sg-border rounded-lg px-4 py-3 text-sm">
            <span className="text-sg-muted">= </span>
            <span className="text-sg-accent font-medium">
              ${launchBuyUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <span className="text-sg-muted"> at launch</span>
          </div>
        </div>
      </div>

      {/* Team Buy Pressure */}
      <div className="border border-sg-border rounded-xl p-6 mb-6">
        <h2 className="font-semibold mb-1">Team Buy Pressure</h2>
        <p className="text-xs text-sg-muted mb-4">
          How much will the team inject into buy pressure during the first 3 months? This is on top of organic demand.
        </p>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-sg-muted block mb-1">MONTH 1 ($)</label>
            <input
              type="number"
              value={teamBuyMonth1 || ""}
              onChange={(e) =>
                setBuyPressure({ teamBuyMonth1: Number(e.target.value) })
              }
              placeholder="0"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-sg-muted block mb-1">MONTH 2 ($)</label>
            <input
              type="number"
              value={teamBuyMonth2 || ""}
              onChange={(e) =>
                setBuyPressure({ teamBuyMonth2: Number(e.target.value) })
              }
              placeholder="0"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-sg-muted block mb-1">MONTH 3 ($)</label>
            <input
              type="number"
              value={teamBuyMonth3 || ""}
              onChange={(e) =>
                setBuyPressure({ teamBuyMonth3: Number(e.target.value) })
              }
              placeholder="0"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Ongoing Buy Pressure */}
      <div className="border border-sg-border rounded-xl p-6 space-y-6">
        <h2 className="font-semibold mb-1">Ongoing Buy Pressure</h2>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="text-xs text-sg-muted block mb-1">
              TOKEN BUYERS PER MONTH
            </label>
            <input
              type="number"
              value={monthlyBuyers || ""}
              onChange={(e) =>
                setBuyPressure({ monthlyBuyers: Number(e.target.value) })
              }
              placeholder="e.g. 10000"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none"
            />
            <p className="text-xs text-sg-muted mt-1">
              Users, speculators, stakers, etc.
            </p>
          </div>
          <div>
            <label className="text-xs text-sg-muted block mb-1">
              AVERAGE SPEND PER USER ($)
            </label>
            <input
              type="number"
              step="0.01"
              value={avgSpendPerBuyer || ""}
              onChange={(e) =>
                setBuyPressure({ avgSpendPerBuyer: Number(e.target.value) })
              }
              placeholder="e.g. 5"
              className="w-full bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none"
            />
            <p className="text-xs text-sg-muted mt-1">
              Dollars per user per month.
            </p>
          </div>
        </div>

        {/* Growth rate */}
        <div>
          <label className="text-xs text-sg-muted block mb-1">
            MONTH-ON-MONTH USER GROWTH RATE (%)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              step="0.1"
              value={Math.round(userGrowthRate * 1000) / 10 || ""}
              onChange={(e) =>
                setBuyPressure({ userGrowthRate: Number(e.target.value) / 100 })
              }
              placeholder="e.g. 7.5"
              className="w-48 bg-sg-input border border-sg-border rounded-lg px-4 py-3 text-sg-text focus:border-sg-green focus:outline-none"
            />
            <div className="bg-sg-card border border-sg-border rounded-lg px-4 py-3 text-xs text-sg-muted">
              The average is approximately 7.5%
            </div>
          </div>
        </div>

        {/* Auto-calculated */}
        <div className="bg-sg-card border border-sg-border rounded-lg p-4">
          <p className="text-xs text-sg-muted mb-1">
            Initial Monthly Organic Buy Pressure
          </p>
          <p className="text-2xl font-bold text-sg-accent">
            ${monthlyTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            <span className="text-sm font-normal text-sg-muted"> / month</span>
          </p>
        </div>
      </div>

      <NavButtons onBack={prevStep} onNext={nextStep} nextDisabled={!canProceed} nextLabel="Run Simulation" />
    </div>
  );
}
