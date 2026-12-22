// The worked numbers of /calculators/resistor-voltage-drop-calculator (WSZ-053), all from the calculation the page's tool runs
// (src/lib/calculations/resistor-circuits.ts). The first example is the circuit the calculator opens with.
import { CIRCUIT_LIMITS, dividerVolts, droppingResistor, parallelCircuit, seriesCircuit } from './calculations/resistor-circuits';

function must<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`resistor page: no ${what}`);
  return value;
}

/** 12 V across 100, 220 and 330 Ω in series. */
export const SERIES = must(seriesCircuit(12, [100, 220, 330]), 'series example');
/** 20 mA through 470 Ω. */
export const SINGLE = { amps: 0.02, ohms: 470, volts: 0.02 * 470 };
/** 24 V, with 4.8 and 6 V already found: what the third resistor takes, and its ohms at 4 mA. */
export const MISSING = { volts: 24, known: [4.8, 6], rest: 24 - 4.8 - 6, amps: 0.004, ohms: (24 - 4.8 - 6) / 0.004 };

/** 12 V across 4, 6 and 12 Ω in parallel. */
export const PARALLEL = must(parallelCircuit(12, [4, 6, 12]), 'parallel example');
/** 2 Ω in series with 4 and 12 Ω in parallel, on 12 V. */
export const MIXED = (() => {
  const pair = must(parallelCircuit(12, [4, 12]), 'pair');
  const loop = must(seriesCircuit(12, [2, pair.totalOhms]), 'mixed loop');
  const [first, group] = loop.each;
  return {
    ohms: 2,
    branches: [4, 12],
    pairOhms: pair.totalOhms,
    totalOhms: loop.totalOhms,
    amps: loop.totalAmps,
    firstV: first.volts,
    pairV: group.volts,
    volts: 12,
  };
})();

/** Two 10 kΩ resistors on 12 V, alone and with a 10 kΩ load across the second. */
export const DIVIDER = { volts: 12, ohms: 1e4, open: dividerVolts(12, 1e4, 1e4), loaded: dividerVolts(12, 1e4, 1e4, 1e4) };

/** 5 V down to 3.3 V at 20 mA, and an LED of 3.2 V and 20 mA on 12 V. */
export const LOWER = must(droppingResistor({ kind: 'device', supplyV: 5, loadV: 3.3, amps: 0.02 }), 'dropping example');
export const LED = must(droppingResistor({ kind: 'led', supplyV: 12, loadV: 3.2, amps: 0.02 }), 'LED example');

/** The meter example of DOE-HDBK-1011/4-92, page 8: two 100 kΩ resistors on 220 V, a 4.4 MΩ meter across one of them. */
export const METER = { source: 220, ohms: 1e5, meterOhms: 4.4e6, stands: dividerVolts(220, 1e5, 1e5), reads: dividerVolts(220, 1e5, 1e5, 4.4e6) };
// the handbook prints 110 V and 108.9 V, from a ratio rounded to 0.99
if (METER.stands !== 110 || Math.abs(METER.reads - 108.9) > 0.2) throw new Error('resistor page: the meter example no longer matches the handbook');

export const MAX_RESISTORS = CIRCUIT_LIMITS.resistors;
