// What a wire's color means, place by place (WSZ-057): twelve colors, eight places, from the NEC's rules
// (verified/nec-wire-colors.ts), the custom seven owners put in writing (verified/phase-color-owners.ts) and the house and cord
// documents (verified/house-wire-colors.ts). The finder and its drawing, the tables of the page and the chart pictures read
// this one model, so they cannot disagree. No page text beyond short labels. Pure, and safe for the browser: no registry, no fs.
import type { Insulation } from './insulation';
import { deltaVolts } from './calculations/high-leg';
import { CORD_NEUTRAL, DC_POLARITY, HIGH_LEG } from './verified/nec-wire-colors';
import { CUSTOM_208, CUSTOM_480, phaseOwner } from './verified/phase-color-owners';

export type WireColor = 'black' | 'red' | 'blue' | 'brown' | 'orange' | 'yellow' | 'purple' | 'white' | 'gray' | 'green' | 'green-yellow' | 'bare';

/** Left to right as the drawing hangs them: the hot wires, the neutrals, the grounds. */
export const WIRE_COLORS: { id: WireColor; name: string; lines: [string] | [string, string]; insulation: Insulation }[] = [
  { id: 'black', name: 'Black', lines: ['Black'], insulation: 'black' },
  { id: 'red', name: 'Red', lines: ['Red'], insulation: 'red' },
  { id: 'blue', name: 'Blue', lines: ['Blue'], insulation: 'blue' },
  { id: 'brown', name: 'Brown', lines: ['Brown'], insulation: 'brown' },
  { id: 'orange', name: 'Orange', lines: ['Orange'], insulation: 'orange' },
  { id: 'yellow', name: 'Yellow', lines: ['Yellow'], insulation: 'yellow' },
  { id: 'purple', name: 'Purple', lines: ['Purple'], insulation: 'purple' },
  { id: 'white', name: 'White', lines: ['White'], insulation: 'white' },
  { id: 'gray', name: 'Gray', lines: ['Gray'], insulation: 'gray' },
  { id: 'green', name: 'Green', lines: ['Green'], insulation: 'green' },
  { id: 'green-yellow', name: 'Green with yellow', lines: ['Green,', 'yellow'], insulation: 'green-yellow' },
  { id: 'bare', name: 'Bare copper', lines: ['Bare', 'copper'], insulation: 'bare' },
];

export const wireColor = (id: WireColor) => {
  const c = WIRE_COLORS.find((x) => x.id === id);
  if (!c) throw new Error(`no wire color ${id}`);
  return c;
};

export type WirePlace = 'outlet' | 'switch' | 'v240' | 'y208' | 'y480' | 'delta' | 'cord' | 'dc';

/** `pick`: in the menu; `at`: in the answer, "White at a light switch: …". */
export const WIRE_PLACES: { id: WirePlace; pick: string; at: string }[] = [
  { id: 'outlet', pick: 'Outlet or light', at: 'at an outlet or light' },
  { id: 'switch', pick: 'Light switch', at: 'at a light switch' },
  { id: 'v240', pick: '240 V circuit', at: 'in a 240 V circuit' },
  { id: 'y208', pick: '3-phase 120/208 V', at: 'on 120/208 V' },
  { id: 'y480', pick: '3-phase 277/480 V', at: 'on 277/480 V' },
  { id: 'delta', pick: '120/240 V delta', at: 'on a 120/240 V delta' },
  { id: 'cord', pick: 'Cord or appliance', at: 'in a cord' },
  { id: 'dc', pick: `DC over ${DC_POLARITY.overVolts} V`, at: 'on dc' },
];

/** Volts to ground and between two hot wires, by place. `nominal` is the system as the voltage rule names it. */
export const PLACE_VOLTS = {
  v240: { nominal: '120/240', ground: 120, line: 240 },
  y208: { nominal: '208Y/120', ground: 120, line: 208 },
  y480: { nominal: '480Y/277', ground: 277, line: 480 },
  delta: { nominal: '240/120', ground: 120, line: 240 },
} as const;
export const HIGH_LEG_VOLTS = deltaVolts(PLACE_VOLTS.delta.line).highLeg;

export type WireRole = 'hot' | 'high-leg' | 'neutral' | 'either' | 'ground' | 'positive' | 'negative';
export interface WireMeaning {
  role: WireRole;
  /** The phase the color stands for by custom. */
  phase: 'A' | 'B' | 'C' | null;
  /** The word under the wire in the drawing. */
  tag: string;
  /** One of the colors this place normally has: it hangs at full length, the others are pulled back. */
  usual: boolean;
  /** The other three-phase system the color belongs to by custom: brown where black, red and blue are the rule. */
  belongsTo: 'y208' | 'y480' | null;
}

const PHASES = ['A', 'B', 'C'] as const;
const GROUNDS: readonly WireColor[] = ['green', 'green-yellow', 'bare'];
const NEUTRALS: readonly WireColor[] = ['white', 'gray'];
/** Tucson writes the delta's three hot wires down; its order is the one panels take, B the high leg. */
const DELTA = (() => {
  const colors = phaseOwner('tucson').delta;
  if (!colors || colors[1] !== HIGH_LEG.color || HIGH_LEG.phase !== 'B') throw new Error('wire colors: the delta’s order no longer has the high leg as phase B');
  return colors;
})();
export const PHASE_COLORS: Record<'y208' | 'y480' | 'delta', readonly WireColor[]> = { y208: CUSTOM_208.colors, y480: CUSTOM_480.colors, delta: DELTA };

const USUAL: Record<WirePlace, readonly WireColor[]> = {
  outlet: ['black', 'red', 'white', 'green', 'bare'],
  switch: ['black', 'red', 'white', 'green', 'bare'],
  v240: ['black', 'red', 'white', 'green', 'bare'],
  y208: [...PHASE_COLORS.y208, 'white', 'green'],
  y480: [...PHASE_COLORS.y480, 'gray', 'green'],
  delta: [...PHASE_COLORS.delta, 'white', 'green'],
  cord: ['black', 'brown', 'blue', 'white', 'green', 'green-yellow'],
  dc: ['red', 'black', 'green', 'bare'],
};
if (DC_POLARITY.positive !== 'red' || DC_POLARITY.negative !== 'black') throw new Error('wire colors: the dc colors changed');
if (!CORD_NEUTRAL.applianceColor.endsWith('blue')) throw new Error('wire colors: the neutral of an appliance cord is no longer blue');

export function wireMeaning(color: WireColor, place: WirePlace): WireMeaning {
  const usual = USUAL[place].includes(color);
  const m = (role: WireRole, tag: string, more: Partial<WireMeaning> = {}): WireMeaning => ({ role, tag, usual, phase: null, belongsTo: null, ...more });
  if (GROUNDS.includes(color)) return m('ground', 'ground');
  if (NEUTRALS.includes(color)) return color === 'white' && (place === 'switch' || place === 'v240') ? m('either', 'varies') : m('neutral', 'neutral');
  if (place === 'cord' && color === 'blue') return m('neutral', 'neutral');
  if (place === 'dc') {
    if (color === 'red') return m('positive', '+');
    if (color === 'black') return m('negative', '−');
    return m('hot', 'hot');
  }
  if (place === 'delta' && (color === HIGH_LEG.color || color === phaseOwner('sf').high)) return m('high-leg', 'high leg', { phase: 'B' });
  if (place === 'y208' || place === 'y480' || place === 'delta') {
    const i = PHASE_COLORS[place].indexOf(color);
    if (i >= 0) return m('hot', `phase ${PHASES[i]}`, { phase: PHASES[i] });
    const other = place === 'y480' ? 'y208' : 'y480';
    return m('hot', 'hot', { belongsTo: PHASE_COLORS[other].includes(color) ? other : null });
  }
  return m('hot', 'hot');
}

/** What the finder shows first. */
export const WIRE_START: { color: WireColor; place: WirePlace } = { color: 'black', place: 'outlet' };
