// data/verified/nec-voltage-drop-rules.json: the NEC's voltage-drop notes and mandatory limits by edition, and the
// limits of Chicago, ASHRAE/IES 90.1-2016, California's Title 24 and ABYC E-11 (WSZ-049). Each row keeps the edition it
// was read in and its registry domain. The 3 % and 5 % of the notes must agree across editions, or the module throws.
import data from '../../../data/verified/nec-voltage-drop-rules.json';

export interface VoltageDropRule {
  id: string;
  ref: string;
  part: string;
  edition: string;
  domain: string;
  applies_to: string;
  binding: boolean;
  status: string;
  branch_pct?: number;
  feeder_pct?: number;
  total_pct?: number;
  statement?: string;
  min_size?: string;
  receptacle_load_pct?: number;
  at_flc_pct?: number;
  before?: { feeder_pct: number; branch_pct: number };
}

export const VOLTAGE_DROP_RULES: VoltageDropRule[] = data.rules;

export function voltageDropRule(id: string): VoltageDropRule {
  const rule = VOLTAGE_DROP_RULES.find((r) => r.id === id);
  if (!rule) throw new Error(`nec-voltage-drop-rules.json: no rule ${id}`);
  return rule;
}

/** A percent a rule must have. */
export function rulePct(id: string, key: 'branch_pct' | 'feeder_pct' | 'total_pct' | 'receptacle_load_pct' | 'at_flc_pct'): number {
  const value = voltageDropRule(id)[key];
  if (typeof value !== 'number') throw new Error(`nec-voltage-drop-rules.json: ${id} has no ${key}`);
  return value;
}

/** 2017 NEC 310.10(H)(1): conductors run in parallel from this size up, exceptions apart. */
export const PARALLEL_MIN_SIZE: string = (() => {
  const size = voltageDropRule('parallel-2017').min_size;
  if (!size) throw new Error('nec-voltage-drop-rules.json: parallel-2017 has no min_size');
  return size;
})();

/** The notes' figures: 3 % on a branch circuit or a feeder, 5 % on the two together. */
export const NOTES = { onePct: rulePct('note-branch-2023', 'branch_pct'), totalPct: rulePct('note-branch-2023', 'total_pct') };

for (const [id, key] of [
  ['note-feeder-2023', 'feeder_pct'],
  ['note-branch-2017', 'branch_pct'],
  ['note-feeder-2017', 'feeder_pct'],
] as const) {
  if (rulePct(id, key) !== NOTES.onePct || rulePct(id, 'total_pct') !== NOTES.totalPct) {
    throw new Error(`nec-voltage-drop-rules.json: ${id} differs from the 2023 branch-circuit note`);
  }
}
