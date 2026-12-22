// data/verified/stranded-resistance.json: the DC resistance of stranded copper and aluminum wire at 75 °C from Michigan State
// University's Electrical Tech Note 212, Table 212.1 (registry domain stranded-resistance-75c; WSZ-049). NIST's tables are
// for solid wire; most questions that bring a reader to the wire resistance page ask about stranded.
import data from '../../../data/verified/stranded-resistance.json';
import type { Material, SizeKey } from './awg';

if (data.status !== 'VERIFIED-2026-12') throw new Error('stranded-resistance.json: not the verified data');

export const STRANDED_DOMAIN = 'stranded-resistance-75c';
/** The temperature the table is for, °C. */
export const STRANDED_TEMP_C = data.temp_c;
/** The table prints three significant figures. */
export const STRANDED_SIG = data.significant_figures;

const ROWS = new Map<SizeKey, { cu: number; al: number }>(data.rows.map((r) => [r.size, { cu: r.cu, al: r.al }]));
/** The sizes it lists, thin to thick. */
export const STRANDED_SIZES: SizeKey[] = data.rows.map((r) => r.size);

/** Ω per 1000 ft at 75 °C, or null for a size the table doesn't list. */
export function r75Stranded(size: SizeKey, material: Material): number | null {
  const row = ROWS.get(size);
  return row ? (material === 'Cu' ? row.cu : row.al) : null;
}
