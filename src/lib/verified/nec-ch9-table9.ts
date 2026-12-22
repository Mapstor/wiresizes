// data/verified/nec-ch9-table9.json: NEC Chapter 9 Table 9 (2017 text), AC resistance and reactance of 600-volt cables,
// three-phase, 60 Hz, 75 °C, three single conductors in conduit, in ohms to neutral per 1000 ft, 14 AWG to 1000 kcmil
// (WSZ-050). PVC and aluminum conduit share one reactance column; 14 AWG has no aluminum values.
import table from '../../../data/verified/nec-ch9-table9.json';
import type { Material, SizeKey } from './awg';

/** The conduit columns of Table 9. */
export type Raceway = 'pvc' | 'al' | 'steel';
export const RACEWAYS: readonly Raceway[] = ['pvc', 'al', 'steel'];

export interface Table9Row {
  size: SizeKey;
  xl_pvc_al: number;
  xl_steel: number;
  r_cu_pvc: number;
  r_cu_al: number;
  r_cu_steel: number;
  r_al_pvc: number | null;
  r_al_al: number | null;
  r_al_steel: number | null;
}

/** Every row, thinnest first. */
export const TABLE_9_ROWS: Table9Row[] = table.rows;

const ROWS = new Map(TABLE_9_ROWS.map((row) => [row.size, row]));

export function table9Row(size: SizeKey): Table9Row | null {
  return ROWS.get(size) ?? null;
}

/** AC resistance at 75 °C, Ω per 1000 ft, or null where the table has no value. */
export function table9R(size: SizeKey, material: Material, raceway: Raceway): number | null {
  const row = ROWS.get(size);
  if (!row) return null;
  return row[`r_${material === 'Cu' ? 'cu' : 'al'}_${raceway}`];
}

/** Reactance XL, Ω per 1000 ft, or null for a size the table does not have. */
export function table9X(size: SizeKey, raceway: Raceway): number | null {
  const row = ROWS.get(size);
  if (!row) return null;
  return raceway === 'steel' ? row.xl_steel : row.xl_pvc_al;
}
