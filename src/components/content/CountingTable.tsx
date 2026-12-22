// Which wires count toward "more than three current-carrying conductors" (WSZ-049): the rows of NEC 2023 310.15(C)(1), (E)
// and (F) in plain words, from src/lib/verified/nec-310-15-counting.ts. The words belong to the row ids, so a row the data
// drops or adds stops the build here. Server component of /guides/nec-table-310-16.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { COUNTING_DOMAIN, COUNTING_ROWS } from '@/lib/verified/nec-310-15-counting';
import type { CountingRowId } from '@/lib/verified/nec-310-15-counting';
import { assertNominal } from '@/lib/verified/us-nominal-voltages';

const VOLTS = 'us-nominal-voltages';
assertNominal([120, 208, 240], 'counting table voltages');
const v = (text: string) => (
  <span className="whitespace-nowrap" data-src={VOLTS}>
    {text}
  </span>
);

const WORDS: Record<CountingRowId, ReactNode> = {
  hot: 'Hot wires, every one of a parallel set',
  'neutral-two-wire': 'Neutral of a two-wire circuit: it carries the full current',
  'neutral-unbalanced': <>Neutral that carries only the unbalanced current, as on a {v('120/240 V')} feeder or multiwire circuit</>,
  'neutral-two-of-wye': <>Neutral with two hots of a {v('208Y/120 V')} system</>,
  'neutral-nonlinear': 'Neutral of a four-wire wye circuit whose load is mostly nonlinear',
  ground: 'Equipment ground or bonding wire',
  spare: 'Spare wires',
  'not-together': 'Wires to parts that cannot be live at the same time',
};

export function CountingTable() {
  return (
    <DataTable id="counting-table" variant="ruled" src={COUNTING_DOMAIN} caption="Does the wire count? 2023 NEC 310.15(C)(1), (E) and (F)">
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Wire in the raceway or cable
          </th>
          <th scope="col" className={RTH}>
            Counts
          </th>
          <th scope="col" className={RTH}>
            Section
          </th>
        </tr>
      </thead>
      <tbody>
        {COUNTING_ROWS.map((r) => (
          <tr key={r.id}>
            <th scope="row" className={clsx(RSTICKY_TD, '!whitespace-normal !font-display !text-[15px] !font-normal leading-snug')}>
              {WORDS[r.id]}
            </th>
            <td className={clsx(RTD, '!font-display !text-[15px]', r.counts && 'font-semibold')}>{r.counts ? 'Yes' : 'No'}</td>
            <td className={RTD}>{r.ref.startsWith('Table') ? 'Table note' : r.ref}</td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
