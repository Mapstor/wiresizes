// A lighting run drawn at night (WSZ-053; DESIGN.md "Night Run"): the cable leaves the transformer at its voltage and falls to
// every light, thickest where it carries the most current, and each light hangs at the height of the voltage it gets. A light
// below the reader's lowest voltage is drawn unlit. The lights and the cable move to their new places when an input changes
// (globals.css .night-*; still under reduced motion). A wide and a narrow drawing swap at 768 px, so the text stays at 13 px or more.
import { clsx } from 'clsx';
import { Val } from '@/components/content/Val';
import { phoneText } from '@/components/look/phone-text';
import { ENGINE_ID, LIGHT_DECIMALS, lightShown } from '@/lib/calculations/lighting-run';
import type { LightRun } from '@/lib/calculations/lighting-run';
import { formatValue } from '@/lib/calculations/format';
import { formatSize } from '@/lib/verified/awg';

const CALC = `calc:${ENGINE_ID}`;
const NIGHT = '#111111';
const CABLE = '#d6904f';
const GLOW = '#ffe2c4';
/** Second-rank text and lines on the night: Connector Gray, 10:1. */
const PALE = '#c4bdb5';
const V2 = { fixed: LIGHT_DECIMALS };
/** Night behind a label, so the dashes of the reader's lowest voltage don't run through it. */
const HALO = { paintOrder: 'stroke', stroke: NIGHT, strokeWidth: 5, strokeLinejoin: 'round' } as const;

interface NightRunProps {
  run: LightRun;
  /** The lowest voltage the reader accepts at a light. */
  lowestV: number;
  className?: string;
  /** Keeps the drawing's ids its own when a page shows two. */
  id?: string;
}

/** The indexes that carry a label: the last light always, then every step-th back from it, and the first where there is room. */
function labelled(count: number, step: number): Set<number> {
  const out = new Set<number>();
  for (let k = count - 1; k >= 0; k -= step) out.add(k);
  if (![...out].some((k) => k > 0 && k < step)) out.add(0);
  return out;
}

function Plot({ run, lowestV, narrow, id: name = 'night' }: NightRunProps & { narrow: boolean }) {
  const W = narrow ? 340 : 720;
  const H = narrow ? 258 : 372;
  const top = narrow ? 64 : 72;
  const bottom = narrow ? 42 : 48;
  const left = narrow ? 18 : 30;
  const group = run.input.placement === 'end' && run.input.lights > 1;
  const right = narrow ? (group ? 92 : 56) : group ? 150 : 72;
  const system = run.input.system;
  const supply = run.input.supplyV;
  // the scale starts at the same place for every size, so a thicker cable lifts the lights; it only stretches for a deeper drop
  const high = Math.max(supply, system);
  const low = Math.max(0, Math.min(system * 0.86, run.last.volts - system * 0.03, lowestV - system * 0.035));
  const ph = H - top - bottom;
  const pw = W - left - right;
  const x = (ft: number) => left + (ft / run.cableFt) * pw;
  const y = (volts: number) => top + ((high - Math.max(volts, low)) / (high - low)) * ph;
  const small = narrow ? phoneText(W) : 13;
  const spacing = run.lights.length > 1 && !group ? x(run.lights[1].ft) - x(run.lights[0].ft) : pw;
  const step = Math.max(1, Math.ceil((narrow ? 68 : 60) / spacing));
  const labels = labelled(run.lights.length, step);
  // in a narrower column the wide drawing's text grows (globals.css .fit-text), and only every tight-th label has the room
  const kept = narrow ? labels : labelled(run.lights.length, step * Math.max(1, Math.ceil(76 / (spacing * step))));
  const spare = (k: number) => (kept.has(k) ? undefined : 'fit-spare');
  const radius = Math.min(narrow ? 30 : 44, 14 + spacing * 0.42);
  const id = `${name}-${narrow ? 'narrow' : 'wide'}`;
  const widest = narrow ? 5 : 7;
  const lit = (volts: number) => lightShown(volts) >= lowestV;
  // the level's label stands where the cable is not: at the left under the line, or at the right over it when the cable crosses early
  const under = run.lights.find((l) => l.volts < lowestV);
  const early = under !== undefined && x(under.ft) < W * 0.62;
  const drawn = group ? Math.min(run.lights.length, 10) : 0;
  const pitch = narrow ? 13 : 18;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-md-narrow' : 'swap-md-wide')}
      data-src={CALC}
    >
      <title id={`${id}-title`}>
        {`The voltage along the cable: ${formatValue(supply)} V at the transformer, ${formatValue(run.first.volts, V2)} V at the first light and ${formatValue(run.last.volts, V2)} V at the last, ${formatValue(run.cableFt)} ft away, on ${formatSize(run.input.size)} copper`}
      </title>
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={GLOW} stopOpacity="0.95" />
          <stop offset="0.18" stopColor={GLOW} stopOpacity="0.5" />
          <stop offset="0.5" stopColor={GLOW} stopOpacity="0.14" />
          <stop offset="1" stopColor={GLOW} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={NIGHT} />

      <g className="night-level" style={{ transform: `translateY(${y(lowestV).toFixed(1)}px)` }}>
        <line x1={0} x2={W} y1={0} y2={0} stroke={PALE} strokeWidth={1} strokeDasharray="2 5" />
        <text x={early ? W - 10 : left - 8} y={early ? -8 : narrow ? 19 : 17} textAnchor={early ? 'end' : 'start'} fontSize={small} fill={PALE}>
          <Val v={lowestV} unit="V" src="input" svg />, your lowest
        </text>
      </g>

      <text x={left - 8} y={27} fontSize={narrow ? 17.5 : 17} fontWeight={700} fill="#ffffff">
        <Val v={supply} unit="V" src="input" svg />
        <tspan fontSize={narrow ? small : 14} fontWeight={400} fill={PALE}>
          {' '}
          at the transformer
        </tspan>
      </text>
      <line x1={left} x2={left} y1={36} y2={y(supply)} stroke={PALE} strokeWidth={1} />

      <g strokeLinecap="round" fill="none">
        {run.stretches.map((s, k) => {
          const share = s.feeds / run.input.lights;
          const from = k === 0 ? supply : run.lights[k - 1].volts;
          const d = `M${x(s.fromFt).toFixed(1)},${y(from).toFixed(1)}L${x(s.toFt).toFixed(1)},${y(group ? run.last.volts : run.lights[k].volts).toFixed(1)}`;
          return (
            <g key={k}>
              <path d={d} stroke={CABLE} strokeWidth={1.6 + share * (widest - 1.6)} className="night-cable" />
              <path
                d={d}
                stroke={GLOW}
                strokeWidth={1 + share * 1.4}
                strokeDasharray="2 26"
                className="night-flow"
                style={{ animationDuration: `${(0.55 / Math.max(share, 0.12)).toFixed(2)}s` }}
              />
            </g>
          );
        })}
      </g>

      {!group &&
        run.lights.map((light, k) => (
          <g key={k} className="night-light" style={{ transform: `translate(${x(light.ft).toFixed(1)}px, ${y(light.volts).toFixed(1)}px)` }}>
            <g className="night-pop" style={{ animationDelay: `${250 + k * 70}ms` }}>
              <circle r={radius} fill={`url(#${id}-glow)`} className="night-glow" style={{ opacity: lit(light.volts) ? 1 : 0 }} />
              <circle
                r={narrow ? 3.6 : 4.6}
                fill={lit(light.volts) ? '#ffffff' : NIGHT}
                stroke={lit(light.volts) ? 'none' : PALE}
                strokeWidth={1.5}
              />
              {labels.has(k) && (
                <text
                  className={spare(k)}
                  x={-7}
                  y={narrow ? -13 : -17}
                  fontSize={narrow ? small : 14}
                  fontWeight={k === run.lights.length - 1 ? 700 : 500}
                  fill="#ffffff"
                  style={lit(light.volts) ? undefined : HALO}
                >
                  <Val v={light.volts} unit="V" src={CALC} format={V2} svg />
                </text>
              )}
            </g>
          </g>
        ))}
      {group && (
        <g className="night-light" style={{ transform: `translate(${x(run.last.ft).toFixed(1)}px, ${y(run.last.volts).toFixed(1)}px)` }}>
          <g className="night-pop" style={{ animationDelay: '250ms' }}>
            {Array.from({ length: drawn }, (_, k) => {
              const cx = 6 + (k % 5) * pitch;
              const cy = Math.floor(k / 5) * pitch;
              return (
                <g key={k}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius * 0.7}
                    fill={`url(#${id}-glow)`}
                    className="night-glow"
                    style={{ opacity: lit(run.last.volts) ? 0.8 : 0 }}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={narrow ? 3.4 : 4.4}
                    fill={lit(run.last.volts) ? '#ffffff' : NIGHT}
                    stroke={lit(run.last.volts) ? 'none' : PALE}
                    strokeWidth={1.5}
                  />
                </g>
              );
            })}
            <text
              x={2}
              y={narrow ? -14 : -20}
              fontSize={narrow ? small : 15}
              fontWeight={700}
              fill="#ffffff"
              style={lit(run.last.volts) ? undefined : HALO}
            >
              <Val v={run.last.volts} unit="V" src={CALC} format={V2} svg />
            </text>
          </g>
        </g>
      )}

      <line x1={left} x2={W - 14} y1={H - bottom + 14} y2={H - bottom + 14} stroke="#57514c" strokeWidth={1} />
      {run.lights.map((light, k) =>
        labels.has(k) && (!group || k === 0) ? (
          <g key={k} className={spare(k)}>
            <line x1={x(light.ft)} x2={x(light.ft)} y1={H - bottom + 10} y2={H - bottom + 18} stroke={PALE} strokeWidth={1} />
            <text x={x(light.ft)} y={H - bottom + 34} textAnchor="middle" fontSize={small} fill={PALE}>
              <Val v={light.ft} unit="ft" src={CALC} format={{ upTo: 1 }} svg />
            </text>
          </g>
        ) : null,
      )}
    </svg>
  );
}

export function NightRun(props: NightRunProps) {
  return (
    <div className={clsx('fit-text', props.className)}>
      <Plot {...props} narrow={false} />
      <Plot {...props} narrow />
    </div>
  );
}
