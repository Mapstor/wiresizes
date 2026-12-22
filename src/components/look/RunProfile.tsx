// The voltage along a run, drawn with the answer (WSZ-050; DESIGN.md "Charts"): the supply voltage as a level line, the
// voltage on the wire falling from the supply to the load in the metal's color, the percent marks as dashed lines, and
// the distance at which the drop crosses a mark. The line draws once, then its labels appear (globals.css .viz-draw-once,
// .viz-fade-once; still under reduced motion). The table beside it holds the same values. A wide and a narrow drawing
// swap at 768 px (.swap-md-*), so the text stays at 13 px or more.
import { clsx } from 'clsx';
import { Val } from '@/components/content/Val';
import { RUN_ALUMINUM, RUN_COPPER } from '@/components/look/RunBars';
import { ENGINE_ID, NEC_SIG, shownRun } from '@/lib/calculations/nec-voltage-drop';
import type { NecDrop } from '@/lib/calculations/nec-voltage-drop';
import { decimalsAtSig, formatValue } from '@/lib/calculations/format';

const CALC = `calc:${ENGINE_ID}`;
const INK = '#111111';
const MUTED = '#555555';
const DASH = '#8f877f';
/** The marks offered, in percent; the ones inside the drawing show, and the reader's target replaces them. */
const MARKS = [3, 5, 10, 20, 40, 60, 80];
/** White behind a label, so a line it crosses doesn't run through its text. */
const HALO = { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 5, strokeLinejoin: 'round' } as const;

interface ProfileProps {
  run: NecDrop;
  /** The length as the reader entered it, and its unit. */
  length: number;
  lengthUnit: 'ft' | 'm';
  /** The reader's target, percent: the one mark drawn. */
  target?: number;
}

function Plot({ run, length, lengthUnit, target, narrow }: ProfileProps & { narrow: boolean }) {
  const W = narrow ? 288 : 640;
  const H = narrow ? 252 : 268;
  const left = narrow ? 8 : 10;
  const right = narrow ? 48 : 62;
  const top = 34;
  const bottom = 40;
  const supply = run.input.volts;
  const metal = run.input.material === 'Cu' ? RUN_COPPER : RUN_ALUMINUM;
  // the scale runs from the supply down past the drop and past the first marks
  const deepest = Math.max(run.vdPct, target ?? 5) * 1.22;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const x = (share: number) => left + share * pw;
  const y = (pct: number) => top + (pct / deepest) * ph;
  const marks = (target === undefined ? MARKS : [target]).filter((p) => p < deepest * 0.97);
  // marks closer than a line of text to the one above are left out
  const shown = marks.reduce<number[]>((kept, p) => (kept.length && y(p) - y(kept[kept.length - 1]) < 19 ? kept : [...kept, p]), []);
  const xEnd = x(1);
  const yEnd = y(run.vdPct);
  const crossing = shown.filter((p) => p < run.vdPct * 0.985).slice(0, narrow ? 1 : 2);
  const volts = { fixed: decimalsAtSig(run.vdVolts, NEC_SIG) };
  const id = narrow ? 'run-profile-narrow' : 'run-profile-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[640px]')}
      data-src={CALC}
    >
      <title id={`${id}-title`}>
        {`The voltage along the run: ${formatValue(supply)} V at the supply, falling evenly to ${formatValue(run.loadVolts, volts)} V at the load, ${formatValue(length)} ${lengthUnit} away`}
      </title>
      <line x1={left} x2={xEnd} y1={top} y2={top} stroke={INK} strokeWidth={1.5} />
      <text x={left} y={top - 12} fontSize={14} fontWeight={700} fill={INK}>
        <Val v={supply} unit="V" src="input" svg /> at the supply
      </text>
      {shown.map((p) => (
        <g key={p}>
          <line x1={left} x2={xEnd} y1={y(p)} y2={y(p)} stroke={DASH} strokeWidth={1} strokeDasharray="4 4" />
          <text x={xEnd + 8} y={y(p) + 4.5} fontSize={13} fill={MUTED}>
            <Val v={p} unit="%" src={target === undefined ? CALC : 'input'} svg />
          </text>
        </g>
      ))}
      <line x1={left} x2={xEnd} y1={H - bottom} y2={H - bottom} stroke={INK} strokeWidth={1} />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={x(share)}
          y={H - bottom + 18}
          textAnchor={share === 0 ? 'start' : share === 1 ? 'end' : 'middle'}
          fontSize={13}
          fill={MUTED}
        >
          <Val v={length * share} unit={lengthUnit} src={CALC} format={{ upTo: 1 }} svg />
        </text>
      ))}
      <path d={`M${left},${top}L${xEnd},${yEnd}`} fill="none" stroke={metal} strokeWidth={3.5} strokeLinecap="round" pathLength={1} className="viz-draw-once" />
      <circle cx={left} cy={top} r={5} fill={INK} />
      <g className="viz-fade-once">
        {crossing.map((p) => {
          const share = p / run.vdPct;
          const late = share > 0.5;
          // the distance the text under the answer gives: the longest run within the mark
          const reach = shownRun(run.input, p, lengthUnit) as number;
          return (
            <g key={p}>
              <circle cx={x(share)} cy={y(p)} r={4.5} fill="#ffffff" stroke={INK} strokeWidth={2} />
              <text
                x={x(share) + (late ? -9 : 9)}
                y={y(p) + (late ? 17 : -7)}
                textAnchor={late ? 'end' : 'start'}
                fontSize={13}
                fill={INK}
                style={HALO}
              >
                <Val v={p} unit="%" src={target === undefined ? CALC : 'input'} svg />
                {reach > 0 && (
                  <>
                    {' '}
                    at <Val v={reach} unit={lengthUnit} src={CALC} svg />
                  </>
                )}
              </text>
            </g>
          );
        })}
        <circle cx={xEnd} cy={yEnd} r={6} fill={metal} stroke="#ffffff" strokeWidth={2} />
        <text x={xEnd - 2} y={yEnd + 22} textAnchor="end" fontSize={14} fontWeight={700} fill={INK} style={HALO}>
          <Val v={run.loadVolts} unit="V" src={CALC} format={volts} svg /> at the load
        </text>
      </g>
    </svg>
  );
}

export function RunProfile(props: ProfileProps) {
  return (
    <div>
      <Plot {...props} narrow={false} />
      <Plot {...props} narrow />
    </div>
  );
}
