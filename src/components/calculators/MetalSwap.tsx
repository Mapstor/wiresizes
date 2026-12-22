'use client';

// The aluminum that stands in for a copper conductor (WSZ-052, /guides/copper-vs-aluminum-wire): a slider over the copper
// sizes and, under it, three cut ends at one scale: the copper, the aluminum with its rating and the aluminum that loses no
// more voltage, each strand drawn (diameters and strand counts from NEC Chapter 9 Table 8, The Measured Copper Rule). Their
// rating, drop, weight and worth stand below them, each figure on a bar in the metal's color (The Material Color Rule).
// Numbers from src/lib/calculations/metal-match.ts.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { FIELD_LABEL } from '@/components/look/Form';
import { RUN_ALUMINUM, RUN_COPPER } from '@/components/look/RunBars';
import { ENGINE_ID, MATCH_SIZES, metalMatch, shareOfCopper } from '@/lib/calculations/metal-match';
import type { MatchedSize, MetalMatch } from '@/lib/calculations/metal-match';
import { formatSize } from '@/lib/verified/awg';
import type { Material } from '@/lib/verified/awg';
import { PRICE_YEAR } from '@/lib/verified/metal-prices';

const CALC = `calc:${ENGINE_ID}`;
const TABLE_8 = 'nec-ch9-t8-t9';
const AMP = 'nec-310-16';

/** The copper of a 200 A house service, with 4/0 AWG as its aluminum. */
const START = MATCH_SIZES.indexOf('2/0');
/** The sizes that keep their label under the slider on a phone. */
const PHONE_TICKS = ['12', '8', '4', '1', '2/0', '4/0', '300', '500'];

/** Every drawing is 1.14 in wide, so the three conductors share one scale; 1,000 drawing units to the inch. */
const FIELD_UNITS = 1140;

/** Centers of a concentric conductor's strands, in strand diameters from the middle: one, then 6, 12, 18 … around it. */
function strandCenters(count: number): { x: string; y: string }[] {
  const out = [{ x: '0', y: '0' }];
  for (let layer = 1; out.length < count; layer++) {
    const around = 6 * layer;
    for (let i = 0; i < around; i++) {
      const a = (2 * Math.PI * (i + (layer % 2) / 2)) / around;
      out.push({ x: (layer * Math.cos(a)).toFixed(3), y: (layer * Math.sin(a)).toFixed(3) });
    }
  }
  return out;
}
const layers = (count: number) => Math.round((-3 + Math.sqrt(9 + 12 * (count - 1))) / 6);

const FACE = {
  Cu: { stops: ['#f3c193', '#d6904f', '#a95a26'], rim: '#6b3112' },
  Al: { stops: ['#f2f6fa', '#bccbd9', '#7f98b0'], rim: '#36536f' },
} as const;

/**
 * A stranded conductor's cut end, its overall diameter to scale. On aluminum a dashed ring marks the copper's size.
 * tallestIn: the largest of the three diameters, so their row is no higher than they need.
 */
function CutEnd({ id, conductor, material, tallestIn, copperIn }: { id: string; conductor: MatchedSize; material: Material; tallestIn: number; copperIn?: number }) {
  const across = 2 * layers(conductor.strands) + 1;
  const r = 500 / across;
  const face = FACE[material];
  // the conductor stands at the left edge of its column, in line with its name and its bars
  const at = (inches: number) => ({ transform: `translate(${conductor.diameterIn * 500 + 10}px, ${FIELD_UNITS / 2}px) scale(${inches})` });
  return (
    <span className="swap-field relative block w-full max-w-[216px]" style={{ aspectRatio: `${FIELD_UNITS} / ${Math.round(tallestIn * 1000) + 40}` }}>
      <svg viewBox={`0 0 ${FIELD_UNITS} ${FIELD_UNITS}`} aria-hidden="true" className="absolute left-0 top-1/2 block w-full -translate-y-1/2" data-src={TABLE_8}>
        <defs>
          <linearGradient id={id} x1="0.1" y1="0" x2="0.9" y2="1">
            {face.stops.map((color, i) => (
              <stop key={color} offset={[0, 0.45, 1][i]} stopColor={color} />
            ))}
          </linearGradient>
        </defs>
        <g className="swap-scale" style={at(conductor.diameterIn)}>
          {strandCenters(conductor.strands).map((c, i) => (
            <circle
              key={i}
              cx={(Number(c.x) * 2 * r).toFixed(1)}
              cy={(Number(c.y) * 2 * r).toFixed(1)}
              r={r.toFixed(1)}
              fill={`url(#${id})`}
              stroke={face.rim}
              strokeWidth={0.7}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
        {copperIn !== undefined && (
          <g className="swap-scale" style={at(copperIn)}>
            <circle r={500} fill="none" stroke="#111111" strokeWidth={1.5} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
          </g>
        )}
      </svg>
    </span>
  );
}

interface Column {
  key: string;
  name: ReactNode;
  material: Material;
  conductor: MatchedSize;
}

/** One label column and the three conductors; below 768 px the label takes a line of its own above them. */
const COLUMNS = 'grid grid-cols-3 gap-x-3 sm:gap-x-6 md:grid-cols-[13rem_repeat(3,minmax(0,1fr))] md:gap-x-8';

function Row({ label, cells }: { label: ReactNode; cells: { key: string; figure: ReactNode; share: number; color: string }[] }) {
  return (
    <div role="row" className={clsx(COLUMNS, 'items-end gap-y-1 border-t border-cut-rule py-2.5 md:py-3')}>
      <span role="rowheader" className="col-span-full text-[14px] leading-snug text-cut-muted md:col-span-1 md:self-center md:text-[15.5px] md:text-ink">
        {label}
      </span>
      {cells.map((cell) => (
        <span key={cell.key} role="cell" className="min-w-0">
          <span className="block whitespace-nowrap font-figures text-[17px] font-semibold leading-tight tracking-[-0.03em] text-ink md:text-[21px]">{cell.figure}</span>
          <span aria-hidden="true" className="mt-1.5 block h-[6px] bg-[#f0ebe5]">
            <span className="swap-bar block h-full" style={{ width: `${cell.share.toFixed(1)}%`, backgroundColor: cell.color }} />
          </span>
        </span>
      ))}
    </div>
  );
}

function answer(m: MetalMatch): ReactNode {
  const share = shareOfCopper(m.byAmpacity, m.copper);
  const more = m.moreDropPct;
  return (
    <>
      <strong>
        In place of <Size s={m.copper.size} /> copper, use <Size s={m.byAmpacity.size} /> aluminum.
      </strong>{' '}
      It is rated for at least as much, weighs <Val v={share.weight} unit="%" src={CALC} format={{ fixed: 0 }} /> of the copper and loses{' '}
      <Val v={Math.abs(more)} unit="%" src={CALC} format={{ fixed: 1 }} /> {more >= 0 ? 'more' : 'less'} voltage over the same run.{' '}
      {m.byResistance.size === m.byAmpacity.size ? null : (
        <>
          Where the voltage drop decides, go up to <Size s={m.byResistance.size} />.
        </>
      )}
    </>
  );
}

/** lead: the page's opening paragraph, beside the slider on a wide screen and above it elsewhere. */
export function MetalSwap({ lead }: { lead: ReactNode }) {
  const [index, setIndex] = useState(START);
  const match = metalMatch(MATCH_SIZES[index]);
  if (!match) return null;
  const { copper } = match;

  const columns: Column[] = [
    { key: 'cu', name: 'Copper', material: 'Cu', conductor: copper },
    { key: 'rating', name: 'Aluminum, same rating', material: 'Al', conductor: match.byAmpacity },
    { key: 'drop', name: 'Aluminum, no more drop', material: 'Al', conductor: match.byResistance },
  ];
  const color = (m: Material) => (m === 'Cu' ? RUN_COPPER : RUN_ALUMINUM);
  const cells = (value: (c: Column) => number, figure: (c: Column) => ReactNode) => {
    const top = Math.max(...columns.map(value));
    return columns.map((c) => ({ key: c.key, figure: figure(c), share: (value(c) / top) * 100, color: color(c.material) }));
  };
  const share = (c: Column) => shareOfCopper(c.conductor, copper);
  // copper is the measure of its own shares, so its worth is 100 % and not the aluminum price's
  const worth = (c: Column) => (c.material === 'Cu' ? 100 : share(c).worth);
  const last = MATCH_SIZES.length - 1;
  const tallestIn = Math.max(...columns.map((c) => c.conductor.diameterIn));

  return (
    <div>
      <div className="grid gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
        {lead}
        <div>
          <label htmlFor="swap-size" className={FIELD_LABEL}>
            Slide to your copper size
          </label>
          <input
            id="swap-size"
            type="range"
            min={0}
            max={last}
            step={1}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            aria-valuetext={`${formatSize(copper.size)} copper`}
            className="gauge-range mt-1 w-full"
            data-src={TABLE_8}
          />
          <div aria-hidden="true" className="relative mx-[11px] h-5 text-[13px] text-cut-muted">
            {MATCH_SIZES.map((size, i) => (
              <span
                key={size}
                data-size={size}
                className={clsx(
                  'absolute top-0 -translate-x-1/2 whitespace-nowrap',
                  !PHONE_TICKS.includes(size) && 'max-sm:hidden',
                  i === index && 'font-semibold text-ink',
                )}
                style={{ left: `${(i / last) * 100}%` }}
              >
                {size}
              </span>
            ))}
          </div>
          <p role="status" className="mt-4 text-[17px] leading-[1.55] text-ink max-lg:min-h-[7.5rem] sm:max-lg:min-h-[4.5rem] lg:min-h-[5rem]" data-src={CALC}>
            {answer(match)}
          </p>
        </div>
      </div>

      <div
        role="table"
        aria-label="The copper conductor beside the aluminum that stands in for it"
        className="mt-6 border-y-2 border-ink lg:mt-8"
        data-src={CALC}
      >
        <div role="row" className={clsx(COLUMNS, 'pt-4')}>
          <span role="columnheader" className="sr-only md:not-sr-only md:self-center md:pr-2 md:text-[14px] md:leading-snug md:text-cut-muted">
            Cut ends at one scale. The dashed ring is the copper&apos;s size.
          </span>
          {columns.map((c) => (
            <div key={c.key} role="columnheader" className="flex min-w-0 flex-col">
              <span className="text-[14px] leading-snug text-cut-muted max-md:min-h-[2.5rem] md:text-[15.5px]">{c.name}</span>
              <span className="mt-0.5 whitespace-nowrap font-display text-[19px] font-extrabold leading-none tracking-[-0.035em] text-ink sm:text-[24px] md:text-[32px]">
                <Size s={c.conductor.size} />
              </span>
              <span className="mt-3 block md:mt-4">
                <CutEnd
                  id={`swap-${c.key}`}
                  conductor={c.conductor}
                  material={c.material}
                  tallestIn={tallestIn}
                  copperIn={c.material === 'Al' ? copper.diameterIn : undefined}
                />
              </span>
              <span className="pb-3 pt-2 text-[14px] text-cut-muted">
                <Val v={c.conductor.diameterIn} unit="in" src={TABLE_8} format={{ fixed: 3 }} /> <span className="max-md:hidden">across</span>
              </span>
            </div>
          ))}
        </div>
        <Row
          label={
            <>
              Rated at <Val v={75} unit="°C" src={AMP} />
            </>
          }
          cells={cells(
            (c) => c.conductor.ratedA,
            (c) => (
              <Val v={c.conductor.ratedA} unit="A" src={AMP} />
            ),
          )}
        />
        <Row
          label="Voltage lost on the same run"
          cells={cells(
            (c) => share(c).drop,
            (c) => (
              <Val v={share(c).drop} unit="%" src={CALC} format={{ upTo: 1 }} />
            ),
          )}
        />
        <Row
          label={
            <>
              Bare metal in <Val v={1000} unit="ft" src={CALC} />
            </>
          }
          cells={cells(
            (c) => c.conductor.lb,
            (c) => (
              <Val v={c.conductor.lb} unit="lb" src={CALC} format={{ fixed: 0 }} />
            ),
          )}
        />
        <Row
          label={
            <>
              Worth of that metal, {PRICE_YEAR}
            </>
          }
          cells={cells(worth, (c) => (
            <Val v={worth(c)} unit="%" src={CALC} format={{ fixed: 0 }} />
          ))}
        />
      </div>
    </div>
  );
}
