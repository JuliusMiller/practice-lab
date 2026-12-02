import type { Grid } from './generator.ts';

const PLUS: readonly (readonly [number, number])[] = [
  [-3, -11], [3, -11], [3, -3], [11, -3], [11, 3], [3, 3],
  [3, 11], [-3, 11], [-3, 3], [-11, 3], [-11, -3], [-3, -3],
];

function Cell({ shape, x, y }: { shape: number; x: number; y: number }) {
  switch (shape) {
    case 0:
      return <circle className="s0" cx={x} cy={y} r={9.5} />;
    case 1:
      return <rect className="s1" x={x - 8.5} y={y - 8.5} width={17} height={17} />;
    case 2:
      return <polygon className="s2" points={`${x},${y - 10.5} ${x + 10.5},${y + 8.5} ${x - 10.5},${y + 8.5}`} />;
    default:
      return <polygon className="s3" points={PLUS.map(([a, b]) => `${x + a},${y + b}`).join(' ')} />;
  }
}

/** A 3×3 grid of coloured shapes: circle (yellow), square (red), triangle (green), plus (blue). */
export function ShapeGrid({ grid }: { grid: Grid }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      {grid.map((shape, i) => {
        const x = (i % 3) * 32;
        const y = Math.floor(i / 3) * 32;
        return (
          <g key={i}>
            <rect className="cb" x={x + 0.5} y={y + 0.5} width={31} height={31} />
            <Cell shape={shape} x={x + 16} y={y + 16} />
          </g>
        );
      })}
    </svg>
  );
}
