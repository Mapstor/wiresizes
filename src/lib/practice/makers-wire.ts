// Ampacity, the smallest wire, dwelling service wires, voltage drop, breakers, ground wires and feeder taps (WSZ-058).
import { ENGINE_ID as AMPACITY, ampacityRun, correctedAmpacity, isAmpacityError } from '../calculations/ampacity';
import { ENGINE_ID as BREAKER, breakerRun, isBreakerError, largestBreaker, largestContinuousLoad, maxProtection, minimumRating } from '../calculations/breaker-sizing';
import { ENGINE_ID as GROUNDING, egcFor, gecFor, isEgcError } from '../calculations/grounding';
import { ENGINE_ID as SERVICE, SERVICE_RATINGS, minimumServiceAmpacity, serviceLookup } from '../calculations/service-lookup';
import type { TextPart } from '../calculations/format';
import { STANDARD_RATINGS, minimumConductor } from '../calculations/conductor-sizing';
import { areaCmil } from '../verified/awg';
import type { Material, SizeKey } from '../verified/awg';
import { TERMINATION_RULES } from '../verified/nec-110-14c';
import { NEXT_SIZE_UP_MAX_A } from '../verified/nec-240-4-d';
import { TABLE_250_122_ROWS } from '../verified/nec-250-122';
import { TABLE_310_16_SIZES, columnKey, table31016 } from '../verified/nec-310-16';
import type { AmpacityColumn } from '../verified/nec-310-16';
import { correction } from '../verified/nec-310-15-B-1-1';
import { SERVICE_AMPACITY_PERCENT } from '../verified/nec-310-12';
import { CONTINUOUS_LOAD_PERCENT } from '../verified/nec-continuous-load-2023';
import { table8R } from '../verified/nec-ch9-table8';
import { FOOTING_WIRE, ROD_WIRE, TAP_10_FT } from '../verified/nec-exam-rules';
import { amps, feet, maker, metal, num, number, pct, question, size, sizeStep, twoVolts, val, volts, wire, Word } from './build';
import type { Answer, Maker } from './build';

const A = `calc:${AMPACITY}`;
const B = `calc:${BREAKER}`;
const S = `calc:${SERVICE}`;
const GR = `calc:${GROUNDING}`;
const G = 'calc:practice-test';
const T310 = 'nec-310-16';
const CORR = 'nec-310-15-corrections';
const T8 = 'nec-ch9-t8-t9';
const CONT = 'nec-continuous-load';
const OCPD = 'nec-240-ocpd';

const TABLE_PAGE = { href: '/guides/nec-table-310-16', label: 'Table 310.16 with worked problems' };
const AMPACITY_PAGE = { href: '/calculators/ampacity-calculator', label: 'Ampacity calculator' };
const SIZE_PAGE = { href: '/calculators/wire-size-calculator', label: 'Wire size calculator' };
const SERVICE_PAGE = { href: '/calculators/service-entrance-calculator', label: 'Service entrance size chart' };
const DROP_PAGE = { href: '/guides/voltage-drop-formula', label: 'Voltage drop formula' };
const NEC_DROP_PAGE = { href: '/guides/nec-voltage-drop', label: 'Voltage drop with the NEC’s tables' };
const BREAKER_PAGE = { href: '/calculators/circuit-breaker-calculator', label: 'Breaker size calculator' };
const GROUND_PAGE = { href: '/calculators/ground-wire-calculator', label: 'Ground wire size calculator' };

/** A current a table or a sum gives: whole, or one decimal. */
const a1 = { upTo: 1 } as const;
const INSULATIONS: { name: string; column: AmpacityColumn }[] = [
  { name: 'THHN', column: 90 },
  { name: 'THHN', column: 90 },
  { name: 'THWN-2', column: 90 },
  { name: 'XHHW-2', column: 90 },
  { name: 'THWN', column: 75 },
];

/** Heat and bundling together: the question type Google sends here most from people who sit an exam. */
const ampacityCorrected = maker('ampacity-corrected', 'wire', 'calc', (r, head) => {
  const ins = r.pick(INSULATIONS);
  const m: Material = r.chance(0.8) ? 'Cu' : 'Al';
  const s = r.pick((m === 'Cu' ? ['12', '10', '8', '6', '4', '3', '2', '1/0', '3/0'] : ['8', '6', '4', '2', '1/0', '3/0', '4/0']) as SizeKey[]);
  const tempF = r.pick([95, 100, 100, 105, 110, 115, 120]);
  const count = r.pick([4, 5, 6, 7, 8, 9, 10, 12, 16, 20]);
  const run = ampacityRun({ size: s, material: m, method: 'conductors', column: ins.column, temp: tempF, unit: 'F', count });
  if (isAmpacityError(run) || run.row === null) return null;
  const { tableAmpacity: table, correctionFactor: factor, adjustmentPercent: percent, ampacity } = run.result;
  if (table === null || factor === null || ampacity === null || factor === 1) return null;
  const lower = table31016(s, columnKey(m, 75));
  const lowerFactor = correction(run.row.key, 'f_75');
  const other: Answer | null =
    ins.column === 90 && lower !== null && lowerFactor !== null
      ? number(correctedAmpacity(lower, lowerFactor, percent), 'A', a1, ['You started in the ', val(75, '°C', T310), ' column. ', ins.name, ' starts from its own ', val(90, '°C', T310), ' column.'])
      : null;
  return question(
    r,
    {
      ...head,
      given: [`${Word(count)} `, size(s), ` ${ins.name} ${metal(m)} wires run in one conduit. All of them carry current. The air around the conduit is at `, val(tempF, '°F'), '.'],
      ask: ['What is the ampacity of each wire, before you look at the terminals?'],
      steps: [
        ['Table 310.16, ', val(ins.column, '°C', T310), ' column for ', ins.name, ': ', size(s), ` ${metal(m)} has `, amps(table, T310), '.'],
        ['Heat, Table 310.15(B)(1)(1): at ', val(tempF, '°F'), ' the factor is ', num(factor, CORR), '.'],
        [`Bundling, Table 310.15(C)(1): ${run.band} current-carrying wires count at `, pct(percent, CORR), '.'],
        [amps(table, T310), ' × ', num(factor, CORR), ' × ', num(percent / 100, CORR), ' = ', val(ampacity, 'A', A, a1), '.'],
      ],
      learn: TABLE_PAGE,
    },
    number(ampacity, 'A', a1, undefined, A),
    [
      number(correctedAmpacity(table, factor, 100), 'A', a1, ['You corrected for the heat only. With ', num(count), ' wires carrying current, only ', pct(percent, CORR), ' of it is left.']),
      number(correctedAmpacity(table, 1, percent), 'A', a1, ['You counted the bundling only. The table is for ', val(86, '°F', CORR), '; at ', val(tempF, '°F'), ' the factor is ', num(factor, CORR), '.']),
      other,
      number(table, 'A', a1, ['That is the table’s value, for three wires at ', val(86, '°F', CORR), '.']),
      number(largestContinuousLoad(ampacity), 'A', a1, ['You took ', pct(80, CONT), ' of it at the end. That limits a continuous load on a breaker, not the ampacity of a wire.']),
    ],
  );
});

/** 110.14(C): what the terminals allow. */
const terminals = maker('terminals', 'wire', 'calc', (r, head) => {
  const small = r.chance(0.65);
  const s = r.pick((small ? ['10', '8', '6', '4', '3'] : ['1/0', '2/0', '3/0', '4/0', '250', '350', '500']) as SizeKey[]);
  const at = (c: AmpacityColumn) => table31016(s, columnKey('Cu', c)) as number;
  const column = (small ? TERMINATION_RULES.columnAtOrBelowLimit : TERMINATION_RULES.columnAboveLimit) as AmpacityColumn;
  if (small ? at(75) > TERMINATION_RULES.limitA : at(60) <= TERMINATION_RULES.limitA) return null;
  const right = at(column);
  const wrongColumn = small ? 75 : 60;
  return question(
    r,
    {
      ...head,
      given: ['A circuit of ', small ? 'less than ' : 'more than ', amps(TERMINATION_RULES.limitA, 'nec-110-14c'), ' uses ', size(s), ' THHN copper. No temperature is marked on the breaker or the lugs.'],
      ask: ['What ampacity may you use for the wire at these terminals?'],
      steps: [
        ['110.14(C): the wire may not run hotter than the terminals it lands on. Unmarked terminals count as ', val(column, '°C', 'nec-110-14c'), small ? ' up to ' : ' above ', amps(TERMINATION_RULES.limitA, 'nec-110-14c'), '.'],
        ['Table 310.16, ', val(column, '°C', T310), ' column: ', size(s), ' copper has ', amps(right, T310), '.'],
        ['The ', val(90, '°C', T310), ' column of THHN is only the start for heat and bundling.'],
      ],
      learn: AMPACITY_PAGE,
    },
    number(right, 'A', undefined, undefined, T310),
    [
      number(at(90), 'A', undefined, ['That is the ', val(90, '°C', T310), ' column. The wire could take it, the terminals could not.']),
      number(at(wrongColumn), 'A', undefined, small
        ? ['That is the ', val(75, '°C', T310), ' column. You need terminals listed and marked for it.']
        : ['That is the ', val(60, '°C', T310), ' column. It is for circuits up to ', amps(TERMINATION_RULES.limitA, 'nec-110-14c'), ' without a marking.']),
      number(largestContinuousLoad(right), 'A', a1, ['You took ', pct(80, CONT), ' of it. That limits a continuous load on a breaker, not the ampacity of the wire.']),
      number(at(column === 60 ? 60 : 75) * 1.25, 'A', a1, ['You added a quarter. The ', pct(CONTINUOUS_LOAD_PERCENT, CONT), ' goes on a continuous load, never on the ampacity.']),
    ],
  );
});

/** The first size of a column that carries a current. */
function firstAt(load: number, m: Material, column: AmpacityColumn): SizeKey | null {
  return TABLE_310_16_SIZES.find((s) => s !== '18' && s !== '16' && (table31016(s, columnKey(m, column)) ?? 0) >= load) ?? null;
}

/** The smallest wire for a continuous load. */
const wireForLoad = maker('wire-for-load', 'wire', 'calc', (r, head) => {
  const load = r.int(22, 160);
  const run = breakerRun({ continuousA: load, noncontinuousA: 0, material: 'Cu', wiringMethod: 'conductors', termination: '75' });
  if (isBreakerError(run) || run.below !== null || run.limitedBy240_4D) return null;
  const need = run.minOcpdA;
  const short = firstAt(load, 'Cu', 75);
  const hot = firstAt(need, 'Cu', 90);
  const cool = firstAt(need, 'Cu', 60);
  const up = sizeStep(run.size, 1);
  if (!short || !hot || !cool || !up || areaCmil(run.size) < areaCmil('12')) return null;
  const carries = (s: SizeKey, c: AmpacityColumn): TextPart[] => [size(s), ' carries ', amps(table31016(s, columnKey('Cu', c)) as number, T310)];
  return question(
    r,
    {
      ...head,
      given: ['A continuous load of ', amps(load), ' is fed with THWN copper in conduit. Every terminal is listed for ', val(75, '°C', T310), '.'],
      ask: ['What is the smallest wire you may use?'],
      steps: [
        ['A continuous load counts at ', pct(CONTINUOUS_LOAD_PERCENT, CONT), ' (210.19(A), 215.2(A)): ', num(1.25, CONT), ' × ', amps(load), ' = ', amps(need, B), '.'],
        ['Table 310.16, ', val(75, '°C', T310), ' column, copper: ', ...carries(run.size, 75), ', the first size at or above ', amps(need, B), '.'],
        ['The next standard breaker is ', amps(run.breakerA, OCPD), ', and this wire carries that too.'],
      ],
      learn: SIZE_PAGE,
    },
    wire(run.size, 'Cu'),
    [
      wire(short, 'Cu', ['It carries the load, but not ', pct(CONTINUOUS_LOAD_PERCENT, CONT), ' of it: ', ...carries(short, 75), '.']),
      wire(hot, 'Cu', ['You read the ', val(90, '°C', T310), ' column. The terminals allow only the ', val(75, '°C', T310), ' column.']),
      wire(cool, 'Cu', ['That is from the ', val(60, '°C', T310), ' column. It is safe, but with these terminals a smaller wire will do.']),
      wire(up, 'Cu', ['It would work, but the size before it already carries enough.']),
      sizeStep(run.size, -1) ? wire(sizeStep(run.size, -1) as SizeKey, 'Cu', ['Too small: ', ...carries(sizeStep(run.size, -1) as SizeKey, 75), '.']) : null,
      sizeStep(run.size, 2) ? wire(sizeStep(run.size, 2) as SizeKey, 'Cu', ['It would work, but a wire two sizes smaller already carries enough.']) : null,
      sizeStep(run.size, -2) ? wire(sizeStep(run.size, -2) as SizeKey, 'Cu', ['Too small: ', ...carries(sizeStep(run.size, -2) as SizeKey, 75), '.']) : null,
    ],
  );
});

/** Table 310.12: service wires of a dwelling. */
const dwellingService = maker('dwelling-service', 'wire', 'calc', (r, head) => {
  const rating = r.pick([100, 125, 150, 200, 200, 225, 300, 400].filter((x) => SERVICE_RATINGS.includes(x)));
  const m: Material = r.chance(0.5) ? 'Cu' : 'Al';
  const row = serviceLookup(rating);
  if (!row) return null;
  const right = m === 'Cu' ? row.cu : row.alCca;
  const other = m === 'Cu' ? row.alCca : row.cu;
  const full = firstAt(rating, m, 75);
  const least = minimumServiceAmpacity(rating);
  const down = sizeStep(right, -1);
  const up = sizeStep(right, 1);
  if (!full || !down || !up) return null;
  return question(
    r,
    {
      ...head,
      given: ['A house gets a ', amps(rating), ' single-phase service, ', ...twoVolts(120, 240), '. The service wires carry the whole load of the house. No heat or bundling correction is needed.'],
      ask: [`What is the smallest ${metal(m)} wire for the hot conductors?`],
      steps: [
        ['310.12(A): service wires of a dwelling need ', pct(SERVICE_AMPACITY_PERCENT, 'nec-310-12'), ' of the service rating: ', num(SERVICE_AMPACITY_PERCENT / 100, 'nec-310-12'), ' × ', amps(rating), ' = ', amps(least, S), '.'],
        ['Table 310.12 gives the size directly: ', size(right), ` ${metal(m)}.`],
      ],
      learn: SERVICE_PAGE,
    },
    wire(right, m),
    [
      wire(full, m, ['That size carries the full ', amps(rating), ' in Table 310.16. A dwelling’s service needs only ', pct(SERVICE_AMPACITY_PERCENT, 'nec-310-12'), ' of it.']),
      wire(other, m, [`That is the size in ${m === 'Cu' ? 'aluminum' : 'copper'}. The question asks for ${metal(m)}.`]),
      wire(down, m, ['Too small: ', size(down), ` ${metal(m)} carries `, amps(table31016(down, columnKey(m, 75)) as number, T310), ' and ', amps(least, S), ' is needed.']),
      wire(up, m, ['It would work, but Table 310.12 allows a smaller size.']),
      sizeStep(right, 2) ? wire(sizeStep(right, 2) as SizeKey, m, ['It would work, but Table 310.12 allows a much smaller size.']) : null,
      sizeStep(right, -2) ? wire(sizeStep(right, -2) as SizeKey, m, ['Too small: ', size(sizeStep(right, -2) as SizeKey), ` ${metal(m)} carries `, amps(table31016(sizeStep(right, -2) as SizeKey, columnKey(m, 75)) as number, T310), ' and ', amps(least, S), ' is needed.']) : null,
    ],
  );
});

/** 83 % as a number. */
const serviceAmpacity = maker('service-ampacity', 'loads', 'calc', (r, head) => {
  const rating = r.pick([100, 125, 150, 200, 225, 300, 400]);
  const right = minimumServiceAmpacity(rating);
  return question(
    r,
    {
      ...head,
      given: ['The service of a house is rated ', amps(rating), ', single-phase. Its wires carry the whole load of the house.'],
      ask: ['What is the least ampacity these wires may have?'],
      steps: [
        ['310.12(A) lets the service wires of a dwelling have an ampacity of ', pct(SERVICE_AMPACITY_PERCENT, 'nec-310-12'), ' of the service rating.'],
        [num(SERVICE_AMPACITY_PERCENT / 100, 'nec-310-12'), ' × ', amps(rating), ' = ', val(right, 'A', S, a1), '.'],
      ],
      learn: SERVICE_PAGE,
    },
    number(right, 'A', a1, undefined, S),
    [
      number(rating, 'A', a1, ['That is the rule for other buildings. A dwelling’s service wires may have less.']),
      number(largestContinuousLoad(rating), 'A', a1, ['You took ', pct(80, CONT), '. That is the share of a breaker a continuous load may use.']),
      number(minimumRating(rating, 0), 'A', a1, ['You added a quarter. The ', pct(CONTINUOUS_LOAD_PERCENT, CONT), ' belongs to continuous loads.']),
      number((rating * 100) / SERVICE_AMPACITY_PERCENT, 'A', a1, ['You divided by ', num(SERVICE_AMPACITY_PERCENT / 100, 'nec-310-12'), '. The wires may have less than the rating, not more.']),
      number((right * SERVICE_AMPACITY_PERCENT) / 100, 'A', a1, ['You took ', pct(SERVICE_AMPACITY_PERCENT, 'nec-310-12'), ' twice.']),
    ],
  );
});

const DROP_LOADS: { v: number; three: boolean; sizes: SizeKey[]; amps: [number, number]; ft: [number, number] }[] = [
  { v: 120, three: false, sizes: ['12', '10', '8'], amps: [8, 24], ft: [40, 200] },
  { v: 240, three: false, sizes: ['12', '10', '8', '6', '4'], amps: [12, 60], ft: [60, 320] },
  { v: 208, three: true, sizes: ['10', '8', '6', '4', '2'], amps: [20, 90], ft: [80, 320] },
  { v: 480, three: true, sizes: ['8', '6', '4', '2', '1/0'], amps: [30, 120], ft: [150, 600] },
];

/** The drop of a run. */
const dropVolts = maker('drop-volts', 'drop', 'calc', (r, head) => {
  const c = r.pick(DROP_LOADS);
  const s = r.pick(c.sizes);
  const m: Material = r.chance(0.8) || s === '12' || s === '10' ? 'Cu' : 'Al';
  const i = r.int(...c.amps);
  const ft = Math.round(r.int(...c.ft) / 10) * 10;
  const ohms = table8R(s, m);
  const otherOhms = table8R(s, m === 'Cu' ? 'Al' : 'Cu');
  const capacity = table31016(s, columnKey(m, 75));
  if (ohms === null || otherOhms === null || capacity === null || i > capacity * 0.8) return null;
  const k = c.three ? Math.sqrt(3) : 2;
  const drop = (k * i * ohms * ft) / 1000;
  const share = (100 * drop) / c.v;
  if (share < 1 || share > 8) return null;
  const f = drop < 10 ? ({ fixed: 2 } as const) : ({ fixed: 1 } as const);
  return question(
    r,
    {
      ...head,
      given: ['A load of ', amps(i), ' is ', feet(ft), ' from the panel on a ', volts(c.v), `, ${c.three ? 'three-phase' : 'single-phase'} circuit of `, size(s), ` ${metal(m)}. Use the resistance in Chapter 9, Table 8.`],
      ask: ['How many volts are lost on the way?'],
      figure: { kind: 'run', volts: c.v, three: c.three, amps: i, lengthFt: ft, size: s, metal: m },
      steps: [
        ['Table 8: stranded ', size(s), ` ${metal(m)} has `, val(ohms, 'Ω', T8), ' per ', feet(1000, T8), '.'],
        c.three
          ? ['Three-phase takes √3: ', num(k, G, { fixed: 3 }), ' × ', amps(i), ' × ', val(ohms, 'Ω', T8), ' × ', num(ft), ' ÷ ', num(1000, T8), ' = ', val(drop, 'V', G, f), '.']
          : ['The current goes there and back, so take the length twice: ', num(2, G), ' × ', amps(i), ' × ', val(ohms, 'Ω', T8), ' × ', num(ft), ' ÷ ', num(1000, T8), ' = ', val(drop, 'V', G, f), '.'],
        ['That is ', val(share, '%', G, { fixed: 1 }), ' of ', volts(c.v), '.'],
      ],
      learn: DROP_PAGE,
    },
    number(drop, 'V', f),
    [
      c.three
        ? number((2 * i * ohms * ft) / 1000, 'V', f, ['You doubled the length as on a single-phase circuit. Three-phase takes √3 instead.'])
        : number(drop / 2, 'V', f, ['That is the drop in one wire. The current also comes back through the other.']),
      number((k * i * otherOhms * ft) / 1000, 'V', f, [`You read the ${m === 'Cu' ? 'aluminum' : 'copper'} column.`]),
      c.three
        ? number((i * ohms * ft) / 1000, 'V', f, ['You left out √3. That is the drop in one wire, not between two lines.'])
        : number((Math.sqrt(3) * i * ohms * ft) / 1000, 'V', f, ['You took √3. That belongs to a three-phase circuit.']),
      c.three
        ? number((3 * i * ohms * ft) / 1000, 'V', f, ['You took three instead of √3.'])
        : number((2 * Math.sqrt(3) * i * ohms * ft) / 1000, 'V', f, ['You doubled the length and took √3 as well. Single-phase needs only the first.']),
    ],
  );
});

/** The longest run within 3 %. */
const dropLength = maker('drop-length', 'drop', 'calc', (r, head) => {
  const c = r.pick(DROP_LOADS);
  const s = r.pick(c.sizes);
  const i = r.int(...c.amps);
  const ohms = table8R(s, 'Cu');
  const capacity = table31016(s, columnKey('Cu', 75));
  if (ohms === null || capacity === null || i > capacity * 0.8) return null;
  const k = c.three ? Math.sqrt(3) : 2;
  const allowed = (c.v * 3) / 100;
  const longest = (allowed * 1000) / (k * i * ohms);
  if (longest < 30 || longest > 900) return null;
  const f = { fixed: 0 } as const;
  const down = Math.floor;
  return question(
    r,
    {
      ...head,
      given: ['A ', volts(c.v), `, ${c.three ? 'three-phase' : 'single-phase'} circuit of `, size(s), ' copper carries ', amps(i), '. You want to lose no more than ', pct(3), ' on it. Use the resistance in Chapter 9, Table 8.'],
      ask: ['How far away may the load be?'],
      steps: [
        [pct(3), ' of ', volts(c.v), ' is ', val(allowed, 'V', G, { upTo: 2 }), '.'],
        ['Table 8: stranded ', size(s), ' copper has ', val(ohms, 'Ω', T8), ' per ', feet(1000, T8), '.'],
        ['Length = ', val(allowed, 'V', G, { upTo: 2 }), ' × ', num(1000, T8), ' ÷ (', c.three ? '√3' : num(2, G), ' × ', amps(i), ' × ', val(ohms, 'Ω', T8), ') = ', val(down(longest), 'ft', G, f), '.'],
      ],
      learn: NEC_DROP_PAGE,
    },
    number(down(longest), 'ft', f),
    [
      number(down(longest * k), 'ft', f, [c.three ? 'You left out √3.' : 'You counted one wire only. The current goes there and back.']),
      number(down((longest * 5) / 3), 'ft', f, ['That is the length for ', pct(5), '.']),
      c.three
        ? number(down((longest * k) / 2), 'ft', f, ['You took the length twice, as on a single-phase circuit. Three-phase takes √3.'])
        : number(down((longest * 2) / Math.sqrt(3)), 'ft', f, ['You took √3. That belongs to a three-phase circuit.']),
      number(down(longest / 2), 'ft', f, ['You halved it once too often.']),
    ],
  );
});

const nextStandard = (a: number) => STANDARD_RATINGS.find((x) => x >= 15 && x >= a - 1e-9) as number;
const standardBelow = (a: number) => [...STANDARD_RATINGS].reverse().find((x) => x < a - 1e-9);

/** Continuous and other load on one breaker. */
const breakerForLoad = maker('breaker-for-load', 'breakers', 'calc', (r, head) => {
  const c = r.int(8, 90);
  const n = r.chance(0.3) ? 0 : r.int(4, 50);
  const need = minimumRating(c, n);
  const right = nextStandard(need);
  const plain = nextStandard(c + n);
  const all = nextStandard(minimumRating(c + n, 0));
  const below = standardBelow(right);
  const above = STANDARD_RATINGS.find((x) => x > right);
  if (!below || !above || right > 400) return null;
  return question(
    r,
    {
      ...head,
      given: n === 0 ? ['A feeder supplies a continuous load of ', amps(c), ' and nothing else. The breaker is a standard one, not listed for full continuous load.'] : ['A feeder supplies a continuous load of ', amps(c), ' and other loads of ', amps(n), '. The breaker is a standard one, not listed for full continuous load.'],
      ask: ['What is the smallest standard breaker for it?'],
      steps: [
        ['215.3: the breaker needs ', pct(CONTINUOUS_LOAD_PERCENT, CONT), ' of the continuous load', n ? ' plus the rest as it is' : '', '.'],
        n ? [num(1.25, CONT), ' × ', amps(c), ' + ', amps(n), ' = ', amps(need, B), '.'] : [num(1.25, CONT), ' × ', amps(c), ' = ', amps(need, B), '.'],
        ['The next standard rating in Table 240.6(A) is ', amps(right, OCPD), '.'],
      ],
      learn: BREAKER_PAGE,
    },
    number(right, 'A', undefined, undefined, OCPD),
    [
      number(plain, 'A', undefined, ['You added the loads as they are. The continuous part counts at ', pct(CONTINUOUS_LOAD_PERCENT, CONT), '.']),
      number(all, 'A', undefined, ['You put ', pct(CONTINUOUS_LOAD_PERCENT, CONT), ' on everything. Only the continuous part takes it.']),
      number(above, 'A', undefined, ['It would hold, but a smaller standard breaker is enough.']),
      number(below, 'A', undefined, ['Too small: ', amps(need, B), ' is needed.']),
      number(nextStandard(above + 1), 'A', undefined, ['It would hold, but a smaller standard breaker is enough.']),
      (standardBelow(below) ?? 0) >= 15 ? number(standardBelow(below) as number, 'A', undefined, ['Too small: ', amps(need, B), ' is needed.']) : null,
    ],
  );
});

/** 80 %, turned round. */
const continuousOnBreaker = maker('continuous-on-breaker', 'breakers', 'calc', (r, head) => {
  const rating = r.pick([15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200, 225]);
  const right = largestContinuousLoad(rating);
  return question(
    r,
    {
      ...head,
      given: ['A circuit has a standard ', amps(rating), ' breaker. The load runs for more than three hours at a time.'],
      ask: ['What is the largest load it may carry?'],
      steps: [
        ['A load that runs three hours or more is continuous, and the breaker must be rated at least ', pct(CONTINUOUS_LOAD_PERCENT, CONT), ' of it (210.20(A)).'],
        ['Turned round: ', amps(rating), ' ÷ ', num(1.25, CONT), ' = ', amps(right, B), '.'],
      ],
      learn: BREAKER_PAGE,
    },
    number(right, 'A', a1, undefined, B),
    [
      number(rating, 'A', a1, ['That is the rating. A continuous load may use only ', pct(80, B), ' of it.']),
      number(minimumRating(rating, 0), 'A', a1, ['You multiplied by ', num(1.25, CONT), '. The load must be smaller than the breaker, so divide.']),
      number((rating * SERVICE_AMPACITY_PERCENT) / 100, 'A', a1, ['You took ', pct(SERVICE_AMPACITY_PERCENT, 'nec-310-12'), '. That is the rule for the service wires of a dwelling.']),
      number(largestContinuousLoad(right), 'A', a1, ['You took ', pct(80, B), ' twice.']),
      number(rating / Math.sqrt(3), 'A', a1, ['You divided by √3. The number of phases plays no part here.']),
    ],
  );
});

/** 240.4(B) and 240.4(D). */
const largestBreakerFor = maker('largest-breaker', 'breakers', 'calc', (r, head) => {
  const smallWire = r.chance(0.35);
  const s = r.pick((smallWire ? ['14', '12', '10'] : ['6', '4', '2', '1', '4/0', '250', '350', '500']) as SizeKey[]);
  const m: Material = smallWire || r.chance(0.7) ? 'Cu' : 'Al';
  const b = largestBreaker(s, m, 75);
  if (!b || (smallWire ? !b.limitedBy240_4D : b.limitedBy240_4D || !b.nextSizeUp)) return null;
  const { ampacity, ratingA } = b;
  const at90 = table31016(s, columnKey(m, 90)) as number;
  const below = standardBelow(ratingA);
  const above = STANDARD_RATINGS.find((x) => x > ratingA) as number;
  const learn = BREAKER_PAGE;
  if (smallWire) {
    const free = maxProtection(ampacity).ratingA;
    return question(
      r,
      {
        ...head,
        given: ['A lighting circuit is wired with ', size(s), ' THWN copper. Every terminal is listed for ', val(75, '°C', T310), '.'],
        ask: ['What is the largest breaker for this circuit?'],
        steps: [
          ['Table 310.16 gives ', size(s), ' copper ', amps(ampacity, T310), ' in the ', val(75, '°C', T310), ' column.'],
          ['240.4(D) still holds small wires to a smaller breaker: ', size(s), ' copper to ', amps(ratingA, 'nec-240-4-d'), '.'],
        ],
        learn,
      },
      number(ratingA, 'A', undefined, undefined, 'nec-240-4-d'),
      [
        number(free, 'A', undefined, ['That fits the ampacity in the table. 240.4(D) sets a lower limit for ', size(s), ' copper.']),
        number(maxProtection(at90).ratingA, 'A', undefined, ['That comes from the ', val(90, '°C', T310), ' column. 240.4(D) sets a lower limit.']),
        below && below >= 15 ? number(below, 'A', undefined, ['That is allowed, but it is not the largest.']) : null,
        number(maxProtection(at90).ratingA + 10, 'A', undefined, ['Far above what 240.4(D) allows for ', size(s), ' copper.']),
        number(largestContinuousLoad(ratingA), 'A', undefined, ['That is the continuous load the breaker may carry, not its rating.']),
      ],
    );
  }
  if (!below) return null;
  return question(
    r,
    {
      ...head,
      given: ['A feeder is wired with ', size(s), ` THWN ${metal(m)}. Every terminal is listed for `, val(75, '°C', T310), '.'],
      ask: ['What is the largest standard breaker that may protect it?'],
      steps: [
        ['Table 310.16, ', val(75, '°C', T310), ' column: ', size(s), ` ${metal(m)} has `, amps(ampacity, T310), '.'],
        [amps(ampacity, T310), ' is not a standard rating. Up to ', amps(NEXT_SIZE_UP_MAX_A, OCPD), ', 240.4(B) lets you take the next one up.'],
        ['The next rating in Table 240.6(A) is ', amps(ratingA, OCPD), '. The load itself may still not be more than ', amps(ampacity, T310), '.'],
      ],
      learn,
    },
    number(ratingA, 'A', undefined, undefined, OCPD),
    [
      number(below, 'A', undefined, ['You rounded down. 240.4(B) allows the next standard rating above the ampacity.']),
      number(above, 'A', undefined, ['One step too far. Only the first standard rating above ', amps(ampacity, T310), ' is allowed.']),
      number(maxProtection(at90).ratingA, 'A', undefined, ['You started from the ', val(90, '°C', T310), ' column. The terminals allow only the ', val(75, '°C', T310), ' column.']),
      number(standardBelow(below) ?? 0, 'A', undefined, ['You rounded down twice. 240.4(B) allows the next standard rating above the ampacity.']),
      number(STANDARD_RATINGS.find((x) => x > above) as number, 'A', undefined, ['Two steps too far. Only the first standard rating above ', amps(ampacity, T310), ' is allowed.']),
    ],
  );
});

/** Table 250.122. */
const groundForBreaker = maker('ground-for-breaker', 'grounding', 'calc', (r, head) => {
  const rating = r.pick([20, 30, 40, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200, 225, 250, 300, 350, 400]);
  const m: Material = r.chance(0.75) ? 'Cu' : 'Al';
  const egc = egcFor(rating, m);
  if (isEgcError(egc)) return null;
  const right = egc.tableEgc;
  const k = TABLE_250_122_ROWS.findIndex((x) => x.rowA === egc.rowA);
  const pick = (row: (typeof TABLE_250_122_ROWS)[number] | undefined) => (row ? (m === 'Cu' ? row.cu : row.alCca) : null);
  const before = pick(TABLE_250_122_ROWS[k - 1]);
  const after = pick(TABLE_250_122_ROWS[k + 1]);
  const early = pick(TABLE_250_122_ROWS[k - 2]);
  const other = m === 'Cu' ? egc.table.alCca : egc.table.cu;
  const hot = minimumConductor({ ocpdA: rating, material: m, termination: '75', wiringMethod: 'conductors' });
  const gec = hot ? gecFor(hot.size, m) : null;
  return question(
    r,
    {
      ...head,
      given: ['A circuit is protected by a ', amps(rating), ' breaker. Its wires have the normal size for that.'],
      ask: [`What size must ${m === 'Cu' ? 'a copper' : 'an aluminum'} equipment ground have?`],
      steps: [
        ['Table 250.122 goes by the breaker, not by the wire.'],
        egc.rowA === rating
          ? ['The row for ', amps(rating, 'nec-250-grounding'), ' gives ', size(right), ` ${metal(m)}.`]
          : ['There is no row for ', amps(rating), ', so go up to the one for ', amps(egc.rowA, 'nec-250-grounding'), ': ', size(right), ` ${metal(m)}.`],
      ],
      learn: GROUND_PAGE,
    },
    wire(right, m),
    [
      wire(other, m, [`That is the ${m === 'Cu' ? 'aluminum' : 'copper'} column.`]),
      before && before !== right ? wire(before, m, ['That row ends below ', amps(rating), '. When the rating stands between two rows, take the larger one.']) : null,
      hot && hot.size !== right ? wire(hot.size, m, ['That is the size of the hot wires. The ground may be that large, but the table asks for less.']) : null,
      after && after !== right ? wire(after, m, ['One row too far. ', size(right), ' already serves this rating.']) : null,
      early && early !== right && early !== before ? wire(early, m, ['Too small: that row is for smaller breakers.']) : null,
      gec ? wire(m === 'Cu' ? gec.gec.cu : gec.gec.alCca, m, ['That comes from Table 250.66, for the wire to the ground rods of a service.']) : null,
    ],
  );
});

const SERVICE_WIRES: SizeKey[] = ['4', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '350', '500'];

/** Table 250.66. */
const electrodeWire = maker('electrode-wire', 'grounding', 'calc', (r, head) => {
  const m: Material = r.chance(0.6) ? 'Cu' : 'Al';
  const s = r.pick(SERVICE_WIRES);
  const g = gecFor(s, m);
  if (!g) return null;
  const right = g.gec.cu;
  const sizes = [...new Set(SERVICE_WIRES.concat('600').map((x) => gecFor(x, m)?.gec.cu).filter((x): x is SizeKey => !!x))];
  const k = sizes.indexOf(right);
  const wrongMetal = gecFor(s, m === 'Cu' ? 'Al' : 'Cu')?.gec.cu ?? null;
  const rating = table31016(s, columnKey(m, 75));
  const egc = rating ? egcFor(nextStandard(rating), 'Cu') : null;
  return question(
    r,
    {
      ...head,
      given: ['The hot wires of a service are ', size(s), ` ${metal(m)}. The grounding electrode conductor is copper and runs to the metal water pipe.`],
      ask: ['What size must it have at least?'],
      steps: [
        ['Table 250.66 goes by the largest hot wire of the service.'],
        ['The row for ', size(s), ` ${metal(m)} gives `, size(right), ' copper.'],
      ],
      learn: GROUND_PAGE,
    },
    wire(right, 'Cu'),
    [
      egc && !isEgcError(egc) ? wire(egc.tableEgc, 'Cu', ['That comes from Table 250.122, which sizes the equipment ground of a circuit by its breaker.']) : null,
      wire(g.gec.alCca, 'Cu', ['That is the size in aluminum.']),
      wrongMetal && wrongMetal !== right ? wire(wrongMetal, 'Cu', [`You read the row for ${m === 'Cu' ? 'aluminum' : 'copper'} service wires.`]) : null,
      sizes[k + 1] ? wire(sizes[k + 1], 'Cu', ['One row too far down the table.']) : null,
      sizes[k - 1] ? wire(sizes[k - 1], 'Cu', ['One row too high up in the table: too small for ', size(s), '.']) : null,
      ...(['3', '1'] as SizeKey[]).map((x) => wire(x, 'Cu', ['The copper column of Table 250.66 does not have this size.'])),
    ],
  );
});

/** 250.66(A) and (B). */
const rodWire = maker('rod-wire', 'grounding', 'calc', (r, head) => {
  const rods = r.chance(0.65);
  const s = r.pick(['1/0', '2/0', '3/0', '4/0', '250', '350', '500'] as SizeKey[]);
  const g = gecFor(s, 'Cu');
  if (!g) return null;
  const right = rods ? ROD_WIRE.v.max_cu : FOOTING_WIRE.v.max_cu;
  const other = rods ? FOOTING_WIRE.v.max_cu : ROD_WIRE.v.max_cu;
  if (areaCmil(g.gec.cu) <= areaCmil('4')) return null;
  return question(
    r,
    {
      ...head,
      given: ['The hot wires of a service are ', size(s), ' copper. A copper grounding electrode conductor runs only to ', rods ? 'two ground rods' : 'the steel in the concrete footing', ' and on to nothing else.'],
      ask: ['What is the largest size the code can ask for here?'],
      steps: [
        ['Table 250.66 would give ', size(g.gec.cu), ' copper for ', size(s), ' service wires.'],
        rods
          ? [`${ROD_WIRE.ref}: a conductor that goes only to rods, pipes or plates never has to be larger than `, size(right), ' copper.']
          : [`${FOOTING_WIRE.ref}: a conductor that goes only to a concrete-encased electrode never has to be larger than `, size(right), ' copper.'],
      ],
      learn: GROUND_PAGE,
    },
    wire(right, 'Cu'),
    [
      wire(g.gec.cu, 'Cu', ['That is the size in Table 250.66. ', rods ? '250.66(A) sets a limit for rods.' : '250.66(B) sets a limit for a concrete-encased electrode.']),
      wire(other, 'Cu', [rods ? 'That is the limit for a concrete-encased electrode, 250.66(B).' : 'That is the limit for ground rods, 250.66(A).']),
      wire('8', 'Cu', ['That is the smallest size in Table 250.66, for service wires up to ', size('2'), ' copper.']),
      wire(s, 'Cu', ['As large as the service wires: the code never asks for that.']),
    ],
  );
});

/** 250.122(B): the ground grows with the wires. */
const groundUpsized = maker(
  'ground-upsized',
  'grounding',
  'calc',
  (r, head) => {
    const rating = r.pick([20, 30, 40, 60, 100, 150, 200]);
    const min = minimumConductor({ ocpdA: rating, material: 'Cu', termination: '75', wiringMethod: 'conductors' });
    if (!min) return null;
    const installed = sizeStep(min.size, r.int(2, 4));
    if (!installed) return null;
    const e = egcFor(rating, 'Cu', { minSize: min.size, installedSize: installed });
    if (isEgcError(e) || !e.upsized || e.upsized.capped || !e.egc) return null;
    const need = e.upsized.requiredCmil;
    // a sum that lands on a size's own area would hang on the rounding of the table
    if (TABLE_310_16_SIZES.some((s) => Math.abs(areaCmil(s) / need - 1) < 0.02)) return null;
    const ratio = areaCmil(installed) / areaCmil(min.size);
    const up = sizeStep(e.egc, 1);
    const down = sizeStep(e.egc, -1);
    return question(
      r,
      {
        ...head,
        given: ['A ', amps(rating), ' circuit would need ', size(min.size), ' copper. For the voltage drop you pull ', size(installed), ' copper instead.'],
        ask: ['What size must the copper equipment ground have now?'],
        steps: [
          ['Table 250.122 gives ', size(e.tableEgc), ' copper for ', amps(rating), '.'],
          ['250.122(B): the ground grows in the same proportion as the wires. ', val(areaCmil(installed), 'cmil', 'awg-geometry'), ' ÷ ', val(areaCmil(min.size), 'cmil', 'awg-geometry'), ' = ', num(ratio, GR, { fixed: 2 }), '.'],
          [val(areaCmil(e.tableEgc), 'cmil', 'awg-geometry'), ' × ', num(ratio, GR, { fixed: 2 }), ' = ', val(need, 'cmil', GR, { fixed: 0 }), ', so the next size up is ', size(e.egc), '.'],
        ],
        learn: GROUND_PAGE,
      },
      wire(e.egc, 'Cu'),
      [
        wire(e.tableEgc, 'Cu', ['That is the size for the normal wires. The larger wires take a larger ground.']),
        wire(installed, 'Cu', ['As large as the hot wires is always enough, but the code asks for less.']),
        down ? wire(down, 'Cu', ['One size short: ', val(need, 'cmil', GR, { fixed: 0 }), ' is needed.']) : null,
        up ? wire(up, 'Cu', ['It would do, but one size smaller is already enough.']) : null,
        wire(min.size, 'Cu', ['That is the size the hot wires would have without the voltage drop.']),
      ],
    );
  },
  'master',
);

/** 240.21(B)(1). */
const feederTap = maker(
  'feeder-tap',
  'breakers',
  'calc',
  (r, head) => {
    const feeder = r.pick([200, 225, 250, 300, 400, 600, 800]);
    const end = r.pick([30, 40, 50, 60, 70, 100]);
    const tenth = feeder / TAP_10_FT.v.fraction;
    const right = Math.max(end, tenth);
    if (tenth === end) return null;
    const D = TAP_10_FT.domain;
    return question(
      r,
      {
        ...head,
        given: ['A tap of ', feet(8), ' leaves a feeder with a ', amps(feeder), ' breaker, runs in conduit out of the enclosure and ends in a ', amps(end), ' main breaker.'],
        ask: ['What ampacity must the tap wires have at least?'],
        steps: [
          [`${TAP_10_FT.ref}, taps up to `, feet(TAP_10_FT.v.max_ft, D), ': the wires must carry the load and the device they end in, here ', amps(end), '.'],
          ['Outside the enclosure they also need one-tenth of the feeder’s breaker: ', amps(feeder), ' ÷ ', num(TAP_10_FT.v.fraction, D), ' = ', amps(tenth, G), '.'],
          ['The larger one counts: ', amps(right, G), '.'],
        ],
        learn: SIZE_PAGE,
      },
      number(right, 'A', undefined),
      [
        number(Math.min(end, tenth), 'A', undefined, [end > tenth ? 'One-tenth of the feeder’s breaker is not enough here: the wires must also match the breaker they end in.' : 'The breaker at the end is not enough here: outside the enclosure the wires need one-tenth of the feeder’s breaker.']),
        number(feeder, 'A', undefined, ['A tap this short does not need the feeder’s full rating.']),
        number(minimumRating(right, 0), 'A', a1, ['You added a quarter. That belongs to a continuous load.']),
        number(feeder / 2, 'A', undefined, ['No rule for taps takes half of the feeder.']),
        number(largestContinuousLoad(right), 'A', a1, ['You took ', pct(80, CONT), ' of it. That is the share of a breaker a continuous load may use.']),
      ],
    );
  },
  'master',
);

export const WIRE_MAKERS: Maker[] = [ampacityCorrected, terminals, wireForLoad, dwellingService, serviceAmpacity, dropVolts, dropLength, breakerForLoad, continuousOnBreaker, largestBreakerFor, groundForBreaker, electrodeWire, rodWire, groundUpsized, feederTap];
