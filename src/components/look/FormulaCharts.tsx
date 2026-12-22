// Drawings of the formula and three-phase guides (WSZ-052; DESIGN.md "Charts"): how far resistance × power factor falls
// short of Table 9's formula as the wire grows, and why three-phase takes √3, the drops along two lines and the drop between
// them. Values from src/lib/voltage-formula-page.ts and src/lib/three-phase-page.ts, every number inside an element whose
// data-src names its source. A wide and a narrow drawing swap at 768 px (.swap-md-*), so text stays at 13 px or more.
import { clsx } from 'clsx';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { formatValue } from '@/lib/calculations/format';
import { ENGINE_ID, NEC_SIG } from '@/lib/calculations/nec-voltage-drop';
import { FEEDER, FEEDER_LINE_V } from '@/lib/three-phase-page';
import { SHORTCUT_PF, SHORTCUT_SIZES, shortcutLowPct } from '@/lib/voltage-formula-page';

const CALC = `calc:${ENGINE_ID}`;
const INK = '#111111';
const MUTED = '#555555';
const GRID = '#ebe7e2';
const COPPER = '#a95a26';
const STEEL = '#6f6962';
const HALO = { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 5, strokeLinejoin: 'round' } as const;
const SIG = { sig: NEC_SIG };

// ── Resistance × power factor against Table 9 ───────────────────────────────────────────────────────────────────────

function ShortcutPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 300 : 720;
  const H = narrow ? 316 : 356;
  const left = narrow ? 34 : 46;
  const right = narrow ? 12 : 116;
  const top = 34;
  const bottom = 48;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const TOP_PCT = 80;
  const x = (i: number) => left + (i / (SHORTCUT_SIZES.length - 1)) * pw;
  const y = (pct: number) => top + ph - (pct / TOP_PCT) * ph;
  const line = (raceway: 'pvc' | 'steel') => SHORTCUT_SIZES.map((s, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(shortcutLowPct(s, raceway)).toFixed(1)}`).join('');
  const last = SHORTCUT_SIZES.length - 1;
  const lastSize = SHORTCUT_SIZES[last];
  const ticks = narrow ? ['14', '4', '1/0', '250', '1000'] : ['14', '10', '6', '3', '1', '2/0', '4/0', '300', '400', '600', '1000'];
  const id = narrow ? 'shortcut-narrow' : 'shortcut-wide';
  const marks = ['4', '4/0', '500'];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('viz-scope h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={CALC}
    >
      <title id={`${id}-title`}>
        {`How far resistance times power factor falls below the impedance of Table 9 for copper at power factor ${SHORTCUT_PF}, by wire size: ${marks
          .map((s) => `${s} ${s.length > 2 && !s.includes('/') ? 'kcmil' : 'AWG'} ${formatValue(shortcutLowPct(s, 'pvc'), { fixed: 0 })} % in PVC conduit`)
          .join(', ')}`}
      </title>
      {[0, 20, 40, 60, 80].map((p) => (
        <g key={p}>
          <line x1={left} x2={W - right} y1={y(p)} y2={y(p)} stroke={p === 0 ? INK : GRID} strokeWidth={1} />
          <text x={left - 6} y={y(p) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={p} src={CALC} svg />
          </text>
        </g>
      ))}
      <text x={0} y={13} fontSize={13} fill={MUTED}>
        Percent too low
      </text>
      {ticks.map((s) => (
        <text key={s} x={x(SHORTCUT_SIZES.indexOf(s))} y={H - bottom + 19} textAnchor={s === '1000' && narrow ? 'end' : 'middle'} fontSize={13} fill={MUTED} data-size={s}>
          {s}
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        Copper size, AWG and kcmil
      </text>
      <path d={line('steel')} fill="none" stroke={STEEL} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="viz-draw" />
      <path d={line('pvc')} fill="none" stroke={COPPER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="viz-draw" />
      {marks.map((s) => {
        const i = SHORTCUT_SIZES.indexOf(s);
        const pct = shortcutLowPct(s, 'pvc');
        return (
          <g key={s} className="viz-end-fade">
            <circle cx={x(i)} cy={y(pct)} r={4.5} fill={COPPER} stroke="#ffffff" strokeWidth={2} />
            <text x={x(i) + 8} y={y(pct) + 18} fontSize={13} fontWeight={700} fill={INK} style={HALO}>
              <Val v={pct} unit="%" src={CALC} format={{ fixed: 0 }} svg />
            </text>
          </g>
        );
      })}
      <g className="viz-end-fade">
        <text
          x={narrow ? x(last) - 84 : x(last) + 8}
          y={y(shortcutLowPct(lastSize, 'steel')) + (narrow ? 2 : 4)}
          textAnchor={narrow ? 'end' : 'start'}
          fontSize={13.5}
          fontWeight={700}
          fill={STEEL}
          style={HALO}
        >
          Steel conduit
        </text>
        <text
          x={narrow ? x(last) : x(last) + 8}
          y={narrow ? y(shortcutLowPct(lastSize, 'pvc') / 2.2) : y(shortcutLowPct(lastSize, 'pvc')) + 8}
          textAnchor={narrow ? 'end' : 'start'}
          fontSize={13.5}
          fontWeight={700}
          fill={COPPER}
          style={HALO}
        >
          PVC conduit
        </text>
      </g>
    </svg>
  );
}

/** How far resistance × power factor falls short, percent, by copper size, in PVC and in steel conduit. */
export function ShortcutChart() {
  return (
    <div className="fit-text">
      <ShortcutPlot narrow={false} />
      <ShortcutPlot narrow />
    </div>
  );
}

// ── The drop between two lines ──────────────────────────────────────────────────────────────────────────────────────

/** An arrow head at (x, y) pointing along (dx, dy). */
function head(x: number, y: number, dx: number, dy: number, size = 11): string {
  const len = Math.hypot(dx, dy);
  const [ux, uy] = [dx / len, dy / len];
  const [bx, by] = [x - ux * size, y - uy * size];
  const w = size * 0.42;
  return `M${x.toFixed(1)},${y.toFixed(1)}L${(bx - uy * w).toFixed(1)},${(by + ux * w).toFixed(1)}L${(bx + uy * w).toFixed(1)},${(by - ux * w).toFixed(1)}Z`;
}

function PhaseDrops({ narrow }: { narrow: boolean }) {
  const W = narrow ? 300 : 720;
  const H = narrow ? 346 : 196;
  const id = narrow ? 'phase-drops-narrow' : 'phase-drops-wide';
  // the circuit
  const panelX = 0;
  const motorX = narrow ? 228 : 262;
  const boxW = 72;
  const lineY = [30, 76, 122];
  // the two drops from one point, 120° apart, and the drop between their ends
  const r = narrow ? 118 : 128;
  const ox = narrow ? 118 : 508;
  const oy = narrow ? 312 : 158;
  const a = { x: ox + r, y: oy };
  const b = { x: ox + r * Math.cos((2 * Math.PI) / 3), y: oy - r * Math.sin((2 * Math.PI) / 3) };
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const arc = 30;
  const arcEnd = { x: ox + arc * Math.cos((2 * Math.PI) / 3), y: oy - arc * Math.sin((2 * Math.PI) / 3) };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('viz-scope h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={CALC}
    >
      <title id={`${id}-title`}>
        {`A three-phase motor feeder: each line loses ${formatValue(FEEDER_LINE_V, SIG)} V. The two drops are equal and a third of a cycle apart, so drawn as arrows from one point they stand 120 degrees apart, and the distance between their ends, the drop between two lines, is √3 times as long: ${formatValue(FEEDER.vdVolts, SIG)} V`}
      </title>
      {/* panel, three lines, motor */}
      {[
        { x: panelX, name: 'Panel' },
        { x: motorX, name: 'Motor' },
      ].map((box) => (
        <g key={box.name}>
          <rect x={box.x + 1} y={8} width={boxW - 2} height={136} fill="#ffffff" stroke={INK} strokeWidth={2} />
          <text x={box.x + boxW / 2} y={81} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
            {box.name}
          </text>
        </g>
      ))}
      {lineY.map((ly, i) => (
        <g key={ly}>
          <line x1={panelX + boxW} x2={motorX} y1={ly} y2={ly} stroke={COPPER} strokeWidth={5} />
          <text x={(panelX + boxW + motorX) / 2} y={ly - 10} textAnchor="middle" fontSize={13} fill={INK}>
            {['A', 'B', 'C'][i]}: <Val v={FEEDER_LINE_V} unit="V" src={CALC} format={SIG} svg />
          </text>
        </g>
      ))}
      <text x={(panelX + boxW + motorX) / 2} y={168} textAnchor="middle" fontSize={13} fill={MUTED}>
        lost along each line
      </text>
      {/* the two drops and the drop between their ends */}
      <path d={`M${ox + arc},${oy}A${arc},${arc} 0 0 0 ${arcEnd.x.toFixed(1)},${arcEnd.y.toFixed(1)}`} fill="none" stroke={MUTED} strokeWidth={1.25} />
      <text x={ox + 25} y={oy - 20} fontSize={13} fill={MUTED} style={HALO}>
        <Num v={120} src={CALC} svg />°
      </text>
      <line x1={ox} y1={oy} x2={a.x - 8} y2={a.y} stroke={COPPER} strokeWidth={5} pathLength={1} className="viz-draw" />
      <line x1={ox} y1={oy} x2={b.x + 4} y2={b.y + 7} stroke={COPPER} strokeWidth={5} pathLength={1} className="viz-draw" />
      <path d={head(a.x, a.y, 1, 0, 15)} fill={COPPER} className="viz-end-fade" />
      <path d={head(b.x, b.y, b.x - ox, b.y - oy, 15)} fill={COPPER} className="viz-end-fade" />
      <line x1={b.x + 4} y1={b.y + 2} x2={a.x - 3} y2={a.y - 5} stroke={INK} strokeWidth={3} strokeDasharray="none" className="viz-end-fade" />
      <text x={(ox + a.x) / 2} y={oy + 22} textAnchor="middle" fontSize={13} fill={INK}>
        line A, <Val v={FEEDER_LINE_V} unit="V" src={CALC} format={SIG} svg />
      </text>
      <text x={(ox + b.x) / 2 - 12} y={(oy + b.y) / 2 + 4} textAnchor="end" fontSize={13} fill={INK}>
        line B,
        <tspan x={(ox + b.x) / 2 - 12} dy="1.3em">
          <Val v={FEEDER_LINE_V} unit="V" src={CALC} format={SIG} svg />
        </tspan>
      </text>
      <g className="viz-end-fade">
        <text x={mid.x + 12} y={mid.y - 14} fontSize={16} fontWeight={800} fill={INK} style={HALO}>
          <Val v={FEEDER.vdVolts} unit="V" src={CALC} format={SIG} svg />
        </text>
        <text x={mid.x + 26} y={mid.y + 4} fontSize={13} fill={INK} style={HALO}>
          between A and B
        </text>
      </g>
    </svg>
  );
}

/** A three-phase feeder: the drop along each line, and the drop between two lines as the distance between two arrows. */
export function PhaseDropsDiagram() {
  return (
    <div className="fit-text">
      <PhaseDrops narrow={false} />
      <PhaseDrops narrow />
    </div>
  );
}

/** The wire size of the drawing's feeder, for its caption. */
export function FeederSize() {
  return <Size s={FEEDER.input.size} />;
}
