// Pieces the amp-rating guides share (WSZ-042): the two-metal phrase, a drop in volts and percent, a length, a
// receptacle name, and three ruled tables (Table 310.16 around the answer, lengths to a 3 % drop, receptacles by the
// wires that land on them). WSZ-059 adds the words people search in ("50 amp", "6 gauge") and the table of what to buy by
// kind of cable that opens each guide. Server components; every number carries its source.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { AMP_VOLTS, noteFt } from '@/lib/amp-guide';
import { LOW_VOLTS } from '@/lib/amp-guides';
import type { ReachLine } from '@/lib/amp-lineup';
import type { DropRun } from '@/lib/calculations/voltage-drop';
import type { LadderRow } from '@/lib/subpanel-guide';
import type { LengthRow } from '@/lib/amp-guides';
import type { NemaConfig } from '@/lib/verified/nema-receptacle-configs';
import type { SizeKey } from '@/lib/verified/awg';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';

const AMP = 'nec-310-16';
const VD = 'calc:voltage-drop';
const NEMA = 'nema-receptacle-configs';

// phones: three-column tables give way on padding and header width so they fit 390 px
const TIGHT_TH = 'max-sm:!min-w-0 max-sm:!px-2';
const TIGHT_TD = 'max-sm:!px-2';
const WORDS_TD = '!whitespace-normal !font-display !text-left';

/** "a" or "an" before a number read aloud: "an 8 AWG", "an 80 A", "an 11", "an 18". */
export function an(n: string | number): string {
  return /^(8|11|18)/.test(String(n)) ? 'an' : 'a';
}

/** "50 amp", or "50 amps": a rating in words, as titles, headings, openings and questions write it (D-65). */
export function Amp({ v, src, s = false }: { v: number; src: string; s?: boolean }) {
  return (
    <span data-src={src} className="whitespace-nowrap">
      {v} {s ? 'amps' : 'amp'}
    </span>
  );
}

/** "6 gauge" for 40 to 1 AWG, the name on the cable's shelf; "1/0 AWG" and "250 kcmil" keep theirs. */
export function Gauge({ s }: { s: SizeKey }) {
  if (!/^\d+$/.test(s) || Number(s) > 40) return <Size s={s} />;
  return (
    <span data-size={s} className="whitespace-nowrap">
      {s} gauge
    </span>
  );
}

/** A size to buy with what it carries, or an SER cable by name. */
export type BuyCell = { size: SizeKey; amps?: number; src?: string } | { cable: string; amps: number; src?: string };
export interface BuyRow {
  id: string;
  what: ReactNode;
  /** A smaller line under it: when the row applies, or what to ask for in the store. */
  note?: ReactNode;
  src: string;
  /** undefined where the metal isn't sold that way. */
  cu?: BuyCell;
  al?: BuyCell;
}
const SER = 'mfr-southwire-ser';

function BuyValue({ c }: { c: BuyCell | undefined }) {
  if (!c)
    return (
      <td className={clsx(RTD, 'align-top')}>
        <span className="inline-block w-[5ch] text-center">–</span>
      </td>
    );
  return (
    <td className={clsx(RTD, 'align-top')}>
      {'size' in c ? (
        <Size s={c.size} />
      ) : (
        <span className="whitespace-nowrap" data-src={SER}>
          {c.cable}
        </span>
      )}
      {c.amps !== undefined && (
        <span className="block font-display text-[13.5px] text-cut-muted">
          <Val v={c.amps} unit="A" src={c.src ?? AMP} />
        </span>
      )}
    </td>
  );
}

/** What to buy for the breaker by kind of cable, copper and aluminum, with the amps each size carries there. */
export function BuyTable({ id, caption, rows }: { id: string; caption: ReactNode; rows: BuyRow[] }) {
  return (
    <DataTable id={id} variant="ruled" src={AMP} caption={caption}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH, '!min-w-0')}>
            What you run
          </th>
          <th scope="col" className={clsx(RTH, '!min-w-0')}>
            Copper
          </th>
          <th scope="col" className={clsx(RTH, '!min-w-0')}>
            Aluminum
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <th scope="row" className={clsx(RSTICKY_TD, 'align-top !whitespace-normal !font-display !text-[15.5px] !font-semibold !leading-snug')} data-src={r.src}>
              {r.what}
              {r.note && <span className="mt-0.5 block text-[13.5px] font-normal text-cut-muted">{r.note}</span>}
            </th>
            <BuyValue c={r.cu} />
            <BuyValue c={r.al} />
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

/** How far the sizes run at the full rating before the 3 % of the NEC's note: beside the answer, on wide screens. */
export function ReachTable({ id, lines, both = false }: { id: string; lines: ReachLine[]; both?: boolean }) {
  const ratings = [...new Set(lines.map((l) => l.amps))];
  const volts = both ? [LOW_VOLTS, AMP_VOLTS] : [AMP_VOLTS];
  const metals = [
    { key: 'cu', name: 'Copper', material: 'Cu' },
    { key: 'al', name: 'Aluminum', material: 'Al' },
  ] as const;
  return (
    <DataTable
      id={id}
      variant="ruled"
      src={VD}
      caption={
        <>
          How far it runs at the full {ratings.length === 1 ? <Amp v={ratings[0]} src="nec-240-ocpd" s /> : 'load'}, one way, before{' '}
          <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src="nec-continuous-load" /> of the voltage is lost
        </>
      }
    >
      <thead>
        <tr>
          {ratings.length > 1 && (
            <th scope="col" className={clsx(RTH, RSTICKY_TH, '!min-w-0')}>
              Breaker
            </th>
          )}
          {metals.flatMap((m, i) => [
            <th key={m.key} scope="col" className={clsx(RTH, '!min-w-0', i === 0 && ratings.length === 1 && RSTICKY_TH)}>
              {m.name}
            </th>,
            ...volts.map((v) => (
              <th key={`${m.key}-${v}`} scope="col" className={clsx(RTH, '!min-w-0')}>
                <Val v={v} unit="V" src={VD} />
              </th>
            )),
          ])}
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => (
          <tr key={`${l.amps}-${l.cu}`}>
            {ratings.length > 1 && (
              <th scope="row" className={RSTICKY_TD}>
                <Val v={l.amps} unit="A" src="nec-240-ocpd" />
              </th>
            )}
            {metals.flatMap((m, i) => {
              const size = l[m.key];
              const first = i === 0 && ratings.length === 1;
              const Cell = first ? 'th' : 'td';
              return [
                <Cell key={m.key} {...(first ? { scope: 'row' } : {})} className={first ? RSTICKY_TD : RTD}>
                  <Size s={size} />
                </Cell>,
                ...volts.map((v) => (
                  <td key={`${m.key}-${v}`} className={RTD}>
                    <Ft v={noteFt(size, m.material, l.amps, v)} />
                  </td>
                )),
              ];
            })}
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

export function Pair({ cu, al }: { cu: SizeKey; al: SizeKey }) {
  return (
    <>
      <Size s={cu} /> copper or <Size s={al} /> aluminum
    </>
  );
}

/** A drop at the full rating: volts, then percent. */
export function DropText({ run }: { run: DropRun }) {
  return (
    <>
      <Val v={run.vdVolts} unit="V" src={VD} format={{ fixed: 2 }} /> (<Val v={run.vdPct} unit="%" src={VD} format={{ fixed: 2 }} />)
    </>
  );
}

export function Pct({ run }: { run: DropRun }) {
  return <Val v={run.vdPct} unit="%" src={VD} format={{ fixed: 2 }} />;
}

export function Ft({ v }: { v: number }) {
  return <Val v={v} unit="ft" src={VD} format={{ fixed: 0 }} />;
}

export function Cfg({ c }: { c: string }) {
  return <span className="whitespace-nowrap">{c}</span>;
}

/** One metal's Table 310.16 ampacity at the two columns. */
export function LadderTable({ id, rows, metal, low, high }: { id: string; rows: LadderRow[]; metal: 'Copper' | 'Aluminum'; low: number; high: number }) {
  return (
    <DataTable id={id} variant="ruled" src={AMP} caption={`${metal}: Table 310.16 ampacity, A`}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Size
          </th>
          <th scope="col" className={RTH}>
            <Val v={low} unit="°C" src={AMP} />
          </th>
          <th scope="col" className={RTH}>
            <Val v={high} unit="°C" src={AMP} />
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.size}>
            <th scope="row" className={RSTICKY_TD}>
              <Size s={r.size} />
            </th>
            <td className={RTD}>
              <Val v={r.a60} unit="A" src={AMP} />
            </td>
            <td className={RTD}>
              <Val v={r.a75} unit="A" src={AMP} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

/** One metal's lengths to the note's 3 %: at 240 V only, or at 120 V and 240 V. */
export function LengthTable({ id, rows, metal, both, lowVolts, highVolts }: { id: string; rows: LengthRow[]; metal: 'Copper' | 'Aluminum'; both: boolean; lowVolts: number; highVolts: number }) {
  return (
    <DataTable id={id} variant="ruled" src={VD} caption={`${metal}: one-way length to a ${VOLTAGE_DROP_NOTE.feederPct} % drop, ft`}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Size
          </th>
          {both && (
            <th scope="col" className={RTH}>
              <Val v={lowVolts} unit="V" src={VD} />
            </th>
          )}
          <th scope="col" className={RTH}>
            {both ? <Val v={highVolts} unit="V" src={VD} /> : 'Length'}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.size}>
            <th scope="row" className={RSTICKY_TD}>
              <Size s={r.size} />
            </th>
            {both && (
              <td className={RTD}>
                <Ft v={r.ft120} />
              </td>
            )}
            <td className={RTD}>
              <Ft v={r.ft240} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

/** What lands on a receptacle, from its NEMA ratings: a device rated 125 V or 125/250 V has a neutral pole. */
export function receptacleWires(c: NemaConfig): string {
  const neutral = c.volts.startsWith('125');
  const hots = c.poles - (neutral ? 1 : 0);
  if (hots < 1 || hots > 2 || c.wires !== c.poles + (c.grounding ? 1 : 0)) throw new Error(`receptacle wires: ${c.config} no longer reads as hots, neutral and ground`);
  return `${c.wires}: ${hots === 1 ? 'one hot' : 'two hots'}${neutral ? ', a neutral' : ''}${c.grounding ? ' and a ground' : ', no ground'}`;
}

export function ReceptacleTable({ id, configs, caption }: { id: string; configs: NemaConfig[]; caption: string }) {
  return (
    <DataTable id={id} variant="ruled" src={NEMA} caption={caption}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH, TIGHT_TH)}>
            Receptacle
          </th>
          <th scope="col" className={clsx(RTH, TIGHT_TH)}>
            Volts
          </th>
          <th scope="col" className={clsx(RTH, TIGHT_TH, '!text-left')}>
            Wires
          </th>
        </tr>
      </thead>
      <tbody>
        {configs.map((c) => (
          <tr key={c.config}>
            <th scope="row" className={clsx(RSTICKY_TD, TIGHT_TD)}>
              {c.config}
            </th>
            <td className={clsx(RTD, TIGHT_TD)}>{c.volts} V</td>
            <td className={clsx(RTD, TIGHT_TD, WORDS_TD)}>{receptacleWires(c)}</td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
