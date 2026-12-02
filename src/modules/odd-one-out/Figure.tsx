import type { Figure, ShapeName } from './generator.ts';

const SLOTS: readonly (readonly [number, number])[] = [
  [22, 22], [50, 22], [78, 22],
  [22, 50], [50, 50], [78, 50],
  [22, 78], [50, 78], [78, 78],
];
const CORNERS: readonly (readonly [number, number])[] = [[18, 18], [82, 18], [82, 82], [18, 82]];

/** Points of a regular n-gon around (x, y), first corner at angle a0 (degrees, -90 = straight up). */
function ngon(x: number, y: number, r: number, n: number, a0: number): string {
  return Array.from({ length: n }, (_, i) => {
    const a = ((a0 + (360 * i) / n) * Math.PI) / 180;
    return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

function Shape({ t, x, y }: { t: ShapeName; x: number; y: number }) {
  switch (t) {
    case 'dot':
      return <circle className="k" cx={x} cy={y} r={7} />;
    case 'ring':
      return <circle className="w" cx={x} cy={y} r={8} />;
    case 'circle':
      return <circle className="w" cx={x} cy={y} r={9} />;
    case 'square':
      return <rect className="w" x={x - 8} y={y - 8} width={16} height={16} />;
    case 'diamond':
      return <polygon className="w" points={ngon(x, y, 11, 4, -90)} />;
    case 'tri':
      return <polygon className="w" points={ngon(x, y, 11, 3, -90)} />;
    case 'pent':
      return <polygon className="w" points={ngon(x, y, 10, 5, -90)} />;
  }
}

function Body({ figure }: { figure: Figure }) {
  switch (figure.kind) {
    case 'shapes':
      return (
        <>
          {figure.el.map((e) => (
            <Shape key={e.s} t={e.t} x={SLOTS[e.s][0]} y={SLOTS[e.s][1]} />
          ))}
        </>
      );
    case 'arrow':
      return (
        <g transform={`rotate(${figure.angle} 50 50)`}>
          <line className="ln" x1={50} y1={82} x2={50} y2={34} />
          <polygon className="k" points="50,14 36,37 64,37" />
        </g>
      );
    case 'cycle': {
      const cls = figure.filled ? 'k' : 'w';
      const [cx, cy] = CORNERS[figure.corner];
      return (
        <>
          {figure.big === 'circle' ? (
            <circle className={cls} cx={50} cy={50} r={21} />
          ) : figure.big === 'square' ? (
            <rect className={cls} x={31} y={31} width={38} height={38} />
          ) : (
            <polygon className={cls} points={ngon(50, 50, 22, 6, 0)} />
          )}
          <circle className="k" cx={cx} cy={cy} r={7} />
        </>
      );
    }
    case 'pattern':
      return (
        <>
          {figure.cells.map((v, j) => (
            <rect key={j} className={v ? 'k' : 'cb'} x={18 + 16 * (j % 4)} y={18 + 16 * Math.floor(j / 4)} width={14} height={14} />
          ))}
        </>
      );
  }
}

export function FigureSvg({ figure }: { figure: Figure }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g transform="translate(8 8) scale(.84)">
        <Body figure={figure} />
      </g>
    </svg>
  );
}
