// The resistor calculator's drawings (WSZ-053; DESIGN.md "Voltage Stairs" and "Current Branches"). In series, and for a
// dropping resistor, the voltage goes down a stair as you follow the current: level along the wires, falling across each
// resistor, which is as wide as its share of the resistance. In parallel every branch has the whole voltage and the wires are
// as thick as their share of the current. They follow the fields (globals.css .night-cable, .stairs-charge; still under
// reduced motion). A wide and a narrow drawing swap at 768 px, so the text stays at 13 px or more.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Val } from '@/components/content/Val';
import { phoneText } from '@/components/look/phone-text';
import { RUN_COPPER } from '@/components/look/RunBars';
import { ENGINE_ID, siEntered, siValue } from '@/lib/calculations/resistor-circuits';
import type { CircuitResult, DroppingResistor, Quantity } from '@/lib/calculations/resistor-circuits';
import { withUnit } from '@/lib/calculations/format';

const CALC = `calc:${ENGINE_ID}`;
const INK = '#111111';
const MUTED = '#555555';
const GUIDE = '#c4bdb5';
/** White behind a label, so a line it crosses doesn't run through its text. */
const HALO = { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 5, strokeLinejoin: 'round' } as const;

/** A calculated value with its prefix, or one the reader entered with every figure it has. */
export function Si({ v, q, entered = false, svg = false }: { v: number; q: Quantity; entered?: boolean; svg?: boolean }) {
  const s = entered ? siEntered(v, q) : siValue(v, q);
  return <Val v={s.v} unit={s.unit} src={entered ? 'input' : CALC} format={s.format} svg={svg} />;
}

const siText = (v: number, q: Quantity, entered = false) => {
  const s = entered ? siEntered(v, q) : siValue(v, q);
  return withUnit(s.v, s.unit, s.format);
};

/** How wide a label runs, at most: Archivo's figures and units measured in the browser, bold and regular. */
const boldWidth = (text: string, size: number) => text.length * size * 0.62;
const lightWidth = (text: string, size: number) => text.length * size * 0.53;

/** A resistor's zigzag along a horizontal line, from x0 to x1, or down a vertical one. */
function zigzag(from: number, to: number, across: number, amplitude: number, vertical = false): string {
  const length = to - from;
  const teeth = length < 26 ? 2 : length < 46 ? 4 : 6;
  const step = length / (teeth + 1);
  const point = (along: number, off: number) =>
    vertical ? `${(across + off).toFixed(1)},${along.toFixed(1)}` : `${along.toFixed(1)},${(across + off).toFixed(1)}`;
  const peaks = Array.from({ length: teeth }, (_, k) => point(from + step * (k + 1), k % 2 ? amplitude : -amplitude));
  return `M${point(from, 0)}L${peaks.join('L')}L${point(to, 0)}`;
}

interface Box {
  x: number;
  y: number;
  w: number;
}

/** The labels that fit: the ones first in line keep their place, a later one that would touch them is left out. */
function fitting(boxes: (Box & { key: number; rank: number })[]): Set<number> {
  const kept: Box[] = [];
  const out = new Set<number>();
  for (const b of [...boxes].sort((a, c) => c.rank - a.rank)) {
    if (kept.some((k) => Math.abs(k.y - b.y) < 17 && b.x < k.x + k.w + 6 && k.x < b.x + b.w + 6)) continue;
    kept.push(b);
    out.add(b.key);
  }
  return out;
}

export interface Stair {
  /** What stands there: a resistor's zigzag, a box for a device, a diode for an LED. */
  kind: 'resistor' | 'device' | 'led';
  /** The voltage it takes. */
  volts: number;
  /** Its share of the width: ohms in series, volts for a load. */
  weight: number;
  name: string;
  note: ReactNode;
}

interface DrawingSize {
  narrow: boolean;
  /** The narrow drawing at every width, for a column beside text. */
  alone?: boolean;
}

/** Small text and values of the narrow drawing: 13 px or more on a 320 px screen, and no larger than the text beside one that stands alone. */
const NOTE = phoneText(340);
const VALUE = NOTE + 0.6;
/** The most the wide drawing's text grows to when its column narrows (globals.css .fit-text): the room its labels need. */
const NOTE_GROWN = 18.4;
const VALUE_GROWN = 21.1;

/** Which of a pair of drawings shows; one that stands alone always does. */
const showing = ({ narrow, alone }: DrawingSize) => clsx('h-auto w-full font-display', !alone && (narrow ? 'swap-md-narrow' : 'swap-md-wide'));

function Stairs({ id: name, sourceV, stairs, title, narrow, alone }: { id: string; sourceV: number; stairs: Stair[]; title: string } & DrawingSize) {
  const W = narrow ? 340 : 720;
  const H = narrow ? 290 : 392;
  const left = narrow ? 10 : 24;
  const top = narrow ? 56 : 66;
  const floor = narrow ? 206 : 288;
  const row = narrow ? 238 : 326;
  const n = stairs.length;
  const size = narrow ? VALUE : 17;
  const grown = narrow ? VALUE : VALUE_GROWN;
  const small = narrow ? NOTE : 13;
  const flat = narrow ? (n > 5 ? 7 : 16) : n > 6 ? 14 : 34;
  const least = narrow ? 14 : 24;
  const total = stairs.reduce((sum, s) => sum + s.weight, 0);
  const y = (volts: number) => top + (1 - volts / sourceV) * (floor - top);
  /** The stairs with this margin on the right; each label starts a little right of the middle of its fall. */
  const layout = (margin: number) => {
    const room = W - left - margin - flat * (n + 1) - least * n;
    let at = left + flat;
    let level = sourceV;
    return stairs.map((s) => {
      const from = at;
      const to = from + least + (s.weight / total) * room;
      const high = level;
      level = Math.max(0, level - s.volts);
      at = to + flat;
      return { ...s, from, to, high, low: level, labelX: (from + to) / 2 + 10 };
    });
  };
  // the last label needs room before the edge of the drawing
  const usual = narrow ? 10 : 24;
  const last = layout(usual)[n - 1];
  const right = usual + Math.max(0, last.labelX + boldWidth(siText(last.volts, 'V'), grown) + 4 - W);
  const placed = layout(right);
  const level = placed[n - 1].low;
  const id = `${name}-${narrow ? 'narrow' : 'wide'}`;
  const path = `M${left},${y(sourceV).toFixed(1)}${placed.map((p) => `L${p.from.toFixed(1)},${y(p.high).toFixed(1)}L${p.to.toFixed(1)},${y(p.low).toFixed(1)}`).join('')}L${W - right},${y(level).toFixed(1)}`;
  const fit = (at: number) =>
    fitting(placed.map((p, k) => ({ key: k, rank: p.volts, x: p.labelX, y: (y(p.high) + y(p.low)) / 2, w: boldWidth(siText(p.volts, 'V'), at) })));
  const drops = fit(size);
  const kept = fit(grown);
  const pitch = Math.min(...placed.map((p, k) => (k === 0 ? Infinity : (p.from + p.to) / 2 - (placed[k - 1].from + placed[k - 1].to) / 2)), W);
  const notes = pitch >= 66;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={showing({ narrow, alone })}
      data-src={CALC}
    >
      <title id={`${id}-title`}>{title}</title>
      <text x={left} y={narrow ? 24 : 28} fontSize={narrow ? 19 : 21} fontWeight={800} fill={INK}>
        <Val v={sourceV} unit="V" src="input" svg />
        <tspan fontSize={narrow ? NOTE : 14} fontWeight={400} fill={MUTED}>
          {' '}
          from the source
        </tspan>
      </text>
      <line x1={left} x2={W - right} y1={floor} y2={floor} stroke={GUIDE} strokeWidth={1} strokeDasharray="2 5" />
      {placed.map((p, k) => (
        <g key={k} stroke={GUIDE} strokeWidth={1}>
          <line x1={p.from} x2={p.from} y1={y(p.high)} y2={row - 12} />
          <line x1={p.to} x2={p.to} y1={y(p.low)} y2={row - 12} />
        </g>
      ))}
      <text x={left} y={floor - 7} fontSize={small} fill={MUTED} style={HALO}>
        <Val v={0} unit="V" src={CALC} svg />
      </text>
      <path
        d={path}
        fill="none"
        stroke={RUN_COPPER}
        strokeWidth={narrow ? 4 : 6}
        strokeLinejoin="round"
        strokeLinecap="round"
        className="night-cable"
      />
      <circle r={narrow ? 5 : 7} fill={INK} stroke="#ffffff" strokeWidth={2} className="stairs-charge" style={{ offsetPath: `path("${path}")` }} />
      {placed.map(
        (p, k) =>
          drops.has(k) && (
            <text
              key={k}
              className={kept.has(k) ? undefined : 'fit-spare'}
              x={p.labelX}
              y={(y(p.high) + y(p.low)) / 2 - (narrow ? 7 : 10)}
              fontSize={size}
              fontWeight={800}
              fill={INK}
              style={HALO}
            >
              <Si v={p.volts} q="V" svg />
            </text>
          ),
      )}
      <g stroke={INK} strokeWidth={2} fill="none" strokeLinejoin="round">
        <line x1={left} x2={placed[0].from} y1={row} y2={row} />
        {placed.map((p, k) => (
          <g key={k}>
            {p.kind === 'resistor' && <path d={zigzag(p.from, p.to, row, narrow ? 7 : 9)} strokeWidth={2.4} />}
            {p.kind === 'device' && <rect x={p.from} y={row - 13} width={p.to - p.from} height={26} fill="#ffffff" />}
            {p.kind === 'led' && (
              <>
                <line x1={p.from} x2={p.to} y1={row} y2={row} />
                <path d={`M${(p.from + p.to) / 2 - 11},${row - 12}V${row + 12}L${(p.from + p.to) / 2 + 10},${row}Z`} fill={INK} />
                <line x1={(p.from + p.to) / 2 + 11} x2={(p.from + p.to) / 2 + 11} y1={row - 13} y2={row + 13} strokeWidth={3} />
              </>
            )}
            <line x1={p.to} x2={k === n - 1 ? W - right : placed[k + 1].from} y1={row} y2={row} />
          </g>
        ))}
      </g>
      {placed.map((p, k) => (
        <text key={k} x={(p.from + p.to) / 2} y={row + (narrow ? 27 : 32)} textAnchor="middle" fontSize={small} fill={MUTED}>
          <tspan fontWeight={700} fill={INK}>
            {p.name}
          </tspan>
          {notes && (
            <tspan x={(p.from + p.to) / 2} dy="1.25em">
              {p.note}
            </tspan>
          )}
        </text>
      ))}
    </svg>
  );
}

/** The stair of a series circuit. `id` keeps the drawing's ids its own when a page shows two. */
export function SeriesDrawing({ circuit, id = 'stairs' }: { circuit: CircuitResult; id?: string }) {
  const stairs: Stair[] = circuit.each.map((r, k) => ({
    kind: 'resistor',
    volts: r.volts,
    weight: r.ohms,
    name: `R${k + 1}`,
    note: <Si v={r.ohms} q="Ω" entered svg />,
  }));
  const title = `The voltage around a series circuit: ${circuit.each.map((r, k) => `${siText(r.volts, 'V')} across R${k + 1}`).join(', ')}`;
  return (
    <div className="fit-text">
      <Stairs id={id} sourceV={circuit.volts} stairs={stairs} title={title} narrow={false} />
      <Stairs id={id} sourceV={circuit.volts} stairs={stairs} title={title} narrow />
    </div>
  );
}

/** The stair of a dropping resistor and its load. */
export function DroppingDrawing({ drop, id = 'dropping', alone = false }: { drop: DroppingResistor; id?: string; alone?: boolean }) {
  const stairs: Stair[] = [
    { kind: 'resistor', volts: drop.dropV, weight: drop.dropV, name: 'Resistor', note: <Si v={drop.ohms} q="Ω" svg /> },
    {
      kind: drop.kind,
      volts: drop.loadV,
      weight: drop.loadV,
      name: drop.kind === 'led' ? 'LED' : 'Load',
      note: <Si v={drop.amps} q="A" entered svg />,
    },
  ];
  const title = `A ${siText(drop.ohms, 'Ω')} resistor takes ${siText(drop.dropV, 'V')} and leaves ${siText(drop.loadV, 'V')} for the ${drop.kind === 'led' ? 'LED' : 'load'}`;
  return (
    <div className="fit-text">
      {!alone && <Stairs id={id} sourceV={drop.supplyV} stairs={stairs} title={title} narrow={false} />}
      <Stairs id={id} sourceV={drop.supplyV} stairs={stairs} title={title} narrow alone={alone} />
    </div>
  );
}

function Branches({ id: name, circuit, narrow, alone }: { id: string; circuit: CircuitResult } & DrawingSize) {
  const W = narrow ? 340 : 720;
  const H = narrow ? 290 : 392;
  const top = narrow ? 58 : 74;
  const home = narrow ? 26 : 50;
  const n = circuit.each.length;
  const size = narrow ? VALUE : 17;
  const small = narrow ? NOTE : 13;
  const grown = narrow ? VALUE : VALUE_GROWN;
  const smallGrown = narrow ? NOTE : NOTE_GROWN;
  const gap = narrow ? 13 : 20;
  const labels = circuit.each.map((r, k) =>
    Math.max(boldWidth(siText(r.amps, 'A'), grown), lightWidth(`R${k + 1}, ${siText(r.ohms, 'Ω', true)}`, smallGrown)),
  );
  const firstX = narrow ? 76 : 140;
  const between = (last: number) => (n === 1 ? 0 : Math.min(narrow ? 120 : 240, (last - firstX) / (n - 1)));
  // each current stands beside its branch, or in two rows under them when the branches stand too close for that
  const besideX = W - gap - labels[n - 1] - 4;
  const beside = labels.slice(0, -1).every((w) => gap + w + 8 <= between(besideX));
  const lastX = beside ? besideX : W - (narrow ? 38 : 60);
  const pitch = between(lastX);
  const x = (k: number) => (n === 1 ? (firstX + lastX) / 2 : firstX + k * pitch);
  const widest = narrow ? 8 : 12;
  const thick = (amps: number) => 1.6 + (amps / circuit.totalAmps) * (widest - 1.6);
  const beyond = (k: number) => circuit.each.slice(k).reduce((sum, r) => sum + r.amps, 0);
  const bottom = beside ? H - (narrow ? 20 : 34) : narrow ? 236 : 326;
  const mid = (top + bottom) / 2;
  const half = narrow ? 30 : 42;
  const under = fitting(
    circuit.each.map((r, k) => ({
      key: k,
      rank: r.amps,
      x: x(k) - boldWidth(siText(r.amps, 'A'), smallGrown) / 2,
      y: k % 2 ? 19 : 0,
      w: boldWidth(siText(r.amps, 'A'), smallGrown),
    })),
  );
  const names = fitting(circuit.each.map((_, k) => ({ key: k, rank: -k, x: x(k) - smallGrown * 0.8, y: 0, w: smallGrown * 1.6 })));
  const id = `${name}-${narrow ? 'narrow' : 'wide'}`;
  const flow = (amps: number) => ({ animationDuration: `${(0.6 / Math.max(amps / circuit.totalAmps, 0.08)).toFixed(2)}s` });
  const line = (key: string, d: string, amps: number) => (
    <g key={key} fill="none">
      <path d={d} stroke={RUN_COPPER} strokeWidth={thick(amps)} className="night-cable" />
      <path
        d={d}
        stroke="#ffe2c4"
        strokeWidth={Math.max(1.2, thick(amps) * 0.32)}
        strokeDasharray="2 26"
        strokeLinecap="round"
        className="night-flow"
        style={flow(amps)}
      />
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={showing({ narrow, alone })}
      data-src={CALC}
    >
      <title id={`${id}-title`}>
        {`Resistors in parallel: each has the full ${circuit.volts} V; ${circuit.each.map((r, k) => `${siText(r.amps, 'A')} through R${k + 1}`).join(', ')}`}
      </title>
      <text x={narrow ? 10 : 24} y={narrow ? 24 : 28} fontSize={narrow ? 19 : 21} fontWeight={800} fill={INK}>
        <Val v={circuit.volts} unit="V" src="input" svg />
        <tspan fontSize={narrow ? NOTE : 14} fontWeight={400} fill={MUTED}>
          {' '}
          across every resistor
        </tspan>
      </text>
      {/* one line per stretch with the same current, so its corners join: from the source to the first branch, on to each next
          one, down the last; and back along the bottom */}
      {circuit.each.map((_, k) =>
        line(`t${k}`, `M${k === 0 ? `${home},${mid - 8}V${top}` : `${x(k - 1)},${top}`}H${x(k)}${k === n - 1 ? `V${mid - half}` : ''}`, beyond(k)),
      )}
      {circuit.each.slice(0, -1).map((r, k) => line(`d${k}`, `M${x(k)},${top}V${mid - half}`, r.amps))}
      {circuit.each.slice(0, -1).map((r, k) => line(`e${k}`, `M${x(k)},${mid + half}V${bottom}`, r.amps))}
      {circuit.each.map((_, k) =>
        line(`b${k}`, `M${x(k)},${k === n - 1 ? `${mid + half}V${bottom}` : bottom}H${k === 0 ? `${home}V${mid + 8}` : x(k - 1)}`, beyond(k)),
      )}
      <line x1={home - (narrow ? 14 : 20)} x2={home + (narrow ? 14 : 20)} y1={mid - 8} y2={mid - 8} stroke={INK} strokeWidth={3} />
      <line x1={home - (narrow ? 8 : 11)} x2={home + (narrow ? 8 : 11)} y1={mid + 8} y2={mid + 8} stroke={INK} strokeWidth={7} />
      {circuit.each.map((r, k) => (
        <g key={k}>
          <path d={zigzag(mid - half, mid + half, x(k), narrow ? 7 : 10, true)} fill="none" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          {beside ? (
            <text x={x(k) + gap} y={mid - 4} fontSize={size} fontWeight={800} fill={INK} style={HALO}>
              <Si v={r.amps} q="A" svg />
              <tspan x={x(k) + gap} dy="1.3em" fontSize={small} fontWeight={400} fill={MUTED}>
                R{k + 1}, <Si v={r.ohms} q="Ω" entered svg />
              </tspan>
            </text>
          ) : under.has(k) ? (
            <text x={x(k)} y={bottom + (k % 2 ? 43 : 24)} textAnchor="middle" fontSize={small} fontWeight={700} fill={INK}>
              <Si v={r.amps} q="A" svg />
            </text>
          ) : null}
          {!beside && names.has(k) && (
            <text x={x(k)} y={top - 11} textAnchor="middle" fontSize={small} fontWeight={700} fill={INK}>
              R{k + 1}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** The branches of a parallel circuit. */
export function ParallelDrawing({ circuit, id = 'branches', alone = false }: { circuit: CircuitResult; id?: string; alone?: boolean }) {
  return (
    <div className="fit-text">
      {!alone && <Branches id={id} circuit={circuit} narrow={false} />}
      <Branches id={id} circuit={circuit} narrow alone={alone} />
    </div>
  );
}
