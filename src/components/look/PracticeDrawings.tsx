// The practice test's drawings (WSZ-058): what an exam booklet shows beside a question, drawn from the question's own values. A motor's
// nameplate, an air conditioner's plate, resistors on a supply, cables in a box, conduits at a pull box, a run from the panel, and the
// cut ends of the wires in an answer. None of them gives the answer away. Cable jackets and wires wear their real colors
// (src/lib/insulation.ts), which the question's text or the drawing's title names. Server and client; no motion.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { formatValue } from '@/lib/calculations/format';
import { hpNumber } from '@/lib/calculations/motor-flc';
import { COPPER, INSULATION } from '@/lib/insulation';
import type { Insulation } from '@/lib/insulation';
import type { CableIn, Figure } from '@/lib/practice/types';
import { conductor, formatSize } from '@/lib/verified/awg';
import type { SizeKey } from '@/lib/verified/awg';

const GIVEN = 'calc:practice-test';
const INK = '#111111';
const MUTED = '#555555';
const STEEL = '#57514c';
const GUIDE = '#c4bdb5';
const ALUMINUM = { light: '#f1eeea', mid: '#c4bdb5', dark: '#8f877f', rim: '#57514c' };

const n = (v: number) => Number(v.toFixed(2));

interface Labelled {
  /** Unique on the page. */
  id: string;
  className?: string;
}

function Frame({ id, w, h, title, className, children }: Labelled & { w: number; h: number; title: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-labelledby={`${id}-t`} className={clsx('h-auto w-full font-display', className)} style={{ maxWidth: w * 1.12 }}>
      <title id={`${id}-t`} data-src={GIVEN}>
        {title}
      </title>
      {children}
    </svg>
  );
}

// ── Plates ──────────────────────────────────────────────────────────────

interface Cell {
  x: number;
  y: number;
  label: string;
  value: ReactNode;
}

function Plate({ id, className, title, name, h, cells, size = 23 }: Labelled & { title: string; name: string; h: number; cells: Cell[]; size?: number }) {
  const W = 300;
  return (
    <Frame id={id} w={W} h={h} title={title} className={className}>
      <rect x={1.25} y={1.25} width={W - 2.5} height={h - 2.5} rx={7} fill="#ffffff" stroke={INK} strokeWidth={2.5} />
      {[
        [13, 13],
        [W - 13, 13],
        [13, h - 13],
        [W - 13, h - 13],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="none" stroke={INK} strokeWidth={1.5} />
      ))}
      <text x={W / 2} y={27} textAnchor="middle" fontSize={15.5} fontWeight={800} letterSpacing="0.02em" fill={INK}>
        {name}
      </text>
      <path d={`M24 39H${W - 24}`} stroke={INK} strokeWidth={1.5} />
      {cells.map((c) => (
        <g key={c.label}>
          <text x={c.x} y={c.y} fontSize={13.5} fill={MUTED}>
            {c.label}
          </text>
          <text x={c.x} y={c.y + 25} fontSize={size} fontWeight={600} letterSpacing="-0.03em" fill={INK} className="font-figures">
            {c.value}
          </text>
        </g>
      ))}
    </Frame>
  );
}

function MotorPlate({ f, ...rest }: Labelled & { f: Extract<Figure, { kind: 'nameplate' }> }) {
  const hp = formatValue(hpNumber(f.hp), { fraction: true });
  return (
    <Plate
      {...rest}
      name="AC MOTOR"
      h={176}
      title={`A motor’s nameplate: ${hp} hp, ${f.phase === '3' ? 'three-phase' : 'single-phase'}, ${f.volts} V, ${f.amps} A at full load, service factor ${f.serviceFactor}`}
      cells={[
        { x: 28, y: 62, label: 'HP', value: <Num v={hpNumber(f.hp)} src={GIVEN} format={{ fraction: true }} svg /> },
        { x: 122, y: 62, label: 'Phase', value: <Num v={Number(f.phase)} src={GIVEN} svg /> },
        { x: 206, y: 62, label: 'Volts', value: <Num v={f.volts} src={GIVEN} svg /> },
        { x: 28, y: 122, label: 'Full-load amps', value: <Num v={f.amps} src={GIVEN} svg /> },
        { x: 162, y: 122, label: 'Service factor', value: <Num v={f.serviceFactor} src={GIVEN} format={{ fixed: 2 }} svg /> },
      ]}
    />
  );
}

function AcPlate({ f, ...rest }: Labelled & { f: Extract<Figure, { kind: 'ac-plate' }> }) {
  return (
    <Plate
      {...rest}
      name="AIR CONDITIONER"
      h={176}
      size={25}
      title={`An air conditioner’s plate: minimum circuit ampacity ${f.mca} A, maximum breaker or fuse ${f.mocp} A`}
      cells={[
        { x: 28, y: 62, label: 'Minimum circuit ampacity (MCA)', value: <Val v={f.mca} unit="A" src={GIVEN} svg /> },
        { x: 28, y: 122, label: 'Maximum breaker or fuse (MOCP)', value: <Val v={f.mocp} unit="A" src={GIVEN} svg /> },
      ]}
    />
  );
}

// ── Resistors ──────────────────────────────────────────────────────────────

/** A resistor's zigzag, along a horizontal line or down a vertical one. */
function zigzag(from: number, to: number, across: number, vertical = false): string {
  const teeth = 6;
  const step = (to - from) / (teeth + 1);
  const at = (along: number, off: number) => (vertical ? `${n(across + off)} ${n(along)}` : `${n(along)} ${n(across + off)}`);
  return `L${at(from, 0)}${Array.from({ length: teeth }, (_, k) => `L${at(from + step * (k + 0.75 + (k === 0 ? 0 : k / teeth / 3)), k % 2 ? 8 : -8)}`).join('')}L${at(to, 0)}`;
}

function Resistors({ f, ...rest }: Labelled & { f: Extract<Figure, { kind: 'circuit' }> }) {
  const [W, H] = [300, 176];
  const [left, right, top, bottom] = [30, 284, 46, 152];
  const mid = (top + bottom) / 2;
  const list = f.ohms.map((o) => `${o} Ω`);
  const title = `${f.wiring === 'series' ? 'Resistors in series' : 'Resistors in parallel'} on ${f.volts} V: ${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  const source = (
    <>
      <circle cx={left} cy={mid} r={15} fill="#ffffff" stroke={INK} strokeWidth={2.2} />
      <path d={`M${left - 8} ${mid}c3 -8 5.5 -8 8 0s5 8 8 0`} fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      <text x={left + 23} y={mid + 6} fontSize={17} fontWeight={800} fill={INK}>
        <Val v={f.volts} unit="V" src={GIVEN} svg />
      </text>
    </>
  );
  const line = { fill: 'none', stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round' as const };
  if (f.wiring === 'series') {
    const step = (right - left) / f.ohms.length;
    const at = f.ohms.map((_, k) => left + (k + 0.5) * step);
    return (
      <Frame {...rest} w={W} h={H} title={title}>
        <path d={`M${left} ${mid}V${top}${at.map((x) => zigzag(x - 25, x + 25, top)).join('')}L${right} ${top}V${bottom}H${left}Z`} {...line} />
        {f.ohms.map((o, k) => (
          <text key={k} x={at[k]} y={top - 17} textAnchor="middle" fontSize={16} fontWeight={700} fill={INK}>
            <Val v={o} unit="Ω" src={GIVEN} svg />
          </text>
        ))}
        {source}
      </Frame>
    );
  }
  const first = f.volts < 100 ? 104 : 116;
  const last = f.ohms.length > 3 ? 258 : 246;
  const at = f.ohms.map((_, k) => first + (k * (last - first)) / Math.max(1, f.ohms.length - 1));
  return (
    <Frame {...rest} w={W} h={H} title={title}>
      <path d={`M${left} ${mid}V${top - 24}H${last}M${left} ${mid}V${bottom}H${last}`} {...line} />
      {f.ohms.map((o, k) => (
        <g key={k}>
          <path d={`M${at[k]} ${top - 24}${zigzag(mid - 37, mid + 13, at[k], true)}L${at[k]} ${bottom}`} {...line} />
          {k < f.ohms.length - 1 && [top - 24, bottom].map((y) => <circle key={y} cx={at[k]} cy={y} r={3.4} fill={INK} />)}
          <text x={at[k] + 13} y={mid - 6} fontSize={15} fontWeight={700} fill={INK}>
            <Val v={o} unit="Ω" src={GIVEN} svg />
          </text>
        </g>
      ))}
      {source}
    </Frame>
  );
}

// ── Boxes ──────────────────────────────────────────────────────────────

const JACKET: Record<string, Insulation> = { '14': 'white', '12': 'yellow', '10': 'orange' };
const wiresOf = (c: CableIn): Insulation[] => (c.conductors === 2 ? ['black', 'bare', 'white'] : ['black', 'red', 'bare', 'white']);

function Box({ f, ...rest }: Labelled & { f: Extract<Figure, { kind: 'box' }> }) {
  const [W, H] = [300, 230];
  const [x0, x1, y0, y1] = [34, 266, 58, 222];
  const pitch = (x1 - x0 - 16) / f.cables.length;
  const names = f.cables.map((c) => `${c.size}/${c.conductors}`);
  const device = f.device !== null;
  const jacketEnd = f.clamps ? y0 + 26 : y0 + 12;
  return (
    <Frame
      {...rest}
      w={W}
      h={H}
      title={`A box with ${names.length} cables coming in at the top, ${names.join(', ')}, each with a bare ground${device ? ', and one receptacle' : ''}. The cable clamps are ${f.clamps ? 'inside' : 'outside'} the box. A white jacket is 14 AWG, a yellow one 12 AWG.`}
    >
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="#ffffff" stroke={INK} strokeWidth={2.6} />
      {device && <Receptacle x={(x0 + x1) / 2} y={y1 - 33} />}
      {f.cables.map((c, i) => {
        const cx = x0 + 8 + (i + 0.5) * pitch;
        const wires = wiresOf(c);
        const wire = c.size === '14' ? 5.4 : c.size === '12' ? 6.4 : 7.6;
        const gap = Math.min(15, (pitch - 14) / wires.length);
        const tone = INSULATION[JACKET[c.size] ?? 'white'];
        const end = device ? 142 : 166;
        return (
          <g key={i}>
            {wires.map((w, k) => {
              const off = k - (wires.length - 1) / 2;
              const from = cx + off * 6.5;
              const to = cx + off * gap;
              const d = `M${n(from)} ${jacketEnd - 6}C${n(from)} ${jacketEnd + 18} ${n(to)} ${jacketEnd + 8} ${n(to)} ${jacketEnd + 30}V${end + (k % 2 ? 8 : 0)}`;
              const t = INSULATION[w];
              const wide = w === 'bare' ? wire * 0.62 : wire;
              return (
                <g key={w} fill="none">
                  {w !== 'bare' && <path d={`${d}v8`} stroke={COPPER.rim} strokeWidth={wire * 0.62 + 1} />}
                  {w !== 'bare' && <path d={`${d}v7.5`} stroke={COPPER.mid} strokeWidth={wire * 0.62 - 0.6} />}
                  <path d={d} stroke={t.rim} strokeWidth={wide + 1.6} />
                  <path d={d} stroke={t.fill} strokeWidth={wide} />
                </g>
              );
            })}
            <path d={`M${n(cx - 20)} 0V${jacketEnd}H${n(cx + 20)}V0`} fill={tone.fill} stroke={tone.rim} strokeWidth={1.6} />
            <text x={cx} y={33} textAnchor="middle" fontSize={16} fontWeight={800} fill={INK} data-size={c.size}>
              {names[i]}
            </text>
            <g fill={STEEL}>
              <rect x={n(cx - 28)} y={f.clamps ? y0 + 9 : y0 - 13} width={56} height={9} />
              {[-23.5, 23.5].map((s) => (
                <circle key={s} cx={cx + s} cy={(f.clamps ? y0 + 9 : y0 - 13) + 4.5} r={2.2} fill="#ffffff" />
              ))}
            </g>
          </g>
        );
      })}
    </Frame>
  );
}

/** A duplex receptacle lying on its side. */
function Receptacle({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-68} y={-20} width={136} height={40} rx={6} fill="#ffffff" stroke={INK} strokeWidth={2} />
      {[-34, 34].map((cx) => (
        <g key={cx} transform={`translate(${cx} 0)`} fill={INK}>
          <rect x={-22} y={-14} width={44} height={28} rx={9} fill="#f4f1ed" stroke={INK} strokeWidth={1.4} />
          <rect x={-8} y={-9} width={12} height={2.6} />
          <rect x={-8} y={6} width={9} height={2.6} />
          <circle cx={11} cy={0} r={2.8} />
        </g>
      ))}
    </g>
  );
}

function PullBox({ f, ...rest }: Labelled & { f: Extract<Figure, { kind: 'pull-box' }> }) {
  const [W, H] = [300, 224];
  const [x0, x1, y0, y1] = [92, 268, 42, 188];
  const sizes = [f.largestIn, ...f.othersIn];
  const perIn = Math.min(9.5, 92 / sizes.reduce((s, v) => s + v, 0));
  const gap = 13;
  const tall = sizes.map((s) => s * perIn);
  let at = 0;
  const lanes = tall.map((t) => {
    const mid = at + t / 2;
    at += t + gap;
    return mid;
  });
  const total = at - gap;
  // the conduit at the top turns down into the one farthest to the right, so the wires never cross
  const yOf = (k: number) => y0 + (y1 - y0 - total) / 2 + lanes[k];
  const xOf = (k: number) => x1 - (x1 - x0 - total) / 2 - lanes[k];
  const text = sizes.map((s) => formatValue(s, { fraction: true }));
  return (
    <Frame {...rest} w={W} h={H} title={`A pull box with conduits of ${text.slice(0, -1).join(', ')} and ${text[text.length - 1]} inches in its left wall and the same in its bottom. The distance from the left wall to the right wall is asked for.`}>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="#ffffff" stroke={INK} strokeWidth={2.6} />
      {sizes.map((s, k) => {
        const [y, x, t] = [yOf(k), xOf(k), tall[k]];
        const bend = `M${x0 - 14} ${n(y)}H${n(x - 34)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + 34)}V${y1 + 14}`;
        return (
          <g key={k}>
            {[-0.2, 0.2].map((o) => (
              <path key={o} d={bend} transform={`translate(${n(-o * t)} ${n(o * t)})`} fill="none" stroke={INSULATION.black.fill} strokeWidth={Math.max(2.4, t * 0.17)} />
            ))}
            <rect x={x0 - 36} y={n(y - t / 2)} width={42} height={n(t)} fill="#ffffff" stroke={STEEL} strokeWidth={2.4} />
            <rect x={n(x - t / 2)} y={y1 - 6} width={n(t)} height={36} fill="#ffffff" stroke={STEEL} strokeWidth={2.4} />
            <text x={x0 - 43} y={n(y + 5.5)} textAnchor="end" fontSize={16} fontWeight={700} fill={INK}>
              <Val v={s} unit="in" src={GIVEN} format={Number.isInteger(s) ? undefined : { fraction: true }} svg />
            </text>
          </g>
        );
      })}
      <g stroke={INK} strokeWidth={1.6} fill="none">
        <path d={`M${x0} ${y0 - 8}V8M${x1} ${y0 - 8}V8M${x0 + 2} 18H${(x0 + x1) / 2 - 15}M${(x0 + x1) / 2 + 15} 18H${x1 - 2}`} />
        <path d={`M${x0 + 9} 13.5L${x0 + 2} 18L${x0 + 9} 22.5M${x1 - 9} 13.5L${x1 - 2} 18L${x1 - 9} 22.5`} />
      </g>
      <text x={(x0 + x1) / 2} y={25} textAnchor="middle" fontSize={21} fontWeight={800} fill={INK}>
        ?
      </text>
    </Frame>
  );
}

// ── A run ──────────────────────────────────────────────────────────────

function Run({ f, ...rest }: Labelled & { f: Extract<Figure, { kind: 'run' }> }) {
  const [W, H] = [300, 150];
  const metal = f.metal === 'Cu' ? COPPER : ALUMINUM;
  const lines = f.three ? [54, 66, 78] : [58, 74];
  const [from, to] = [50, 244];
  return (
    <Frame {...rest} w={W} h={H} title={`A run from a ${f.volts} V panel to a load of ${f.amps} A, ${f.lengthFt} ft of ${formatSize(f.size)} ${f.metal === 'Cu' ? 'copper' : 'aluminum'}, ${f.three ? 'three hot wires' : 'two wires'}`}>
      {lines.map((y) => (
        <g key={y}>
          <path d={`M${from} ${y}H${to}`} stroke={metal.rim} strokeWidth={6.4} />
          <path d={`M${from} ${y}H${to}`} stroke={metal.mid} strokeWidth={5} />
          <path d={`M${from} ${y - 1}H${to}`} stroke={metal.light} strokeWidth={1.4} />
        </g>
      ))}
      <rect x={10} y={30} width={40} height={72} fill="#ffffff" stroke={INK} strokeWidth={2.4} />
      {[42, 54, 66, 78].map((y) => (
        <g key={y} fill={INK}>
          <rect x={16} y={y} width={12} height={7} />
          <rect x={32} y={y} width={12} height={7} />
        </g>
      ))}
      <rect x={to} y={42} width={46} height={48} fill={INK} />
      <text x={to + 23} y={72} textAnchor="middle" fontSize={16} fontWeight={800} fill="#ffffff">
        <Val v={f.amps} unit="A" src={GIVEN} svg />
      </text>
      <text x={10} y={20} fontSize={16} fontWeight={800} fill={INK}>
        <Val v={f.volts} unit="V" src={GIVEN} svg />
        {f.three ? ', three-phase' : ''}
      </text>
      <text x={(from + to) / 2} y={lines[0] - 13} textAnchor="middle" fontSize={15.5} fontWeight={700} fill={INK}>
        <Size s={f.size} svg /> {f.metal === 'Cu' ? 'copper' : 'aluminum'}
      </text>
      <g stroke={GUIDE} strokeWidth={1.5} fill="none">
        <path d={`M${from + 1} 106V126M${to - 1} 106V126M${from + 2} 118H${to - 2}`} />
      </g>
      <rect x={(from + to) / 2 - 36} y={106} width={72} height={24} fill="#ffffff" />
      <text x={(from + to) / 2} y={124} textAnchor="middle" fontSize={17} fontWeight={800} fill={INK}>
        <Val v={f.lengthFt} unit="ft" src={GIVEN} svg />
      </text>
    </Frame>
  );
}

/** What a question shows beside its text. */
export function QuestionDrawing({ figure, ...rest }: Labelled & { figure: Figure }) {
  switch (figure.kind) {
    case 'nameplate':
      return <MotorPlate f={figure} {...rest} />;
    case 'ac-plate':
      return <AcPlate f={figure} {...rest} />;
    case 'circuit':
      return <Resistors f={figure} {...rest} />;
    case 'box':
      return <Box f={figure} {...rest} />;
    case 'pull-box':
      return <PullBox f={figure} {...rest} />;
    case 'run':
      return <Run f={figure} {...rest} />;
  }
}

// ── Wire ends ──────────────────────────────────────────────────────────────

/** The metal of the wire ends below, once in a page. */
export function WireEndPaint({ id }: { id: string }) {
  return (
    <svg width={0} height={0} aria-hidden="true" className="absolute">
      <defs>
        {[
          { key: 'cu', ...COPPER },
          { key: 'al', ...ALUMINUM },
        ].map((m) => (
          <linearGradient key={m.key} id={`${id}-${m.key}`} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0" stopColor={m.light} />
            <stop offset="0.45" stopColor={m.mid} />
            <stop offset="1" stopColor={m.dark} />
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}

/** How wide the largest of a question's wire ends is drawn, px; the others keep to its scale. */
const WIDEST = 40;
export function wireEndScale(sizes: SizeKey[]): number {
  return WIDEST / Math.max(...sizes.map((s) => conductor(s)?.diameterMm ?? 0));
}

/** The cut end of a wire, to the scale of its neighbors, in the middle of a fixed field. */
export function WireEnd({ size, aluminum, scale, paint }: { size: SizeKey; aluminum?: boolean; scale: number; paint: string }) {
  const c = conductor(size);
  if (!c) throw new Error(`practice drawings: no ${size}`);
  const r = (c.diameterMm * scale) / 2;
  const metal = aluminum ? ALUMINUM : COPPER;
  return (
    <svg viewBox={`${-WIDEST / 2 - 1} ${-WIDEST / 2 - 1} ${WIDEST + 2} ${WIDEST + 2}`} width={WIDEST + 2} height={WIDEST + 2} aria-hidden="true" className="shrink-0">
      <circle r={n(r)} fill={`url(#${paint}-${aluminum ? 'al' : 'cu'})`} stroke={metal.rim} strokeWidth={0.9} />
    </svg>
  );
}
