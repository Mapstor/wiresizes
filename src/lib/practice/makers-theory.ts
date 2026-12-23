// Ohm's law, power, resistors, transformers and the two questions exams like to ask about bare copper: its resistance from
// Chapter 9, Table 8 and its area in circular mils (WSZ-058).
import { ENGINE_ID as OHMS } from '../calculations/ohms-law';
import { solvePair } from '../calculations/ohms-law';
import { ENGINE_ID as POWER, SQRT3, ampsFromKva, ampsOf, fromCurrent, isPowerError } from '../calculations/power';
import { ENGINE_ID as RESISTORS, parallelCircuit, seriesCircuit } from '../calculations/resistor-circuits';
import { awgGeometry } from '../calculations/awg-geometry';
import { table8R } from '../verified/nec-ch9-table8';
import type { SizeKey } from '../verified/awg';
import { amps, feet, maker, num, number, question, size, val, volts } from './build';
import type { Maker } from './build';

const O = `calc:${OHMS}`;
const P = `calc:${POWER}`;
const R = `calc:${RESISTORS}`;
const G = 'calc:practice-test';
const T8 = 'nec-ch9-t8-t9';

const OHMS_PAGE = { href: '/calculators/ohms-law-calculator', label: 'Ohm’s law calculator' };
const POWER_PAGE = { href: '/guides/electrical-power-calculations', label: 'Power formulas for every circuit' };
const KVA_PAGE = { href: '/calculators/kva-to-amps-calculator', label: 'kVA to amps calculator' };
const RESISTOR_PAGE = { href: '/calculators/resistor-voltage-drop-calculator', label: 'Resistors in series and parallel' };

/** I = V ÷ R on one element. */
const elementCurrent = maker('element-current', 'theory', 'calc', (r, head) => {
  const v = r.pick([120, 208, 240, 277, 480]);
  const ohms = r.pick([9.6, 12, 14.4, 16, 19.2, 24, 28.8, 32, 38.4, 48]);
  const solved = solvePair('vr', v, ohms);
  if (!solved) return null;
  const i = solved.current;
  if (i < 4 || i > 60) return null;
  const f = { upTo: 1 } as const;
  return question(
    r,
    {
      ...head,
      given: ['A heating element has a resistance of ', val(ohms, 'Ω'), '. It is connected to ', volts(v), ', single-phase.'],
      ask: ['What current does it draw?'],
      steps: [
        ['Ohm’s law: current is voltage divided by resistance.'],
        [volts(v), ' ÷ ', val(ohms, 'Ω'), ' = ', val(i, 'A', O, f), '.'],
      ],
      learn: OHMS_PAGE,
    },
    number(i, 'A', f, undefined, O),
    [
      number(i / SQRT3, 'A', f, ['You divided by √3 as well. That belongs to the line current of a three-phase load.']),
      number(i * 2, 'A', f, ['That is twice the current: two of these elements side by side would draw it.']),
      number(i / 2, 'A', f, ['That is half the current: two of these elements in series would draw it.']),
      number(i * SQRT3, 'A', f, ['You multiplied by √3. That belongs to three-phase power.']),
      number(ohms / v, 'A', { sig: 2 }, ['You turned the fraction around. Voltage goes on top.']),
    ],
  );
});

/** P falls with the square of the voltage. */
const heaterOnLess = maker('heater-on-less-voltage', 'theory', 'calc', (r, head) => {
  const [rated, given] = r.pick([[240, 208], [240, 208], [277, 240], [240, 120], [480, 440]] as const);
  const w = r.pick([2000, 3000, 3800, 4500, 5000, 5500, 6000, 7500, 10000]);
  const ohms = (rated * rated) / w;
  const right = (given * given) / ohms;
  const f = { fixed: 0 } as const;
  return question(
    r,
    {
      ...head,
      given: ['An electric heater is rated ', val(w, 'W'), ' at ', volts(rated), '. It is connected to ', volts(given), '.'],
      ask: ['How much power does it give now?'],
      steps: [
        ['The resistance of the element stays the same: (', volts(rated), ')² ÷ ', val(w, 'W'), ' = ', val(ohms, 'Ω', O, { sig: 4 }), '.'],
        ['Power at the new voltage: (', volts(given), ')² ÷ ', val(ohms, 'Ω', O, { sig: 4 }), ' = ', val(right, 'W', O, f), '.'],
        ['In one step: the rated power times (', num(given), ' ÷ ', num(rated), ')².'],
      ],
      learn: POWER_PAGE,
    },
    number(right, 'W', f, undefined, O),
    [
      number((w * given) / rated, 'W', f, ['You took the power down in step with the voltage. It falls with the square of the voltage, because the current falls too.']),
      number(w, 'W', f, ['That is the power at the rated voltage. The resistance stays the same, the power does not.']),
      number((w * rated) / given, 'W', f, ['You turned the voltages around. Less voltage gives less power.']),
      number((right * given) / rated, 'W', f, ['You took the ratio of the voltages once too often. Twice is right.']),
      number(right / SQRT3, 'W', f, ['You divided by √3 as well. That belongs to three-phase.']),
    ],
  );
});

/** I²R in the wires. */
const heatInWires = maker('heat-in-wires', 'theory', 'calc', (r, head) => {
  const ohms = r.pick([0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
  const i = r.pick([12, 15, 16, 18, 20, 24, 30, 32, 40, 48]);
  const w = i * i * ohms;
  const f = { upTo: 1 } as const;
  return question(
    r,
    {
      ...head,
      given: ['The two wires of a circuit together have a resistance of ', val(ohms, 'Ω'), '. They carry ', amps(i), '.'],
      ask: ['How much power turns into heat in the wires?'],
      steps: [
        ['Power in a resistance is the current squared times the resistance.'],
        [num(i), '² × ', val(ohms, 'Ω'), ' = ', val(w, 'W', O, f), '.'],
        ['Halve the current and the loss falls to a quarter.'],
      ],
      learn: POWER_PAGE,
    },
    number(w, 'W', f, undefined, O),
    [
      number(i * ohms, 'W', f, ['You did not square the current. Current times resistance is the voltage lost, in volts.']),
      number(2 * w, 'W', f, ['You doubled it for the way back. The resistance given is already that of both wires.']),
      number(w / 2, 'W', f, ['That is the loss in one of the two wires.']),
      number(w * SQRT3, 'W', f, ['You multiplied by √3. That belongs to three-phase power.']),
      number(w * ohms, 'W', f, ['You squared the resistance too. Only the current is squared.']),
    ],
  );
});

/** Full-load current from kVA. */
const transformerCurrent = maker('transformer-current', 'theory', 'calc', (r, head) => {
  const three = r.chance(0.6);
  const kva = three ? r.pick([15, 30, 45, 75, 112.5, 150, 225, 300]) : r.pick([5, 10, 15, 25, 37.5, 50, 75]);
  const v = three ? r.pick([208, 240, 480]) : r.pick([120, 208, 240, 480]);
  const i = three ? ampsFromKva(kva, v) : ampsOf(kva, v, 1);
  if (i < 15) return null;
  const f = i < 100 ? ({ fixed: 1 } as const) : ({ fixed: 0 } as const);
  const other = three ? ampsOf(kva, v, 1) : ampsFromKva(kva, v);
  return question(
    r,
    {
      ...head,
      given: ['A transformer is rated ', val(kva, 'kVA'), three ? ', three-phase' : ', single-phase', '. Its secondary gives ', volts(v), '.'],
      ask: ['What is the full-load current of the secondary?'],
      steps: three
        ? [
            ['Three-phase current is the VA divided by √3 times the line voltage.'],
            [val(kva * 1000, 'VA'), ' ÷ (', num(SQRT3, P, { fixed: 3 }), ' × ', volts(v), ') = ', val(i, 'A', P, f), '.'],
          ]
        : [
            ['Single-phase current is the VA divided by the voltage.'],
            [val(kva * 1000, 'VA'), ' ÷ ', volts(v), ' = ', val(i, 'A', P, f), '.'],
          ],
      learn: KVA_PAGE,
    },
    number(i, 'A', f, undefined, P),
    three
      ? [
          number(other, 'A', f, ['You left out √3. That is the current of a single-phase transformer.']),
          number((kva * 1000) / (3 * v), 'A', f, ['You divided by three. The line current takes √3, not three.']),
          number(other * SQRT3, 'A', f, ['You multiplied by √3. Three phases share the load, so the current gets smaller.']),
          number(i * 1.25, 'A', f, ['You added a quarter. That is for sizing wires and breakers, not for the full-load current.']),
          number(i / 3, 'A', f, ['You divided by three and by √3. The √3 alone does it.']),
        ]
      : [
          number(other, 'A', f, ['You divided by √3. That belongs to three-phase.']),
          number(2 * i, 'A', f, ['That is the current at half the voltage.']),
          number(i / 2, 'A', f, ['That is the current at twice the voltage.']),
          number(i * 1.25, 'A', f, ['You added a quarter. That is for sizing wires and breakers, not for the full-load current.']),
          number(i * SQRT3, 'A', f, ['You multiplied by √3. That belongs to three-phase.']),
        ],
  );
});

/** Real power of a three-phase load. */
const threePhaseKw = maker('three-phase-kw', 'theory', 'calc', (r, head) => {
  const v = r.pick([208, 240, 480]);
  const i = r.int(12, 180);
  const pf = r.pick([0.75, 0.8, 0.85, 0.9]);
  const p = fromCurrent({ circuit: 'three', volts: v, pf, amps: i });
  if (isPowerError(p)) return null;
  const kw = p.watts / 1000;
  const f = { fixed: 1 } as const;
  return question(
    r,
    {
      ...head,
      given: ['A three-phase load on ', volts(v), ' draws ', amps(i), ' in each line at a power factor of ', num(pf), '.'],
      ask: ['What is its real power?'],
      steps: [
        ['Three-phase power is √3 times the line voltage, the line current and the power factor.'],
        [num(SQRT3, P, { fixed: 3 }), ' × ', volts(v), ' × ', amps(i), ' × ', num(pf), ' = ', val(kw * 1000, 'W', P, { sig: 4 }), ', or ', val(kw, 'kW', P, f), '.'],
      ],
      learn: { href: '/calculators/three-phase-calculator', label: 'Three-phase power calculator' },
    },
    number(kw, 'kW', f, undefined, P),
    [
      number(kw / pf, 'kW', f, ['You left out the power factor. That number is the apparent power, in kVA.']),
      number(kw / SQRT3, 'kW', f, ['You left out √3. That is the sum for a single-phase load.']),
      number(kw / pf / pf, 'kW', f, ['You divided by the power factor. Real power is smaller than the apparent power, so multiply.']),
      number(kw * SQRT3, 'kW', f, ['You took three instead of √3. Three goes with the voltage from a line to the neutral.']),
      number(kw * pf, 'kW', f, ['You took the power factor twice.']),
      number(kw / 3, 'kW', f, ['You divided by √3. Power takes it on top.']),
    ],
  );
});

const PARALLEL_SETS = [[10, 15], [20, 30], [12, 24], [30, 60], [40, 60], [24, 40], [6, 12, 12], [10, 20, 20], [20, 30, 60], [15, 30, 30], [24, 40, 60], [12, 20, 30]];

/** Total resistance of a parallel circuit. */
const parallelOhms = maker('parallel-ohms', 'theory', 'calc', (r, head) => {
  const ohms = r.shuffle(r.pick(PARALLEL_SETS));
  const v = r.pick([12, 24, 120]);
  const c = parallelCircuit(v, ohms);
  if (!c) return null;
  const total = c.totalOhms;
  const sum = ohms.reduce((a, b) => a + b, 0);
  const f = { upTo: 2 } as const;
  return question(
    r,
    {
      ...head,
      given: [`${ohms.length === 2 ? 'Two' : 'Three'} resistors hang side by side on the same supply, as drawn.`],
      ask: ['What is their total resistance?'],
      figure: { kind: 'circuit', wiring: 'parallel', volts: v, ohms },
      steps: [
        ['In parallel the currents add, so the reciprocals of the resistances add.'],
        ['1 ÷ (', ...ohms.flatMap((o, k) => [...(k ? [' + '] : []), '1/', num(o)]), ') = ', val(total, 'Ω', R, f), '.'],
        ['Quick check: the total is always less than the smallest resistor, here ', val(Math.min(...ohms), 'Ω'), '.'],
      ],
      learn: RESISTOR_PAGE,
    },
    number(total, 'Ω', f, undefined, R),
    [
      number(sum, 'Ω', f, ['You added them. That is the total in series.']),
      number(sum / ohms.length, 'Ω', f, ['That is their average. In parallel the total is less than the smallest one.']),
      number(1 / total, 'Ω', { upTo: 3 }, ['That is the sum of the reciprocals. Turn it over to get ohms.']),
      number(Math.min(...ohms) / ohms.length, 'Ω', f, [`You divided the smallest one by ${ohms.length === 2 ? 'two' : 'three'}. That is right only when all are the same.`]),
      number(Math.min(...ohms), 'Ω', f, ['That is the smallest resistor. The others beside it bring the total lower.']),
    ],
  );
});

/** The voltage across one resistor of a series circuit. */
const seriesVolts = maker('series-volts', 'theory', 'calc', (r, head) => {
  const v = r.pick([24, 48, 120, 240]);
  const ohms = r.shuffle(r.pick([[10, 20, 30], [5, 15, 20], [8, 12, 20], [10, 25, 25], [4, 6, 10], [12, 18, 30], [5, 10, 25]]));
  const c = seriesCircuit(v, ohms);
  if (!c) return null;
  const k = r.int(0, 2);
  const right = c.each[k].volts;
  const f = { upTo: 1 } as const;
  const rest = c.each.filter((_, j) => j !== k).map((x) => x.volts);
  return question(
    r,
    {
      ...head,
      given: ['Three resistors stand one after the other on ', volts(v), ', as drawn.'],
      ask: ['What voltage is across the ', val(ohms[k], 'Ω'), ' resistor?'],
      figure: { kind: 'circuit', wiring: 'series', volts: v, ohms },
      steps: [
        ['Total resistance: ', ...ohms.flatMap((o, j) => [...(j ? [' + '] : []), num(o)]), ' = ', val(c.totalOhms, 'Ω', R), '.'],
        ['The same current flows through all three: ', volts(v), ' ÷ ', val(c.totalOhms, 'Ω', R), ' = ', val(c.totalAmps, 'A', R, { upTo: 2 }), '.'],
        ['Across this one: ', val(c.totalAmps, 'A', R, { upTo: 2 }), ' × ', val(ohms[k], 'Ω'), ' = ', val(right, 'V', R, f), '.'],
      ],
      learn: RESISTOR_PAGE,
    },
    number(right, 'V', f, undefined, R),
    [
      number(v / 3, 'V', f, ['You shared the voltage out evenly. It divides in proportion to the resistances.']),
      number(v, 'V', f, ['That is the whole supply. In series the resistors share it.']),
      number(rest[0], 'V', f, ['That is the voltage across another of the three.']),
      number(rest[1], 'V', f, ['That is the voltage across another of the three.']),
      number(v - right, 'V', f, ['That is what the other two take together.']),
    ],
  );
});

/** The question Google sends here most: ohms of so many feet of a wire. */
const wireOhms = maker('wire-ohms', 'theory', 'calc', (r, head) => {
  const s = r.pick(['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '350', '500'] as SizeKey[]);
  const small = ['14', '12', '10', '8'].includes(s);
  const ft = small ? r.int(5, 40) * 10 : r.int(6, 60) * 25;
  const cu = table8R(s, 'Cu');
  const al = table8R(s, 'Al');
  if (cu === null) return null;
  const right = (cu * ft) / 1000;
  const f = { sig: 3 } as const;
  return question(
    r,
    {
      ...head,
      given: ['A roll of stranded, uncoated copper wire, ', size(s), ', is ', feet(ft), ' long.'],
      ask: ['What is its dc resistance at ', val(75, '°C', T8), ', by Chapter 9, Table 8?'],
      steps: [
        ['Table 8 gives ', val(cu, 'Ω', T8), ' for ', feet(1000, T8), ' of stranded, uncoated ', size(s), ' copper.'],
        [val(cu, 'Ω', T8), ' × ', num(ft), ' ÷ ', num(1000, T8), ' = ', val(right, 'Ω', G, f), '.'],
      ],
      learn: { href: '/calculators/wire-resistance-calculator', label: 'Wire resistance calculator' },
    },
    number(right, 'Ω', f),
    [
      al === null ? null : number((al * ft) / 1000, 'Ω', f, ['You read the aluminum column.']),
      number(2 * right, 'Ω', f, ['You doubled the length. The question asks for this wire alone, not for a circuit there and back.']),
      number(cu, 'Ω', f, ['That is the table’s value for ', feet(1000, T8), ', not for your length.']),
      number(right / 2, 'Ω', f, ['You took half of it. The whole length counts.']),
    ],
  );
});

/** Circular mils from a diameter. */
const circularMils = maker('circular-mils', 'theory', 'calc', (r, head) => {
  const s = r.pick(['18', '16', '14', '12', '10', '8', '6', '4', '2', '1/0', '2/0', '3/0', '4/0'] as SizeKey[]);
  const g = awgGeometry(s);
  if (!g) return null;
  const mils = Math.round(g.diameterIn * 10000) / 10;
  const right = mils * mils;
  const f = { sig: 4 } as const;
  return question(
    r,
    {
      ...head,
      given: ['A solid wire measures ', val(mils / 1000, 'in', G, { fixed: 4 }), ' across the copper.'],
      ask: ['What is its area in circular mils?'],
      steps: [
        ['A mil is a thousandth of an inch, so the wire is ', num(mils, G, { fixed: 1 }), ' mils across.'],
        ['Circular mils are the diameter in mils, squared: ', num(mils, G, { fixed: 1 }), '² = ', val(right, 'cmil', G, f), '.'],
        ['That is a ', size(s), ' wire.'],
      ],
      learn: { href: '/guides/awg-wire-size-chart', label: 'AWG chart: diameter and area of every size' },
    },
    number(right, 'cmil', f),
    [
      number((right * Math.PI) / 4, 'cmil', f, ['You multiplied by π and divided by four. That gives square mils. Circular mils leave π out.']),
      number(right / 4, 'cmil', f, ['You squared the radius. Circular mils square the whole diameter.']),
      number(right * Math.PI, 'cmil', f, ['You multiplied by π. Circular mils are only the diameter squared.']),
      number(right * 4, 'cmil', f, ['You took the diameter for the radius and doubled it.']),
      number(mils, 'cmil', { fixed: 1 }, ['That is the diameter in mils. Square it.']),
    ],
  );
});

export const THEORY_MAKERS: Maker[] = [elementCurrent, heaterOnLess, heatInWires, transformerCurrent, threePhaseKw, parallelOhms, seriesVolts, wireOhms, circularMils];
