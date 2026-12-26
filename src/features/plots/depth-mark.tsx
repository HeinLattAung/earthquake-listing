type DepthMarkProps = { x: number; ground: number; y: number; r: number; isKnown: boolean };

/** The point on the ground, and a line down to the earthquake when its depth is known. */
export function DepthMark({ x, ground, y, r, isKnown }: DepthMarkProps) {
  return (
    <g className="plot-mark" data-testid="depth-mark">
      <ellipse cx={x} cy={ground} rx={9} ry={4} />
      {isKnown && (
        <>
          <rect x={x - 1} y={ground} width={2} height={Math.max(0, y - ground - r - 4)} />
          <circle cx={x} cy={y} r={r + 4} />
        </>
      )}
    </g>
  );
}
