'use client';

// The conduit fill chart (WSZ-056): how many wires of one size fit in each trade size, for every raceway and insulation of
// NEC Annex C, server-rendered for THHN in EMT. The cell the reader picks is read out and drawn: the conduit cut across with
// those wires in it, to scale, how full it is, and how many of them may carry current before the wire is too small for its
// breaker. Cells shade where three wires fit and where four or more do. Data: src/lib/conduit-chart-page.ts.
import { useState } from 'react';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { DataTable, RSTICKY_TH, RTH } from '@/components/content/DataTable';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { ConduitCut } from '@/components/look/ConduitCut';
import { Field, SelectInput } from '@/components/look/Form';
import { buildQuery } from '@/lib/calculations/fields';
import { FILL_AREA_CALC } from '@/lib/calculations/fill-areas';
import type { SizeKey } from '@/lib/verified/awg';
import { formatSize } from '@/lib/verified/awg';
import { CONDUCTOR_TYPES, CONDUIT_FILL_DOMAIN, FILL_NOTES, TRADE_SIZES, raceway } from '@/lib/verified/nec-annex-c';
import { table8Row } from '@/lib/verified/nec-ch9-table8';
import { CHART_RACEWAYS, CHART_START, RACEWAY_NAMES, TYPE_NAMES, ampsAmong, carrying, chartCell, chartRows, chartTrades } from '@/lib/conduit-chart-page';

const SRC = CONDUIT_FILL_DOMAIN;
const AREA = FILL_AREA_CALC;
const LINK = 'text-ink underline decoration-cut-line decoration-2 underline-offset-[3px]';
const CELL = 'whitespace-nowrap border-b border-cut-rule px-1.5 py-1.5 text-right font-figures text-[13px] shadow-[inset_1px_0_0_#ffffff] sm:px-2 sm:text-[13.5px] lg:px-3';
/** Three wires make a circuit with its ground; four or more leave room for a neutral as well. */
const SHADE = (n: number) => (n >= 4 ? 'bg-[#efd8c5] text-ink' : n === 3 ? 'bg-[#faf1e9] text-ink' : n > 0 ? 'bg-white text-ink' : 'bg-white text-[#767676]');

export function ConduitFillChart() {
  const [racewayId, setRaceway] = useState(CHART_START.raceway);
  const [typeId, setType] = useState(CHART_START.type);
  const [cell, setCell] = useState<{ size: SizeKey; trade: string }>({ size: CHART_START.size, trade: CHART_START.trade });
  const trades = chartTrades(racewayId);
  const rows = chartRows(racewayId, typeId);
  const at = (size: SizeKey, trade: string) => rows.find((r) => r.size === size)?.counts[trades.indexOf(trade)] ?? null;
  // a cell that is no longer on the chart gives way to the nearest one that is
  const size = rows.some((r) => r.size === cell.size) ? cell.size : rows[rows.length - 1].size;
  const trade = at(size, cell.trade) !== null ? cell.trade : (trades.find((t) => at(size, t) !== null) as string);
  const c = chartCell(racewayId, typeId, size, trade);
  const wire = carrying(size, typeId);
  const names = RACEWAY_NAMES[racewayId];
  const calculator = `/calculators/conduit-fill-calculator?${buildQuery({ m: 'count', r: racewayId, t: typeId, s: size, ts: TRADE_SIZES.findIndex((t) => t.trade === trade) })}`;

  const onTable = (e: React.MouseEvent) => {
    const td = (e.target as Element).closest<HTMLElement>('td[data-trade]');
    if (td) setCell({ size: td.dataset.for as SizeKey, trade: td.dataset.trade as string });
  };

  const drawn = c.insideIn !== null && c.wireIn !== null && c.n > 0;
  return (
    <div>
      <div className="grid grid-cols-[7.25rem_minmax(0,1fr)] gap-x-4 [grid-template-areas:'pick_pick'_'cut_said'_'facts_facts'] sm:grid-cols-[14rem_minmax(0,1fr)] sm:grid-rows-[auto_auto_1fr] sm:gap-x-9 sm:[grid-template-areas:'cut_pick'_'cut_said'_'cut_facts'] lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-x-14">
        <div className="mb-6 grid max-w-[44rem] grid-cols-2 gap-x-4 [grid-area:pick] sm:mb-7 sm:gap-x-8">
          <Field id="fill-raceway" label="Conduit or tubing">
            <SelectInput id="fill-raceway" value={racewayId} onChange={setRaceway} words>
              {CHART_RACEWAYS.map((id) => (
                <option key={id} value={id} data-src={SRC}>
                  {RACEWAY_NAMES[id].pick}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field id="fill-type" label="Wire insulation">
            <SelectInput id="fill-type" value={typeId} onChange={setType} words>
              {CONDUCTOR_TYPES.map((t) => (
                <option key={t.id} value={t.id} data-src={SRC}>
                  {t.label}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        <div className="[grid-area:cut]">
          {drawn ? (
            <ConduitCut
              key={`${racewayId}-${typeId}-${size}-${trade}`}
              id="fill-cut"
              racewayId={racewayId}
              trade={trade}
              insideIn={c.insideIn as number}
              wires={[{ n: c.n, od: c.wireIn as number, cu: table8Row(size)?.od_in ?? null }]}
              label={`A trade size ${trade} ${names.prose} cut across, with the ${formatSize(size)} ${TYPE_NAMES[typeId]} wires that fit in it lying at the bottom, to scale`}
            />
          ) : (
            <div className="aspect-square w-full rounded-full border-[6px] border-[#57514c]" aria-hidden="true" />
          )}
        </div>
        <p
          role="status"
          className="self-center text-balance font-display text-[21px] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink [grid-area:said] sm:text-[28px] sm:leading-[1.1] lg:text-[36px]"
          data-src={SRC}
        >
          {c.n === 0 ? 'No' : <Num v={c.n} src={SRC} />} {c.n === 1 ? 'wire' : 'wires'} of <Size s={size} /> {TYPE_NAMES[typeId]} {c.n === 1 ? 'fits' : 'fit'} in {trade}{' '}
          {names.prose}
        </p>
        <div className="mt-4 max-w-[40rem] space-y-2 text-[16px] leading-[1.55] text-ink [grid-area:facts] sm:mt-3 sm:text-[16.5px] sm:leading-[1.6]">
          <Facts c={c} wire={wire} size={size} typeId={typeId} calculator={calculator} />
        </div>
      </div>

      <div className="mt-7" onClick={onTable}>
        <DataTable
          id="fill-chart"
          variant="ruled"
          src={SRC}
          aid={false}
          caption={
            <span data-src={SRC}>
              The most {TYPE_NAMES[typeId]} wires of one size in {names.prose}, by trade size, NEC Annex C Table {raceway(racewayId).table}
            </span>
          }
        >
          <thead>
            <tr>
              <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                Wire
              </th>
              {trades.map((t) => (
                <th key={t} scope="col" className={clsx(RTH, '!min-w-0 whitespace-nowrap !px-1.5 sm:!px-2 lg:!px-3')}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.size}>
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap border-b border-cut-rule bg-white px-3 py-1.5 text-left font-figures text-[14.5px] font-semibold text-ink max-sm:pl-0 max-sm:pr-2">
                  <span data-size={r.size}>{r.size}</span>
                </th>
                {r.counts.map((n, k) =>
                  n === null ? (
                    <td key={trades[k]} className={clsx(CELL, 'bg-white text-cut-rule-dark')}>
                      <span aria-hidden="true">–</span>
                      <span className="sr-only">not listed</span>
                    </td>
                  ) : (
                    <td
                      key={trades[k]}
                      data-for={r.size}
                      data-trade={trades[k]}
                      className={clsx(CELL, SHADE(n), 'cursor-pointer hover:outline hover:outline-1 hover:-outline-offset-1 hover:outline-ink', r.size === size && trades[k] === trade && 'font-semibold outline outline-2 -outline-offset-2 outline-ink')}
                    >
                      <Num v={n} src={SRC} />
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </DataTable>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-cut-caption" aria-label="Key">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-4 w-6 border border-cut-rule-dark bg-[#efd8c5]" />
          four wires or more fit
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-4 w-6 border border-cut-rule-dark bg-[#faf1e9]" />
          three fit
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-4 w-6 border border-cut-rule-dark bg-white" />
          fewer than three
        </li>
        <li data-src={SRC}>
          Sizes in AWG; <Num v={250} src={SRC} /> and up in kcmil
        </li>
      </ul>
    </div>
  );
}

function Facts({ c, wire, size, typeId, calculator }: { c: ReturnType<typeof chartCell>; wire: ReturnType<typeof carrying>; size: SizeKey; typeId: string; calculator: string }) {
  const among = wire && c.n > 3 ? ampsAmong(wire.base, c.n) : null;
  return (
    <>
      {c.percent !== null && c.insideIn !== null && (
        <p data-src={AREA}>
          {c.n === 1 ? 'It takes' : 'Together they take'} <Val v={c.percent} unit="%" src={AREA} format={{ fixed: 1 }} /> of the inside, which is{' '}
          <Val v={c.insideIn} unit="in" src={AREA} format={{ fixed: 2 }} /> across; the limit for {c.n === 1 ? 'one wire' : c.n === 2 ? 'two' : 'more than two'} is{' '}
          <Val v={c.limit} unit="%" src={SRC} />
          {c.percent > c.limit + 0.05 && (
            <>
              , and Annex C rounds up from <Num v={FILL_NOTES.roundUpDecimal} src={SRC} /> of a wire (Note 7)
            </>
          )}
          .
        </p>
      )}
      {wire && among && wire.breaker !== null && (
        <p data-src="nec-310-15-corrections">
          {c.n > wire.most ? (
            <>
              <strong>
                Only <Num v={wire.most} src="nec-310-15-corrections" /> of them may carry a full <Val v={wire.breaker} unit="A" src="nec-240-4-d" /> at once
              </strong>
              ; with all <Num v={c.n} src={SRC} /> loaded, each is down to <Val v={among.amps} unit="A" src="calc:ampacity" />.
            </>
          ) : (
            <>
              All <Num v={c.n} src={SRC} /> may carry a full <Val v={wire.breaker} unit="A" src="nec-240-4-d" /> at once.
            </>
          )}
        </p>
      )}
      {wire && among && wire.breaker === null && (
        <p data-src="nec-310-15-corrections">
          With all <Num v={c.n} src={SRC} /> carrying current, <Size s={size} /> copper falls from <Val v={wire.base} unit="A" src="nec-310-16" /> in the{' '}
          <Val v={wire.column} unit="°C" src="nec-310-16" /> column to <Val v={among.amps} unit="A" src="calc:ampacity" />. Up to three lose nothing.
        </p>
      )}
      {typeId === 'thhn' && c.n === 0 && <p>Go up a trade size.</p>}
      <p>
        <Link href={calculator} className={LINK} rel="nofollow">
          Open this in the calculator
        </Link>
      </p>
    </>
  );
}
