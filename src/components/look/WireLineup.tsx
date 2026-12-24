// What to buy for a breaker, drawn (WSZ-059; DESIGN.md "Wire Lineup"): Romex with its jacket cut back, single wires out of their
// conduit, aluminum SER cable, side by side at one scale, and the size people often take that is too thin, crossed out. Diameters
// from src/lib/amp-lineup.ts, colors from src/lib/insulation.ts, each piece named in words under it. The wires come out of their
// jacket once as the drawing appears (globals.css .fan-*, still under reduced motion). Wide and phone versions swap at 640 px.
import { clsx } from 'clsx';
import { COPPER, INSULATION } from '@/lib/insulation';
import type { LineupItem, LineWire } from '@/lib/amp-lineup';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';
import { SER_DOMAIN } from '@/lib/verified/ser-cable-southwire';

const INK = '#111111';
const MUTED = '#555555';
const AMP = 'nec-310-16';
const TERM = 'nec-110-14c';
const ALUMINUM = { light: '#f1eeea', mid: '#c4bdb5', dark: '#8f877f', rim: '#57514c' };
const STEEL = { fill: '#cfcbc6', light: '#ebe8e4', rim: '#57514c' };

const n = (v: number) => Number(v.toFixed(2));
const DOMAIN = { cable: NM_DOMAIN, conduit: AMP, ser: SER_DOMAIN } as const;

/** One wire from the jacket to its stripped end. */
function Strand({ w, d, x, end, tip, perIn, metal, delay }: { w: LineWire; d: string; x: number; end: number; tip: number; perIn: number; metal: typeof COPPER; delay: number }) {
  const wire = w.wireIn * perIn;
  const core = w.metalIn * perIn;
  const line = (stroke: string, width: number, path = d) => (
    <path
      className="fan-strand"
      d={path}
      pathLength={100}
      fill="none"
      stroke={stroke}
      strokeWidth={n(width)}
      style={{ strokeDasharray: 100, '--fan-length': 100, animationDelay: `${delay}ms` } as React.CSSProperties}
    />
  );
  if (w.tone === 'bare') {
    const long = `${d.slice(0, d.lastIndexOf('V'))}V${end + tip}`;
    return (
      <g>
        {line(metal.rim, core + 1.6, long)}
        {line(metal.mid, core, long)}
        {line(metal.light, core * 0.28, long)}
      </g>
    );
  }
  const tone = INSULATION[w.tone];
  return (
    <g>
      {line(tone.rim, wire + 1.8)}
      {line(tone.fill, wire)}
      {w.stripe && line(INSULATION[w.stripe].fill, wire * 0.2)}
      <g className="fan-end">
        <rect x={n(x - core / 2)} y={end} width={n(core)} height={tip} rx={n(core * 0.16)} fill={metal.mid} stroke={metal.rim} strokeWidth={0.9} />
        <rect x={n(x - core * 0.24)} y={end + 1} width={n(core * 0.24)} height={tip - 3} fill={metal.light} />
        <rect x={n(x - wire / 2 - 0.9)} y={end - 0.6} width={n(wire + 1.8)} height={1.2} fill={tone.rim} />
        {w.tape && (
          <rect x={n(x - wire / 2 - 1.4)} y={end - tip - 7} width={n(wire + 2.8)} height={n(tip * 0.8)} rx={1} fill={INSULATION[w.tape].fill} stroke={INSULATION[w.tape].rim} strokeWidth={0.9} />
        )}
      </g>
    </g>
  );
}

interface Layout {
  width: number;
  cut: number;
  end: number;
  tip: number;
  height: number;
  gap: number;
  name: number;
  text: number;
  line: number;
}
const WIDE: Layout = { width: 720, cut: 74, end: 146, tip: 20, height: 268, gap: 7, name: 21, text: 16.4, line: 21.5 };
const PHONE: Layout = { width: 358, cut: 52, end: 100, tip: 14, height: 200, gap: 4, name: 18.5, text: 16.2, line: 18.5 };

/** The long names of large SER cables, 250-250-250-3/0, take two lines on a phone: 250-250- over 250-3/0. */
function nameLines(name: string, narrow: boolean): string[] {
  const parts = name.split('-');
  return narrow && name.length > 12 ? [`${parts.slice(0, 2).join('-')}-`, parts.slice(2).join('-')] : [name];
}

function Plot({ id: name, items: all, label, perIn: scale, narrow }: WireLineupProps & { narrow: boolean }) {
  const s = narrow ? PHONE : WIDE;
  const perIn = narrow ? scale.phone : scale.wide;
  const items = narrow ? all.filter((i) => i.phone) : all;
  const column = s.width / items.length;
  const rows = Math.max(...items.map((i) => nameLines(i.name, narrow).length));
  const height = s.height + (rows - 1) * s.line;
  const id = `${name}-${narrow ? 'narrow' : 'wide'}`;
  return (
    <svg
      viewBox={`0 0 ${s.width} ${height}`}
      width={s.width}
      height={height}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-sm-narrow' : 'swap-sm-wide')}
      data-src={AMP}
    >
      <title id={`${id}-title`}>{label}</title>
      {items.map((item, i) => {
        const cx = (i + 0.5) * column;
        const cover = item.coverIn * perIn;
        const metal = item.metal === 'Cu' ? COPPER : ALUMINUM;
        const across = item.wires.map((w) => Math.max(w.wireIn, w.metalIn) * perIn);
        const total = across.reduce((sum, w) => sum + w, 0);
        const gaps = item.wires.length - 1;
        const gap = Math.min(s.gap, (column - 6 - total) / gaps);
        const inner = (cover - 6 - total) / gaps;
        let left = cx - (total + gap * gaps) / 2;
        let inside = cx - (total + inner * gaps) / 2;
        const y = s.end + s.tip + rows * s.line + 5;
        const jacket = INSULATION[item.jacket];
        const called = nameLines(item.name, narrow);
        return (
          <g key={item.id}>
            {item.wires.map((w, k) => {
              const x = left + across[k] / 2;
              const x0 = inside + across[k] / 2;
              left += across[k] + gap;
              inside += across[k] + inner;
              const lead = s.end - s.cut;
              const mid = s.cut + lead * 0.26;
              const d = `M${n(x0)} ${s.cut - 4}C${n(x0)} ${n(mid)} ${n(x)} ${n(mid)} ${n(x)} ${n(s.cut + lead * 0.55)}V${s.end}`;
              return <Strand key={k} w={w} d={d} x={x} end={s.end} tip={s.tip} perIn={perIn} metal={metal} delay={i * 90 + k * 40} />;
            })}
            {item.kind === 'conduit' ? (
              <g>
                <rect x={n(cx - cover / 2)} y={-2} width={n(cover)} height={s.cut + 2} fill={STEEL.fill} stroke={STEEL.rim} strokeWidth={1.4} />
                <rect x={n(cx - cover * 0.34)} y={0} width={n(cover * 0.16)} height={s.cut - 1} fill={STEEL.light} />
              </g>
            ) : (
              <path
                d={`M${n(cx - cover / 2)} -2V${s.cut - 5}a5 5 0 0 0 5 5H${n(cx + cover / 2 - 5)}a5 5 0 0 0 5 -5V-2`}
                fill={jacket.fill}
                stroke={jacket.rim}
                strokeWidth={1.4}
              />
            )}
            {item.thin && (
              <g className="fan-end" strokeLinecap="square">
                {(
                  [
                    ['#ffffff', narrow ? 8 : 11],
                    [INK, narrow ? 4 : 5.5],
                  ] as const
                ).map(([stroke, width]) => {
                  const half = Math.max(total + gap * gaps, narrow ? 44 : 66) / 2 + (narrow ? 4 : 8);
                  const [y0, y1] = [s.cut + (narrow ? 8 : 12), s.end + s.tip - 2];
                  return <path key={stroke} d={`M${n(cx - half)} ${y0}L${n(cx + half)} ${y1}M${n(cx + half)} ${y0}L${n(cx - half)} ${y1}`} fill="none" stroke={stroke} strokeWidth={width} />;
                })}
              </g>
            )}
            <text textAnchor="middle" fontSize={s.name} fontWeight={800} letterSpacing="-0.02em" fill={INK} data-size={item.size}>
              {called.map((line, k) => (
                <tspan key={line} x={cx} y={y - (called.length - 1 - k) * s.line}>
                  {line}
                </tspan>
              ))}
            </text>
            <text x={cx} y={y + s.line} textAnchor="middle" fontSize={s.text} letterSpacing="-0.01em" fill={MUTED} data-src={DOMAIN[item.kind]}>
              {item.as}
            </text>
            <text x={cx} y={y + 2 * s.line} textAnchor="middle" fontSize={s.text} fontWeight={600} letterSpacing="-0.01em" fill={INK} data-src={AMP}>
              {item.amps} amps
            </text>
            {item.note && (
              <text x={cx} y={y + 3 * s.line} textAnchor="middle" fontSize={s.text} fontWeight={item.thin ? 800 : 400} letterSpacing="-0.01em" fill={item.thin ? INK : MUTED} data-src={TERM}>
                {item.note}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export interface WireLineupProps {
  /** Unique on the page. */
  id: string;
  items: LineupItem[];
  /** What the drawing shows, for screen readers. */
  label: string;
  /** Pixels per inch at both widths: thicker wires need a smaller scale. */
  perIn: { wide: number; phone: number };
}

export function WireLineup(props: WireLineupProps) {
  return (
    <div className="fit-lineup">
      <Plot {...props} narrow={false} />
      <Plot {...props} narrow />
    </div>
  );
}
