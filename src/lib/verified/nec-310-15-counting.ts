// data/verified/nec-310-15-counting-2023.json: which conductors count toward Table 310.15(C)(1), NEC 2023, 310.15(C)(1),
// (E) and (F), from First Revision 8336 of NFPA's 2023 cycle (registry domain nec-310-15-counting; WSZ-049). Before this
// the 310.16 page and the ampacity calculator told the reader the rule was not covered.
import data from '../../../data/verified/nec-310-15-counting-2023.json';
import { ADJUSTMENT_ROWS } from './nec-310-15-C-1';

if (data.status !== 'VERIFIED-2023') throw new Error('nec-310-15-counting-2023.json: not the verified 2023 data');

export const COUNTING_DOMAIN = 'nec-310-15-counting';

export type CountingRowId = 'hot' | 'neutral-two-wire' | 'neutral-unbalanced' | 'neutral-two-of-wye' | 'neutral-nonlinear' | 'ground' | 'spare' | 'not-together';
export interface CountingRow {
  id: CountingRowId;
  counts: boolean;
  /** The section the row is read from. */
  ref: string;
}
export const COUNTING_ROWS: CountingRow[] = data.rows.map((r) => ({ id: r.id as CountingRowId, counts: r.counts, ref: r.ref }));

/** Raceways this short take no adjustment, 310.15(C)(1)(b). */
export const SHORT_RACEWAY = { in: data.short_raceway.max_length_in, mm: data.short_raceway.max_length_mm, ref: data.short_raceway.ref };

/** The first and last count of a Table 310.15(C)(1) band: "7–9" is 7 and 9; "41 and above" has no last count. */
export function bandRange(key: string): { from: number; to: number | null } {
  const m = key.match(/^(\d+)(?:–(\d+))?/);
  if (!m) throw new Error(`Table 310.15(C)(1) band "${key}" is not a range`);
  return { from: Number(m[1]), to: m[2] ? Number(m[2]) : null };
}

/** The adjustment row of a count above three. */
export function bandOf(count: number) {
  const row = ADJUSTMENT_ROWS.find((r) => {
    const { from, to } = bandRange(r.key);
    return count >= from && (to === null || count <= to);
  });
  if (!row) throw new Error(`Table 310.15(C)(1): no band for ${count}`);
  return row;
}
