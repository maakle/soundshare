import { cn } from "@/lib/utils";

/** Small static waveform that stretches to fill its container. */
export function Waveform({
  peaks,
  className,
}: {
  peaks: number[];
  className?: string;
}) {
  const path = peaks
    .map((peak, index) => {
      const half = Math.max(1.5, peak / 2);
      return `M${index + 0.5} ${50 - half}V${50 + half}`;
    })
    .join("");

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${peaks.length} 100`}
      preserveAspectRatio="none"
      className={cn("block w-full", className)}
    >
      <path d={path} stroke="currentColor" strokeWidth={0.6} />
    </svg>
  );
}
