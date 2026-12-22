// Drawings of the voltage drop guides (WSZ-050; DESIGN.md "Charts"): the drop against distance on a 20 A circuit, the
// notes' 3 % and 5 % from the service to the farthest outlet, and the limits of every provision side by side. Every
// value from src/lib/vd-chart-page.ts or src/lib/verified/nec-voltage-drop-rules.ts, every number inside an element whose
// data-src names its source, the same numbers in a table on the page. A wide and a narrow drawing swap at 768 px
// (.swap-md-*), so text stays at 13 px or more.
import { clsx } from 'clsx';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { barPath } from '@/components/look/Charts';
import { ENGINE_ID } from '@/lib/calculations/nec-voltage-drop';
import { NOTES } from '@/lib/verified/nec-voltage-drop-rules';
import { LINES, chartReach, linePct } from '@/lib/vd-chart-page';

const CALC = `calc:${ENGINE_ID}`;
const NOTE = 'nec-continuous-load';
const INK = '#111111';
const MUTED = '#555555';
const GRID = '#ebe7e2';
/** An ordinal copper ramp, thinnest wire darkest. */
const RAMP = ['#5a2a10', '#7f3f17', '#a95a26', '#c8803f', '#dba66f'];
const HALO = { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 5, strokeLinejoin: 'round' } as const;

// ── The drop against distance ───────────────────────────────────────────────────────────────────────────────────────

const DIST_TOP_PCT = 9;

function DistancePlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 720;
  const H = narrow ? 330 : 380;
  const left = narrow ? 34 : 44;
  const right = narrow ? 14 : 92;
  const top = 16;
  const bottom = 50;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const x = (ft: number) => left + (ft / LINES.maxFt) * pw;
  const y = (pct: number) => top + ph - (pct / DIST_TOP_PCT) * ph;
  const id = narrow ? 'drop-by-distance-narrow' : 'drop-by-distance-wide';
  const rows = LINES.sizes.map((size, i) => {
    const slope = linePct(size, 100) / 100;
    // a line ends at the right edge or at the top of the drawing
    const endFt = Math.min(LINES.maxFt, DIST_TOP_PCT / slope);
    return { size, color: RAMP[i], slope, endFt, endPct: slope * endFt, reach: chartReach(LINES.supply, 'Cu', size, LINES.amps) as number };
  });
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
        {`Voltage drop in percent against the one-way length of a ${LINES.supply.volts} V, ${LINES.amps} A circuit in copper, one line per wire size: ${rows
          .map((r) => `${r.size} AWG crosses ${NOTES.onePct} % at about ${r.reach} ft`)
          .join(', ')}`}
      </title>
      <rect x={left} y={y(NOTES.onePct)} width={pw} height={y(0) - y(NOTES.onePct)} fill="#f8ede4" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
        <g key={p}>
          <line
            x1={left}
            x2={W - right}
            y1={y(p)}
            y2={y(p)}
            stroke={p === NOTES.onePct || p === NOTES.totalPct ? INK : GRID}
            strokeWidth={p === NOTES.onePct || p === NOTES.totalPct ? 1.25 : 1}
            strokeDasharray={p === NOTES.totalPct ? '5 4' : undefined}
          />
          {(p % 2 === 1 || p === 0) && (
            <text x={left - 6} y={y(p) + 4.5} textAnchor="end" fontSize={13} fill={p === NOTES.onePct || p === NOTES.totalPct ? INK : MUTED}>
              <Num v={p} src={CALC} svg />
            </text>
          )}
        </g>
      ))}
      {(narrow ? [0, 100, 200, 300] : [0, 50, 100, 150, 200, 250, 300]).map((ft) => (
        <text key={ft} x={x(ft)} y={H - bottom + 20} textAnchor={ft === LINES.maxFt && narrow ? 'end' : 'middle'} fontSize={13} fill={MUTED}>
          <Num v={ft} src={CALC} svg />
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        Feet, one way
      </text>
      {rows.map((r) => (
        <path
          key={r.size}
          d={`M${x(0)},${y(0)}L${x(r.endFt)},${y(r.endPct)}`}
          fill="none"
          stroke={r.color}
          strokeWidth={2.5}
          strokeLinecap="round"
          pathLength={1}
          className="viz-draw"
        />
      ))}
      {rows.map((r) => (
        <g key={r.size} className="viz-end">
          <circle cx={x(r.reach)} cy={y(NOTES.onePct)} r={5} fill={r.color} stroke="#ffffff" strokeWidth={2} />
        </g>
      ))}
      {rows.map((r, i) => {
        // sizes named at the end of their lines; on a phone the lines that end at the top carry the name inside
        const atTop = r.endFt < LINES.maxFt;
        const lx = atTop ? x(r.endFt) + (narrow ? -6 : 8) : narrow ? x(LINES.maxFt) - 4 : x(LINES.maxFt) + 8;
        const ly = atTop ? y(r.endPct) + (narrow ? 16 + i * 3 : 13) : y(r.endPct) + (narrow ? -8 : 4.5);
        return (
          <g key={r.size} className="viz-end-fade">
            <text x={lx} y={ly} textAnchor={narrow ? 'end' : 'start'} fontSize={13.5} fontWeight={700} fill={INK} style={HALO}>
              <Size s={r.size} svg />
            </text>
          </g>
        );
      })}
      <text x={left + 6} y={y(NOTES.totalPct) - 6} fontSize={13} fill={INK} style={HALO}>
        <Val v={NOTES.totalPct} unit="%" src={NOTE} svg />
      </text>
      <text x={left + 6} y={y(NOTES.onePct) - 6} fontSize={13} fill={INK} style={HALO}>
        <Val v={NOTES.onePct} unit="%" src={NOTE} svg />
      </text>
    </svg>
  );
}

/** The drop of a 120 V, 20 A copper circuit against its length, one line per size, with the notes' 3 % and 5 %. */
export function DropByDistanceChart() {
  return (
    <div className="fit-text">
      <DistancePlot narrow={false} />
      <DistancePlot narrow />
    </div>
  );
}

// ── The notes' budget from the service to the farthest outlet ───────────────────────────────────────────────────────

function BudgetPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 720;
  const H = narrow ? 238 : 220;
  const y0 = narrow ? 70 : 72;
  const xs = narrow ? [30, 144, 258] : [70, 360, 650];
  const box = narrow ? 44 : 60;
  const bar = narrow ? 154 : 152;
  const w = xs[2] - xs[0];
  const split = 0.4;
  const id = narrow ? 'drop-budget-narrow' : 'drop-budget-wide';
  const names = narrow ? ['Service', 'Panel', 'Outlet'] : ['Service', 'Panel', 'Farthest outlet'];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={NOTE}
    >
      <title id={`${id}-title`}>
        {`The informational notes' figures along the wiring: up to ${NOTES.onePct} % on the feeder from the service to the panel, up to ${NOTES.onePct} % on the branch circuit from the panel to the farthest outlet, and up to ${NOTES.totalPct} % on the two together`}
      </title>
      {[0, 1].map((i) => (
        <g key={i}>
          <line x1={xs[i] + box / 2} x2={xs[i + 1] - box / 2} y1={y0} y2={y0} stroke={i === 0 ? '#a95a26' : '#c8803f'} strokeWidth={i === 0 ? 8 : 5} pathLength={1} className="viz-draw" />
          <text x={(xs[i] + xs[i + 1]) / 2} y={y0 - (narrow ? 34 : 38)} textAnchor="middle" fontSize={narrow ? 13 : 15} fill={INK}>
            {i === 0 ? 'Feeder' : 'Branch circuit'}
          </text>
          <text x={(xs[i] + xs[i + 1]) / 2} y={y0 - 14} textAnchor="middle" fontSize={narrow ? 13 : 15} fontWeight={700} fill={INK}>
            {narrow ? '≤ ' : 'up to '}
            <Val v={NOTES.onePct} unit="%" src={NOTE} svg />
          </text>
        </g>
      ))}
      {xs.map((cx, i) => (
        <g key={names[i]}>
          <rect x={cx - box / 2} y={y0 - box / 2} width={box} height={box} fill="#ffffff" stroke={INK} strokeWidth={2} />
          {i === 0 && <path d={`M${cx - 4},${y0 - 14}L${cx - 9},${y0 + 3}H${cx + 1}L${cx - 3},${y0 + 15}L${cx + 10},${y0 - 5}H${cx + 1}L${cx + 5},${y0 - 14}Z`} fill={INK} />}
          {i === 1 &&
            [-10, 0, 10].map((dy) => <line key={dy} x1={cx - 11} x2={cx + 11} y1={y0 + dy} y2={y0 + dy} stroke={INK} strokeWidth={3} />)}
          {i === 2 && (
            <>
              <line x1={cx - 6} x2={cx - 6} y1={y0 - 10} y2={y0 + 1} stroke={INK} strokeWidth={3} />
              <line x1={cx + 6} x2={cx + 6} y1={y0 - 10} y2={y0 + 1} stroke={INK} strokeWidth={3} />
              <circle cx={cx} cy={y0 + 10} r={3} fill={INK} />
            </>
          )}
          <text x={cx} y={y0 + box / 2 + 19} textAnchor={narrow && i === 2 ? 'middle' : 'middle'} fontSize={13} fill={MUTED}>
            {names[i]}
          </text>
        </g>
      ))}
      {/* the 5 % as one bar, split as a 2 % feeder and a 3 % branch circuit would share it */}
      <path d={barPath(xs[0], bar, w * split, 20)} fill="#a95a26" className="viz-grow" />
      <rect x={xs[0] + w * split + 2} y={bar} width={w * (1 - split) - 2} height={20} fill="#c8803f" className="viz-grow" />
      <text x={xs[0] + (w * split) / 2} y={bar + 38} textAnchor="middle" fontSize={13} fill={INK}>
        <Val v={NOTES.totalPct - NOTES.onePct} unit="%" src={NOTE} svg /> here
      </text>
      <text x={xs[0] + w * split + (w * (1 - split)) / 2} y={bar + 38} textAnchor="middle" fontSize={13} fill={INK}>
        leaves <Val v={NOTES.onePct} unit="%" src={NOTE} svg /> here
      </text>
      <text x={xs[0] + w / 2} y={bar + 62} textAnchor="middle" fontSize={narrow ? 13 : 15} fontWeight={700} fill={INK}>
        no more than <Val v={NOTES.totalPct} unit="%" src={NOTE} svg /> in all
      </text>
    </svg>
  );
}

/** Service, panel and farthest outlet: 3 % on either run, 5 % on the two together. */
export function DropBudgetDiagram() {
  return (
    <div className="fit-text">
      <BudgetPlot narrow={false} />
      <BudgetPlot narrow />
    </div>
  );
}

// ── Every limit side by side ────────────────────────────────────────────────────────────────────────────────────────

export interface LimitBar {
  key: string;
  label: string;
  pct: number;
  src: string;
  binding: boolean;
}

function LimitsPlot({ bars, src, narrow }: { bars: LimitBar[]; src: string; narrow: boolean }) {
  const W = narrow ? 288 : 720;
  const left = narrow ? 0 : 300;
  const right = narrow ? 52 : 60;
  const rowH = narrow ? 44 : 30;
  const barH = 14;
  const top = 4;
  const H = top + bars.length * rowH + 6;
  const max = Math.max(...bars.map((b) => b.pct));
  const w = (pct: number) => (pct / max) * (W - left - right);
  const id = narrow ? 'drop-limits-narrow' : 'drop-limits-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={src}
    >
      <title id={`${id}-title`}>
        {`The largest total voltage drop of each provision, side by side: ${bars.map((b) => `${b.label}${b.binding ? '' : ' (advice)'}`).join(', ')}; the table below has the figures`}
      </title>
      <defs>
        <pattern id={`${id}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#ffffff" />
          <line x1="0" x2="0" y1="0" y2="6" stroke="#a95a26" strokeWidth="3" />
        </pattern>
      </defs>
      {bars.map((b, i) => {
        const y = top + i * rowH + (narrow ? 20 : (rowH - barH) / 2);
        return (
          <g key={b.key} data-src={b.src}>
            <text x={narrow ? 0 : left - 12} y={narrow ? y - 6 : y + barH - 2.5} textAnchor={narrow ? 'start' : 'end'} fontSize={13} fill={INK}>
              {b.label}
            </text>
            <path d={barPath(left, y, w(b.pct), barH)} fill={b.binding ? '#a95a26' : `url(#${id}-hatch)`} stroke="#a95a26" strokeWidth={b.binding ? 0 : 1} className="viz-grow" />
            <text x={left + w(b.pct) + 8} y={y + barH - 2} fontSize={13} fontWeight={700} fill={INK}>
              <Val v={b.pct} unit="%" src={b.src} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** One bar per provision: solid where it binds, hatched where it is advice. */
export function DropLimitsChart({ bars, src }: { bars: LimitBar[]; src: string }) {
  return (
    <div className="fit-text">
      <LimitsPlot bars={bars} src={src} narrow={false} />
      <LimitsPlot bars={bars} src={src} narrow />
    </div>
  );
}
