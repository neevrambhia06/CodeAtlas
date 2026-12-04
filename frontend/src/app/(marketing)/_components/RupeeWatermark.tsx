/**
 * A large outlined rupee sign behind the plan cards, rising above them.
 * Put it first inside a `relative` wrapper around the cards: the cards are
 * opaque and it's clipped at their bottom edge, so it never sits under text.
 */
export function RupeeWatermark() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 -top-40 bottom-0 overflow-hidden"
    >
      <svg
        focusable="false"
        viewBox="0 0 200 200"
        className="absolute top-0 left-1/2 h-[150%] -translate-x-1/2 overflow-visible"
      >
        <text
          x="100"
          y="168"
          textAnchor="middle"
          fontSize="200"
          className="fill-transparent stroke-cloud-muted/25 font-mono font-bold"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        >
          ₹
        </text>
      </svg>
    </span>
  );
}
