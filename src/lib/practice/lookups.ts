// Questions that are looked up, not worked out (WSZ-058). Each wrong answer is a number that stands somewhere else in the code, and
// says where, or a value the rule does not have. The rules are read from src/lib/verified, one registry domain each.
import { ENGINE_ID as BOX_ENGINE } from '../calculations/box-fill';
import { HIGH_LEG_CALC, deltaVolts } from '../calculations/high-leg';
import type { TextPart } from '../calculations/format';
import { NEXT_SIZE_UP_MAX_A } from '../verified/nec-240-4-d';
import { STANDARD_RATINGS } from '../calculations/conductor-sizing';
import { buryCover } from '../verified/nec-300-5';
import type { BuryWhat, BuryWhere } from '../verified/nec-300-5';
import { COUNTING_DOMAIN, COUNTING_ROWS, SHORT_RACEWAY, bandOf, bandRange } from '../verified/nec-310-15-counting';
import { FILL_RULES, VOLUME_PER_CONDUCTOR } from '../verified/nec-314-16';
import { FILL_NOTES, FILL_PERCENT } from '../verified/nec-annex-c';
import {
  ANGLE_PULL, BORED_HOLE, CONTINUOUS_LOAD, COUNTERTOP_RECEPTACLES, EMT_SUPPORT, FREE_CONDUCTOR, GFCI_DWELLING, IN_SIGHT, MOTOR_DOMAIN,
  NM_SUPPORT, RECEPTACLE_LOAD, ROD_DEPTH, ROD_RESISTANCE, ROD_SPACING, SERVICE_DROP, SMALL_APPLIANCE_CIRCUITS, SWITCH_HEIGHT, TAP_10_FT,
  WALL_RECEPTACLES, WORKING_DEPTH, WORKING_HEIGHT, WORKING_WIDTH,
} from '../verified/nec-exam-rules';
import { DISCONNECT_MIN_A } from '../verified/nec-separate-buildings';
import { COLORED_THROUGH, COLOR_RULE_DOMAIN, HIGH_LEG, HIGH_LEG_DOMAIN, MARKED_AT_ENDS } from '../verified/nec-wire-colors';
import { NOTES } from '../verified/nec-voltage-drop-rules';
import { STANDARD_METHOD } from '../verified/nec-220-2023';
import type { SizeKey } from '../verified/awg';
import { TABLE_AMBIENT } from '../verified/nec-310-16';
import { amps, feet, inches, inchesLong, maker, num, number, pct, question, size, twoVolts, val, volts, Word, word, words } from './build';
import type { Answer, Maker } from './build';

const T310 = 'nec-310-16';
const OCPD = 'nec-240-ocpd';
const BURY = 'nec-300-5-burial';
const FILL = 'nec-ch9-fill';
const VOL = 'nec-314-16-box-fill';
const BOX_FILL = `calc:${BOX_ENGINE}`;
const OUT = 'nec-feeders-outbuildings';

const BURIAL_PAGE = { href: '/guides/conduit-burial-depth', label: 'Burial depth chart' };
const COLOR_PAGE = { href: '/guides/wire-color-code', label: 'Wire color code' };
const FILL_PAGE = { href: '/guides/conduit-fill-chart', label: 'Conduit fill chart' };
const BOX_PAGE = { href: '/calculators/box-fill-calculator', label: 'Box fill calculator' };
const BREAKER_PAGE = { href: '/calculators/circuit-breaker-calculator', label: 'Breaker size calculator' };
const TABLE_PAGE = { href: '/guides/nec-table-310-16', label: 'Table 310.16 with worked problems' };
const GROUND_PAGE = { href: '/calculators/ground-wire-calculator', label: 'Ground wire size calculator' };
const MOTOR_PAGE = { href: '/calculators/horsepower-to-amps-calculator', label: 'Motor amps by horsepower' };
const SUBPANEL_PAGE = { href: '/calculators/garage-subpanel-calculator', label: 'Garage subpanel calculator' };
/** The table of such numbers on the page of the test itself. */
const NUMBERS = { href: '#numbers', label: 'Numbers worth knowing by heart' };
/** A value no rule has: made up for a wrong answer. */
const G = 'calc:practice-test';

const ft = (v: number, src: string, why?: TextPart[]): Answer => ({ key: v, parts: [feet(v, src)], why });
const inch = (v: number, src: string, why?: TextPart[]): Answer => ({ key: v, parts: [inches(v, src)], why });

// ── Places and distances ───────────────────────────────────────────────────────────────────────────────────────────

const wall = maker('wall-receptacles', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = WALL_RECEPTACLES;
  const x = v.max_ft_from_receptacle;
  return question(
    r,
    {
      ...head,
      given: ['You lay out receptacles along the walls of a living room.'],
      ask: ['How far may any point along the floor line be from a receptacle at most?'],
      steps: [[`${ref}: no point is more than `, feet(x, D), ' from a receptacle, so two of them may stand ', feet(2 * x, D), ' apart along an unbroken wall.']],
      learn: NUMBERS,
    },
    ft(x, D),
    [
      ft(2 * x, D, ['That is the largest distance between two receptacles. The question asks for the way to the nearest one.']),
      ft(COUNTERTOP_RECEPTACLES.v.max_in_from_receptacle / 12, D, ['That is the rule for kitchen countertops, ', inchesLong(COUNTERTOP_RECEPTACLES.v.max_in_from_receptacle, D), '.']),
      ft(EMT_SUPPORT.v.every_ft, EMT_SUPPORT.domain, ['That is how far apart the straps of EMT may be.']),
      ft(NM_SUPPORT.v.every_ft, NM_SUPPORT.domain, ['That is how far apart the staples of NM cable may be.']),
      ft(ROD_DEPTH.v.min_ft, ROD_DEPTH.domain, ['That is the length of a ground rod in the soil.']),
      ft(EMT_SUPPORT.v.from_box_ft, EMT_SUPPORT.domain, ['That is how close to a box EMT must be fastened.']),
    ],
  );
});

const counter = maker('countertop-receptacles', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = COUNTERTOP_RECEPTACLES;
  const x = v.max_in_from_receptacle;
  return question(
    r,
    {
      ...head,
      given: ['You lay out receptacles along a kitchen countertop.'],
      ask: ['How far may any point along the wall line be from a receptacle at most?'],
      steps: [[`${ref}: no point is more than `, inchesLong(x, D), ' from a receptacle, so two of them stand no more than ', inchesLong(2 * x, D), ' apart.']],
      learn: NUMBERS,
    },
    inch(x, D),
    [
      inch(2 * x, D, ['That is the largest distance between two receptacles.']),
      inch(12 * WALL_RECEPTACLES.v.max_ft_from_receptacle, D, ['That is the rule for the walls of living areas, ', feet(WALL_RECEPTACLES.v.max_ft_from_receptacle, D), '.']),
      inch(NM_SUPPORT.v.from_box_in, NM_SUPPORT.domain, ['That is how close to a box NM cable must be stapled.']),
      inch(12 * WORKING_DEPTH.v.depth_ft['0-150'][0], WORKING_DEPTH.domain, ['That is the clear space in front of a panel, ', feet(WORKING_DEPTH.v.depth_ft['0-150'][0], WORKING_DEPTH.domain), '.']),
      inch(18, G, ['The code allows a little more.']),
    ],
  );
});

const applianceCircuits = maker('small-appliance-circuits', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = SMALL_APPLIANCE_CIRCUITS;
  const opt = (n: number, a: number, why?: TextPart[]): Answer => words([`${n === 1 ? 'One' : n === 2 ? 'Two' : 'Three'} of `, amps(a, D)], why);
  return question(
    r,
    {
      ...head,
      given: ['The kitchen and dining room of a new house need circuits for their receptacles.'],
      ask: ['How many small-appliance branch circuits must there be at least?'],
      steps: [[`${ref}: `, `${word(v.circuits)} or more circuits of `, amps(v.amps, D), '.']],
      learn: NUMBERS,
    },
    opt(v.circuits, v.amps),
    [
      opt(1, v.amps, ['One is not enough for the kitchen and the dining room.']),
      opt(2, 15, ['The number is right, the rating is not: they are ', amps(v.amps, D), ' circuits.']),
      opt(3, v.amps, ['Three are allowed, but two are enough.']),
      opt(1, 30, ['A single larger circuit does not replace the two.']),
    ],
  );
});

const gfci = maker('gfci-voltage', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = GFCI_DWELLING;
  const range = (a: number, b: number): TextPart[] => [num(a, D), ' to ', volts(b, D)];
  return question(
    r,
    {
      ...head,
      given: ['The 2023 NEC lists the places in a house where receptacles need ground-fault protection, the kitchen and the garage among them.'],
      ask: ['Which receptacles in these places does the rule cover?'],
      steps: [[`${ref}: receptacles from `, volts(v.min_volts, D), ' through ', volts(v.max_volts, D), ' on single-phase circuits of ', volts(v.max_volts_to_ground, D), ' or less to ground, so the ones for a range or a dryer too.']],
      learn: NUMBERS,
    },
    words(range(v.min_volts, v.max_volts)),
    [
      words([volts(v.min_volts, D), ' only'], ['That was the reach of the 2017 edition. The 2023 rule goes up to ', volts(v.max_volts, D), '.']),
      words([volts(v.max_volts, D), ' only'], ['The ', volts(v.min_volts, D), ' receptacles are covered too.']),
      words([num(v.min_volts, D), ' to ', volts(480, G)], ['The rule ends at ', volts(v.max_volts, D), '.']),
    ],
  );
});

const yokeLoad = maker('receptacle-load', 'loads', 'code', (r, head) => {
  const { domain: D, v, ref } = RECEPTACLE_LOAD;
  const x = v.va_per_yoke;
  return question(
    r,
    {
      ...head,
      given: ['You work out the load of an office. Its duplex receptacles are for general use.'],
      ask: ['What load does each of them count for at least?'],
      steps: [[`${ref}: `, val(x, 'VA', D), ' for each yoke. A duplex receptacle is one yoke.']],
      learn: NUMBERS,
    },
    number(x, 'VA', undefined, undefined, D),
    [
      number(2 * x, 'VA', undefined, ['You counted both halves. A duplex receptacle is one yoke and counts once.'], D),
      number(x / 2, 'VA', undefined, ['That is the figure for each receptacle of one piece with four or more of them.'], D),
      number(1500, 'VA', undefined, ['That is the load of a small-appliance circuit in a house.'], 'nec-220-load-calcs'),
      number(120, 'VA', undefined, ['That is its voltage, not its load.'], G),
      number(2400, 'VA', undefined, ['That is everything a ', amps(20, G), ' circuit can give.'], G),
    ],
  );
});

const depth = maker('working-depth', 'places', 'code', (r, head) => {
  const { domain: D, v } = WORKING_DEPTH;
  const high = r.chance(0.75);
  const c = r.int(0, 2);
  const row = v.depth_ft[high ? '151-600' : '0-150'];
  const x = row[c];
  const across = ['a wall of wood and drywall, with nothing live or grounded', 'grounded metal', 'another panel with live parts'][c];
  const system: TextPart[] = high ? [num(480, D), 'Y/', volts(277, D)] : [num(208, D), 'Y/', volts(120, D)];
  const why = (n: number): TextPart[] => {
    const at = v.depth_ft['151-600'].indexOf(n);
    if (n === 3) return ['That is enough up to ', volts(150, D), ' to ground, or with nothing live or grounded across the space.'];
    if (at === 1) return ['That is for ', volts(151, D), ' to ', volts(600, D), ' to ground with grounded parts across the space.'];
    if (at === 2) return ['That is for ', volts(151, D), ' to ', volts(600, D), ' to ground with live parts on both sides.'];
    return ['No row of the table gives this up to ', volts(600, D), '.'];
  };
  return question(
    r,
    {
      ...head,
      given: ['A panel fed with ', ...system, ` may need work while it is live. Across from it stands ${across}.`],
      ask: ['How deep must the clear space in front of it be?'],
      steps: [
        ['The voltage to ground decides the row: ', volts(high ? 277 : 120, D), '.'],
        [`Table 110.26(A)(1), condition ${c + 1}: `, feet(x, D), '.'],
      ],
      learn: NUMBERS,
    },
    ft(x, D),
    [3, 3.5, 4, 2.5, 5].filter((n) => n !== x).map((n) => ft(n, [3, 3.5, 4].includes(n) ? D : G, why(n))),
  );
});

const width = maker('working-width', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = WORKING_WIDTH;
  const panel = r.pick([14, 16, 20, 20, 36, 42]);
  const right = Math.max(panel, v.min_in);
  const wide = panel > v.min_in;
  const W = WORKING_DEPTH;
  return question(
    r,
    {
      ...head,
      given: [wide ? 'A switchboard is ' : 'A panel is ', inchesLong(panel, G), ' wide.'],
      ask: ['How wide must the working space in front of it be at least?'],
      steps: [[`${ref}: as wide as the equipment or `, inchesLong(v.min_in, D), ', whichever is more.']],
      learn: NUMBERS,
    },
    inch(right, wide ? G : D),
    [
      wide ? inch(v.min_in, D, ['That is the least width. This board is wider, and the space must be as wide as the board.']) : inch(panel, G, ['That is the width of the panel. The space is never narrower than ', inchesLong(v.min_in, D), '.']),
      inch(12 * W.v.depth_ft['0-150'][0], W.domain, ['That is the depth of the space for a panel up to ', volts(150, W.domain), ' to ground, not its width.']),
      inch(12 * W.v.depth_ft['151-600'][2], W.domain, ['That is the depth of the space between two live panels above ', volts(150, W.domain), ' to ground, not its width.']),
      inch(COUNTERTOP_RECEPTACLES.v.max_in_from_receptacle, COUNTERTOP_RECEPTACLES.domain, ['That is the distance along a kitchen countertop.']),
      wide ? inch(panel + 12, G, ['More than the code asks for. The width of the board is enough.']) : null,
    ],
  );
});

const height = maker('working-height', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = WORKING_HEIGHT;
  const tall = r.chance(0.35) ? r.pick([7, 7.5]) : null;
  const right = tall ?? v.min_ft;
  return question(
    r,
    {
      ...head,
      given: tall ? ['A switchboard is ', feet(tall, G), ' tall.'] : ['A panel is ', feet(3, G), ' tall and hangs at eye level.'],
      ask: ['Up to what height must the space in front of it be clear at least?'],
      steps: [[`${ref}: `, feet(v.min_ft, D), ' or the height of the equipment, whichever is more.']],
      learn: NUMBERS,
    },
    ft(right, tall ? G : D),
    [
      tall ? ft(v.min_ft, D, ['That is the least height. This board is taller, and the space must be as high as the board.']) : ft(7, G, ['A little more than the code asks for.']),
      ft(ROD_DEPTH.v.min_ft, ROD_DEPTH.domain, ['That is the length of a ground rod in the soil.']),
      ft(6, G, ['Too low. It is ', feet(right, tall ? G : D), ' here.']),
      ft(SERVICE_DROP.v.walk_ft, SERVICE_DROP.domain, ['That is the least height of overhead service wires above a walk.']),
      ft(5, G, ['Too low. It is ', feet(right, tall ? G : D), ' here.']),
    ],
  );
});

const sight = maker('in-sight', 'places', 'code', (r, head) => {
  const { domain: D, v } = IN_SIGHT;
  return question(
    r,
    {
      ...head,
      given: ['A disconnect must be “in sight from” a motor.'],
      ask: ['How far away may it be at most?'],
      steps: [['Article 100: you can see it from the motor, and it is not more than ', feet(v.max_ft, D), ' away.']],
      learn: MOTOR_PAGE,
    },
    ft(v.max_ft, D),
    [
      ft(25, G, ['Half of what the code allows.']),
      ft(75, G, ['Too far: it is ', feet(v.max_ft, D), ', even if you can see it.']),
      ft(100, G, ['Too far: it is ', feet(v.max_ft, D), ', even if you can see it.']),
      ft(TAP_10_FT.v.max_ft, TAP_10_FT.domain, ['That is how long a short feeder tap may be.']),
      ft(30, G, ['The code allows more.']),
    ],
  );
});

const hours = maker('continuous-hours', 'breakers', 'code', (r, head) => {
  const { domain: D, v } = CONTINUOUS_LOAD;
  const opt = (h: number, why?: TextPart[]): Answer => ({ key: h, parts: [num(h, why ? G : D), h === 1 ? ' hour' : ' hours'], why });
  return question(
    r,
    {
      ...head,
      given: ['Some loads count at ', pct(125, 'nec-continuous-load'), ' because they are continuous.'],
      ask: ['How long must the largest current be expected to last to make a load continuous?'],
      steps: [['Article 100: a load whose largest current is expected to go on for ', num(v.hours, D), ' hours or more.']],
      learn: BREAKER_PAGE,
    },
    opt(v.hours),
    [opt(1, ['Too short. The line is at ', num(v.hours, D), ' hours.']), opt(2, ['Too short. The line is at ', num(v.hours, D), ' hours.']), opt(8, ['A load counts as continuous long before a full working day.']), opt(4, ['One hour too many. The line is at ', num(v.hours, D), ' hours.']), opt(6, ['Twice what it takes. The line is at ', num(v.hours, D), ' hours.'])],
  );
});

const holes = maker('bored-hole', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = BORED_HOLE;
  return question(
    r,
    {
      ...head,
      given: ['You drill through a wooden stud for NM cable and want to do without a steel plate.'],
      ask: ['How far must the edge of the hole be from the edge of the stud at least?'],
      steps: [[`${ref}: `, inchesLong(v.min_in, D), '. Closer than that, a steel plate at least ', inchesLong(v.plate_in, D), ' thick covers the spot.']],
      learn: NUMBERS,
    },
    inch(v.min_in, D),
    [
      inch(0.75, G, ['Too close. The code wants ', inchesLong(v.min_in, D), ' of wood before a nail or a screw can reach the cable.']),
      inch(1, G, ['A little too close. It is ', inchesLong(v.min_in, D), '.']),
      inch(1.5, G, ['More than the code asks for.']),
      inch(0.5, G, ['Far too close. It is ', inchesLong(v.min_in, D), '.']),
      inch(2, G, ['More than the code asks for.']),
    ],
  );
});

const free = maker('free-conductor', 'boxes', 'code', (r, head) => {
  const { domain: D, v, ref } = FREE_CONDUCTOR;
  return question(
    r,
    {
      ...head,
      given: ['You make up a switch box. The cables come in through clamps.'],
      ask: ['How much free wire must you leave, measured from where it comes out of the sheath?'],
      steps: [[`${ref}: at least `, inchesLong(v.min_in, D), '. In a box with an opening smaller than ', inchesLong(8, D), ' it must also reach ', inchesLong(v.outside_in, D), ' outside the opening.']],
      learn: BOX_PAGE,
    },
    inch(v.min_in, D),
    [
      inch(v.outside_in, D, ['That is how far the wire must reach outside a small box.']),
      inch(8, D, ['That is the size of the opening below which a second rule applies.']),
      inch(NM_SUPPORT.v.from_box_in, NM_SUPPORT.domain, ['That is how close to a box NM cable must be stapled.']),
      inch(4, G, ['Too short. It is ', inchesLong(v.min_in, D), '.']),
    ],
  );
});

const straps = maker('support', 'conduit', 'code', (r, head) => {
  const nm = r.chance(0.5);
  const box = r.chance(0.5);
  const NM = NM_SUPPORT;
  const EMT = EMT_SUPPORT;
  const D = nm ? NM.domain : EMT.domain;
  const x = nm ? (box ? NM.v.from_box_in / 12 : NM.v.every_ft) : box ? EMT.v.from_box_ft : EMT.v.every_ft;
  const list: [number, string, TextPart[]][] = [
    [NM.v.from_box_in / 12, NM.domain, ['That is how close to a box NM cable must be fastened.']],
    [NM.v.every_ft, NM.domain, ['That is the distance between the staples of NM cable.']],
    [EMT.v.from_box_ft, EMT.domain, ['That is how close to a box EMT must be fastened.']],
    [EMT.v.every_ft, EMT.domain, ['That is the distance between the straps of EMT.']],
    [WALL_RECEPTACLES.v.max_ft_from_receptacle, WALL_RECEPTACLES.domain, ['That is the distance along a wall to the nearest receptacle.']],
  ];
  return question(
    r,
    {
      ...head,
      given: [nm ? 'You run NM cable along the framing of a house.' : 'You run EMT along a wall.'],
      ask: [box ? `Within what distance of a box must the ${nm ? 'cable' : 'tubing'} be fastened?` : `How far apart may the ${nm ? 'staples' : 'straps'} be at most?`],
      steps: nm
        ? [[`${NM.ref}: every `, feet(NM.v.every_ft, D), ' and within ', inchesLong(NM.v.from_box_in, D), ' of each box.']]
        : [[`${EMT.ref}: every `, feet(EMT.v.every_ft, D), ' and within ', feet(EMT.v.from_box_ft, D), ' of each box.']],
      learn: FILL_PAGE,
    },
    ft(x, D),
    list.filter(([n]) => n !== x).map(([n, src, why]) => ft(n, src, why)),
  );
});

const drops = maker('service-drop', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = SERVICE_DROP;
  const place = r.pick([
    { x: v.walk_ft, given: ['The service wires of a house, ', ...twoVolts(120, 240, D), ', twisted around a bare neutral, hang above a walk that only people use.'] },
    { x: v.drive_ft, given: ['The service wires of a house, ', ...twoVolts(120, 240, D), ', cross its driveway in the air.'] },
    { x: v.truck_ft, given: ['Overhead service wires cross a public street.'] },
    { x: v.truck_ft, given: ['Overhead service wires cross a parking lot that trucks use.'] },
    { x: v.rail_ft, given: ['Overhead service wires cross the tracks of a railroad.'] },
  ] as { x: number; given: TextPart[] }[]);
  const list: [number, TextPart[]][] = [
    [v.drive_ft, ['That is the height over residential property and driveways, up to ', volts(300, D), ' to ground.']],
    [v.walk_ft, ['That is the height over walks for people only, up to ', volts(150, D), ' to ground.']],
    [v.truck_ft, ['That is the height over streets and wherever trucks drive.']],
    [v.mid_ft, ['That is the height over residential property above ', volts(300, D), ' to ground.']],
    [v.rail_ft, ['That is the height over railroad tracks.']],
  ];
  return question(
    r,
    {
      ...head,
      given: place.given,
      ask: ['How high above the ground must they be at least?'],
      steps: [[`${ref}: `, feet(v.walk_ft, D), ' over walks, ', feet(v.drive_ft, D), ' over residential driveways, ', feet(v.truck_ft, D), ' over streets and truck traffic, ', feet(v.rail_ft, D), ' over railroad tracks.']],
      learn: { href: '/calculators/service-entrance-calculator', label: 'Service entrance size chart' },
    },
    ft(place.x, D),
    list.filter(([n]) => n !== place.x).map(([n, why]) => ft(n, D, why)),
  );
});

const handle = maker('switch-height', 'places', 'code', (r, head) => {
  const { domain: D, v, ref } = SWITCH_HEIGHT;
  const opt = (f: number, i: number, why?: TextPart[]): Answer => ({ key: 12 * f + i, parts: i ? [feet(f, D), ' ', inches(i, D)] : [feet(f, D)], why });
  return question(
    r,
    {
      ...head,
      given: ['You mount a panel on a wall. Its breakers serve as switches.'],
      ask: ['How high may the center of the highest handle be above the floor at most?'],
      steps: [[`${ref}: `, feet(v.max_ft, D), ' ', inches(v.max_in, D), ', measured with the handle at its highest position.']],
      learn: SUBPANEL_PAGE,
    },
    opt(v.max_ft, v.max_in),
    [
      opt(6, 0, ['The code allows a little more.']),
      opt(6, 6, ['That is the least height of the clear space in front of a panel, ', feet(WORKING_HEIGHT.v.min_ft, WORKING_HEIGHT.domain), '.']),
      opt(7, 0, ['Too high. The limit is ', feet(v.max_ft, D), ' ', inches(v.max_in, D), '.']),
      opt(7, 6, ['Too high. The limit is ', feet(v.max_ft, D), ' ', inches(v.max_in, D), '.']),
      opt(5, 6, ['The code allows more.']),
    ],
  );
});

// ── Burial depth, conduit fill, boxes ──────────────────────────────────────────────────────────────────────────────

const BURIED: { what: BuryWhat; name: string }[] = [
  { what: 'direct', name: 'Direct-burial cable' },
  { what: 'nonmetallic', name: 'PVC conduit' },
  { what: 'rmc', name: 'Rigid metal conduit' },
  { what: 'gfci', name: 'A cable for a 20 amp, 120 volt circuit with ground-fault protection' },
];
const GROUNDS: { where: BuryWhere; name: string }[] = [
  { where: 'general', name: 'under the lawn of a house' },
  { where: 'street', name: 'under a public street' },
  { where: 'dwelling-driveway', name: 'under the driveway of a one-family house' },
];
const bury = maker('burial-depth', 'conduit', 'code', (r, head) => {
  const b = r.pick(BURIED);
  const g = r.pick(GROUNDS);
  const x = buryCover(b.what, g.where).cover.inches;
  const wrong: Answer[] = [];
  for (const o of BURIED) {
    const n = buryCover(o.what, g.where).cover.inches;
    if (o.what !== b.what && n !== x) wrong.push(inch(n, BURY, [`That is the cover of ${o.name.replace(/^A cable/, 'a cable').replace(/^(Direct|Rigid)/, (m) => m.toLowerCase())} in the same place.`]));
  }
  for (const o of GROUNDS) {
    const n = buryCover(b.what, o.where).cover.inches;
    if (o.where !== g.where && n !== x) wrong.push(inch(n, BURY, [`That is the cover ${o.name}.`]));
  }
  for (const n of [6, 12, 18, 24, 30, 36]) if (n !== x) wrong.push(inch(n, BURY, ['The table has another number for this method in this place.']));
  return question(
    r,
    {
      ...head,
      given: [b.what === 'gfci' ? ['A cable for a ', amps(20, BURY), ', ', volts(120, BURY), ' circuit with ground-fault protection'] : [b.name], ` runs ${g.name}.`].flat() as TextPart[],
      ask: ['How much cover must it have at least?'],
      steps: [
        ['Table 300.5(A), the column for ', b.what === 'direct' ? 'direct-burial cable' : b.what === 'rmc' ? 'rigid metal conduit' : b.what === 'gfci' ? 'circuits of 120 volts and 20 amps with ground-fault protection' : 'nonmetallic raceway', `, ${g.name.replace(' of a house', '').replace('under the lawn', 'the row for all other places')}: `, inchesLong(x, BURY), '.'],
        ['Cover is measured from the top of the cable or conduit to the finished ground.'],
      ],
      learn: BURIAL_PAGE,
    },
    inch(x, BURY),
    wrong,
  );
});

const fillShare = maker('fill-percent', 'conduit', 'code', (r, head) => {
  const k = r.int(0, 3);
  const right = [FILL_PERCENT.overTwo, FILL_PERCENT.two, FILL_PERCENT.one, FILL_NOTES.nipplePercent][k];
  const list: [number, TextPart[]][] = [
    [FILL_PERCENT.overTwo, ['That is for more than two wires.']],
    [FILL_PERCENT.two, ['That is for two wires.']],
    [FILL_PERCENT.one, ['That is for a single wire or cable.']],
    [FILL_NOTES.nipplePercent, ['That is for a nipple of ', inchesLong(FILL_NOTES.nippleMaxIn, FILL), ' or less between two boxes.']],
  ];
  const given: TextPart[][] = [
    ['A long run of conduit holds six wires.'],
    ['A long run of conduit holds two wires.'],
    ['A long run of conduit holds one large cable.'],
    ['A nipple ', inchesLong(18, FILL), ' long joins two panels. It holds nine wires.'],
  ];
  return question(
    r,
    {
      ...head,
      given: given[k],
      ask: ['How much of its inside may they fill?'],
      steps: [
        k === 3
          ? ['Chapter 9, Note 4: a nipple of up to ', inchesLong(FILL_NOTES.nippleMaxIn, FILL), ' may be filled to ', pct(right, FILL), '.']
          : ['Chapter 9, Table 1: ', pct(FILL_PERCENT.one, FILL), ' for one wire, ', pct(FILL_PERCENT.two, FILL), ' for two, ', pct(FILL_PERCENT.overTwo, FILL), ' for more than two.'],
      ],
      learn: FILL_PAGE,
    },
    number(right, '%', undefined, undefined, FILL),
    list.filter(([n]) => n !== right).map(([n, why]) => number(n, '%', undefined, why, FILL)),
  );
});

const deviceCount = maker('box-allowances', 'boxes', 'code', (r, head) => {
  const s = r.pick(['14', '12', '10'] as const);
  const each = VOLUME_PER_CONDUCTOR[s].in3;
  const f = { upTo: 4 } as const;
  const opt = (n: number, why?: TextPart[]): Answer => ({ key: n, parts: [val(n * each, 'in³', VOL, f)], why });
  const one: TextPart[] = ['One ', size(s), ' wire takes ', val(each, 'in³', VOL, f)];
  if (r.chance(0.4)) {
    const n = FILL_RULES.deviceAllowances;
    return question(
      r,
      {
        ...head,
        given: ['A receptacle is wired with ', size(s), ' copper. ', ...one, ' of a box.'],
        ask: ['How much room do you count for the receptacle?'],
        steps: [[`314.16(B)(4): a device counts ${n === 2 ? 'twice' : `${word(n)} times`}, at the size of the wire on its screws. `, num(n, VOL), ' × ', val(each, 'in³', VOL, f), ' = ', val(n * each, 'in³', VOL, f), '.']],
        learn: BOX_PAGE,
      },
      opt(n),
      [opt(1, ['You counted it like one wire. A device counts twice.']), opt(3, ['You counted a wire for each screw. A device counts twice, however many wires land on it.']), opt(4, ['You counted each half of the receptacle twice. One yoke counts twice.']), opt(0.25, ['A quarter is for each ground after the fourth.'])],
    );
  }
  const n = r.pick([3, 4, 5, 6]);
  const { egcSingleUpTo: upTo, egcExtraFraction: part } = FILL_RULES;
  const right = 1 + Math.max(0, n - upTo) * part;
  return question(
    r,
    {
      ...head,
      given: [`${Word(n)} cables enter a box, so ${word(n)} bare `, size(s), ' grounds are in it. ', ...one, '.'],
      ask: ['How much room do you count for the grounds?'],
      steps: [
        [`314.16(B)(5): up to ${word(upTo)} grounds together count as one wire. Each further one adds a quarter.`],
        n > upTo ? [num(right, BOX_FILL), ' × ', val(each, 'in³', VOL, f), ' = ', val(right * each, 'in³', VOL, f), '.'] : [`${Word(n)} of them count `, val(each, 'in³', VOL, f), '.'],
      ],
      learn: BOX_PAGE,
    },
    opt(right),
    [
      opt(n, [`You counted each of them. Up to ${word(upTo)} count as one.`]),
      n > upTo ? opt(1, [`That is for up to ${word(upTo)} of them. Each further one adds a quarter.`]) : opt(1 + n * part, ['You added a quarter for each. The quarter starts with the fifth.']),
      opt(n > upTo ? 1 + (n - upTo) : 2, [n > upTo ? 'You added a whole wire for each one after the fourth. A quarter is enough.' : `You counted two. Up to ${word(upTo)} count as one.`]),
      opt(part, ['A quarter is for each ground after the fourth.']),
      opt(n * part, ['You counted a quarter for each. The first four together count as a whole wire.']),
    ],
  );
});

const pullTimes = maker('angle-pull-times', 'boxes', 'code', (r, head) => {
  const { domain: D, v, ref } = ANGLE_PULL;
  return question(
    r,
    {
      ...head,
      given: ['The rule for the length of a pull box counts the trade size of the conduits. It does not apply to small wires.'],
      ask: ['From which wire size on does it apply?'],
      steps: [[`${ref} sizes boxes for wires of `, size(v.min_awg), ' and larger. For smaller wires you count the box fill of 314.16.']],
      learn: BOX_PAGE,
    },
    { key: 4, parts: [size(v.min_awg)], size: v.min_awg },
    [
      { key: 3, parts: [size('6')], size: '6', why: ['Still small: up to this size a box is sized by its fill.'] },
      { key: 2, parts: [size('8')], size: '8', why: ['Still small: up to ', size('6'), ' a box is sized by its fill.'] },
      { key: 7, parts: [size('1/0')], size: '1/0', why: ['The rule starts earlier.'] },
      { key: 5, parts: [size('2')], size: '2', why: ['The rule starts one step earlier, at ', size(v.min_awg), '.'] },
    ],
  );
});

// ── Breakers, conductors, colors ───────────────────────────────────────────────────────────────────────────────────

const notStandard = maker('not-standard', 'breakers', 'code', (r, head) => {
  const list = STANDARD_RATINGS.filter((x) => x >= 15 && x <= 600);
  const odd = r.pick([55, 65, 75, 85, 95, 120, 140, 160, 180, 210, 240, 275, 325, 375, 550]);
  const near = list.filter((x) => x > odd * 0.55 && x < odd * 1.8);
  const three = r.shuffle(near).slice(0, 3);
  if (three.length < 3 || list.includes(odd)) return null;
  return question(
    r,
    {
      ...head,
      given: ['Breakers and fuses come in standard ratings.'],
      ask: ['Which of these is not a standard rating?'],
      steps: [['Table 240.6(A) has no ', amps(odd, OCPD), '. Around it stand ', amps(list.filter((x) => x < odd).pop() as number, OCPD), ' and ', amps(list.find((x) => x > odd) as number, OCPD), '.']],
      learn: BREAKER_PAGE,
    },
    number(odd, 'A', undefined, undefined, OCPD),
    three.map((x) => number(x, 'A', undefined, [amps(x, OCPD), ' stands in Table 240.6(A).'], OCPD)),
  );
});

const roundUp = maker('round-up-limit', 'breakers', 'code', (r, head) => {
  const x = NEXT_SIZE_UP_MAX_A;
  return question(
    r,
    {
      ...head,
      given: ['The ampacity of a feeder’s wires is not a standard breaker rating. 240.4(B) then lets you take the next one up.'],
      ask: ['Up to what breaker rating is that allowed?'],
      steps: [['240.4(B): up to ', amps(x, OCPD), '. Above that you may not round up.']],
      learn: BREAKER_PAGE,
    },
    number(x, 'A', undefined, undefined, OCPD),
    [
      number(400, 'A', undefined, ['The rule goes further. The table for dwelling services ends at ', amps(400, 'nec-310-12'), '.'], OCPD),
      number(600, 'A', undefined, ['The rule goes further.'], OCPD),
      number(1000, 'A', undefined, ['Too far: above ', amps(x, OCPD), ' you may not round up.'], OCPD),
      number(1200, 'A', undefined, ['Too far: above ', amps(x, OCPD), ' you may not round up.'], OCPD),
      number(200, 'A', undefined, ['The rule goes much further.'], OCPD),
    ],
  );
});

const tapLength = maker('tap-length', 'breakers', 'code', (r, head) => {
  const { domain: D, v, ref } = TAP_10_FT;
  return question(
    r,
    {
      ...head,
      given: ['A short tap from a feeder needs only one-tenth of the feeder breaker’s rating as its least ampacity, if the load and the device at its end allow it.'],
      ask: ['How long may such a tap be at most?'],
      steps: [[`${ref}: `, feet(v.max_ft, D), '. Longer taps have rules of their own.']],
      learn: BREAKER_PAGE,
    },
    ft(v.max_ft, D),
    [ft(6, G, ['The code allows more.']), ft(15, G, ['Too long for this rule.']), ft(IN_SIGHT.v.max_ft, IN_SIGHT.domain, ['That is the distance of “in sight from”.']), ft(ROD_DEPTH.v.min_ft, ROD_DEPTH.domain, ['That is the length of a ground rod in the soil.']), ft(3, G, ['The code allows more.'])],
  );
}, 'master');

const tableBasis = maker('table-basis', 'wire', 'code', (r, head) => {
  const heat = r.chance(0.5);
  const f = TABLE_AMBIENT.f;
  if (heat)
    return question(
      r,
      {
        ...head,
        given: ['The ampacities of Table 310.16 are true only in air of a certain temperature.'],
        ask: ['Which air temperature is the table made for?'],
        steps: [['Its title says it: an ambient temperature of ', val(TABLE_AMBIENT.c, '°C', T310), ', which is ', val(f, '°F', T310), '. Warmer air needs a factor from Table 310.15(B)(1)(1).']],
        learn: TABLE_PAGE,
      },
      number(f, '°F', undefined, undefined, T310),
      [
        number(68, '°F', undefined, ['That is a cool room. The table allows for more.'], G),
        number(77, '°F', undefined, ['A little too cool.'], G),
        number(104, '°F', undefined, ['Too warm: at this temperature the table’s values must already be reduced.'], G),
      ],
    );
  const opt = (n: number, why?: TextPart[]): Answer => ({ key: n, parts: [num(n, T310)], why });
  return question(
    r,
    {
      ...head,
      given: ['The ampacities of Table 310.16 are true only while few wires in a conduit carry current.'],
      ask: ['Up to how many current-carrying wires need no adjustment?'],
      steps: [['Up to ', num(3, T310), '. From the fourth on, Table 310.15(C)(1) takes a part away.']],
      learn: TABLE_PAGE,
    },
    opt(3),
    [opt(2, ['The table allows one more.']), opt(4, ['With four wires the ampacity already drops to ', pct(80, 'nec-310-15-corrections'), '.']), opt(6, ['Four to six wires already count at ', pct(80, 'nec-310-15-corrections'), '.'])],
  );
});

const counts = maker('counts-as-carrying', 'wire', 'code', (r, head) => {
  const D = COUNTING_DOMAIN;
  const row = (id: string) => COUNTING_ROWS.find((x) => x.id === id)?.counts;
  if (row('ground') || row('neutral-unbalanced') || !row('spare') || !row('neutral-two-wire') || !row('neutral-two-of-wye') || !row('neutral-nonlinear')) throw new Error('practice: the counting rules changed');
  const twoWire: Answer = words(['The neutral of a ', volts(120, D), ' two-wire circuit'], ['It carries the same current as its hot wire, so it counts.']);
  const nonlinear: Answer = words('The neutral of a wye circuit with mostly electronic loads', ['Harmonic currents add up in it, so it counts (310.15(E)).']);
  const learn = { href: '/guides/nec-table-310-16', label: 'Which wires count in Table 310.16' };
  const given: TextPart[] = ['You count the current-carrying wires in a conduit to see if their ampacity must come down.'];
  if (r.chance(0.5))
    return question(
      r,
      {
        ...head,
        given,
        ask: ['Which of these wires do you leave out of the count?'],
        steps: [['310.15(F): a ground or a bonding wire never counts.'], ['Spare wires do count: the note to Table 310.15(C)(1) names them.']],
        learn,
      },
      words('The equipment ground'),
      [words('A spare wire for later', ['The note to Table 310.15(C)(1) counts spare wires too.']), twoWire, nonlinear],
    );
  return question(
    r,
    {
      ...head,
      given,
      ask: ['Which of these neutrals do you leave out of the count?'],
      steps: [
        ['310.15(E): a neutral that carries only the difference between the other wires of its circuit does not count.'],
        ['On ', ...twoVolts(120, 240, D), ' the two hot wires pull against each other, so the neutral carries only what they differ by.'],
      ],
      learn,
    },
    words(['The neutral of a ', ...twoVolts(120, 240, D), ' three-wire circuit']),
    [twoWire, nonlinear, words(['The neutral of two hot wires from a ', num(208, D), 'Y/', volts(120, D), ' system'], ['It carries about as much as the two hot wires, so it counts (310.15(E)).'])],
  );
});

const neutralColor = maker('neutral-color', 'grounding', 'code', (r, head) => {
  const D = COLOR_RULE_DOMAIN;
  const n = r.chance(0.5);
  return n
    ? question(
        r,
        {
          ...head,
          given: ['A panel is wired with single wires of ', size('6'), ' and smaller, pulled through conduit.'],
          ask: ['Which color belongs to the neutral?'],
          steps: [['200.6(A): a neutral up to ', size('6'), ' is white or gray along its whole length, or has three white or gray stripes on another color.']],
          learn: COLOR_PAGE,
        },
        words('White or gray'),
        [
          words('Green', ['Green belongs to the ground alone.']),
          words('Black', ['Black is a usual color for a hot wire. The code names no color for it.']),
          words('Bare copper', ['Bare copper is for the ground.']),
        ],
      )
    : question(
        r,
        {
          ...head,
          given: ['A 4-wire delta system gives ', volts(240, HIGH_LEG_DOMAIN), ' between its lines, with one winding grounded in the middle.'],
          ask: ['How must the high leg be marked where the neutral is present too?'],
          steps: [[`${HIGH_LEG.ref}: orange, or another effective way in the 2023 NEC. In panels it is phase ${HIGH_LEG.phase} (${HIGH_LEG.phaseRef}).`]],
          learn: COLOR_PAGE,
        },
        words('Orange'),
        [
          words('Red', ['Red is a usual color for a hot wire. It does not warn of the higher voltage.']),
          words('Yellow', ['Yellow is a usual color for phase C at ', volts(480, 'phase-color-owners'), '.']),
          words('Purple', ['San Francisco asks for purple. The NEC says orange.']),
        ],
      );
});

const highLeg = maker('high-leg-volts', 'theory', 'code', (r, head) => {
  const d = deltaVolts(240);
  const f = { fixed: 0 } as const;
  return question(
    r,
    {
      ...head,
      given: ['A 4-wire delta system gives ', volts(240, HIGH_LEG_CALC), ' between any two lines. The middle of one winding is grounded.'],
      ask: ['What voltage does the high leg have to ground?'],
      steps: [['Two lines stand at half of ', volts(240, HIGH_LEG_CALC), ' to ground. The third is the height of the triangle: ', num(120, HIGH_LEG_CALC), ' × √3 = ', val(d.highLeg, 'V', HIGH_LEG_CALC, f), '.']],
      learn: { href: '/guides/wire-color-code', label: 'The high leg and its color' },
    },
    number(d.highLeg, 'V', f, undefined, HIGH_LEG_CALC),
    [
      number(d.leg, 'V', f, ['That is the voltage of the two other lines to ground.'], HIGH_LEG_CALC),
      number(d.line, 'V', f, ['That is the voltage between two lines.'], HIGH_LEG_CALC),
      number(d.line / Math.sqrt(3), 'V', f, ['That would be right for a wye system. Here the ground sits in the middle of one winding.'], HIGH_LEG_CALC),
      number(277, 'V', f, ['That is a line of a 480Y/277 system.'], G),
      number(480, 'V', f, ['You added two windings. The high leg stands below the voltage between two lines.'], G),
    ],
  );
});

/** 334.80. */
const nmColumn = maker('nm-column', 'wire', 'code', (r, head) => {
  const D = 'nec-cable-rules';
  const last = r.chance(0.5);
  const opt = (c: number, why?: TextPart[]): Answer => words(['The ', val(c, '°C', T310), ' column'], why);
  return question(
    r,
    {
      ...head,
      given: last ? ['The wires in NM cable have insulation for ', val(90, '°C', D), '.'] : ['A bedroom circuit is wired with NM cable.'],
      ask: [last ? 'Which column of Table 310.16 sets the limit for its ampacity in the end?' : 'Which column of Table 310.16 gives the ampacity of the cable?'],
      steps: [['334.80: the ampacity of NM cable is never more than that of a ', val(60, '°C', D), ' wire. The ', val(90, '°C', D), ' column serves only as the start for heat and bundling.']],
      learn: TABLE_PAGE,
    },
    opt(60),
    [
      opt(75, ['The terminals may allow it. The cable does not.']),
      opt(90, ['That is the start for heat and bundling. The result still may not be more than the ', val(60, '°C', D), ' column.']),
      words('Whichever the terminals are listed for', ['Terminals can only bring the ampacity lower. 334.80 holds the cable to the ', val(60, '°C', D), ' column.']),
    ],
  );
});

/** 310.15(C)(1)(b): short conduits. */
const nipple = maker('nipple-bundling', 'wire', 'code', (r, head) => {
  const D = 'nec-310-15-corrections';
  const n = r.pick([5, 6, 8, 9, 12, 16, 20]);
  const len = r.pick([12, 18, 24, 30, 36]);
  const share = (k: number) => bandOf(k).percent;
  const short = len <= SHORT_RACEWAY.in;
  const right = short ? 100 : share(n);
  const opt = (p: number, why?: TextPart[]): Answer => ({ key: p, parts: [pct(p, D)], why });
  const others = [5, 8, 12, 25].filter((k) => share(k) !== share(n)).map((k) => {
    const band = bandRange(bandOf(k).key);
    return opt(share(k), [`That is the share for ${word(band.from)} to ${word(band.to as number)} wires in a longer conduit.`]);
  });
  return question(
    r,
    {
      ...head,
      given: ['A conduit ', inchesLong(len, G), ` long joins two panels. ${Word(n)} current-carrying wires run through it.`],
      ask: ['How much of their ampacity does the bundling leave?'],
      steps: [
        [`${SHORT_RACEWAY.ref}: in a conduit of up to `, inchesLong(SHORT_RACEWAY.in, COUNTING_DOMAIN), ' the wires keep their whole ampacity.'],
        short ? ['In a longer one ', num(n, G), ' wires would count at ', pct(share(n), D), '.'] : ['This one is longer, so Table 310.15(C)(1) counts: ', num(n, G), ' wires take ', pct(share(n), D), '.'],
      ],
      learn: TABLE_PAGE,
    },
    opt(right),
    [
      short ? opt(share(n), ['That is right for a longer conduit. This one is a nipple.']) : opt(100, ['That holds only for conduits of up to ', inchesLong(SHORT_RACEWAY.in, COUNTING_DOMAIN), '.']),
      ...others,
      opt(FILL_NOTES.nipplePercent, ['That is how full a nipple may be, not what its wires may carry.']),
    ],
  );
});

/** 200.6 and 250.119: which sizes may be marked with tape. */
const tape = maker('marked-at-ends', 'grounding', 'code', (r, head) => {
  const D = COLOR_RULE_DOMAIN;
  const neutral = r.chance(0.5);
  const at = (s: SizeKey, key: number, why?: TextPart[]): Answer => ({ key, parts: [size(s)], size: s, why });
  return question(
    r,
    {
      ...head,
      given: [neutral ? 'You want to use a black wire as the neutral of a feeder and mark it white at both ends.' : 'You want to use a black wire as the equipment ground and mark it green at both ends.'],
      ask: ['From which size on may you do that?'],
      steps: [[neutral ? '200.6: from ' : '250.119: from ', size(MARKED_AT_ENDS), ' on you may mark a wire at its ends. Up to ', size(COLORED_THROUGH), neutral ? ' a neutral wears its color along its whole length.' : ' a ground is bare or green along its whole length.']],
      learn: COLOR_PAGE,
    },
    at(MARKED_AT_ENDS, 4),
    [
      at('6', 3, ['One step too small. Up to ', size(COLORED_THROUGH), ' the color must run along the whole wire.']),
      at('8', 2, ['Too small. Up to ', size(COLORED_THROUGH), ' the color must run along the whole wire.']),
      at('2', 5, ['It is allowed there too, but it starts at ', size(MARKED_AT_ENDS), '.']),
      at('1/0', 7, ['It is allowed there too, but it starts at ', size(MARKED_AT_ENDS), '.']),
      at('10', 1, ['Too small. Up to ', size(COLORED_THROUGH), ' the color must run along the whole wire.']),
    ],
  );
});

/** The 3 % and 5 % of the notes to 210.19 and 215.2(A). */
const dropNotes = maker('drop-notes', 'drop', 'code', (r, head) => {
  const D = 'nec-210-19-note';
  const total = r.chance(0.5);
  const right = total ? NOTES.totalPct : NOTES.onePct;
  const opt = (p: number, why?: TextPart[], src = G): Answer => ({ key: p, parts: [pct(p, src)], why });
  return question(
    r,
    {
      ...head,
      given: ['An informational note to 210.19 says how much voltage drop still gives reasonable efficiency.'],
      ask: [total ? 'How much is that for the feeder and the branch circuit together, to the farthest outlet?' : 'How much is that for the branch circuit alone, to its farthest outlet?'],
      steps: [['The note names ', pct(NOTES.onePct, D), ' for the branch circuit and ', pct(NOTES.totalPct, D), ' for feeder and branch circuit together. It is advice: notes are not requirements.']],
      learn: { href: '/guides/nec-voltage-drop', label: 'Voltage drop with the NEC’s tables' },
    },
    opt(right, undefined, D),
    [
      total ? opt(NOTES.onePct, ['That is for the branch circuit alone.'], D) : opt(NOTES.totalPct, ['That is for feeder and branch circuit together.'], D),
      opt(2, ['The note allows more.']),
      opt(8, ['More than the note names.']),
      opt(10, ['Far more than the note names.']),
      opt(1, ['The note allows more.']),
      total ? opt(4, ['The note allows a little more.']) : opt(6, ['That would be more than feeder and branch circuit may lose together.']),
    ],
  );
});

/** 220.54 and 220.57: loads that never count less than a set figure. */
const leastLoad = maker('least-load', 'loads', 'code', (r, head) => {
  const dryer = r.chance(0.5);
  const D = 'nec-220-load-calcs';
  const plate = dryer ? r.pick([4200, 4400, 4500, 4800]) : r.pick([3840, 5760, 5800, 6700]);
  const right = dryer ? STANDARD_METHOD.dryerMinW : STANDARD_METHOD.evseMinW;
  const other = dryer ? STANDARD_METHOD.evseMinW : STANDARD_METHOD.dryerMinW;
  return question(
    r,
    {
      ...head,
      given: [dryer ? 'The electric clothes dryer of a house has a nameplate rating of ' : 'The car charger of a house has a nameplate rating of ', val(plate, 'W', G), '.'],
      ask: ['What load does it count for in the service calculation by the standard method?'],
      steps: [[dryer ? '220.54: ' : '220.57: ', val(right, 'W', D), ' or the nameplate, whichever is larger.']],
      learn: { href: '/calculators/residential-load-calculator', label: 'Residential load calculator' },
    },
    number(right, 'W', undefined, undefined, D),
    [
      number(plate, 'W', undefined, ['That is the nameplate. It counts only when it is larger than ', val(right, 'W', D), '.'], G),
      number(other, 'W', undefined, [dryer ? 'That is the least load of a car charger.' : 'That is the least load of a clothes dryer.'], D),
      number(1500, 'W', undefined, ['That is the load of a laundry circuit.'], D),
      number(8000, 'W', undefined, ['That is the load of a household range.'], D),
      number(3000, 'W', undefined, ['That is the part of the lighting load that counts in full.'], D),
    ],
  );
});

/** 220.41, and what 2026 makes of it. */
const lightingUnit = maker('lighting-per-foot', 'loads', 'code', (r, head) => {
  const D = 'nec-220-load-calcs';
  const x = STANDARD_METHOD.vaPerFt2;
  return question(
    r,
    {
      ...head,
      given: ['A load calculation for a house starts with its floor area.'],
      ask: ['How much does the 2023 NEC count for lighting and receptacles on each square foot?'],
      steps: [['220.41: ', val(x, 'VA', D), ' for each square foot, measured from the outside of the house. The 2026 NEC takes ', val(2, 'VA', 'nec-2026-edition'), '.']],
      learn: { href: '/calculators/residential-load-calculator', label: 'Residential load calculator' },
    },
    number(x, 'VA', undefined, undefined, D),
    [
      number(2, 'VA', undefined, ['That is the figure of the 2026 edition.'], 'nec-2026-edition'),
      number(5, 'VA', undefined, ['More than the code asks for.'], G),
      number(1, 'VA', undefined, ['Too little for a home.'], G),
      number(10, 'VA', undefined, ['Far more than the code asks for.'], G),
    ],
  );
});

// ── Grounding ──────────────────────────────────────────────────────────────────────────────────────────────────────

const rodDepth = maker('rod-depth', 'grounding', 'code', (r, head) => {
  const { domain: D, v, ref } = ROD_DEPTH;
  return question(
    r,
    {
      ...head,
      given: ['You drive a ground rod.'],
      ask: ['What length of it must touch the soil at least?'],
      steps: [[`${ref}: `, feet(v.min_ft, D), '. A rod of that length goes in all the way.']],
      learn: GROUND_PAGE,
    },
    ft(v.min_ft, D),
    [ft(ROD_SPACING.v.min_ft, D, ['That is the least distance between two rods.']), ft(10, G, ['More than the code asks for.']), ft(4, G, ['Half of what the code asks for.']), ft(12, G, ['More than the code asks for.']), ft(5, G, ['Too short. It is ', feet(v.min_ft, D), '.'])],
  );
});

const rodOhms = maker('rod-resistance', 'grounding', 'code', (r, head) => {
  const { domain: D, v, ref } = ROD_RESISTANCE;
  return question(
    r,
    {
      ...head,
      given: ['A service has a single ground rod and no other electrode.'],
      ask: ['Up to what resistance to earth may it stand alone?'],
      steps: [[`${ref}: up to `, val(v.max_ohms, 'Ω', D), '. Above that, or if nobody measures it, a second electrode is added.']],
      learn: GROUND_PAGE,
    },
    number(v.max_ohms, 'Ω', undefined, undefined, D),
    [
      number(5, 'Ω', undefined, ['The NEC allows more.'], G),
      number(50, 'Ω', undefined, ['Too high for a single rod.'], G),
      number(10, 'Ω', undefined, ['The NEC allows more.'], G),
      number(100, 'Ω', undefined, ['Far too high for a single rod.'], G),
      number(150, 'Ω', undefined, ['Far too high for a single rod.'], G),
    ],
  );
});

const rodSpace = maker('rod-spacing', 'grounding', 'code', (r, head) => {
  const { domain: D, v, ref } = ROD_SPACING;
  return question(
    r,
    {
      ...head,
      given: ['The first ground rod measures more than ', val(ROD_RESISTANCE.v.max_ohms, 'Ω', D), ', so you drive a second one.'],
      ask: ['How far from the first must it stand at least?'],
      steps: [[`${ref}: `, feet(v.min_ft, D), '. The code’s own note adds that they work better together when they stand twice their length apart.']],
      learn: GROUND_PAGE,
    },
    ft(v.min_ft, D),
    [ft(ROD_DEPTH.v.min_ft, D, ['That is the length of a rod in the soil.']), ft(3, G, ['Too close.']), ft(10, G, ['More than the code asks for.']), ft(2 * ROD_DEPTH.v.min_ft, G, ['That is twice the length of a rod: better, but not required.']), ft(2, G, ['Far too close.']), ft(4, G, ['Too close.'])],
  );
});

const plateOrTable = maker('plate-or-table', 'motors', 'code', (r, head) => {
  const overload = r.chance(0.5);
  const D = MOTOR_DOMAIN;
  const table = 'The current in the NEC’s motor tables';
  const plate = 'The current on the nameplate';
  return question(
    r,
    {
      ...head,
      given: ['You have a motor’s nameplate and the full-load currents of Tables 430.247 to 430.250.'],
      ask: [overload ? 'Which current sizes the overload device?' : 'Which current sizes the branch-circuit wires and the breaker?'],
      steps: [['430.6(A): the tables for the wires and the breaker, the nameplate for the overload device.']],
      learn: MOTOR_PAGE,
    },
    words(overload ? plate : table),
    [
      words(overload ? table : plate, [overload ? 'The tables size the wires and the breaker. The overload device protects this very motor.' : 'The nameplate is only for the overload device.']),
      words('The larger of the two', ['The code does not let you choose: each current has its job.']),
      words('The starting current', ['Nothing is sized by the starting current. The breaker’s ', pct(250, D), ' of the table current makes room for it.']),
    ],
  );
});

const garage = maker('separate-building', 'loads', 'code', (r, head) => {
  const k = r.int(0, 2);
  const c = DISCONNECT_MIN_A;
  const right = [c.allOthers, c.oneFamilyDwelling, c.oneCircuit][k];
  const given = ['A feeder goes from a house to a detached garage with a small panel.', 'A feeder goes from a farm’s main service to a one-family house on the same land.', 'A single branch circuit goes from a house to a garden shed.'][k];
  const list: [number, TextPart[]][] = [
    [c.allOthers, ['That is for a building with a feeder that is not a one-family house.']],
    [c.oneFamilyDwelling, ['That is for a building that is itself a one-family house.']],
    [c.twoCircuits, ['That is for a building with no more than two two-wire circuits.']],
    [c.oneCircuit, ['That is for a building with a single circuit.']],
  ];
  return question(
    r,
    {
      ...head,
      given: [given],
      ask: ['What rating must the disconnect at that building have at least?'],
      steps: [['225.39: ', amps(c.oneCircuit, OUT), ' for one circuit, ', amps(c.twoCircuits, OUT), ' for two, ', amps(c.oneFamilyDwelling, OUT), ' for a one-family house, ', amps(c.allOthers, OUT), ' for all others.']],
      learn: SUBPANEL_PAGE,
    },
    number(right, 'A', undefined, undefined, OUT),
    list.filter(([n]) => n !== right).map(([n, why]) => number(n, 'A', undefined, why, OUT)),
  );
});

export const LOOKUP_MAKERS: Maker[] = [
  wall, counter, applianceCircuits, gfci, depth, width, height, sight, holes, drops, handle,
  yokeLoad, garage, leastLoad, lightingUnit, hours, notStandard, roundUp, tapLength,
  free, deviceCount, pullTimes, straps, bury, fillShare,
  tableBasis, counts, nmColumn, nipple, dropNotes, neutralColor, tape, highLeg, rodDepth, rodOhms, rodSpace, plateOrTable,
];
