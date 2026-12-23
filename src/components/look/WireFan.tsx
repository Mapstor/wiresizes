// Twelve wires led out of a conduit and dressed at right angles, each in its own insulation down to a stripped end (WSZ-057;
// DESIGN.md "Dressed Wires"): 12 AWG THHN in trade size 3/4 EMT, diameters to scale. The wires of the chosen place hang at full
// length, the others are pulled back into the bundle, and the chosen one comes down furthest; what each is stands under it.
// Another place or color slides the ends along their columns (globals.css .fan-*, still under reduced motion), and the wires come
// out of the conduit once as the drawing appears. A wide drawing and a phone's swap at 640 px.
import { clsx } from 'clsx';
import { COPPER, INSULATION } from '@/lib/insulation';
import { WIRE_COLORS, wireMeaning } from '@/lib/wire-colors';
import type { WireColor, WirePlace } from '@/lib/wire-colors';
import { fanStrands } from '@/lib/wire-fan';
import type { FanDims, FanSpec } from '@/lib/wire-fan';

const INK = '#111111';
const MUTED = '#555555';
const STEEL = '#57514c';
const CHOSEN = '#f5e3d3';

interface Layout extends FanSpec {
  /** Bare copper under the insulation. */
  tip: number;
  /** How far a usual wire and one that has no place here are pulled back from the full length. */
  usual: number;
  back: number;
  height: number;
}
const WIDE: Layout = { width: 720, pad: 0, perIn: 132, mouth: 34, bend: 24, gap: 4, end: 244, tip: 26, usual: 20, back: 52, height: 344 };
const PHONE: Layout = { width: 358, pad: 0, perIn: 92, mouth: 26, bend: 14, gap: 3, end: 172, tip: 19, usual: 14, back: 36, height: 380 };

export interface WireFanProps {
  /** Unique on the page. */
  id: string;
  dims: FanDims;
  color: WireColor;
  place: WirePlace;
  /** What the drawing shows, for screen readers. */
  label: string;
  /** A tap on a wire picks its color; the menu beside the drawing is the control for everyone else. */
  onPick?: (color: WireColor) => void;
  className?: string;
}

function Plot({ id: name, dims, color, place, label, onPick, narrow }: WireFanProps & { narrow: boolean }) {
  const s = narrow ? PHONE : WIDE;
  const id = `${name}-${narrow ? 'narrow' : 'wide'}`;
  const strands = fanStrands(s, dims, WIRE_COLORS.length);
  // a bare wire has no insulation to end: its copper runs on to the tip
  const bareStrands = fanStrands({ ...s, end: s.end + s.tip }, dims, WIRE_COLORS.length);
  const wire = dims.wireIn * s.perIn;
  const copper = dims.copperIn * s.perIn;
  const [outside, inside] = [dims.outsideIn * s.perIn, dims.insideIn * s.perIn];
  const middle = s.width / 2;
  const column = s.width / WIRE_COLORS.length;
  // the outermost wires lie behind: they turn out first
  const order = WIRE_COLORS.map((_, i) => i).sort((a, b) => Math.min(a, 11 - a) - Math.min(b, 11 - b));
  const names = s.end + s.tip + (narrow ? 13 : 38);
  const at = WIRE_COLORS.findIndex((c) => c.id === color);
  return (
    <svg
      viewBox={`0 0 ${s.width} ${s.height}`}
      width={s.width}
      height={s.height}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-sm-narrow' : 'swap-sm-wide')}
    >
      <title id={`${id}-title`}>{label}</title>
      <defs>
        <linearGradient id={`${id}-cu`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={COPPER.light} />
          <stop offset="0.45" stopColor={COPPER.mid} />
          <stop offset="1" stopColor={COPPER.dark} />
        </linearGradient>
      </defs>
      <rect className="fan-column" x={0} y={s.mouth} width={column} height={s.height - s.mouth} fill={CHOSEN} style={{ transform: `translateX(${(at * column).toFixed(2)}px)` }} />
      {order.map((i) => {
        const c = WIRE_COLORS[i];
        const tone = INSULATION[c.insulation];
        const strand = (c.id === 'bare' ? bareStrands : strands)[i];
        const cut = c.id === color ? 0 : wireMeaning(c.id, place).usual ? s.usual : s.back;
        const bare = c.id === 'bare';
        const w = bare ? copper : wire;
        const line = (stroke: string, width: number) => (
          <path
            className="fan-strand"
            d={strand.d}
            fill="none"
            stroke={stroke}
            strokeWidth={Number(width.toFixed(2))}
            style={{ strokeDasharray: strand.length, strokeDashoffset: cut, '--fan-length': strand.length, animationDelay: `${Math.min(i, 11 - i) * 45}ms` } as React.CSSProperties}
          />
        );
        return (
          <g key={c.id}>
            {line(tone.rim, w + 2)}
            {line(tone.fill, w)}
            {tone.stripe && line(tone.stripe, w * 0.36)}
            {bare && line(COPPER.light, w * 0.26)}
            <g className="fan-end" style={{ transform: `translateY(${-cut}px)` }}>
              {bare ? (
                <rect x={strand.x - copper / 2 - 1} y={s.end + s.tip - 0.6} width={copper + 2} height={1.2} fill={COPPER.rim} />
              ) : (
                <>
                  <rect x={strand.x - copper / 2} y={s.end} width={copper} height={s.tip} rx={copper * 0.18} fill={`url(#${id}-cu)`} stroke={COPPER.rim} strokeWidth={0.9} />
                  <rect x={strand.x - wire / 2 - 1} y={s.end - 0.7} width={wire + 2} height={1.4} fill={tone.rim} />
                </>
              )}
            </g>
          </g>
        );
      })}
      {/* the conduit, cut open, and the top of the panel it comes into */}
      {[-1, 1].map((side) => (
        <rect key={side} x={middle + (side * (outside + inside)) / 4 - (outside - inside) / 4} y={0} width={(outside - inside) / 2} height={s.mouth} fill={STEEL} />
      ))}
      <rect x={0} y={s.mouth - 1} width={middle - outside / 2} height={2} fill={INK} />
      <rect x={middle + outside / 2} y={s.mouth - 1} width={s.width - middle - outside / 2} height={2} fill={INK} />
      {[-1, 1].map((side) => (
        <rect key={side} x={middle + side * (outside / 2 + (narrow ? 2 : 3)) - (narrow ? 6 : 9)} y={s.mouth} width={narrow ? 12 : 18} height={narrow ? 4 : 5.5} rx={1} fill={STEEL} />
      ))}

      {WIRE_COLORS.map((c, i) => {
        const { tag, usual } = wireMeaning(c.id, place);
        const on = c.id === color;
        const x = strands[i].x;
        const ink = on || usual ? INK : MUTED;
        return narrow ? (
          <text key={c.id} transform={`translate(${x - 5.5} ${names}) rotate(90)`} fontSize={16.2} fill={ink} fontWeight={on ? 800 : usual ? 600 : 400} letterSpacing="-0.01em">
            {c.lines.join(' ')}
            {(on || usual) && (
              <tspan dx={6} fill={on ? INK : MUTED} fontWeight={on ? 800 : 400}>
                {tag}
              </tspan>
            )}
          </text>
        ) : (
          <text key={c.id} x={x} y={names} textAnchor="middle" fontSize={16.5} fill={ink} fontWeight={on ? 800 : usual ? 600 : 400} letterSpacing="-0.025em">
            {c.lines.map((l, k) => (
              <tspan key={l} x={x} dy={k > 0 ? 17 : c.lines.length === 2 ? -17 : 0}>
                {l}
              </tspan>
            ))}
            {(on || usual) && (
              <tspan x={x} dy={19} fontSize={16.3} letterSpacing="-0.035em" fill={on ? INK : MUTED} fontWeight={on ? 700 : 400}>
                {tag.replace('phase', 'hot')}
              </tspan>
            )}
          </text>
        );
      })}
      {onPick &&
        WIRE_COLORS.map((c, i) => <rect key={c.id} x={i * column} y={s.mouth} width={column} height={s.height - s.mouth} fill="transparent" className="cursor-pointer" onClick={() => onPick(c.id)} />)}
    </svg>
  );
}

export function WireFan(props: WireFanProps) {
  return (
    <div className={props.className}>
      <Plot {...props} narrow={false} />
      <Plot {...props} narrow />
    </div>
  );
}
