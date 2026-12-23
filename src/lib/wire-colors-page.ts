// The numbers and rows behind the wire color guide (WSZ-057): its tables, its drawings and its three chart pictures read them from
// here, so a picture and the page it stands on say the same. Facts come from the verified modules; the short texts of a row are
// ours and name the section or the custom behind them. Server side (the voltage list reads the registry). Pure otherwise.
import type { Insulation } from './insulation';
import { boreOf } from './burial-page';
import { wireDiameter } from './calculations/fill-areas';
import { PHASE_COLORS, PLACE_VOLTS } from './wire-colors';
import type { FanDims } from './wire-fan';
import { areaCmil, conductor } from './verified/awg';
import type { SizeKey } from './verified/awg';
import { JACKET_BY_SIZE, JACKET_DOMAIN, NO_JACKET_CODE_FROM } from './verified/house-wire-colors';
import { ROWS_240_4_D } from './verified/nec-240-4-d';
import { table31016 } from './verified/nec-310-16';
import { table8Row } from './verified/nec-ch9-table8';
import { COLORED_THROUGH, COLOR_RULE_DOMAIN, CORD_RULE_DOMAIN, HIGH_LEG_DOMAIN, MARKED_AT_ENDS, PHASE_RULE_DOMAIN } from './verified/nec-wire-colors';
import { NM_CABLES } from './verified/nm-cable-southwire';
import type { NmCable } from './verified/nm-cable-southwire';
import { OWNERS_DOMAIN } from './verified/phase-color-owners';
import { NOMINAL_SINGLE_PHASE, NOMINAL_THREE_PHASE } from './verified/us-nominal-voltages';

for (const { nominal } of Object.values(PLACE_VOLTS)) {
  if (![...NOMINAL_SINGLE_PHASE, ...NOMINAL_THREE_PHASE].includes(nominal)) throw new Error(`wire colors: ${nominal} is not a nominal system voltage`);
}

// ── Drawings ────────────────────────────────────────────────────────────

const solidIn = (size: SizeKey): number => {
  const c = conductor(size);
  if (!c) throw new Error(`wire colors: no ${size} AWG`);
  return c.diameterMm / 25.4;
};
const thhnIn = (size: SizeKey): number => {
  const d = wireDiameter('thhn', size);
  if (d === null) throw new Error(`wire colors: no THHN diameter for ${size}`);
  return d;
};

/** The wires of the opening drawing and the conduit they come from. */
export const FAN_WIRE: SizeKey = '12';
export const FAN_TRADE = '3/4';
export const FAN_DIMS: FanDims = (() => {
  const pipe = boreOf('emt', FAN_TRADE);
  if (!pipe) throw new Error('wire colors: no EMT of that size');
  return { wireIn: thhnIn(FAN_WIRE), copperIn: solidIn(FAN_WIRE), outsideIn: pipe.od, insideIn: pipe.inside };
})();

export interface TapeRow {
  size: SizeKey;
  /** From this size's place on, tape at the ends is enough. */
  taped: boolean;
  /** Shown in the phone's drawing too. */
  phone: boolean;
  wireIn: number;
  copperIn: number;
}
export const TAPE_ROWS: TapeRow[] = (['10', '8', '6', '4', '2', '1/0'] as SizeKey[]).map((size) => ({
  size,
  taped: areaCmil(size) >= areaCmil(MARKED_AT_ENDS),
  phone: ['10', '6', '4', '1/0'].includes(size),
  wireIn: thhnIn(size),
  copperIn: table8Row(size)?.od_in ?? solidIn(size),
}));
if (TAPE_ROWS.filter((r) => !r.taped).pop()?.size !== COLORED_THROUGH) throw new Error('wire colors: the drawing no longer breaks where the rule does');

// ── The chart ────────────────────────────────────────────────────────────

export interface ColorRow {
  id: string;
  /** The chips drawn before the name. */
  chips: Insulation[];
  name: string;
  what: string;
  by: string;
  src: string;
}
/** Every color with its job and who fixes it, the code's own colors first. */
export const COLOR_ROWS: ColorRow[] = [
  { id: 'white', chips: ['white'], name: 'White', what: 'Neutral. A cable’s white wire can be hot too, and should then be re-marked.', by: '200.6, 200.7', src: COLOR_RULE_DOMAIN },
  { id: 'gray', chips: ['gray'], name: 'Gray', what: 'Neutral, above all at 277/480 V. In old work it may be hot.', by: '200.6, 200.7', src: COLOR_RULE_DOMAIN },
  { id: 'white-stripe', chips: ['white-stripe'], name: 'White with a stripe', what: 'Neutral. The stripe tells its system or circuit.', by: '200.6(D)', src: COLOR_RULE_DOMAIN },
  { id: 'green', chips: ['green'], name: 'Green', what: 'Ground. Only a two-wire cord without one may be green all over.', by: '250.119, 400.23', src: COLOR_RULE_DOMAIN },
  { id: 'green-yellow', chips: ['green-yellow'], name: 'Green with yellow', what: 'Ground. The usual one in imported cords.', by: '250.119, 400.23', src: COLOR_RULE_DOMAIN },
  { id: 'bare', chips: ['bare'], name: 'Bare copper', what: 'Ground. In service cable the neutral may be bare too.', by: '250.119, 230.41', src: PHASE_RULE_DOMAIN },
  { id: 'black', chips: ['black'], name: 'Black', what: 'Hot. Phase A at 120/208 V. On dc, negative.', by: 'Custom; dc 210.5(C)(2)', src: PHASE_RULE_DOMAIN },
  { id: 'red', chips: ['red'], name: 'Red', what: 'Hot, the second one in a cable. Phase B at 120/208 V. On dc, positive.', by: 'Custom; dc 210.5(C)(2)', src: PHASE_RULE_DOMAIN },
  { id: 'blue', chips: ['blue'], name: 'Blue', what: 'Hot. Phase C at 120/208 V. In some appliance cords, the neutral.', by: 'Custom; cords 400.22(C)', src: CORD_RULE_DOMAIN },
  { id: 'brown', chips: ['brown'], name: 'Brown', what: 'Hot. Phase A at 277/480 V. The live wire of imported cords.', by: 'Custom', src: OWNERS_DOMAIN },
  { id: 'orange', chips: ['orange'], name: 'Orange', what: 'Hot. The high leg of a 120/240 V delta. Phase B at 277/480 V.', by: 'Custom; high leg 110.15', src: HIGH_LEG_DOMAIN },
  { id: 'yellow', chips: ['yellow'], name: 'Yellow', what: 'Hot. Phase C at 277/480 V.', by: 'Custom', src: OWNERS_DOMAIN },
  { id: 'purple', chips: ['purple', 'pink'], name: 'Purple, pink', what: 'Hot. Some owners keep them for switch wires.', by: 'Custom', src: OWNERS_DOMAIN },
];

// ── Voltage systems ────────────────────────────────────────────────────────────

export interface SystemRow {
  id: 'single' | 'y208' | 'y480' | 'delta';
  name: string;
  where: string;
  phases: [Insulation, Insulation, Insulation | null];
  neutral: Insulation;
}
const three = (id: 'y208' | 'y480' | 'delta') => PHASE_COLORS[id] as unknown as [Insulation, Insulation, Insulation];
/** The hot wires by voltage, as custom has them, A to C; the ground is green or bare in every one. */
export const SYSTEM_ROWS: SystemRow[] = [
  { id: 'single', name: '120/240 V', where: 'houses: one phase, two hot legs', phases: ['black', 'red', null], neutral: 'white' },
  { id: 'y208', name: '120/208 V', where: 'three-phase', phases: three('y208'), neutral: 'white' },
  { id: 'y480', name: '277/480 V', where: 'three-phase', phases: three('y480'), neutral: 'gray' },
  { id: 'delta', name: '120/240 V delta', where: 'three-phase, high leg on B', phases: three('delta'), neutral: 'white' },
];

// ── Cable ────────────────────────────────────────────────────────────────

export interface CableRow {
  size: SizeKey;
  /** The cables of that size, two and three insulated wires. */
  cables: NmCable[];
  /** NEMA's color for the size, null where there is none. */
  nema: string | null;
  /** What the size carries in NM cable: Table 310.16 at 60 °C, which for these sizes is also the limit of 240.4(D). */
  amps: number;
  /** The guide for the breaker it goes on. */
  guide: string;
}
const GUIDE_OF: Partial<Record<SizeKey, string>> = { '14': '/guides/wire-size-for-15-amp', '12': '/guides/wire-size-for-20-amp', '10': '/guides/wire-size-for-30-amp', '8': '/guides/wire-size-for-40-amp', '6': '/guides/wire-size-for-60-amp' };
export const CABLE_ROWS: CableRow[] = (['14', '12', '10', '8', '6'] as SizeKey[]).map((size) => {
  const amps = table31016(size, 'cu_60');
  const limit = ROWS_240_4_D.find((r) => r.material === 'Cu' && r.conditions === null && r.size === size)?.max_ocpd_a;
  const guide = GUIDE_OF[size];
  if (amps === null || !guide || (limit !== undefined && limit !== amps)) throw new Error(`wire colors: no single rating for ${size} AWG cable`);
  const nema = (JACKET_BY_SIZE as Record<string, string>)[size] ?? null;
  const cables = NM_CABLES.filter((c) => c.size === size);
  if (nema && cables.find((c) => c.conductors === 2)?.jacket !== nema) throw new Error(`wire colors: the ${size} AWG jacket is not NEMA's color`);
  return { size, cables, nema, amps, guide };
});
if (CABLE_ROWS.find((r) => r.nema === null)?.size !== NO_JACKET_CODE_FROM) throw new Error(`${JACKET_DOMAIN}: the first size without a jacket color moved`);
