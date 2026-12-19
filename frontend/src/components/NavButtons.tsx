"use client";

interface NavButtonsProps {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  showBack?: boolean;
}

export default function NavButtons({
  onBack,
  onNext,
  nextLabel = "Next Step",
  nextDisabled = false,
  showBack = true,
}: NavButtonsProps) {
  return (
    <div className="flex items-center justify-between pt-8 pb-4">
      {showBack && onBack ? (
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-6 py-3 text-sm text-sg-muted hover:text-sg-text border border-sg-border rounded-lg transition-colors"
        >
          &larr; Back
        </button>
      ) : (
        <div />
      )}
      {onNext && (
        <button
          onClick={onNext}
          disabled={nextDisabled}
          className="flex items-center gap-2 px-8 py-3 text-sm font-medium bg-sg-green hover:bg-sg-green-light text-white rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {nextLabel} &rarr;
        </button>
      )}
    </div>
  );
}
