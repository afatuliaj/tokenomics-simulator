"use client";

const STEPS = [
  { num: 1, label: "TOKEN SETUP" },
  { num: 2, label: "ALLOCATIONS" },
  { num: 3, label: "BUY PRESSURE" },
  { num: 4, label: "RESULTS" },
];

export default function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-8 py-8">
      {STEPS.map((step) => {
        const isActive = step.num <= current;
        return (
          <div key={step.num} className="flex flex-col items-center gap-2">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                isActive
                  ? "bg-sg-green text-white"
                  : "bg-sg-card border border-sg-border text-sg-muted"
              }`}
            >
              {step.num}
            </div>
            <span
              className={`text-xs tracking-wider ${
                isActive ? "text-sg-text" : "text-sg-muted"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
