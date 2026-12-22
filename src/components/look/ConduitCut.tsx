// A conduit cut across with its wires at rest in it, to scale (WSZ-056): the inside at the diameter the NEC's areas stand for, the
// wall from the maker's outside diameter, each wire at the diameter its Annex C counts give with its insulation, and the
// copper at Chapter 9 Table 8's overall diameter. Wires drop in one after the other as the drawing appears, off under
// reduced motion. A raceway whose maker's wall is not on file gets a thin line for a wall. A flat cable lies in the circle it is
// counted as (Note 9). No text in the drawing: what it shows stands beside it.
import type { CSSProperties } from 'react';
import { clsx } from 'clsx';
import { pile } from '@/components/look/pile';
import type { Rested } from '@/components/look/pile';
import { conduitDiameters } from '@/lib/verified/conduit-dimensions';
import { table8Row } from '@/lib/verified/nec-ch9-table8';
import { nmCable } from '@/lib/verified/nm-cable-southwire';

/** Wires of one kind, diameters in inches. */
export interface CutWires {
  n: number;
  /** Across the insulation; a bare wire's own diameter. */
  od: number;
  /** The copper's diameter, null where Table 8 has no row. */
  cu: number | null;
  /** Drawn as an outline: there is room for them, but not for their current. */
  hollow?: boolean;
  /** Aluminum instead of copper inside. */
  aluminum?: boolean;
  /** A cable: its narrow side (null for a round one) and the metal of its conductors, the bare ground last, in. */
  cable?: { heightIn: number | null; metals: number[] };
}

/** `n` NM-B cables of a kind, "12/2", for the drawing. */
export function nmCut(n: number, name: string): CutWires {
  const c = nmCable(name);
  const metals = c && [...Array.from({ length: c.conductors }, () => table8Row(c.size)?.od_in), table8Row(c.ground)?.od_in];
  if (!metals || metals.some((d) => d === undefined)) throw new Error(`conduit drawing: no cable ${name}`);
  return { n, od: c.widthIn, cu: null, cable: { heightIn: c.heightIn, metals: metals as number[] } };
}

/** Half the drawing's width, in its own units. */
const HALF = 150;
/** Above this many wires each is a dot of a few pixels: they are drawn as two paths, without a fall of their own. */
const SINGLES = 64;
const STEEL = '#57514c';
const PLASTIC = '#a39b93';
const JACKET = '#2b2826';
const COPPER = '#d6904f';
const ALUMINUM = '#c4bdb5';

const ring = (x: number, y: number, r: number) => `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`;

/** The conductors of a cable, centers and radii in the drawing's units: in a row in a flat one, the ground in the middle; three around the center of a round one. */
function inCable(c: NonNullable<CutWires['cable']>, r: number, k: number): Rested[] {
  const n = c.metals.length;
  if (c.heightIn === null) {
    const [x, y] = [0.46 * r, 0.62 * r];
    return c.metals.map((d, i) => (i === n - 1 ? { x: 0, y, r: (d / 2) * k } : { x: x * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / (n - 1)), y: x * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / (n - 1)), r: (d / 2) * k }));
  }
  const row = [...c.metals.slice(0, 1), c.metals[n - 1], ...c.metals.slice(1, n - 1)];
  const step = (2 * r - c.heightIn * k) / (n - 1);
  return row.map((d, i) => ({ x: (i - (n - 1) / 2) * step, y: 0, r: (d / 2) * k }));
}

/** Two equal wires lie side by side at the bottom; more of them pile up. */
function settle(radii: number[], R: number): Rested[] | null {
  if (radii.length === 2 && radii[0] === radii[1] && 2 * radii[0] <= R) {
    const r = radii[0];
    const y = Math.sqrt((R - r) ** 2 - r ** 2);
    return [
      { x: -r, y, r },
      { x: r, y, r },
    ];
  }
  return pile(radii, R);
}

export function ConduitCut({
  id,
  racewayId,
  trade,
  insideIn,
  wires,
  label,
  className,
}: {
  /** Unique on the page: the copper face's gradient carries it. */
  id: string;
  racewayId: string;
  trade: string;
  insideIn: number;
  wires: CutWires[];
  /** What the drawing shows, for screen readers. */
  label: string;
  className?: string;
}) {
  const known = conduitDiameters(racewayId, trade);
  const inside = insideIn / 2;
  // a maker's nominal inside can be a hair wider than the NEC's: the wall starts where the NEC's area ends
  const outside = known ? Math.max(known.od / 2, inside * 1.02) : inside * 1.035;
  const k = HALF / outside;
  const R = inside * k;
  const kinds = wires.flatMap((w) => Array.from({ length: w.n }, () => w));
  const placed = settle(
    kinds.map((w) => (w.od / 2) * k),
    R,
  );
  const plastic = racewayId.startsWith('pvc') || racewayId.startsWith('lfnc') || racewayId === 'ent';
  const wall = HALF - R;
  const single = kinds.length <= SINGLES;
  const step = Math.min(70, 900 / Math.max(1, kinds.length));
  return (
    <svg viewBox={`${-HALF - 1} ${-HALF - 1} ${2 * HALF + 2} ${2 * HALF + 2}`} width={302} height={302} role="img" aria-label={label} className={clsx('h-auto w-full', className)}>
      <defs>
        <linearGradient id={`${id}-cu`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#f3c193" />
          <stop offset="0.45" stopColor="#d6904f" />
          <stop offset="1" stopColor="#a95a26" />
        </linearGradient>
      </defs>
      <circle r={(R + wall / 2).toFixed(2)} fill="#ffffff" stroke={plastic ? PLASTIC : STEEL} strokeWidth={wall.toFixed(2)} />
      {placed && single &&
        placed.map((p, i) => {
          const w = kinds[i];
          const top = -Math.sqrt(Math.max(0, (R - p.r) ** 2 - p.x ** 2));
          return (
            <g key={i} className="wire-fall" style={{ '--drop': `${(top - p.y).toFixed(1)}px`, animationDelay: `${Math.round(i * step)}ms` } as CSSProperties}>
              {w.hollow ? (
                <circle cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={(p.r - 1.1).toFixed(2)} fill="#ffffff" stroke={PLASTIC} strokeWidth={1.8} />
              ) : w.cable ? (
                <>
                  {w.cable.heightIn === null ? (
                    <circle cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={(p.r - 0.5).toFixed(2)} fill={JACKET} />
                  ) : (
                    <>
                      <circle cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={(p.r - 0.8).toFixed(2)} fill="#f4f1ed" stroke={PLASTIC} strokeWidth={1.2} />
                      <rect
                        x={(p.x - p.r + 0.5).toFixed(2)}
                        y={(p.y - (w.cable.heightIn / 2) * k).toFixed(2)}
                        width={(2 * p.r - 1).toFixed(2)}
                        height={(w.cable.heightIn * k).toFixed(2)}
                        rx={((w.cable.heightIn / 2) * k).toFixed(2)}
                        fill={JACKET}
                      />
                    </>
                  )}
                  {inCable(w.cable, p.r, k).map((c, j) => (
                    <circle key={j} cx={(p.x + c.x).toFixed(2)} cy={(p.y + c.y).toFixed(2)} r={c.r.toFixed(2)} fill={`url(#${id}-cu)`} />
                  ))}
                </>
              ) : (
                <>
                  <circle cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={(p.r - 0.5).toFixed(2)} fill={JACKET} />
                  {w.cu !== null && <circle cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={((w.cu / 2) * k).toFixed(2)} fill={w.aluminum ? ALUMINUM : `url(#${id}-cu)`} />}
                </>
              )}
            </g>
          );
        })}
      {placed && !single && (
        <g className="wire-all">
          <path d={placed.map((p) => ring(p.x, p.y, Math.max(0.6, p.r - 0.35))).join('')} fill={JACKET} />
          <path d={placed.map((p, i) => (kinds[i].cu === null || kinds[i].aluminum ? '' : ring(p.x, p.y, ((kinds[i].cu as number) / 2) * k))).join('')} fill={COPPER} />
          <path d={placed.map((p, i) => (kinds[i].cu !== null && kinds[i].aluminum ? ring(p.x, p.y, ((kinds[i].cu as number) / 2) * k) : '')).join('')} fill={ALUMINUM} />
        </g>
      )}
    </svg>
  );
}
