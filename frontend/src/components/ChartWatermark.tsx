/* Faint brand wordmark centred behind chart content.
   Parent card must be `relative`; render this before the chart so the
   SVG paints on top of it. */
export default function ChartWatermark() {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/simplicity-logo-white.png"
      alt=""
      aria-hidden
      className="pointer-events-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[38%] opacity-5"
    />
  );
}
