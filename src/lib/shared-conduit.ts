// How many current-carrying wires of a small size can share a conduit before the breaker 240.4(D) allows is too large for
// them (WSZ-049): the 90 °C value of Table 310.16 times the percent of Table 310.15(C)(1), at 30 °C. The breaker holds as
// long as the result is not below it; the terminals' own limit (110.14(C)) is checked too. Throws when the table no longer
// gives the answer the ampacity page writes out.
import { ampacityRun, isAmpacityError } from './calculations/ampacity';
import { max240_4D } from './verified/nec-240-4-d';
import { bandOf, bandRange } from './verified/nec-310-15-counting';
import type { SizeKey } from './verified/awg';

const BASE_C = 30;

function valueAt(size: SizeKey, count: number): { adjustedA: number; terminalA: number; tableA: number; percent: number } {
  const run = ampacityRun({ size, material: 'Cu', method: 'conductors', column: 90, temp: BASE_C, unit: 'C', count });
  if (isAmpacityError(run) || run.result.ampacity === null || run.result.tableAmpacity === null) throw new Error(`shared conduit: ${size} AWG does not run`);
  const cap = run.caps.find((c) => c.column === 60);
  if (!cap || cap.usableA === null) throw new Error('shared conduit: no 60 °C terminal value');
  return { adjustedA: run.result.ampacity, terminalA: cap.usableA, tableA: run.result.tableAmpacity, percent: run.result.adjustmentPercent };
}

export interface SharedConduit {
  size: SizeKey;
  breakerA: number;
  /** The Table 310.16 value the correction starts from. */
  tableA: number;
  /** The most current-carrying wires that keep the breaker, with their percent and value. */
  most: { count: number; percent: number; ampacity: number };
  /** One wire more. */
  next: { count: number; percent: number; ampacity: number };
}

export function sharedConduit(size: SizeKey): SharedConduit {
  const breakerA = max240_4D(size, 'Cu')?.max_ocpd_a ?? null;
  if (breakerA === null) throw new Error(`shared conduit: 240.4(D) does not reach ${size} AWG`);
  let count = 3;
  while (valueAt(size, count + 1).adjustedA >= breakerA) count++;
  const most = valueAt(size, count);
  const next = valueAt(size, count + 1);
  if (most.terminalA < breakerA) throw new Error(`shared conduit: the terminals hold ${size} AWG below its breaker`);
  if (bandRange(bandOf(count).key).to !== count) throw new Error('shared conduit: the limit is not the end of a band');
  return {
    size,
    breakerA,
    tableA: most.tableA,
    most: { count, percent: most.percent, ampacity: most.adjustedA },
    next: { count: count + 1, percent: next.percent, ampacity: next.adjustedA },
  };
}
