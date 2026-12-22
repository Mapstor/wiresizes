// The worked ampacity problems of /guides/nec-table-310-16#problems (WSZ-049): one example of each kind of question that
// brings readers to the page (Search Console, 28 days to 2026-12-20: 92 different questions on heat and bundling, 45 on
// terminations and 61 that go from a current to a size). The examples are this site's own; every value comes from the ampacity
// engine and Table 310.16. Throws when an example no longer shows what its text says.
import { ampacityRun, isAmpacityError } from './calculations/ampacity';
import type { AmpacityRun } from './calculations/ampacity';
import { TERMINATION_RULES } from './verified/nec-110-14c';
import { TABLE_310_16_SIZES, columnKey, table31016 } from './verified/nec-310-16';
import type { AmpacityColumn } from './verified/nec-310-16';
import type { Material, SizeKey } from './verified/awg';

export interface AmpacityProblem {
  run: AmpacityRun;
  insulation: string;
  tableA: number;
  factor: number;
  percent: number;
  ampacity: number;
}

function problem(insulation: string, size: SizeKey, material: Material, column: AmpacityColumn, tempF: number, count: number): AmpacityProblem {
  const run = ampacityRun({ size, material, method: 'conductors', column, temp: tempF, unit: 'F', count });
  if (isAmpacityError(run) || run.row === null) throw new Error(`ampacity problems: ${size} ${insulation} does not run`);
  const { tableAmpacity, correctionFactor, adjustmentPercent, ampacity } = run.result;
  if (tableAmpacity === null || correctionFactor === null || ampacity === null) throw new Error(`ampacity problems: ${size} ${insulation} has no ampacity`);
  return { run, insulation, tableA: tableAmpacity, factor: correctionFactor, percent: adjustmentPercent, ampacity };
}

/** The value the terminals of a column allow. */
export function atTerminals(p: AmpacityProblem, column: number): number {
  const cap = p.run.caps.find((c) => c.column === column);
  if (!cap || cap.usableA === null) throw new Error(`ampacity problems: no ${column} °C cap`);
  return cap.usableA;
}

/** Table 310.16's own ambient, °F: no correction. */
const BASE_F = 86;

export const HOT = problem('THWN-2', '3', 'Cu', 90, 110, 3);
export const BUNDLED = problem('THHN', '8', 'Cu', 90, BASE_F, 8);
export const HOT_AND_BUNDLED = problem('THWN', '12', 'Cu', 75, 100, 10);
export const ON_BREAKER = problem('THHN', '4', 'Cu', 90, BASE_F, 3);
export const LARGE = problem('XHHW-2', '250', 'Al', 90, BASE_F, 3);
export const LARGE_BREAKER_A = 200;

if (HOT.percent !== 100 || HOT.factor >= 1) throw new Error('ampacity problems: the heat example has another correction');
if (BUNDLED.factor !== 1 || BUNDLED.percent >= 100) throw new Error('ampacity problems: the bundling example has another correction');
if (HOT_AND_BUNDLED.factor >= 1 || HOT_AND_BUNDLED.percent >= 100) throw new Error('ampacity problems: the third example needs both corrections');
if (!ON_BREAKER.run.caps.every((c) => c.capped)) throw new Error('ampacity problems: the terminals no longer decide the 4 AWG example');
if (atTerminals(ON_BREAKER, TERMINATION_RULES.columnAtOrBelowLimit) > TERMINATION_RULES.limitA) throw new Error('ampacity problems: the 4 AWG example is no longer a circuit of 100 A or less');
if (LARGE_BREAKER_A <= TERMINATION_RULES.limitA || atTerminals(LARGE, TERMINATION_RULES.columnAboveLimit) < LARGE_BREAKER_A) throw new Error('ampacity problems: the 200 A example no longer fits');

/** The first size of a column that carries a current, and the size before it. */
function firstSize(amps: number, material: Material, column: AmpacityColumn): { size: SizeKey; a: number; below: { size: SizeKey; a: number } } {
  const rows = TABLE_310_16_SIZES.map((size) => ({ size, a: table31016(size, columnKey(material, column)) })).filter((r): r is { size: SizeKey; a: number } => r.a !== null);
  const i = rows.findIndex((r) => r.a >= amps);
  if (i < 1) throw new Error(`ampacity problems: no size for ${amps} A`);
  return { ...rows[i], below: rows[i - 1] };
}
export const LOAD_A = 140;
export const LOAD_COLUMN: AmpacityColumn = 75;
export const FOR_LOAD = { cu: firstSize(LOAD_A, 'Cu', LOAD_COLUMN), al: firstSize(LOAD_A, 'Al', LOAD_COLUMN) };
