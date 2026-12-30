/** Start and end of each bar in the S, top to bottom. */
const BARS = [
  [12, 54],
  [0, 54],
  [0, 24],
  [0, 42],
  [12, 54],
  [30, 54],
  [0, 54],
  [0, 42],
];
const COMMENTED = 3;

/** An S made of waveform bars, with one marked like a comment. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 54 62.4" aria-hidden className={className}>
      {BARS.map(([start, end], index) => (
        <rect
          key={index}
          x={start}
          y={index * 8}
          width={end - start}
          height="6.4"
          rx="3.2"
          fill={index === COMMENTED ? "#ff8a73" : "currentColor"}
        />
      ))}
    </svg>
  );
}
