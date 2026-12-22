// data/verified/nec-ch9-table8.json: NEC Chapter 9 Table 8 (2017 text), direct-current resistance at 75 °C in Ω per 1000 ft,
// stranded from 18 AWG to 2000 kcmil and solid from 18 to 8 AWG, with area, strand count and overall diameter, and the
// table's temperature note, R2 = R1 × [1 + α (T2 − 75)] (WSZ-049).
import table from '../../../data/verified/nec-ch9-table8.json';
import type { Material, SizeKey } from './awg';

export interface Table8Row {
  size: SizeKey;
  cmil: number;
  mm2: number;
  strands: number;
  /** Overall diameter, in. */
  od_in: number;
  cu: number;
  al: number;
}

export interface Table8Solid {
  size: SizeKey;
  od_in: number;
  cu: number;
  al: number;
}

/** The stranded rows, thinnest first. */
export const TABLE_8_ROWS: Table8Row[] = table.stranded;
/** The solid rows, 18 to 8 AWG. */
export const TABLE_8_SOLID: Table8Solid[] = table.solid;

const STRANDED = new Map(TABLE_8_ROWS.map((row) => [row.size, row]));
const SOLID = new Map(TABLE_8_SOLID.map((row) => [row.size, row]));

export function table8Row(size: SizeKey): Table8Row | null {
  return STRANDED.get(size) ?? null;
}

/** Table 8 lists the size solid (18 to 8 AWG). */
export function listedSolid(size: SizeKey): boolean {
  return SOLID.has(size);
}

/** DC resistance at 75 °C, Ω per 1000 ft, or null for a size the table does not have in that construction. */
export function table8R(size: SizeKey, material: Material, solid = false): number | null {
  const row = solid ? SOLID.get(size) : STRANDED.get(size);
  if (!row) return null;
  return material === 'Cu' ? row.cu : row.al;
}

/** α at 75 °C from the table's temperature note: 0.00323 for copper, 0.00330 for aluminum. */
export const TABLE_8_ALPHA: Record<Material, number> = {
  Cu: table.temperature_note.alpha_cu_75c,
  Al: table.temperature_note.alpha_al_75c,
};

/** The temperature of the table's values, °C. */
export const TABLE_8_TEMP_C = 75;

/** The smallest aluminum size any page offers (Table 310.16's first aluminum row). */
export const MIN_ALUMINUM: SizeKey = table.min_aluminum_size.size;
