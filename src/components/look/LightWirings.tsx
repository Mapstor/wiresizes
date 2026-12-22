// Five ways to feed the same lights (WSZ-053; DESIGN.md "Night Run"): a small plan of each beside the voltage its worst light
// gets, how unevenly the lights share and the cable it takes. Schematic: the lights stand evenly on a row, eight at most.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { DataTable, RTD, RTH } from '@/components/content/DataTable';
import { Val } from '@/components/content/Val';
import { RUN_COPPER } from '@/components/look/RunBars';
import { ENGINE_ID, LIGHT_DECIMALS } from '@/lib/calculations/lighting-run';
import type { LightWiring, WiringResult } from '@/lib/calculations/lighting-run';

const CALC = `calc:${ENGINE_ID}`;
const INK = '#111111';
const V2 = { fixed: LIGHT_DECIMALS };
/** Phones name the unit in the column's head, so the four columns fit a 320 px screen. */
const CELL = 'align-middle !text-[15px] max-sm:!text-[14px]';

export const WIRING_NAMES: Record<LightWiring, { name: string; how: string }> = {
  run: { name: 'One run', how: 'past every light in turn' },
  two: { name: 'Two runs', how: 'the far half on its own cable' },
  tee: { name: 'Fed mid-row (T)', how: 'one cable to the middle, then both ways' },
  loop: { name: 'Loop', how: 'past every light and back to the transformer' },
  each: { name: 'A cable each (hub)', how: 'every light straight to the transformer' },
};

function Sketch({ wiring, lights }: { wiring: LightWiring; lights: number }) {
  const n = Math.min(lights, 8);
  const W = 168;
  const H = 44;
  const row = 13;
  const deep = 34;
  const home = 12;
  const x = (k: number) => 34 + (k * (W - 44)) / (n - 1);
  const near = Math.ceil(n / 2);
  const middle = (x(0) + x(n - 1)) / 2;
  const paths: string[] = {
    run: [`M${home},${row}H${x(n - 1)}`],
    two: [`M${home},${row}H${x(near - 1)}`, `M${home},${row}V${deep}H${(x(near - 1) + x(near)) / 2}V${row}H${x(n - 1)}`],
    tee: [`M${home},${row}V${deep}H${middle}V${row}`, `M${x(0)},${row}H${x(n - 1)}`],
    loop: [`M${home},${row}H${x(n - 1)}V${deep}H${home}Z`],
    each: Array.from({ length: n }, (_, k) => `M${home},${row}V${row + 6 + (k * (deep - row - 4)) / (n - 1)}H${x(k)}V${row}`),
  }[wiring];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" className="h-auto w-[112px] shrink-0 sm:w-[168px]">
      {paths.map((d) => (
        <path key={d} d={d} fill="none" stroke={RUN_COPPER} strokeWidth={wiring === 'each' ? 1.3 : 2} strokeLinejoin="miter" />
      ))}
      <rect x={home - 6} y={row - 6} width={12} height={12} fill={INK} />
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} cx={x(k)} cy={row} r={3.8} fill="#ffffff" stroke={INK} strokeWidth={1.8} />
      ))}
    </svg>
  );
}

export function LightWiringTable({
  id,
  results,
  caption,
  className,
}: {
  id: string;
  results: WiringResult[];
  caption: ReactNode;
  className?: string;
}) {
  const lights = results[0].volts.length;
  return (
    <div className={className}>
      <DataTable id={id} variant="ruled" src={CALC} caption={caption}>
        <thead>
          <tr>
            <th scope="col" className={clsx(RTH, '!text-left')}>
              Wiring
            </th>
            <th scope="col" className={clsx(RTH, '!min-w-0')}>
              Lowest light<span className="sm:hidden">, V</span>
            </th>
            <th scope="col" className={clsx(RTH, '!min-w-0')}>
              Best to worst<span className="sm:hidden">, V</span>
            </th>
            <th scope="col" className={clsx(RTH, '!min-w-0')}>
              Cable<span className="sm:hidden">, ft</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {results.map((r) => (
            <tr key={r.wiring}>
              <th scope="row" className="border-b border-cut-rule py-3 pr-3 text-left align-middle font-normal">
                <span className="flex flex-col gap-x-6 gap-y-2 md:flex-row md:items-center">
                  <Sketch wiring={r.wiring} lights={lights} />
                  <span>
                    <span className="block font-display text-[15px] font-semibold leading-snug text-ink">{WIRING_NAMES[r.wiring].name}</span>
                    <span className="block font-display text-[14px] leading-snug text-cut-muted max-sm:hidden">{WIRING_NAMES[r.wiring].how}</span>
                  </span>
                </span>
              </th>
              <td className={clsx(RTD, CELL, 'font-semibold')}>
                <Val v={Math.max(0, r.lowestV)} unit="V" src={CALC} format={V2} unitFromSm />
              </td>
              <td className={clsx(RTD, CELL)}>
                <Val v={r.highestV - Math.max(0, r.lowestV)} unit="V" src={CALC} format={V2} unitFromSm />
              </td>
              <td className={clsx(RTD, CELL)}>
                <Val v={r.cableFt} unit="ft" src={CALC} format={{ upTo: 1 }} unitFromSm />
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
