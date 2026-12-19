"use client";

import { useSimulatorStore } from "@/store/simulator";
import Header from "@/components/Header";
import StepIndicator from "@/components/StepIndicator";
import TokenSetup from "@/components/steps/TokenSetup";
import Allocations from "@/components/steps/Allocations";
import BuyPressure from "@/components/steps/BuyPressure";
import Results from "@/components/steps/Results";

export default function Home() {
  const currentStep = useSimulatorStore((s) => s.currentStep);

  return (
    <>
      <Header />
      <main className="flex-1 px-8 py-4">
        <StepIndicator current={currentStep} />
        <div className="mt-4">
          {currentStep === 1 && <TokenSetup />}
          {currentStep === 2 && <Allocations />}
          {currentStep === 3 && <BuyPressure />}
          {currentStep === 4 && <Results />}
        </div>
      </main>
    </>
  );
}
