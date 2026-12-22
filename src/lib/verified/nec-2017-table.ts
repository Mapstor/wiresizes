// data/verified/nec-2017-310-15-b-16.json: the ampacity table by its number in the 2017 NEC, 310.15(B)(16), with the two tables
// that correct it (WSZ-056). Every value is compared here with the 2023 tables, so a page can say that only the numbers of the
// tables changed; the file throws where a value differs.
import data from '../../../data/verified/nec-2017-310-15-b-16.json';
import { AMBIENT_ROWS } from './nec-310-15-B-1-1';
import { ADJUSTMENT_ROWS } from './nec-310-15-C-1';
import { TABLE_310_16_ROWS } from './nec-310-16';
import type { Table31016Column } from './nec-310-16';

export const NEC_2017_TABLE_DOMAIN = data.domain;
if (data.status !== 'verified' || data.edition !== '2017') throw new Error('nec-2017-310-15-b-16.json is not verified as 2017');

export interface RenumberedTable {
  id: string;
  gives: string;
  ref2017: string;
  ref2023: string;
}
export const RENUMBERED: RenumberedTable[] = data.tables.map((t) => ({ id: t.id, gives: t.gives, ref2017: t.ref_2017, ref2023: t.ref_2023 }));

type Rows = Record<string, (number | null)[]>;
const same = (a: number | null, b: number | null | undefined, what: string) => {
  if (a !== b) throw new Error(`nec-2017-310-15-b-16.json: ${what} is ${b} in 2017 and ${a} in 2023`);
  return a === null ? 0 : 1;
};
const ampacity = data.ampacity as Rows;
const ambient = data.ambient as Rows;
const adjustment = data.adjustment as Record<string, number>;
if (Object.keys(ampacity).length !== TABLE_310_16_ROWS.length || Object.keys(ambient).length !== AMBIENT_ROWS.length || Object.keys(adjustment).length !== ADJUSTMENT_ROWS.length) {
  throw new Error('nec-2017-310-15-b-16.json: a table has other rows than its 2023 form');
}
/** The ampacities both editions print, every one of them equal. */
export const SAME_AMPACITIES = TABLE_310_16_ROWS.reduce(
  (n, row) => n + data.columns.reduce((k, c, i) => k + same(row[c as Table31016Column], ampacity[row.size]?.[i], `${row.size} ${c}`), 0),
  0,
);
for (const row of AMBIENT_ROWS) [row.f_60, row.f_75, row.f_90].forEach((f, i) => same(f, ambient[row.key]?.[i], `the factor at ${row.key} °C`));
for (const row of ADJUSTMENT_ROWS) same(row.percent, adjustment[row.key], `the percent for ${row.key} conductors`);
