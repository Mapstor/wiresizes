// The numbers worth knowing by heart before an electrician exam (WSZ-058): the section of that name on
// /guides/electrician-practice-test and the page's cheat sheet as a picture (chart-pictures.ts). Every value comes from
// src/lib/verified; none is typed here.
import { displayedOcpdLimitA } from '@/lib/calculations/ampacity';
import type { TextPart } from '@/lib/calculations/format';
import { amps, feet, inches, num, pct, size, val } from '@/lib/practice/build';
import { STANDARD_METHOD, TABLE_220_55 } from '@/lib/verified/nec-220-2023';
import { NEXT_SIZE_UP_MAX_A } from '@/lib/verified/nec-240-4-d';
import { COUNTING_DOMAIN, SHORT_RACEWAY } from '@/lib/verified/nec-310-15-counting';
import { SERVICE_AMPACITY_PERCENT } from '@/lib/verified/nec-310-12';
import { EV_OCPD_PERCENT, NEC_625_DOMAIN } from '@/lib/verified/nec-625';
import { FILL_NOTES, FILL_PERCENT } from '@/lib/verified/nec-annex-c';
import {
  ANGLE_PULL,
  BORED_HOLE,
  CONTINUOUS_LOAD,
  COUNTERTOP_RECEPTACLES,
  EMT_SUPPORT,
  FREE_CONDUCTOR,
  IN_SIGHT,
  MOTOR_DOMAIN,
  MOTOR_OCPD,
  MOTOR_OVERLOAD,
  MOTOR_WIRE,
  NM_SUPPORT,
  RECEPTACLE_LOAD,
  ROD_DEPTH,
  ROD_RESISTANCE,
  ROD_SPACING,
  ROD_WIRE,
  SERVICE_DROP,
  SMALL_APPLIANCE_CIRCUITS,
  SPACE_HEAT,
  SWITCH_HEIGHT,
  WALL_RECEPTACLES,
  WATER_HEATER,
  WORKING_DEPTH,
  WORKING_HEIGHT,
  WORKING_WIDTH,
} from '@/lib/verified/nec-exam-rules';
import { CONTINUOUS_LOAD_PERCENT } from '@/lib/verified/nec-continuous-load-2023';
import { NOTES } from '@/lib/verified/nec-voltage-drop-rules';
import { COLOR_RULE_DOMAIN, MARKED_AT_ENDS } from '@/lib/verified/nec-wire-colors';

const L220 = 'nec-220-load-calcs';
const FILL = 'nec-ch9-fill';
const SMALL = 'nec-240-4-d';
const NOTE = 'nec-210-19-note';

export interface NumberRow {
  key: string;
  value: TextPart[];
  what: TextPart[];
  ref: string;
  src: string;
}

const D = WORKING_DEPTH;
const cooking = TABLE_220_55.rows[0];
/** 240.4(D): the largest breaker on a small copper wire. */
const smallest = (s: string) => {
  const a = displayedOcpdLimitA(s, 'Cu');
  if (a === null) throw new Error(`exam numbers: no breaker for ${s}`);
  return a;
};
export const NUMBER_GROUPS: { id: string; title: string; rows: NumberRow[] }[] = [
  {
    id: 'numbers-panel',
    title: 'Panel and service',
    rows: [
      {
        key: 'depth',
        value: [num(D.v.depth_ft['151-600'][0], D.domain), ', ', num(D.v.depth_ft['151-600'][1], D.domain, { fraction: true }), ', ', feet(D.v.depth_ft['151-600'][2], D.domain)],
        what: ['Clear space in front of a panel with nothing, grounded parts or live parts across from it; up to ', val(Number(Object.keys(D.v.depth_ft)[0].split('-')[1]), 'V', D.domain), ' to ground always ', feet(D.v.depth_ft['0-150'][2], D.domain)],
        ref: D.ref,
        src: D.domain,
      },
      { key: 'width', value: [inches(WORKING_WIDTH.v.min_in, WORKING_WIDTH.domain)], what: ['Least width of that space'], ref: WORKING_WIDTH.ref, src: WORKING_WIDTH.domain },
      { key: 'height', value: [feet(WORKING_HEIGHT.v.min_ft, WORKING_HEIGHT.domain)], what: ['Least height of that space'], ref: WORKING_HEIGHT.ref, src: WORKING_HEIGHT.domain },
      {
        key: 'handle',
        value: [feet(SWITCH_HEIGHT.v.max_ft, SWITCH_HEIGHT.domain), ' ', inches(SWITCH_HEIGHT.v.max_in, SWITCH_HEIGHT.domain)],
        what: ['Highest place for the handle of a switch or breaker'],
        ref: SWITCH_HEIGHT.ref,
        src: SWITCH_HEIGHT.domain,
      },
      { key: 'sight', value: [feet(IN_SIGHT.v.max_ft, IN_SIGHT.domain)], what: ['The most “in sight from” can mean'], ref: IN_SIGHT.ref, src: IN_SIGHT.domain },
      {
        key: 'drop',
        value: [num(SERVICE_DROP.v.walk_ft, SERVICE_DROP.domain), ', ', num(SERVICE_DROP.v.drive_ft, SERVICE_DROP.domain), ', ', feet(SERVICE_DROP.v.truck_ft, SERVICE_DROP.domain)],
        what: ['Overhead service wires of a house above a walk, a driveway, a street'],
        ref: SERVICE_DROP.ref,
        src: SERVICE_DROP.domain,
      },
      { key: 'eighty-three', value: [pct(SERVICE_AMPACITY_PERCENT, 'nec-310-12')], what: ['Of the service rating: what a dwelling’s service wires must carry'], ref: '310.12(A)', src: 'nec-310-12' },
    ],
  },
  {
    id: 'numbers-loads',
    title: 'Receptacles and loads',
    rows: [
      { key: 'wall', value: [feet(WALL_RECEPTACLES.v.max_ft_from_receptacle, WALL_RECEPTACLES.domain)], what: ['No point along a wall is farther from a receptacle'], ref: WALL_RECEPTACLES.ref, src: WALL_RECEPTACLES.domain },
      { key: 'counter', value: [inches(COUNTERTOP_RECEPTACLES.v.max_in_from_receptacle, COUNTERTOP_RECEPTACLES.domain)], what: ['The same along a kitchen countertop'], ref: COUNTERTOP_RECEPTACLES.ref, src: COUNTERTOP_RECEPTACLES.domain },
      {
        key: 'kitchen',
        value: [num(SMALL_APPLIANCE_CIRCUITS.v.circuits, SMALL_APPLIANCE_CIRCUITS.domain), ' × ', amps(SMALL_APPLIANCE_CIRCUITS.v.amps, SMALL_APPLIANCE_CIRCUITS.domain)],
        what: ['Small-appliance circuits a dwelling needs at least'],
        ref: SMALL_APPLIANCE_CIRCUITS.ref,
        src: SMALL_APPLIANCE_CIRCUITS.domain,
      },
      { key: 'yoke', value: [val(RECEPTACLE_LOAD.v.va_per_yoke, 'VA', RECEPTACLE_LOAD.domain)], what: ['Load of a receptacle, per yoke'], ref: RECEPTACLE_LOAD.ref, src: RECEPTACLE_LOAD.domain },
      { key: 'lighting', value: [val(STANDARD_METHOD.vaPerFt2, 'VA', L220)], what: ['Lighting load of a dwelling per square foot; ', num(2, 'nec-2026-edition'), ' in the 2026 NEC'], ref: '220.41', src: L220 },
      { key: 'tier', value: [pct(STANDARD_METHOD.lightingTiers[1].pct, L220)], what: ['Of the lighting load above the first ', val(STANDARD_METHOD.lightingTiers[0].upToVa, 'VA', L220), ', up to ', val(STANDARD_METHOD.lightingTiers[1].upToVa as number, 'VA', L220)], ref: 'Table 220.45', src: L220 },
      { key: 'range', value: [val(cooking.cBaseKw, 'kW', L220)], what: ['One household range of up to ', val(TABLE_220_55.note1.fromKw, 'kW', L220)], ref: 'Table 220.55', src: L220 },
      { key: 'dryer', value: [val(STANDARD_METHOD.dryerMinW, 'W', L220)], what: ['The least a dryer counts for'], ref: '220.54', src: L220 },
    ],
  },
  {
    id: 'numbers-ground',
    title: 'Grounding',
    rows: [
      { key: 'rod', value: [feet(ROD_DEPTH.v.min_ft, ROD_DEPTH.domain)], what: ['Of a ground rod in touch with the soil'], ref: ROD_DEPTH.ref, src: ROD_DEPTH.domain },
      { key: 'ohms', value: [val(ROD_RESISTANCE.v.max_ohms, 'Ω', ROD_RESISTANCE.domain)], what: ['The most a single rod may measure without a second electrode'], ref: ROD_RESISTANCE.ref, src: ROD_RESISTANCE.domain },
      { key: 'spacing', value: [feet(ROD_SPACING.v.min_ft, ROD_SPACING.domain)], what: ['Least distance between two rods'], ref: ROD_SPACING.ref, src: ROD_SPACING.domain },
      { key: 'rod-wire', value: [size(ROD_WIRE.v.max_cu)], what: ['The largest copper wire a rod ever asks for'], ref: ROD_WIRE.ref, src: ROD_WIRE.domain },
      { key: 'tape', value: [size(MARKED_AT_ENDS)], what: ['From this size on, tape at the ends may mark a neutral or a ground'], ref: '200.6, 250.119', src: COLOR_RULE_DOMAIN },
    ],
  },
  {
    id: 'numbers-conduit',
    title: 'Cable, conduit and boxes',
    rows: [
      { key: 'nm', value: [feet(NM_SUPPORT.v.every_ft, NM_SUPPORT.domain)], what: ['Between the staples of NM cable, and ', inches(NM_SUPPORT.v.from_box_in, NM_SUPPORT.domain), ' from a box'], ref: NM_SUPPORT.ref, src: NM_SUPPORT.domain },
      { key: 'emt', value: [feet(EMT_SUPPORT.v.every_ft, EMT_SUPPORT.domain)], what: ['Between the straps of EMT, and ', feet(EMT_SUPPORT.v.from_box_ft, EMT_SUPPORT.domain), ' from a box'], ref: EMT_SUPPORT.ref, src: EMT_SUPPORT.domain },
      { key: 'hole', value: [inches(BORED_HOLE.v.min_in, BORED_HOLE.domain)], what: ['From a bored hole to the edge of the stud'], ref: BORED_HOLE.ref, src: BORED_HOLE.domain },
      { key: 'free', value: [inches(FREE_CONDUCTOR.v.min_in, FREE_CONDUCTOR.domain)], what: ['Of free wire left in a box'], ref: FREE_CONDUCTOR.ref, src: FREE_CONDUCTOR.domain },
      {
        key: 'fill',
        value: [num(FILL_PERCENT.one, FILL), ', ', num(FILL_PERCENT.two, FILL), ', ', pct(FILL_PERCENT.overTwo, FILL)],
        what: ['Conduit fill for one, two and more than two wires'],
        ref: 'Chapter 9, Table 1',
        src: FILL,
      },
      {
        key: 'nipple',
        value: [inches(SHORT_RACEWAY.in, COUNTING_DOMAIN)],
        what: ['Up to this length a nipple may be filled to ', pct(FILL_NOTES.nipplePercent, FILL), ' and its wires need no bundling factor'],
        ref: `Chapter 9, Note 4; ${SHORT_RACEWAY.ref}`,
        src: COUNTING_DOMAIN,
      },
      { key: 'angle', value: [num(ANGLE_PULL.v.times, ANGLE_PULL.domain), ' ×'], what: ['The largest conduit, plus the others in its row: a pull box for an angle pull'], ref: ANGLE_PULL.ref, src: ANGLE_PULL.domain },
    ],
  },
  {
    id: 'numbers-percent',
    title: 'Percentages and breakers',
    rows: [
      { key: 'continuous', value: [pct(CONTINUOUS_LOAD_PERCENT, 'nec-continuous-load')], what: ['Wires and breaker for a load that runs ', num(CONTINUOUS_LOAD.v.hours, CONTINUOUS_LOAD.domain), ' hours or more'], ref: '210.19(A)(1), 210.20(A)', src: 'nec-continuous-load' },
      { key: 'motor-wire', value: [pct(MOTOR_WIRE.percent, MOTOR_DOMAIN)], what: ['Wires of one motor, from the current in the code’s tables'], ref: MOTOR_WIRE.ref, src: MOTOR_DOMAIN },
      { key: 'motor-breaker', value: [pct(MOTOR_OCPD.inverse, MOTOR_DOMAIN)], what: ['Its inverse-time breaker at most, from the same current'], ref: 'Table 430.52(C)(1)', src: MOTOR_DOMAIN },
      {
        key: 'overload',
        value: [num(MOTOR_OVERLOAD.percent, MOTOR_DOMAIN), ' or ', pct(MOTOR_OVERLOAD.otherPercent, MOTOR_DOMAIN)],
        what: ['Its overload device at most, from the nameplate; the higher one with a service factor of ', num(MOTOR_OVERLOAD.serviceFactor, MOTOR_DOMAIN, { fixed: 2 }), ' or more'],
        ref: MOTOR_OVERLOAD.ref,
        src: MOTOR_DOMAIN,
      },
      {
        key: 'heaters',
        value: [pct(WATER_HEATER.v.percent, WATER_HEATER.domain)],
        what: ['Circuit of a storage water heater of up to ', num(WATER_HEATER.v.max_gal, WATER_HEATER.domain), ' gallons, of electric heat and of a car charger'],
        ref: `${WATER_HEATER.ref}, 424.4(B), 625.41`,
        src: WATER_HEATER.domain,
      },
      { key: 'notes', value: [num(NOTES.onePct, NOTE), ' and ', pct(NOTES.totalPct, NOTE)], what: ['Voltage drop the notes call reasonable, on a branch circuit and with its feeder; advice, not a rule'], ref: '210.19', src: NOTE },
      { key: 'round-up', value: [amps(NEXT_SIZE_UP_MAX_A, 'nec-240-ocpd')], what: ['Up to here a breaker may be the next standard rating above the wire’s ampacity'], ref: '240.4(B)', src: 'nec-240-ocpd' },
      { key: 'small', value: [num(smallest('14'), SMALL), ', ', num(smallest('12'), SMALL), ', ', amps(smallest('10'), SMALL)], what: ['Largest breaker on ', size('14'), ', ', size('12'), ' and ', size('10'), ' copper'], ref: '240.4(D)', src: SMALL },
    ],
  },
];
if (SPACE_HEAT.v.percent !== WATER_HEATER.v.percent || EV_OCPD_PERCENT !== WATER_HEATER.v.percent) throw new Error('exam numbers: heat, water heaters and car chargers no longer share a percentage');
export const NUMBER_DOMAINS = [...new Set([...NUMBER_GROUPS.flatMap((g) => g.rows.map((r) => r.src)), SPACE_HEAT.domain, NEC_625_DOMAIN])];
