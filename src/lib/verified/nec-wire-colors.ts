// data/verified/nec-conductor-colors-2023.json: what the 2023 NEC says about the color of a wire (WSZ-057). The code fixes the
// neutral (200.6, 200.7), the ground (250.119), polarity on dc over 60 V (210.5(C)(2)) and the high leg (110.15); it names no
// color for any other hot wire. Read from NFPA's records of the 2023 and 2026 cycles, one registry domain per record. The
// pages state the rules in their own words and take the sizes and volts from here.
import data from '../../../data/verified/nec-conductor-colors-2023.json';
import type { SizeKey } from './awg';

if (!data.status.startsWith('VERIFIED-2023')) throw new Error('nec-conductor-colors-2023.json: not the verified 2023 rules');

/** 200.6, 200.7, 200.10 and 250.119. */
export const COLOR_RULE_DOMAIN = 'nec-conductor-colors';
/** 210.5(C), 215.12(C) and 310.6(C). */
export const PHASE_RULE_DOMAIN = 'nec-phase-colors';
/** 110.15, 230.56 and 408.3(E) and (F). */
export const HIGH_LEG_DOMAIN = 'nec-high-leg';
/** 400.22 and 400.23. */
export const CORD_RULE_DOMAIN = 'nec-cord-colors';

const { neutral, ground, dc, high_leg, cords, edition_2026 } = data;

/** The largest size whose neutral must wear its color all along, and the smallest that may be marked at its ends. */
export const COLORED_THROUGH: SizeKey = neutral.small.max_awg as SizeKey;
export const MARKED_AT_ENDS: SizeKey = neutral.large.min_awg as SizeKey;
if (ground.large.min_awg !== neutral.large.min_awg) throw new Error('nec-conductor-colors-2023.json: the neutral and the ground no longer share a size limit');

/** White or gray stripes that make a wire of another color a neutral. */
export const NEUTRAL_STRIPES = neutral.small.stripes;
/** From this many volts up, white and gray are for the neutral except as 200.7(C) allows. */
export const WHITE_RULE_FROM_V = neutral.white_hot.from_volts;

export const DC_POLARITY = { overVolts: dc.over_volts, maxAwg: dc.max_awg as SizeKey, positive: dc.positive, negative: dc.negative, ref: dc.ref };
export const HIGH_LEG = { color: high_leg.color, phase: high_leg.phase, ref: high_leg.ref, phaseRef: high_leg.phase_ref, labelRef: high_leg.label_ref };
export const CORD_NEUTRAL = { colors: cords.neutral.colors, applianceColor: cords.neutral.appliance_color, surface: cords.neutral.surface, ref: cords.neutral.ref, groundRef: cords.ground.ref };
/** The sections 200.6 and 200.7 under their 2026 numbers. */
export const NEUTRAL_2026 = { from: ['200.6', '200.7'] as const, to: [edition_2026.renumbered['200.6'], edition_2026.renumbered['200.7']], stripeRef: edition_2026.neutral_stripe.ref };
