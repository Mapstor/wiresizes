// The voltages to ground of a 4-wire delta system (WSZ-057): one winding, between A and C, has its midpoint grounded, so A and C
// stand at half the line voltage and B, the high leg, at √3/2 of it: 207.8 V where the line is 240 V. The triangle's height, no
// table involved. The guide to wire colors shows it because this leg is the one the code has marked orange (110.15). Pure.
export const ENGINE_ID = 'high-leg';
export const DOMAINS = ['us-nominal-voltages', 'nec-high-leg'];
export const HIGH_LEG_CALC = `calc:${ENGINE_ID}`;

export interface DeltaVolts {
  /** Between any two of the three hot wires. */
  line: number;
  /** From A or C to ground. */
  leg: number;
  /** From B to ground. */
  highLeg: number;
}

export function deltaVolts(line: number): DeltaVolts {
  if (!Number.isFinite(line) || line <= 0) throw new RangeError(`no line voltage of ${line} V`);
  return { line, leg: line / 2, highLeg: (line * Math.sqrt(3)) / 2 };
}
