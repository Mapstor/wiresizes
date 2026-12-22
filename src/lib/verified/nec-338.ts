// data/verified/nec-338-2023.json: what the 2023 NEC says of service-entrance cable (Type SE) in a feeder and
// underground: 338.10(B)(2), 338.10(B)(4)(a) and 338.12 (registry domain nec-338-se-cable; WSZ-051). Read from NFPA's
// 2023-cycle First Revisions and the 2026 cycle's reprints of the 2023 text; the file says which is which.
import data from '../../../data/verified/nec-338-2023.json';

if (data.status !== 'VERIFIED-2023') throw new Error('nec-338-2023.json: not the verified 2023 data');

export const SE_CABLE_DOMAIN = 'nec-338-se-cable';

export type SeRuleId = 'bare-conductor' | 'no-334-80' | 'bundled-in-insulation' | 'small-in-insulation' | 'underground' | 'use-indoors';

/** The section a rule is read from; throws, and fails the build, where the data no longer has the rule. */
export function seRef(id: SeRuleId): string {
  const rule = data.rules.find((r) => r.id === id);
  if (!rule) throw new Error(`nec-338-2023.json: no rule "${id}"`);
  return rule.ref;
}

const small = data.rules.find((r) => r.id === 'small-in-insulation');
if (!small || small.max_size !== '10' || small.column_c !== 60) throw new Error('nec-338-2023.json: the 10 AWG rule no longer reads as written');
/** SE cable's ungrounded conductors up to this size stay in this column when they touch thermal insulation. */
export const SE_SMALL_IN_INSULATION = { maxSize: '10' as const, columnC: small.column_c };

const bundled = data.rules.find((r) => r.id === 'bundled-in-insulation');
if (!bundled || bundled.more_than_cables !== 2) throw new Error('nec-338-2023.json: the bundling rule no longer reads as written');
/** More SE cables than this, touching insulation without spacing, take the Table 310.15(C)(1) factors. */
export const SE_BUNDLED_ABOVE_CABLES = bundled.more_than_cables;
