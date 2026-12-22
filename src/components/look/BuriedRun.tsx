// One run through every place Table 300.5(A) tells apart (WSZ-056; DESIGN.md "Buried Run"): the ground cut open along the
// trench, the conduit leaving the house and stepping to the cover each place asks for, depths to scale, what stands above not.
// The conduit is cut open too, at its own diameters, with the wire in it; cable lies in the soil by itself and gets a sleeve
// under the building. Another conduit, circuit or place moves the run to its new depths (globals.css .buried-*, still under
// reduced motion), and the wire is pulled through once as the drawing appears. A wide drawing with six places and a phone's
// with five swap at 768 px: on a phone the concrete cap takes the lawn's place when it is chosen.
import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';
import { Val } from '@/components/content/Val';
import { RUN_PLACES } from '@/lib/burial-page';
import { SCENES, SCENE_WIDTH, runPath, scatter } from '@/lib/burial-scene';
import type { SceneColor } from '@/lib/burial-scene';
import type { RunMethod, RunPlace } from '@/lib/calculations/burial-depth';
import { CONCRETE, NEC_300_5_DOMAIN } from '@/lib/verified/nec-300-5';

const SRC = NEC_300_5_DOMAIN;
const INK = '#111111';
const MUTED = '#555555';
const SOIL = '#f1ede7';
const CHOSEN = '#f5e3d3';
const PEBBLE = '#dfd8ce';
const LINE = '#ddd6cc';
const STEEL = '#57514c';
const PLASTIC = '#a39b93';
const CONCRETE_GRAY = '#cbc4bb';
const JACKET = '#2b2826';
const COPPER = '#d6904f';

const DEEPEST = 24;

const NAMES: Record<RunPlace, { wide: string; phone: string; note: ReactNode }> = {
  building: { wide: 'House', phone: 'House', note: 'under the building' },
  slab: {
    wide: 'Patio slab',
    phone: 'Slab',
    note: (
      <>
        <Val v={CONCRETE.slab} unit="in" src={SRC} svg /> thick, no vehicles
      </>
    ),
  },
  'dwelling-driveway': { wide: 'Home driveway', phone: 'Driveway', note: 'one- or two-family' },
  general: { wide: 'Lawn', phone: 'Lawn', note: 'or other open ground' },
  'trench-concrete': {
    wide: 'Concrete cap',
    phone: 'Capped',
    note: (
      <>
        <Val v={CONCRETE.trench} unit="in" src={SRC} svg /> thick, in the trench
      </>
    ),
  },
  street: { wide: 'Street', phone: 'Street', note: 'or other driveway, lot' },
};

export interface BuriedRunProps {
  /** Unique on the page. */
  id: string;
  /** Minimum cover by place, in. */
  cover: Record<RunPlace, number>;
  method: RunMethod;
  /** The conduit's diameters, in; null for cable. */
  od: number | null;
  inside: number | null;
  chosen: RunPlace;
  /** What the drawing shows, for screen readers. */
  label: string;
  /** A tap on a place picks it; the select beside the drawing is the control for everyone else. */
  onPick?: (place: RunPlace) => void;
  className?: string;
}

const PEBBLES = scatter(96, 20261222);
const TONE: Record<SceneColor, string> = { ink: INK, paper: '#ffffff', steel: STEEL };

/** What stands on the ground; strokes keep their width when the drawing shrinks. */
function Scene({ place }: { place: RunPlace }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {SCENES[place].map((s, i) => {
        if ('r' in s) return <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={TONE[s.fill]} />;
        const line = s.stroke ? ({ stroke: TONE[s.stroke], strokeWidth: s.w, vectorEffect: 'non-scaling-stroke' } as const) : {};
        if ('d' in s) return <path key={i} d={s.d} fill={s.fill ? TONE[s.fill] : 'none'} {...line} />;
        return <rect key={i} x={s.x} y={s.y} width={s.width} height={s.height} fill={TONE[s.fill]} {...line} />;
      })}
    </g>
  );
}

/** The surface of each place, where it is something other than soil. */
function Surface({ place, x, w, grade, perIn }: { place: RunPlace; x: number; w: number; grade: number; perIn: number }) {
  if (place === 'slab') return <rect x={x + w * 0.05} y={grade} width={w * 0.9} height={CONCRETE.slab * perIn} fill={CONCRETE_GRAY} />;
  if (place === 'dwelling-driveway') return <rect x={x} y={grade} width={w} height={perIn * 0.9} fill={PLASTIC} />;
  if (place === 'street') return <rect x={x} y={grade} width={w} height={perIn * 1.5} fill={STEEL} />;
  return null;
}

function Plot({ id: name, cover, method, od, inside, chosen, label, onPick, narrow }: BuriedRunProps & { narrow: boolean }) {
  const places = narrow ? RUN_PLACES.filter((p) => (chosen === 'trench-concrete' ? p !== 'general' : p !== 'trench-concrete')) : RUN_PLACES;
  const W = narrow ? 358 : 1000;
  const colW = W / places.length;
  const perIn = narrow ? 7 : 8.6;
  const grade = narrow ? 76 : 146;
  const thick = od === null ? (narrow ? 5 : 7) : od * perIn;
  const H = Math.round(grade + DEEPEST * perIn + 4.5 * perIn + (narrow ? 14 : 18));
  const k = colW / SCENE_WIDTH;
  const top = (p: RunPlace) => grade + cover[p] * perIn;
  const ys = places.map((p) => top(p) + thick / 2);
  const bend = Math.max(narrow ? 8 : 15, thick * 0.85);
  // the panel's lower edge: the run starts there
  const rise = { x: colW * (narrow ? 0.4 : 0.36), y: grade - (narrow ? 17 : 38) };
  const path = runPath(
    rise,
    places.slice(1).map((_, i) => colW * (i + 1)),
    ys,
    W,
    bend,
  );
  const id = `${name}-${narrow ? 'narrow' : 'wide'}`;
  const wall = method === 'nonmetallic' ? PLASTIC : STEEL;
  const bore = od === null || inside === null ? 0 : inside * perIn;
  const jacket = od === null ? thick : Math.min(bore * 0.62, narrow ? 7 : 10);
  const copper = od === null ? thick * 0.42 : jacket * 0.5;
  const at = places.indexOf(chosen);
  const number = narrow ? 19 : 25;
  const stroke = (color: string, width: number) => ({ d: path, fill: 'none', stroke: color, strokeWidth: Number(width.toFixed(2)), strokeLinejoin: 'round' }) as const;
  const sleeveW = narrow ? 11 : 15;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-md-narrow' : 'swap-md-wide')}
      data-src={SRC}
    >
      <title id={`${id}-title`}>{label}</title>
      <rect x={0} y={grade} width={W} height={H - grade} fill={SOIL} />
      <rect className="buried-column" x={0} y={grade} width={colW} height={H - grade} fill={CHOSEN} style={{ transform: `translateX(${(at * colW).toFixed(1)}px)` }} />
      {PEBBLES.slice(0, narrow ? 40 : 96).map(([a, b, c], i) => (
        <ellipse key={i} cx={(a * W).toFixed(1)} cy={(grade + 8 + b * (H - grade - 12)).toFixed(1)} rx={((narrow ? 0.8 : 1.2) + c * (narrow ? 1.8 : 3)).toFixed(1)} ry={((narrow ? 0.6 : 0.9) + c * (narrow ? 1.1 : 1.8)).toFixed(1)} fill={PEBBLE} />
      ))}
      {[6, 12, 18, 24].map((t) => (
        <g key={t}>
          <line x1={0} x2={W} y1={grade + t * perIn} y2={grade + t * perIn} stroke={LINE} strokeWidth={1} />
          {!narrow && (
            <text x={6} y={grade + t * perIn - 5} fontSize={14} fill={MUTED}>
              <Val v={t} unit="in" src={SRC} svg />
            </text>
          )}
        </g>
      ))}
      {places.map((p, i) => (
        <g key={p}>
          <Surface place={p} x={i * colW} w={colW} grade={grade} perIn={perIn} />
          <g transform={`translate(${(i * colW).toFixed(1)} ${grade}) scale(${k.toFixed(4)})`}>
            <Scene place={p} />
          </g>
        </g>
      ))}
      <line x1={0} x2={W} y1={grade} y2={grade} stroke={INK} strokeWidth={narrow ? 1.6 : 2} />

      {/* the panel the run comes from */}
      <rect x={rise.x - (narrow ? 7 : 13)} y={rise.y - (narrow ? 18 : 38)} width={narrow ? 14 : 26} height={narrow ? 18 : 38} fill="#ffffff" stroke={INK} strokeWidth={narrow ? 1.6 : 2} />

      {places.includes('trench-concrete') && (
        <rect
          className="buried-move"
          x={places.indexOf('trench-concrete') * colW + colW * 0.12}
          y={-CONCRETE.trench * perIn}
          width={colW * 0.76}
          height={CONCRETE.trench * perIn}
          fill={CONCRETE_GRAY}
          style={{ transform: `translateY(${top('trench-concrete').toFixed(1)}px)` }}
        />
      )}

      {od === null ? (
        <>
          {/* under the building only in a raceway: a sleeve from the panel to the wall */}
          <path className="buried-line" d={runPath(rise, [], [ys[0]], colW * 0.94, bend)} fill="none" stroke={STEEL} strokeWidth={sleeveW} strokeLinejoin="round" />
          <path className="buried-line" d={runPath(rise, [], [ys[0]], colW * 0.94, bend)} fill="none" stroke="#ffffff" strokeWidth={sleeveW - (narrow ? 3 : 4)} strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path className="buried-line" {...stroke(wall, thick)} />
          <path className="buried-line" {...stroke('#ffffff', bore)} />
        </>
      )}
      <path className="buried-line" {...stroke(JACKET, jacket)} />
      <path className="buried-line viz-draw-once" pathLength={1} {...stroke(COPPER, copper)} />

      {places.map((p, i) => {
        const x = (i + 0.5) * colW;
        const inches = cover[p];
        const deep = inches * perIn;
        const under = deep < number * 3.4;
        const labelY = under ? deep + thick + number * 0.98 : deep / 2 + number * 0.36;
        const on = p === chosen;
        const measured = !under || inches > 0;
        return (
          <g key={p}>
            <text x={x} y={narrow ? 15 : 20} textAnchor="middle" fontSize={narrow ? 15.5 : 18} fontWeight={on ? 800 : 600} letterSpacing="-0.01em" fill={on ? INK : MUTED}>
              {narrow ? NAMES[p].phone : NAMES[p].wide}
            </text>
            {!narrow && (
              <text x={x} y={38} textAnchor="middle" fontSize={14} fill={MUTED}>
                {NAMES[p].note}
              </text>
            )}
            {measured && (
              <g className="buried-move" style={{ transform: `translateY(${grade}px)` }}>
                <line className="buried-move" x1={x} x2={x} y1={0} y2={1} stroke={INK} strokeWidth={narrow ? 1.3 : 1.6} style={{ transform: `scaleY(${Math.max(0, deep).toFixed(1)})` } as CSSProperties} />
                <line className="buried-move" x1={x - (narrow ? 5 : 7)} x2={x + (narrow ? 5 : 7)} y1={0} y2={0} stroke={INK} strokeWidth={narrow ? 1.3 : 1.6} style={{ transform: `translateY(${deep.toFixed(1)}px)` }} />
              </g>
            )}
            <text
              className="buried-move"
              x={x}
              y={0}
              textAnchor="middle"
              fontSize={number}
              fontWeight={800}
              letterSpacing="-0.02em"
              fill={INK}
              stroke={on ? CHOSEN : SOIL}
              strokeWidth={narrow ? 5 : 7}
              strokeLinejoin="round"
              paintOrder="stroke"
              style={{ transform: `translateY(${(grade + labelY).toFixed(1)}px)` }}
            >
              <Val v={inches} unit="in" src={SRC} svg />
            </text>
          </g>
        );
      })}
      <rect className="buried-column" x={colW * 0.5 - (narrow ? 14 : 24)} y={narrow ? 20 : 46} width={narrow ? 28 : 48} height={narrow ? 2.5 : 3.5} fill="#b0571f" style={{ transform: `translateX(${(at * colW).toFixed(1)}px)` }} />
      {onPick &&
        places.map((p, i) => <rect key={p} x={i * colW} y={0} width={colW} height={H} fill="transparent" className="cursor-pointer" onClick={() => onPick(p)} />)}
    </svg>
  );
}

export function BuriedRun(props: BuriedRunProps) {
  return (
    <div className={props.className}>
      <Plot {...props} narrow={false} />
      <Plot {...props} narrow />
    </div>
  );
}
