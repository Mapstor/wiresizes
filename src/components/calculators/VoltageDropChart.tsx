'use client';

// The voltage drop chart (WSZ-050): one table for any supply, length and metal, in percent, in volts or as the longest
// run within 3 %. It is server-rendered for 100 ft of copper on 120 V, redraws as the reader changes a setting, and reads
// out the cell the reader points at, with a link that opens the same run in the calculator. Cells shade by band (within
// 3 %, 3 to 5 %, above); a current the wire may not carry leaves its cell hatched. Data: src/lib/vd-chart-page.ts.
import { useState } from 'react';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { DataTable, RSTICKY_TH, RTH } from '@/components/content/DataTable';
import { Num } from '@/components/content/Num';
import { Val } from '@/components/content/Val';
import { Field, SelectInput, Segmented, TextInput, describedBy } from '@/components/look/Form';
import { buildQuery, fieldNumber } from '@/lib/calculations/fields';
import { formatValue, materialName } from '@/lib/calculations/format';
import { ENGINE_ID, NEC_LENGTH_MAX_FT, NEC_SIG } from '@/lib/calculations/nec-voltage-drop';
import { formatSize } from '@/lib/verified/awg';
import type { Material, SizeKey } from '@/lib/verified/awg';
import { NOTES } from '@/lib/verified/nec-voltage-drop-rules';
import {
  CHART_START,
  CHART_START_CELL,
  CHART_SUPPLIES,
  bandOf,
  chartAmps,
  chartReach,
  chartRun,
  chartSizes,
  sizeForRun,
  supplyOf,
} from '@/lib/vd-chart-page';
import type { Band } from '@/lib/vd-chart-page';

const CALC = `calc:${ENGINE_ID}`;
const NOTE = 'nec-continuous-load';
const LINK = 'text-ink underline decoration-cut-line decoration-2 underline-offset-[3px]';

type View = 'pct' | 'volts' | 'reach';

export const BAND_CELL: Record<Band, string> = {
  within: 'bg-[#efd8c5] font-medium text-ink',
  between: 'bg-[#faf1e9] text-ink',
  above: 'bg-white text-[#5a5a5a]',
};
/** A current the wire may not carry: fine diagonal lines, no figure. */
export const HATCH = 'bg-white [background-image:repeating-linear-gradient(135deg,#e6e1db_0_1px,transparent_1px_7px)]';

const CELL = 'whitespace-nowrap border-b border-cut-rule px-1.5 py-1.5 text-right font-figures text-[13px] shadow-[inset_1px_0_0_#ffffff] sm:px-2 sm:text-[13.5px] lg:px-3';

/** Two decimals below 10, one from there: 6.67, 12.5. */
const figure = (v: number) => ({ fixed: v < 9.995 ? 2 : 1 });

export function VoltageDropChart() {
  const [supplyId, setSupplyId] = useState(CHART_START.supply);
  const [length, setLength] = useState(String(CHART_START.lengthFt));
  const [material, setMaterial] = useState<Material>(CHART_START.material);
  const [view, setView] = useState<View>('pct');
  const [cell, setCell] = useState<{ size: SizeKey; amps: number }>(CHART_START_CELL);
  const supply = supplyOf(supplyId);
  const typed = fieldNumber(length);
  const lengthOk = typed >= 1 && typed <= NEC_LENGTH_MAX_FT;
  const ft = lengthOk ? typed : CHART_START.lengthFt;
  const amps = chartAmps(supply.circuit);
  const sizes = chartSizes(supply.circuit, material);
  // a cell that is no longer on the chart gives way to the first one that is
  const valid = sizes.includes(cell.size) && amps.includes(cell.amps) && chartRun(supply, material, ft, cell.size, cell.amps) !== null;
  const read = valid ? cell : { size: sizes[2], amps: amps.filter((a) => chartRun(supply, material, ft, sizes[2], a)).slice(-1)[0] };
  const run = chartRun(supply, material, ft, read.size, read.amps);
  const best = sizeForRun(supply, material, read.amps, ft);
  const metal = materialName(material);
  const calculator = `/calculators/voltage-drop-calculator?${buildQuery({
    mode: 'check',
    circuit: supply.circuit,
    volts: supply.volts,
    load: read.amps,
    loadUnit: 'A',
    material,
    size: read.size,
    length: ft,
    lengthUnit: 'ft',
  })}`;

  const onTable = (e: React.MouseEvent) => {
    const td = (e.target as Element).closest<HTMLElement>('td[data-amps]');
    if (td) setCell({ size: td.dataset.for as SizeKey, amps: Number(td.dataset.amps) });
  };

  const caption = (
    <span data-src={CALC}>
      {view === 'reach' ? (
        <>
          Longest one-way run of {metal} wire in feet within a <Val v={NOTES.onePct} unit="%" src={NOTE} /> drop
        </>
      ) : (
        <>
          {view === 'pct' ? 'Voltage drop in percent' : 'Voltage drop in volts'} over <Val v={ft} unit="ft" src="input" /> of {metal} wire, one way
        </>
      )}
      , <Val v={supply.volts} unit="V" src="input" /> {supply.name}, by wire size and current
    </span>
  );

  return (
    <div>
      <div className="grid gap-x-4 gap-y-5 min-[360px]:grid-cols-[minmax(0,1fr)_7rem] sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-[minmax(0,14rem)_minmax(0,8rem)_auto_auto] lg:items-end">
        <Field id="chart-supply" label="Supply">
          <SelectInput id="chart-supply" value={supplyId} onChange={setSupplyId} words>
            {CHART_SUPPLIES.map((s) => (
              <option key={s.id} value={s.id} data-src={CALC}>
                {s.volts} V {s.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field id="chart-length" label="Feet, one way" error={lengthOk ? undefined : 'From 1 to 5,000 ft.'}>
          <TextInput
            id="chart-length"
            value={length}
            onChange={setLength}
            error={lengthOk ? undefined : 'From 1 to 5,000 ft.'}
            describedById={describedBy('chart-length', lengthOk ? undefined : 'error', false)}
          />
        </Field>
        <div className="max-sm:min-[360px]:col-span-2">
          <Segmented
            name="chart-metal"
            legend="Conductor"
            value={material}
            options={[
              { value: 'Cu', label: 'Copper' },
              { value: 'Al', label: 'Aluminum' },
            ]}
            onChange={setMaterial}
          />
        </div>
        <div className="max-sm:min-[360px]:col-span-2">
          <Segmented
            name="chart-view"
            legend="Show"
            value={view}
            options={[
              { value: 'pct', label: 'Percent' },
              { value: 'volts', label: 'Volts' },
              { value: 'reach', label: 'Longest run' },
            ]}
            onChange={setView}
          />
        </div>
      </div>

      {run && (
        <p className="mt-6 border-t border-cut-rule pt-4 text-[16.5px] leading-[1.6] text-ink" role="status" data-src={CALC}>
          <strong>
            <span data-size={read.size} className="whitespace-nowrap">
              {formatSize(read.size)}
            </span>{' '}
            {metal} at <Val v={read.amps} unit="A" src={CALC} />
          </strong>{' '}
          over <Val v={ft} unit="ft" src="input" /> on <Val v={supply.volts} unit="V" src="input" /> loses{' '}
          <Val v={run.vdVolts} unit="V" src={CALC} format={{ sig: NEC_SIG }} />,{' '}
          <strong>
            <Val v={run.vdPct} unit="%" src={CALC} format={{ sig: NEC_SIG }} />
          </strong>
          .{' '}
          {bandOf(run.vdPct) === 'within' ? (
            <>
              It stays within <Val v={NOTES.onePct} unit="%" src={NOTE} /> for{' '}
              <Val v={chartReach(supply, material, read.size, read.amps) as number} unit="ft" src={CALC} />.
            </>
          ) : best ? (
            <>
              To stay within <Val v={NOTES.onePct} unit="%" src={NOTE} />, use{' '}
              <strong>
                <span data-size={best.input.size} className="whitespace-nowrap">
                  {formatSize(best.input.size)}
                </span>
              </strong>
              .
            </>
          ) : null}{' '}
          <Link href={calculator} className={LINK} rel="nofollow">
            Open this run in the calculator
          </Link>
        </p>
      )}

      <div className="mt-6" onClick={onTable}>
        <DataTable id="drop-chart" variant="ruled" src={CALC} caption={caption} aid={false}>
          <thead>
            <tr>
              <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                Size
              </th>
              {amps.map((a) => (
                <th key={a} scope="col" className={clsx(RTH, '!min-w-0 whitespace-nowrap !px-1.5 sm:!px-2 lg:!px-3')}>
                  <Val v={a} unit="A" src={CALC} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sizes.map((size) => (
              <tr key={size}>
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap border-b border-cut-rule bg-white px-3 py-1.5 text-left font-figures text-[14.5px] font-semibold text-ink max-sm:pl-0 max-sm:pr-2">
                  <span data-size={size}>{size}</span>
                </th>
                {amps.map((a) => {
                  const r = chartRun(supply, material, ft, size, a);
                  if (!r) {
                    return (
                      <td key={a} className={clsx(CELL, HATCH)}>
                        <span className="sr-only">more than the wire may carry</span>
                      </td>
                    );
                  }
                  const on = valid && read.size === size && read.amps === a;
                  const reach = view === 'reach' ? (chartReach(supply, material, size, a) as number) : 0;
                  const value = view === 'pct' ? r.vdPct : r.vdVolts;
                  return (
                    <td
                      key={a}
                      data-for={size}
                      data-amps={a}
                      className={clsx(CELL, 'cursor-pointer hover:outline hover:outline-1 hover:-outline-offset-1 hover:outline-ink', view === 'reach' ? 'bg-white text-ink' : BAND_CELL[bandOf(r.vdPct)], on && 'outline outline-2 -outline-offset-2 outline-ink')}
                    >
                      {view === 'reach' ? (
                        reach >= 1 ? (
                          formatValue(reach)
                        ) : (
                          '<1'
                        )
                      ) : (
                        <Num v={value} src={CALC} format={figure(value)} />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </DataTable>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-cut-caption" aria-label="Key">
        {view !== 'reach' && (
          <>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-4 w-6 border border-cut-rule-dark bg-[#efd8c5]" />
              <span data-src={NOTE}>
                within <Val v={NOTES.onePct} unit="%" src={NOTE} />
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-4 w-6 border border-cut-rule-dark bg-[#faf1e9]" />
              <span data-src={NOTE}>
                up to <Val v={NOTES.totalPct} unit="%" src={NOTE} />
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-4 w-6 border border-cut-rule-dark bg-white" />
              <span data-src={NOTE}>
                above <Val v={NOTES.totalPct} unit="%" src={NOTE} />
              </span>
            </li>
          </>
        )}
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className={clsx('inline-block h-4 w-6 border border-cut-rule-dark', HATCH)} />
          more current than the wire may carry
        </li>
      </ul>
    </div>
  );
}
