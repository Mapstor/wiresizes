// Boxes, conduit, loads, motors and appliances (WSZ-058).
import { ENGINE_ID as BOX, boxFill, isBoxFillError } from '../calculations/box-fill';
import { annexCCount, conduitFill, isConduitFillError } from '../calculations/conduit-fill';
import { ENGINE_ID as AREAS, shownPercent, tableArea, tableFill } from '../calculations/fill-areas';
import { STANDARD_RATINGS } from '../calculations/conductor-sizing';
import { ENGINE_ID as LOADS, DWELLING_VOLTS, dryerDemandPct, dryerLoadW, note1Steps, rangeDemandKw, serviceRowForAmps, tieredDemand } from '../calculations/load-calc-2023';
import { hpNumber, motorFlc } from '../calculations/motor-flc';
import { ampsFromKva } from '../calculations/power';
import type { TextPart } from '../calculations/format';
import { MULTIFAMILY_MIN, NEUTRAL_PCT, OPTIONAL_METHOD, STANDARD_METHOD, TABLE_220_55, kitchenPct, multifamilyRow } from '../verified/nec-220-2023';
import { TABLE_310_16_SIZES, columnKey, table31016 } from '../verified/nec-310-16';
import { BOX_SIZES, METAL_BOXES, VOLUME_PER_CONDUCTOR } from '../verified/nec-314-16';
import type { BoxSize } from '../verified/nec-314-16';
import { FILL_PERCENT, TRADE_SIZES, raceway } from '../verified/nec-annex-c';
import { NEC_440_DOMAIN } from '../verified/nec-440';
import { NEC_551_DOMAIN, SITE_VA, demandFactor } from '../verified/nec-551';
import { EV_OCPD_PERCENT, NEC_625_DOMAIN } from '../verified/nec-625';
import { NEC_630_DOMAIN, WELDER_OCPD } from '../verified/nec-630';
import { ANGLE_PULL, MOTOR_DOMAIN, MOTOR_OCPD, MOTOR_OVERLOAD, MOTOR_WIRE, RECEPTACLE_LOAD, SPACE_HEAT, TRANSFORMER_PRIMARY, WATER_HEATER } from '../verified/nec-exam-rules';
import type { SizeKey } from '../verified/awg';
import { amps, inches, inchesLong, inchSize, listed, maker, num, number, pct, question, size, twoVolts, val, volts, wire, Word, word } from './build';
import type { Answer, Maker } from './build';
import type { CableIn } from './types';

const BF = `calc:${BOX}`;
const FA = `calc:${AREAS}`;
const LC = `calc:${LOADS}`;
const G = 'calc:practice-test';
const VOL = 'nec-314-16-box-fill';
const FILL = 'nec-ch9-fill';
const L220 = 'nec-220-load-calcs';
const OCPD = 'nec-240-ocpd';
const T430 = 'nec-430-flc';
const T310 = 'nec-310-16';

const BOX_PAGE = { href: '/calculators/box-fill-calculator', label: 'Box fill calculator' };
const CONDUIT_PAGE = { href: '/guides/conduit-fill-chart', label: 'Conduit fill chart' };
const CONDUIT_CALC = { href: '/calculators/conduit-fill-calculator', label: 'Conduit fill calculator' };
const LOAD_PAGE = { href: '/calculators/residential-load-calculator', label: 'Residential load calculator' };
const RANGE_PAGE = { href: '/calculators/range-calculator', label: 'Range wire and demand' };
const DRYER_PAGE = { href: '/calculators/dryer-calculator', label: 'Dryer circuit calculator' };
const RV_PAGE = { href: '/calculators/rv-hookup-calculator', label: 'RV hookup calculator' };
const MOTOR_PAGE = { href: '/calculators/horsepower-to-amps-calculator', label: 'Motor amps by horsepower' };
const EV_PAGE = { href: '/guides/wire-size-for-ev-charger', label: 'Wire for an EV charger' };
const WELDER_PAGE = { href: '/calculators/welder-calculator', label: 'Welder circuit calculator' };
const AC_PAGE = { href: '/calculators/air-conditioner-calculator', label: 'Air conditioner circuit calculator' };

const nextStandard = (a: number) => STANDARD_RATINGS.find((x) => x >= 15 && x >= a - 1e-9) as number;
const standardBelow = (a: number) => [...STANDARD_RATINGS].reverse().find((x) => x < a - 1e-9);
const standardAbove = (a: number) => STANDARD_RATINGS.find((x) => x > a + 1e-9) as number;
const a1 = { upTo: 1 } as const;

// ── Boxes ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const none = () => Object.fromEntries(BOX_SIZES.map((s) => [s, 0])) as Record<BoxSize, number>;
const vol = (s: BoxSize) => VOLUME_PER_CONDUCTOR[s].in3;

/** 314.16(B), the whole count. */
const boxVolume = maker('box-volume', 'boxes', 'calc', (r, head) => {
  const main = r.pick(['14', '12', '12'] as BoxSize[]);
  const second: BoxSize = main === '14' ? '12' : '14';
  const cables: CableIn[] = [{ size: main, conductors: 2 }, { size: main, conductors: r.chance(0.35) ? 3 : 2 }];
  if (r.chance(0.55)) cables.push({ size: r.chance(0.5) ? second : main, conductors: 2 });
  const device = r.chance(0.85);
  const clamps = r.chance(0.7);
  const conductors = none();
  for (const c of cables) conductors[c.size as BoxSize] += c.conductors;
  const largest: BoxSize = cables.some((c) => c.size === '12') ? '12' : '14';
  const fill = boxFill({ boxIn3: 100, boxSource: 'marked', addedIn3: 0, conductors, egcCount: cables.length, egcSize: largest, devices: device ? 1 : 0, deviceSize: main, extraGangs: 0, clamps, fittingTypes: 0 });
  if (isBoxFillError(fill)) return null;
  const right = fill.fillIn3;
  const f = { fixed: 2 } as const;
  const insulated = cables.reduce((n, c) => n + c.conductors, 0);
  const cableText = (c: CableIn, n: number): string => `${word(n)} ${c.size}/${c.conductors}`;
  const groups: { c: CableIn; n: number }[] = [];
  for (const c of cables) {
    const g = groups.find((x) => x.c.size === c.size && x.c.conductors === c.conductors);
    if (g) g.n += 1;
    else groups.push({ c, n: 1 });
  }
  const list = groups.map((g) => cableText(g.c, g.n));
  const cablesText = list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  const terms: TextPart[] = fill.lines.flatMap((l, k): TextPart[] => [...(k ? [' + '] : []), num(l.allowances, BF), ' × ', num(l.perIn3, VOL, f)]);
  return question(
    r,
    {
      ...head,
      given: [
        ...(list.length === 1
          ? [`${cablesText[0].toUpperCase()}${cablesText.slice(1)} NM cables with ground enter a box`, device ? ` with one receptacle, wired with ${main} AWG` : ' where all the wires are spliced']
          : [`${Word(cables.length)} NM cables with ground enter a box: ${cablesText}`, device ? `. The box holds one receptacle, wired with ${main} AWG` : '. All the wires are spliced in it']),
        clamps ? '. The box has cable clamps inside.' : '. The clamps are outside the box.',
      ],
      ask: ['What is the smallest volume the box may have?'],
      figure: { kind: 'box', cables, device: device ? main : null, clamps },
      steps: [
        ['314.16(B)(1): count each insulated wire once, ', num(insulated, G), ' in all.'],
        ['(B)(5): up to four ground wires together count once', clamps ? '; (B)(2): all clamps together count once' : '', device ? '; (B)(4): a device counts twice' : '', '.'],
        ['Volumes from Table 314.16(B)(1): ', ...listed((['14', '12'] as BoxSize[]).filter((s) => conductors[s] > 0).map((s): TextPart[] => [val(vol(s), 'in³', VOL, f), ' for ', size(s)])), '.'],
        [...terms, ' = ', val(right, 'in³', BF, f), '.'],
      ],
      learn: BOX_PAGE,
    },
    number(right, 'in³', f, undefined, BF),
    [
      device ? number(right - vol(main), 'in³', f, ['You counted the receptacle once. A device counts twice, at the size of the wire on its screws.']) : null,
      clamps ? number(right - vol(largest), 'in³', f, ['One allowance is missing. The clamps count once and the ground wires count once.']) : null,
      number(right + (cables.length - 1) * vol(largest), 'in³', f, ['You counted every ground wire. Up to four of them count as one.']),
      number(insulated * vol(main), 'in³', f, [`You counted the insulated wires only. The grounds${device && clamps ? ', the receptacle and the clamps' : device ? ' and the receptacle' : clamps ? ' and the clamps' : ''} take room too.`]),
      number(right + vol(largest), 'in³', f, ['One allowance too many.']),
      number(right - vol(largest) - (device ? vol(main) : 0), 'in³', f, ['You left out the ground wires', device ? ' and counted the receptacle once' : '', '.']),
    ],
  );
});

/** "2⅛" → 2.125. */
function fractionOf(s: string): number {
  const m = /^(\d*)([⅛¼⅜½⅝¾⅞]?)$/.exec(s.trim());
  if (!m) throw new Error(`practice: "${s}" is no size of a box`);
  return Number(m[1] || 0) + (m[2] ? ('⅛¼⅜½⅝¾⅞'.indexOf(m[2]) + 1) / 8 : 0);
}

/** Table 314.16(A). */
const boxCount = maker('box-count', 'boxes', 'calc', (r, head) => {
  const box = r.pick(METAL_BOXES.filter((b) => ['square', 'round/octagonal'].includes(b.kind)));
  const s = r.pick(['14', '12', '10'] as BoxSize[]);
  const right = box.max[s];
  if (right < 3) return null;
  const at = (x: BoxSize): Answer => ({ key: box.max[x], parts: [num(box.max[x], VOL)], why: ['That is the number for ', size(x), '.'] });
  const plain = (n: number, why: TextPart[]): Answer => ({ key: n, parts: [num(n, G)], why });
  const kind = box.kind === 'round/octagonal' ? 'octagonal' : box.kind;
  const dims = box.inches.split(' × ');
  const deep = fractionOf(dims.pop() as string);
  return question(
    r,
    {
      ...head,
      given: [`${kind === 'octagonal' ? 'An octagonal' : 'A square'} metal box, ${dims.join(' × ')} × `, val(deep, 'inches', VOL, { fraction: true }), ', has ', val(box.in3, 'in³', VOL, { fixed: 1 }), ' inside. Nothing goes in it but wires of ', size(s), '.'],
      ask: ['How many of them may it hold?'],
      steps: [
        ['Each ', size(s), ' wire takes ', val(vol(s), 'in³', VOL, { fixed: 2 }), ' (Table 314.16(B)(1)).'],
        Number.isInteger(box.in3 / vol(s))
          ? [val(box.in3, 'in³', VOL, { fixed: 1 }), ' ÷ ', val(vol(s), 'in³', VOL, { fixed: 2 }), ' = ', num(right, VOL), '. Table 314.16(A) prints the same.']
          : [val(box.in3, 'in³', VOL, { fixed: 1 }), ' ÷ ', val(vol(s), 'in³', VOL, { fixed: 2 }), ' = ', num(box.in3 / vol(s), BF, { fixed: 2 }), '. Round down, because a part of a wire does not fit: ', num(right, VOL), '. Table 314.16(A) prints the same.'],
      ],
      learn: BOX_PAGE,
    },
    { key: right, parts: [num(right, VOL)] },
    [
      ...(['14', '12', '10', '8'] as BoxSize[]).filter((x) => x !== s).map(at),
      plain(right + 1, ['You rounded up. The last wire has no room.']),
      plain(right - 2, ['You left room for a device. There is none in this box.']),
    ],
  );
});

/** 314.28(A)(2). */
const pullBox = maker('pull-box', 'boxes', 'calc', (r, head) => {
  const largest = r.pick([2, 2.5, 3, 3.5, 4]);
  const others = r.shuffle([1.5, 2, 2, 2.5, 3].filter((x) => x <= largest)).slice(0, r.int(1, 2));
  const sum = others.reduce((a, b) => a + b, 0);
  const D = ANGLE_PULL.domain;
  const t = ANGLE_PULL.v.times;
  const right = t * largest + sum;
  const ans = (v: number, why?: TextPart[]): Answer => ({ key: v, parts: [inches(v, G)], why });
  return question(
    r,
    {
      ...head,
      given: [
        ...(others.every((o) => o === largest)
          ? [`${Word(others.length + 1)} conduits of `, inchesLong(largest)]
          : ['Conduits of ', ...listed([largest, ...others].map((o, k) => [k < others.length ? num(o, G, { fraction: true }) : inchesLong(o)]))]),
        ' enter the left wall of a pull box in one row. Their wires, ', size('2'), ' and larger, leave through the bottom.',
      ],
      ask: ['How far must the opposite wall be from that left wall at least?'],
      figure: { kind: 'pull-box', largestIn: largest, othersIn: others },
      steps: [
        [`${ANGLE_PULL.ref}: for an angle pull take ${word(t)} times the largest conduit in the row and add the sizes of the others.`],
        [num(t, D), ' × ', num(largest, G, { fraction: true }), ...others.flatMap((o): TextPart[] => [' + ', num(o, G, { fraction: true })]), ' = ', inchesLong(right, G), '.'],
      ],
      learn: BOX_PAGE,
    },
    ans(right),
    [
      ans(t * largest, ['You left out the other conduits in the row. Their sizes are added.']),
      ans(t * (largest + sum), [`You took ${word(t)} times all of them. Only the largest is multiplied.`]),
      ans(largest + sum, ['You only added the sizes. The largest counts ', num(t, D), ' times.']),
      ans(t * largest + sum + largest, ['You added the largest one a second time.']),
      ans(t * others[0] + largest, ['You multiplied a smaller conduit. The largest of the row is multiplied.']),
    ],
  );
});

// ── Conduit ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** "1 1/4" → 1.25. */
function tradeIn(trade: string): number {
  return trade
    .split(/[ -]/)
    .map((p) => (p.includes('/') ? Number(p.split('/')[0]) / Number(p.split('/')[1]) : Number(p)))
    .reduce((a, b) => a + b, 0);
}
const RACEWAYS: { id: string; name: string }[] = [
  { id: 'emt', name: 'EMT' },
  { id: 'emt', name: 'EMT' },
  { id: 'pvc-40', name: 'Schedule 40 PVC conduit' },
  { id: 'rmc', name: 'rigid metal conduit' },
];
const TYPES: { id: string; name: string }[] = [
  { id: 'thhn', name: 'THHN' },
  { id: 'thhn', name: 'THWN-2' },
  { id: 'xhhw', name: 'XHHW-2' },
];
const tradeAnswer = (trade: string, why?: TextPart[]): Answer => ({ key: tradeIn(trade), parts: ['Trade size ', inches(tradeIn(trade), FILL)], why });

/** Annex C, from a number of wires to a trade size. */
const conduitSize = maker('conduit-size', 'conduit', 'calc', (r, head) => {
  const w = r.pick(RACEWAYS);
  const t = r.pick(TYPES);
  const s = r.pick(['14', '12', '10', '8', '6', '4', '3', '2', '1/0', '3/0'] as SizeKey[]);
  const n = ['14', '12', '10'].includes(s) ? r.int(5, 28) : r.int(3, 8);
  const res = conduitFill({ raceway: w.id, type: t.id, compact: false, size: s, mode: 'size', conductors: n });
  if (isConduitFillError(res) || !res.smallest) return null;
  const cells = res.row.filter((c) => c.max !== null);
  const k = cells.findIndex((c) => c.tradeIndex === res.smallest?.tradeIndex);
  const cell = cells[k];
  if (k < 0) return null;
  const holds = (c: { max: number }): TextPart[] => ['holds ', num(c.max, FILL), ' of them'];
  const small = (c?: { max: number; trade: { trade: string } }) => (c ? tradeAnswer(c.trade.trade, ['Too small: it ', ...holds(c), '.']) : null);
  const big = (c?: { max: number; trade: { trade: string } }) => (c ? tradeAnswer(c.trade.trade, ['It would do, but the ', inchSize(tradeIn(cell.trade.trade), FILL), ' size already ', ...holds(cell), '.']) : null);
  return question(
    r,
    {
      ...head,
      given: [`${Word(n)} `, size(s), ` ${t.name} wires go into one run of ${w.name}. The run is longer than two feet.`],
      ask: ['What is the smallest trade size for it?'],
      steps: [
        ['More than two wires may fill ', pct(FILL_PERCENT.overTwo, FILL), ' of a conduit (Chapter 9, Table 1).'],
        [`Wires of one size and type: Annex C, Table ${res.table}, has the counts ready.`],
        ['The ', inchSize(tradeIn(cell.trade.trade), FILL), ' size ', ...holds(cell), k > 0 ? [', the ', inchSize(tradeIn(cells[k - 1].trade.trade), FILL), ' size only ', num(cells[k - 1].max, FILL)] : [], '.'].flat() as TextPart[],
      ],
      answerFigure: { kind: 'conduit', racewayId: w.id, trade: cell.trade.trade, typeId: t.id, wires: [{ size: s, n }] },
      learn: CONDUIT_PAGE,
    },
    tradeAnswer(cell.trade.trade),
    [small(cells[k - 1]), big(cells[k + 1]), small(cells[k - 2]), big(cells[k + 2]), big(cells[k + 3])],
  );
});

/** Annex C, from a trade size to a number of wires. */
const conduitCount = maker('conduit-count', 'conduit', 'calc', (r, head) => {
  const w = r.pick(RACEWAYS);
  const t = r.pick(TYPES);
  const s = r.pick(['14', '12', '10', '8', '6', '4', '3', '2'] as SizeKey[]);
  const trade = r.pick(TRADE_SIZES.slice(0, 7)).trade;
  const count = (type: string, x: SizeKey, tr: string): number | null => {
    try {
      return annexCCount(w.id, type, x, tr);
    } catch {
      return null;
    }
  };
  const right = count(t.id, s, trade);
  if (right === null || right < 3 || right > 90) return null;
  const order: SizeKey[] = ['14', '12', '10', '8', '6', '4', '3', '2', '1'];
  const k = order.indexOf(s);
  const tk = TRADE_SIZES.findIndex((x) => x.trade === trade);
  const ans = (n: number | null, why: TextPart[]): Answer | null => (n === null || n < 1 ? null : { key: n, parts: [num(n, FILL)], why });
  const otherType = TYPES.find((x) => x.id !== t.id) as { id: string; name: string };
  return question(
    r,
    {
      ...head,
      given: ['You have a run of ', inchSize(tradeIn(trade), FILL), ` ${w.name} and want to pull `, size(s), ` ${t.name} wires through it, all of one size.`],
      ask: ['How many may you pull?'],
      steps: [
        [`Annex C, Table ${raceway(w.id).table}, counts wires of one size and type.`],
        ['Row ', size(s), ` ${t.name}, column `, inchSize(tradeIn(trade), FILL), ': ', num(right, FILL), '.'],
        ['That is ', pct(FILL_PERCENT.overTwo, FILL), ' of the inside, the limit for more than two wires.'],
      ],
      answerFigure: { kind: 'conduit', racewayId: w.id, trade, typeId: t.id, wires: [{ size: s, n: right }] },
      learn: CONDUIT_PAGE,
    },
    { key: right, parts: [num(right, FILL)] },
    [
      order[k - 1] ? ans(count(t.id, order[k - 1], trade), ['That is the row for ', size(order[k - 1]), '.']) : null,
      order[k + 1] ? ans(count(t.id, order[k + 1], trade), ['That is the row for ', size(order[k + 1]), '.']) : null,
      TRADE_SIZES[tk + 1] ? ans(count(t.id, s, TRADE_SIZES[tk + 1].trade), ['That is the column for the ', inchSize(tradeIn(TRADE_SIZES[tk + 1].trade), FILL), ' size.']) : null,
      tk > 0 ? ans(count(t.id, s, TRADE_SIZES[tk - 1].trade), ['That is the column for the ', inchSize(tradeIn(TRADE_SIZES[tk - 1].trade), FILL), ' size.']) : null,
      ans(count(otherType.id, s, trade), [`That is the count for ${otherType.name}. The insulation makes the difference.`]),
    ],
  );
});

/** Chapter 9, Tables 1, 4 and 5: wires of two sizes. */
const conduitMixed = maker(
  'conduit-mixed',
  'conduit',
  'calc',
  (r, head) => {
    const w = r.pick([RACEWAYS[0], RACEWAYS[2]]);
    const [big, small] = r.pick([['4', '8'], ['2', '6'], ['1/0', '6'], ['3/0', '4'], ['6', '10'], ['250', '4'], ['8', '10']] as [SizeKey, SizeKey][]);
    const nBig = r.pick([3, 3, 4]);
    const nSmall = r.int(1, 3);
    const a = tableArea('thhn', big);
    const b = tableArea('thhn', small);
    if (a === null || b === null) return null;
    const area = nBig * a + nSmall * b;
    const fits = TRADE_SIZES.map((x) => ({ trade: x.trade, fill: tableFill(w.id, x.trade) })).filter((x): x is { trade: string; fill: number } => x.fill !== null);
    const k = fits.findIndex((x) => x.fill >= area);
    if (k < 1 || Math.abs(fits[k].fill / area - 1) < 0.015 || Math.abs(fits[k - 1].fill / area - 1) < 0.015) return null;
    const share = (x: { fill: number }) => shownPercent((FILL_PERCENT.overTwo * area) / x.fill);
    const sq = (v: number, src: string = FA) => val(v, 'in²', src, { fixed: 4 });
    const far = (x?: { trade: string; fill: number }) => (x ? tradeAnswer(x.trade, share(x) > FILL_PERCENT.overTwo ? ['Too small: the wires would fill ', val(share(x), '%', FA, { fixed: 1 }), ' of it.'] : ['It would do, but one size smaller already stays within ', pct(FILL_PERCENT.overTwo, FILL), '.']) : null);
    return question(
      r,
      {
        ...head,
        given: [`${Word(nBig)} `, size(big), ` and ${word(nSmall)} `, size(small), ` THHN wire${nSmall === 1 ? '' : 's'} go into one run of ${w.name}. The run is longer than two feet.`],
        ask: ['What is the smallest trade size for it?'],
        steps: [
          ['Wires of two sizes: add their areas from Chapter 9, Table 5.'],
          [num(nBig), ' × ', sq(a), ' + ', num(nSmall), ' × ', sq(b), ' = ', sq(area), '.'],
          ['Table 4: ', pct(FILL_PERCENT.overTwo, FILL), ' of the ', inchSize(tradeIn(fits[k].trade), FILL), ' size is ', val(fits[k].fill, 'in²', 'nec-ch9-table4', { fixed: 3 }), '. The size before it has only ', val(fits[k - 1].fill, 'in²', 'nec-ch9-table4', { fixed: 3 }), '.'],
        ],
        answerFigure: { kind: 'conduit', racewayId: w.id, trade: fits[k].trade, typeId: 'thhn', wires: [{ size: big, n: nBig }, { size: small, n: nSmall }] },
        learn: CONDUIT_CALC,
      },
      tradeAnswer(fits[k].trade),
      [far(fits[k - 1]), far(fits[k + 1]), far(fits[k - 2]), far(fits[k + 2]), far(fits[k + 3])],
    );
  },
  'master',
);

// ── Loads ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const VA = { fixed: 0 } as const;

/** 220.41, 220.52 and Table 220.45. */
const lightingDemand = maker('lighting-demand', 'loads', 'calc', (r, head) => {
  const ft2 = r.int(12, 42) * 100;
  const { vaPerFt2, lightingTiers } = STANDARD_METHOD;
  const lighting = vaPerFt2 * ft2;
  const circuits = 3 * 1500;
  const total = lighting + circuits;
  const right = tieredDemand(total, lightingTiers);
  const first = lightingTiers[0];
  const second = lightingTiers[1];
  return question(
    r,
    {
      ...head,
      given: ['A house has ', val(ft2, 'ft²'), ' of floor, two small-appliance circuits and one laundry circuit. The 2023 NEC counts ', val(vaPerFt2, 'VA', L220), ' for each square foot.'],
      ask: ['What is the load for lighting and these circuits after the demand factors?'],
      steps: [
        ['Lighting: ', val(ft2, 'ft²'), ' × ', val(vaPerFt2, 'VA', L220), ' = ', val(lighting, 'VA', LC), '. The three circuits add ', val(1500, 'VA', L220), ' each. Together ', val(total, 'VA', LC), '.'],
        ['Table 220.45: the first ', val(first.upToVa, 'VA', L220), ' count in full, the rest at ', pct(second.pct, L220), '.'],
        [val(first.upToVa, 'VA', L220), ' + ', num(second.pct / 100, L220), ' × ', val(total - first.upToVa, 'VA', LC), ' = ', val(right, 'VA', LC, VA), '.'],
        ['The 2026 NEC counts ', num(2, 'nec-2026-edition'), ' instead of ', num(vaPerFt2, L220), ' for each square foot, so the same house comes out lower on an exam that uses it.'],
      ],
      learn: LOAD_PAGE,
    },
    number(right, 'VA', VA, undefined, LC),
    [
      number(total, 'VA', VA, ['You left out the demand factors of Table 220.45.']),
      number(tieredDemand(lighting, lightingTiers), 'VA', VA, ['You left out the small-appliance and laundry circuits, ', val(1500, 'VA', L220), ' each.']),
      number((total * second.pct) / 100, 'VA', VA, ['You took ', pct(second.pct, L220), ' of everything. The first ', val(first.upToVa, 'VA', L220), ' count in full.']),
      number(tieredDemand(lighting, lightingTiers) + circuits, 'VA', VA, ['You added the circuits after the demand factors. They go in before.']),
      number(((total - first.upToVa) * second.pct) / 100, 'VA', VA, ['You forgot to add the first ', val(first.upToVa, 'VA', L220), ' at the end.']),
      number(right * 1.25, 'VA', VA, ['You added a quarter. The lighting of a dwelling takes none.']),
    ],
  );
});

/** Table 220.55. */
const rangeDemand = maker('range-demand', 'loads', 'calc', (r, head) => {
  const several = r.chance(0.4);
  const f = a1;
  if (several) {
    const n = r.int(3, 20);
    const right = rangeDemandKw(n, 12);
    const before = rangeDemandKw(n - 1, 12);
    const after = rangeDemandKw(n + 1, 12);
    const one = rangeDemandKw(1, 12);
    if (right === null || before === null || after === null || one === null) return null;
    return question(
      r,
      {
        ...head,
        given: [`A building has ${word(n)} apartments, each with a household range of `, val(12, 'kW'), '.'],
        ask: ['What is the demand load of the ranges for the service?'],
        steps: [
          ['Table 220.55, Column C, is for ranges of up to ', val(TABLE_220_55.note1.fromKw, 'kW', L220), '.'],
          ['The row for ', num(n), ' appliances gives ', val(right, 'kW', LC, f), ' for all of them together.'],
        ],
        learn: RANGE_PAGE,
      },
      number(right, 'kW', f, undefined, LC),
      [
        number(n * 12, 'kW', f, ['You added the nameplates. Not all ranges run at once, so the table takes far less.']),
        number(n * one, 'kW', f, ['You took ', val(one, 'kW', LC), ' for each. That is the value for a single range; the row for ', num(n), ' is lower.']),
        number(after, 'kW', f, ['One row too far.']),
        number(before, 'kW', f, ['One row too high up.']),
      ],
    );
  }
  const kw = r.pick([9, 10, 11, 12, 13, 14, 14, 15, 16, 16, 18, 20]);
  const right = rangeDemandKw(1, kw);
  const base = rangeDemandKw(1, 12);
  if (right === null || base === null) return null;
  const over = note1Steps(kw);
  return question(
    r,
    {
      ...head,
      given: ['A house has one electric range with a nameplate rating of ', val(kw, 'kW'), '.'],
      ask: ['What load do you count for it in the service calculation?'],
      steps: over
        ? [
            ['Table 220.55, Column C: one range of up to ', val(TABLE_220_55.note1.fromKw, 'kW', L220), ' counts as ', val(base, 'kW', LC), '.'],
            ['Note 1: add ', pct(TABLE_220_55.note1.pctPerKw, L220), ' for every kilowatt above that. ', num(kw), ' − ', num(TABLE_220_55.note1.fromKw, L220), ' = ', num(over, LC), ', so ', pct(over * TABLE_220_55.note1.pctPerKw, LC), ' more.'],
            [val(base, 'kW', LC), ' × ', num(1 + (over * TABLE_220_55.note1.pctPerKw) / 100, LC), ' = ', val(right, 'kW', LC, { upTo: 2 }), '.'],
          ]
        : [['Table 220.55, Column C: one range of up to ', val(TABLE_220_55.note1.fromKw, 'kW', L220), ' counts as ', val(base, 'kW', LC), ', whatever its nameplate says.']],
      learn: RANGE_PAGE,
    },
    number(right, 'kW', { upTo: 2 }, undefined, LC),
    [
      number(kw, 'kW', { upTo: 2 }, ['That is the nameplate. A household range never runs with everything on, so the table takes less.']),
      over ? number(base, 'kW', { upTo: 2 }, ['You left out Note 1: a range above ', val(TABLE_220_55.note1.fromKw, 'kW', L220), ' counts for more.']) : null,
      number(kw * 0.8, 'kW', { upTo: 2 }, ['You took ', pct(80, L220), ' of the nameplate. That is the Column B factor for a single small appliance, not for a range of this size.']),
      over ? number(base + over, 'kW', { upTo: 2 }, ['You added the extra kilowatts in full. Each adds only ', pct(TABLE_220_55.note1.pctPerKw, L220), '.']) : null,
      number(kw * 1.25, 'kW', { upTo: 2 }, ['You added a quarter. A range is not a continuous load.']),
      number(right / 2, 'kW', { upTo: 2 }, ['Half of what the table gives.']),
    ],
  );
});

/** 220.54. */
const dryerDemand = maker('dryer-demand', 'loads', 'calc', (r, head) => {
  const n = r.int(5, 11);
  const w = r.pick([4500, 5000, 5500, 5600]);
  const each = dryerLoadW(w);
  const share = dryerDemandPct(n);
  const wrongRow = dryerDemandPct(n + 1);
  const rowBefore = dryerDemandPct(n - 1);
  if (share === null || wrongRow === null || rowBefore === null || share === 100) return null;
  const right = (n * each * share) / 100;
  return question(
    r,
    {
      ...head,
      given: [`An apartment house has ${word(n)} electric clothes dryers, each rated `, val(w, 'W'), '.'],
      ask: ['What is their demand load for the service?'],
      steps: [
        ['220.54: a dryer counts at its nameplate, but never below ', val(STANDARD_METHOD.dryerMinW, 'W', L220), '. Here each one counts ', val(each, 'W', LC), '.'],
        ['Table 220.54: ', num(n), ' dryers take ', pct(share, L220), '.'],
        [num(n), ' × ', val(each, 'W', LC), ' × ', num(share / 100, L220), ' = ', val(right, 'W', LC, VA), '.'],
      ],
      learn: DRYER_PAGE,
    },
    number(right, 'W', VA, undefined, LC),
    [
      number(n * each, 'W', VA, ['You left out the demand factor of Table 220.54.']),
      each !== w ? number((n * w * share) / 100, 'W', VA, ['You took the nameplate. A dryer counts for at least ', val(STANDARD_METHOD.dryerMinW, 'W', L220), '.']) : null,
      number((n * each * wrongRow) / 100, 'W', VA, ['You read the row for ', num(n + 1), ' dryers.']),
      number((n * each * STANDARD_METHOD.lightingTiers[1].pct) / 100, 'W', VA, ['You took ', pct(STANDARD_METHOD.lightingTiers[1].pct, L220), '. That is the factor for lighting.']),
      number(each, 'W', VA, ['That is the load of one dryer.']),
      number((n * each * rowBefore) / 100, 'W', VA, ['You read the row for ', num(n - 1), ' dryers.']),
      number(right * 1.25, 'W', VA, ['You added a quarter. A household dryer takes none.']),
    ],
  );
});

/** From a calculated load to a service. */
const serviceSize = maker('service-size', 'loads', 'calc', (r, head) => {
  const va = r.int(190, 860) * 100;
  const i = va / DWELLING_VOLTS;
  const row = serviceRowForAmps(i);
  if (!row || i < 80) return null;
  const right = row.ratingA;
  const down = serviceRowForAmps((va / DWELLING_VOLTS) * 0.8)?.ratingA;
  const three = serviceRowForAmps(va / (Math.sqrt(3) * DWELLING_VOLTS))?.ratingA;
  const cont = serviceRowForAmps(i * 1.25)?.ratingA;
  const single = serviceRowForAmps(va / 208)?.ratingA;
  const next = serviceRowForAmps(right + 1)?.ratingA;
  return question(
    r,
    {
      ...head,
      given: ['The calculated load of a house is ', val(va, 'VA'), '. The service is ', ...twoVolts(120, DWELLING_VOLTS), ', single-phase.'],
      ask: ['What is the smallest standard service for it?'],
      steps: [
        [val(va, 'VA'), ' ÷ ', volts(DWELLING_VOLTS), ' = ', val(i, 'A', LC, a1), '.'],
        ['The next standard rating is ', amps(right, OCPD), '.'],
      ],
      learn: LOAD_PAGE,
    },
    number(right, 'A', undefined, undefined, OCPD),
    [
      down ? number(down, 'A', undefined, ['Too small: the load draws ', val(i, 'A', LC, a1), '.']) : null,
      cont ? number(cont, 'A', undefined, ['You added a quarter. The calculated load of a house is used as it is.']) : null,
      three ? number(three, 'A', undefined, ['You divided by √3. A house has a single-phase service.']) : null,
      next ? number(next, 'A', undefined, ['It would do, but one rating smaller already holds the load.']) : null,
      single ? number(single, 'A', undefined, ['You divided by ', volts(208), '. The service has ', volts(DWELLING_VOLTS), '.']) : null,
      number(standardBelow(right) as number, 'A', undefined, ['Too small: the load draws ', val(i, 'A', LC, a1), '.']),
    ],
  );
});

/** 220.53: four or more appliances fastened in place count at 75 %. */
const APPLIANCES: { name: string; va: number[] }[] = [
  { name: 'dishwasher', va: [1200, 1400, 1500] },
  { name: 'waste disposer', va: [700, 900, 1100] },
  { name: 'water heater', va: [3800, 4500, 5500] },
  { name: 'built-in microwave', va: [1400, 1600, 1800] },
  { name: 'trash compactor', va: [700, 900] },
  { name: 'garage door opener', va: [600, 800] },
];
const fixedAppliances = maker('fixed-appliances', 'loads', 'calc', (r, head) => {
  const n = r.pick([3, 4, 4, 5, 5, 6]);
  const list = r.shuffle(APPLIANCES).slice(0, n).map((x) => ({ name: x.name, va: r.pick(x.va) }));
  const total = list.reduce((a, x) => a + x.va, 0);
  const { appliancePct, minAppliances } = STANDARD_METHOD;
  const enough = n >= minAppliances;
  const right = enough ? (total * appliancePct) / 100 : total;
  const reduced = (total * appliancePct) / 100;
  const largest = Math.max(...list.map((x) => x.va));
  return question(
    r,
    {
      ...head,
      given: ['These appliances are fastened in place in a house: ', ...listed(list.map((x): TextPart[] => [`${x.name} `, val(x.va, 'VA')])), '.'],
      ask: ['What load do they add to the service by the standard method?'],
      steps: [
        ['Together ', val(total, 'VA', G), '.'],
        enough
          ? [`220.53: ${word(minAppliances)} or more of them count at `, pct(appliancePct, L220), '. ', num(appliancePct / 100, L220), ' × ', val(total, 'VA', G), ' = ', val(right, 'VA', LC, VA), '.']
          : [`220.53 gives a demand factor only to ${word(minAppliances)} or more of them. ${Word(n)} count in full.`],
        ['A range, a dryer, heating, air conditioning and car chargers never count among them.'],
      ],
      learn: LOAD_PAGE,
    },
    number(right, 'VA', VA, undefined, LC),
    [
      enough ? number(total, 'VA', VA, [`You left out the demand factor. From ${word(minAppliances)} appliances on it is `, pct(appliancePct, L220), '.']) : number(reduced, 'VA', VA, ['You took ', pct(appliancePct, L220), `. That needs ${word(minAppliances)} appliances or more.`]),
      number((total * STANDARD_METHOD.lightingTiers[1].pct) / 100, 'VA', VA, ['You took ', pct(STANDARD_METHOD.lightingTiers[1].pct, L220), '. That is the factor for lighting.']),
      number((total * OPTIONAL_METHOD.generalTiers[1].pct) / 100, 'VA', VA, ['You took ', pct(OPTIONAL_METHOD.generalTiers[1].pct, L220), '. That belongs to the optional method.']),
      number(total * 1.25, 'VA', VA, ['You added a quarter. These loads take none in the standard method.']),
      number(right + 0.25 * largest, 'VA', VA, ['You added a quarter of the largest one. That is for motors.']),
      number(total + 1500, 'VA', VA, ['You added a small-appliance circuit. Those are counted with the lighting.']),
    ],
  );
});

/** Table 220.56: kitchens that are not in homes. */
const kitchenDemand = maker('kitchen-demand', 'loads', 'calc', (r, head) => {
  const n = r.int(3, 9);
  const kw = r.pick([3, 4, 4.5, 5, 6, 8, 10]);
  const share = kitchenPct(n);
  const before = kitchenPct(n - 1);
  const after = kitchenPct(n + 1);
  const total = n * kw;
  const right = (total * share) / 100;
  const f = { upTo: 2 } as const;
  return question(
    r,
    {
      ...head,
      given: [`The kitchen of a restaurant has ${word(n)} electric cooking appliances of `, val(kw, 'kW'), ' each, all with thermostats.'],
      ask: ['What is their load on the feeder?'],
      steps: [
        ['Together ', num(n), ' × ', val(kw, 'kW'), ' = ', val(total, 'kW', G), '.'],
        ['Table 220.56: ', num(n), ' pieces of kitchen equipment take ', pct(share, L220), '.'],
        [num(share / 100, L220), ' × ', val(total, 'kW', G), ' = ', val(right, 'kW', G, f), '. It may never be less than the two largest together, ', val(2 * kw, 'kW', G), '.'],
      ],
      learn: LOAD_PAGE,
    },
    number(right, 'kW', f),
    [
      number(total, 'kW', f, ['You left out the demand factor of Table 220.56.']),
      before !== share ? number((total * before) / 100, 'kW', f, ['You read the row for ', num(n - 1), '.']) : null,
      after !== share ? number((total * after) / 100, 'kW', f, ['You read the row for ', num(n + 1), '.']) : null,
      number(rangeDemandKw(n, 12) ?? 0, 'kW', f, ['You used Table 220.55. That one is for household ranges.']),
      number((total * STANDARD_METHOD.appliancePct) / 100, 'kW', f, ['You took ', pct(STANDARD_METHOD.appliancePct, L220), '. That is for appliances fastened in place in a home.']),
      number(total * 1.25, 'kW', f, ['You added a quarter. The table takes some off instead.']),
      number(2 * kw, 'kW', f, ['That is the least the rule allows, the two largest together. Here the table gives more.']),
    ],
  );
});

/** 220.61(B)(1). */
const rangeNeutral = maker(
  'range-neutral',
  'loads',
  'calc',
  (r, head) => {
    const kw = r.pick([9, 10, 12, 14, 15, 16, 18]);
    const demand = rangeDemandKw(1, kw);
    if (demand === null) return null;
    const right = (demand * NEUTRAL_PCT) / 100;
    const f = { upTo: 2 } as const;
    return question(
      r,
      {
        ...head,
        given: ['You work out the neutral of a service. The house has one range with a nameplate rating of ', val(kw, 'kW'), ', on ', ...twoVolts(120, 240), '.'],
        ask: ['What load does the range put on the neutral?'],
        steps: [
          ['Table 220.55 first: this range counts ', val(demand, 'kW', LC, f), ' on the hot wires.'],
          ['220.61(B)(1): the neutral takes ', pct(NEUTRAL_PCT, L220), ' of that. ', num(NEUTRAL_PCT / 100, L220), ' × ', val(demand, 'kW', LC, f), ' = ', val(right, 'kW', LC, f), '.'],
        ],
        learn: RANGE_PAGE,
      },
      number(right, 'kW', f, undefined, LC),
      [
        number(demand, 'kW', f, ['That is the load on the hot wires. The neutral carries only what they differ by.']),
        number((kw * NEUTRAL_PCT) / 100, 'kW', f, ['You took ', pct(NEUTRAL_PCT, L220), ' of the nameplate. Start from the demand load in Table 220.55.']),
        number(demand / 2, 'kW', f, ['You halved it. The code sets the share at ', pct(NEUTRAL_PCT, L220), '.']),
        number(kw, 'kW', f, ['That is the nameplate.']),
        number((demand * OPTIONAL_METHOD.generalTiers[1].pct) / 100, 'kW', f, ['You took ', pct(OPTIONAL_METHOD.generalTiers[1].pct, L220), '. That belongs to the optional method for a house.']),
        number((demand * NEUTRAL_PCT * NEUTRAL_PCT) / 10000, 'kW', f, ['You took ', pct(NEUTRAL_PCT, L220), ' twice.']),
      ],
    );
  },
  'master',
);

/** 220.84: apartment houses. */
const apartments = maker(
  'apartment-house',
  'loads',
  'calc',
  (r, head) => {
    const n = r.int(4, 45);
    const each = r.int(18, 34) * 1000;
    const row = multifamilyRow(n);
    const up = row.min > MULTIFAMILY_MIN ? multifamilyRow(row.min - 1) : null;
    const down = multifamilyRow(row.max + 1);
    const total = n * each;
    const right = (total * row.pct) / 100;
    return question(
      r,
      {
        ...head,
        given: [`An apartment house has ${word(n)} apartments with a connected load of `, val(each, 'VA'), ' each. Every one has an electric range and air conditioning, and one feeder.'],
        ask: ['What is their load on the service by the optional method of 220.84?'],
        steps: [
          ['The apartments meet the conditions of 220.84(A): electric cooking, heat or air conditioning, one feeder each.'],
          ['Table 220.84(B): ', num(n), ' of them take ', pct(row.pct, L220), '.'],
          [num(n), ' × ', val(each, 'VA'), ' × ', num(row.pct / 100, L220), ' = ', val(right, 'VA', G, VA), '.'],
        ],
        learn: LOAD_PAGE,
      },
      number(right, 'VA', VA),
      [
        number(total, 'VA', VA, ['You left out the demand factor of Table 220.84(B).']),
        number(n * tieredDemand(each, OPTIONAL_METHOD.generalTiers), 'VA', VA, ['You worked out each apartment by 220.82 and added them. For the whole building 220.84 allows less.']),
        up && up.pct !== row.pct ? number((total * up.pct) / 100, 'VA', VA, ['You read a row for fewer apartments.']) : null,
        down.pct !== row.pct ? number((total * down.pct) / 100, 'VA', VA, ['You read a row for more apartments.']) : null,
        number((total * STANDARD_METHOD.lightingTiers[2].pct) / 100, 'VA', VA, ['You took ', pct(STANDARD_METHOD.lightingTiers[2].pct, L220), '. That is the last step of the lighting factors.']),
        number((total * multifamilyRow(80).pct) / 100, 'VA', VA, ['You took the last row of the table. That is for a far larger building.']),
      ],
    );
  },
  'master',
);

/** 220.82. */
const optionalLoad = maker(
  'optional-load',
  'loads',
  'calc',
  (r, head) => {
    const general = r.int(18, 52) * 1000;
    const ac = r.pick([3600, 4800, 5000, 6000, 7200]);
    const { generalTiers } = OPTIONAL_METHOD;
    const demand = tieredDemand(general, generalTiers);
    const right = demand + ac;
    const first = generalTiers[0];
    const rest = generalTiers[1];
    return question(
      r,
      {
        ...head,
        given: ['A house has a service of ', amps(200), '. Its lighting, small-appliance and laundry circuits and all fixed appliances add up to ', val(general, 'VA'), '. The air conditioner adds ', val(ac, 'VA'), '. There is no electric heat.'],
        ask: ['What is the load by the optional method of 220.82?'],
        steps: [
          ['220.82(B): the first ', val(first.upToVa, 'VA', L220), ' of the general loads count in full, the rest at ', pct(rest.pct, L220), '.'],
          [val(first.upToVa, 'VA', L220), ' + ', num(rest.pct / 100, L220), ' × ', val(general - first.upToVa, 'VA', LC), ' = ', val(demand, 'VA', LC, VA), '.'],
          ['220.82(C): the air conditioner counts in full. ', val(demand, 'VA', LC, VA), ' + ', val(ac, 'VA'), ' = ', val(right, 'VA', LC, VA), '.'],
        ],
        learn: LOAD_PAGE,
      },
      number(right, 'VA', VA, undefined, LC),
      [
        number(tieredDemand(general + ac, generalTiers), 'VA', VA, ['You put the air conditioner with the general loads. It counts in full, on its own.']),
        number(((general + ac) * rest.pct) / 100, 'VA', VA, ['You took ', pct(rest.pct, L220), ' of everything. The first ', val(first.upToVa, 'VA', L220), ' and the air conditioner count in full.']),
        number(general + ac, 'VA', VA, ['You left out the demand factor. Above ', val(first.upToVa, 'VA', L220), ' the general loads count at ', pct(rest.pct, L220), '.']),
        number(demand, 'VA', VA, ['You left out the air conditioner.']),
        number(demand + 1.25 * ac, 'VA', VA, ['You added a quarter to the air conditioner. This method takes it as it is.']),
      ],
    );
  },
  'master',
);

/** 551.73(A). */
const rvPark = maker(
  'rv-park',
  'loads',
  'calc',
  (r, head) => {
    const n = r.int(4, 34);
    const share = demandFactor(n);
    const next = demandFactor(n + 5);
    const fewer = demandFactor(Math.max(1, n - 5));
    if (share === null || next === null || fewer === null || share === next) return null;
    const each = SITE_VA.site50;
    const right = (n * each * share) / 100;
    return question(
      r,
      {
        ...head,
        given: [`A park has ${word(n)} sites for recreational vehicles, all with a `, amps(50), ', ', ...twoVolts(120, 240), ' receptacle.'],
        ask: ['What is the load of these sites on the feeder?'],
        steps: [
          ['551.73(A): a site with a ', amps(50), ' receptacle counts ', val(each, 'VA', NEC_551_DOMAIN), '.'],
          ['Table 551.73(A): ', num(n), ' sites take ', pct(share, NEC_551_DOMAIN), '.'],
          [num(n), ' × ', val(each, 'VA', NEC_551_DOMAIN), ' × ', num(share / 100, NEC_551_DOMAIN), ' = ', val(right, 'VA', G, VA), '.'],
        ],
        learn: RV_PAGE,
      },
      number(right, 'VA', VA),
      [
        number(n * each, 'VA', VA, ['You left out the demand factor of Table 551.73(A).']),
        number((n * SITE_VA.site30 * share) / 100, 'VA', VA, ['You took ', val(SITE_VA.site30, 'VA', NEC_551_DOMAIN), '. That is for a site with ', amps(20), ' and ', amps(30), ' receptacles.']),
        number((n * each * next) / 100, 'VA', VA, ['You read a row for more sites.']),
        number((n * each * fewer) / 100, 'VA', VA, ['You read a row for fewer sites.']),
        number((n * 50 * 240 * 0.8 * share) / 100, 'VA', VA, ['You took ', pct(80, G), ' of the receptacle. The code gives the load of a site as a fixed number.']),
      ],
    );
  },
  'master',
);

// ── Motors ─────────────────────────────────────────────────────────────────────────────────────────────────────────

interface Plate {
  hp: string;
  phase: '1' | '3';
  /** The rating on the plate, and the system it is connected to. */
  volts: number;
  system: number;
  flc: number;
  plateA: number;
  table: string;
}
const HP3 = ['3', '5', '7-1/2', '10', '15', '20', '25', '30', '40', '50', '60', '75', '100'];
/** Single-phase motors: past 2 hp nobody runs one on 120 V. */
const HP1: Record<number, string[]> = { 120: ['1', '1-1/2', '2'], 240: ['1-1/2', '2', '3', '5', '7-1/2', '10'] };

function plate(r: Parameters<Parameters<typeof maker>[3]>[0], phases: ('1' | '3')[] = ['3', '3', '1']): Plate | null {
  const phase = r.pick(phases);
  const [v, system] = phase === '3' ? r.pick([[460, 480], [460, 480], [230, 240], [208, 208]] as const) : r.pick([[230, 240], [115, 120]] as const);
  const hp = r.pick(phase === '3' ? HP3 : HP1[system]);
  const f = motorFlc({ phase: phase === '3' ? 3 : 1, hp, volts: system });
  if (!f || f.flcA > 260 || f.flcA < 7) return null;
  const share = 0.84 + 0.1 * r.next();
  const raw = f.flcA * share;
  const plateA = raw >= 100 ? Math.round(raw) : Math.round(raw * 10) / 10;
  return { hp, phase, volts: v, system, flc: f.flcA, plateA, table: f.table };
}
const plateFigure = (p: Plate, serviceFactor: number) => ({ kind: 'nameplate' as const, hp: p.hp, phase: p.phase, volts: p.volts, amps: p.plateA, serviceFactor });
const hpVal = (hp: string): TextPart[] => (Number.isInteger(hpNumber(hp) * 2) && hp.includes('/') ? [val(hpNumber(hp), 'hp', G, { fraction: true })] : [val(hpNumber(hp), 'hp')]);
const motorText = (p: Plate): TextPart[] => ['A ', ...hpVal(p.hp), `, ${p.phase === '3' ? 'three-phase' : 'single-phase'} motor with this nameplate runs on `, volts(p.system), '.'];

/** 430.22. */
const motorWire = maker('motor-wire', 'motors', 'calc', (r, head) => {
  const p = plate(r);
  if (!p) return null;
  const sf = r.pick([1, 1.15]);
  const right = (p.flc * MOTOR_WIRE.percent) / 100;
  return question(
    r,
    {
      ...head,
      given: motorText(p),
      ask: ['What ampacity must its branch-circuit wires have at least?'],
      figure: plateFigure(p, sf),
      steps: [
        [`430.6(A): the wires go by Table ${p.table}, not by the nameplate. `, ...hpVal(p.hp), ' at ', volts(p.volts), ': ', amps(p.flc, T430), '.'],
        [`${MOTOR_WIRE.ref}: `, pct(MOTOR_WIRE.percent, MOTOR_DOMAIN), ' of it. ', num(MOTOR_WIRE.percent / 100, MOTOR_DOMAIN), ' × ', amps(p.flc, T430), ' = ', val(right, 'A', G, a1), '.'],
      ],
      learn: MOTOR_PAGE,
    },
    number(right, 'A', a1),
    [
      number((p.plateA * MOTOR_WIRE.percent) / 100, 'A', a1, ['You started from the nameplate. For wires and breakers the code takes the current in its own tables.']),
      number(p.flc, 'A', a1, ['That is the table’s current. The wires need ', pct(MOTOR_WIRE.percent, MOTOR_DOMAIN), ' of it.']),
      number(p.plateA, 'A', a1, ['That is the current on the nameplate. The nameplate is for the overload device.']),
      number((p.flc * MOTOR_OCPD.inverse) / 100, 'A', a1, ['You took ', pct(MOTOR_OCPD.inverse, MOTOR_DOMAIN), '. That is for the breaker.']),
      number(right * 1.25, 'A', a1, ['You took ', pct(MOTOR_WIRE.percent, MOTOR_DOMAIN), ' twice.']),
      number((p.flc * MOTOR_OCPD.dualElement) / 100, 'A', a1, ['You took ', pct(MOTOR_OCPD.dualElement, MOTOR_DOMAIN), '. That is for dual-element fuses.']),
    ],
  );
});

/** Table 430.52(C)(1). */
const motorBreaker = maker('motor-breaker', 'motors', 'calc', (r, head) => {
  const p = plate(r);
  if (!p) return null;
  const sf = r.pick([1, 1.15]);
  const most = (p.flc * MOTOR_OCPD.inverse) / 100;
  const right = nextStandard(most);
  if (right > 500) return null;
  const below = standardBelow(most);
  const above = standardAbove(right);
  return question(
    r,
    {
      ...head,
      given: motorText(p),
      ask: ['What is the largest standard inverse-time breaker for its branch circuit, if the motor starts without trouble?'],
      figure: plateFigure(p, sf),
      steps: [
        [`Table ${p.table}: `, ...hpVal(p.hp), ' at ', volts(p.volts), ' takes ', amps(p.flc, T430), '.'],
        ['Table 430.52(C)(1) allows an inverse-time breaker ', pct(MOTOR_OCPD.inverse, MOTOR_DOMAIN), ' of that: ', val(most, 'A', G, a1), '.'],
        right === most ? ['That is a standard rating: ', amps(right, OCPD), '.'] : ['It is not a standard rating, so 430.52(C)(1)(a) allows the next one up: ', amps(right, OCPD), '.'],
      ],
      learn: MOTOR_PAGE,
    },
    number(right, 'A', undefined, undefined, OCPD),
    [
      below ? number(below, 'A', undefined, ['You rounded down. 430.52(C)(1)(a) allows the next standard rating up.']) : null,
      number(nextStandard(p.flc * 1.25), 'A', undefined, ['You took ', pct(125, MOTOR_DOMAIN), '. That is for the wires. A breaker that small would trip when the motor starts.']),
      number(nextStandard((p.plateA * MOTOR_OCPD.inverse) / 100), 'A', undefined, ['You started from the nameplate. The breaker goes by the current in the code’s table.']),
      number(nextStandard((p.flc * MOTOR_OCPD.dualElement) / 100), 'A', undefined, ['You took ', pct(MOTOR_OCPD.dualElement, MOTOR_DOMAIN), '. That is the column for dual-element fuses.']),
      number(above, 'A', undefined, [right === most ? 'One rating too far: ' : 'One rating too far. Only the first standard rating above ', val(most, 'A', G, a1), right === most ? ' is already a standard rating.' : ' is allowed.']),
      number(nextStandard((p.flc * MOTOR_OCPD.plainFuse) / 100), 'A', undefined, ['You took ', pct(MOTOR_OCPD.plainFuse, MOTOR_DOMAIN), '. That is the column for fuses without a time delay.']),
    ],
  );
});

/** 430.32(A)(1). */
const motorOverload = maker('motor-overload', 'motors', 'calc', (r, head) => {
  const p = plate(r);
  if (!p) return null;
  const sf = r.pick([1, 1.15, 1.15]);
  const share = sf >= MOTOR_OVERLOAD.serviceFactor ? MOTOR_OVERLOAD.percent : MOTOR_OVERLOAD.otherPercent;
  const other = share === MOTOR_OVERLOAD.percent ? MOTOR_OVERLOAD.otherPercent : MOTOR_OVERLOAD.percent;
  const right = (p.plateA * share) / 100;
  return question(
    r,
    {
      ...head,
      given: [...motorText(p), sf >= MOTOR_OVERLOAD.serviceFactor ? '' : ' No temperature rise is marked.'],
      ask: ['At what current must a separate overload device trip at the latest?'],
      figure: plateFigure(p, sf),
      steps: [
        ['430.6(A): the overload device goes by the nameplate, here ', amps(p.plateA), '.'],
        [`${MOTOR_OVERLOAD.ref}: `, pct(MOTOR_OVERLOAD.percent, MOTOR_DOMAIN), ' with a service factor of ', num(MOTOR_OVERLOAD.serviceFactor, MOTOR_DOMAIN), ' or more or a temperature rise of ', val(MOTOR_OVERLOAD.riseC, '°C', MOTOR_DOMAIN), ' or less, ', pct(MOTOR_OVERLOAD.otherPercent, MOTOR_DOMAIN), ' for all other motors.'],
        [num(share / 100, MOTOR_DOMAIN), ' × ', amps(p.plateA), ' = ', val(right, 'A', G, a1), '.'],
      ],
      learn: MOTOR_PAGE,
    },
    number(right, 'A', a1),
    [
      number((p.flc * share) / 100, 'A', a1, [`You started from Table ${p.table}. The overload device is the one that goes by the nameplate.`]),
      number((p.plateA * other) / 100, 'A', a1, share === MOTOR_OVERLOAD.percent ? ['You took ', pct(other, MOTOR_DOMAIN), '. With a service factor of ', num(sf), ' it is ', pct(share, MOTOR_DOMAIN), '.'] : ['You took ', pct(other, MOTOR_DOMAIN), '. With a service factor of ', num(sf, G, { fixed: 1 }), ' it is ', pct(share, MOTOR_DOMAIN), '.']),
      number(p.plateA, 'A', a1, ['That is the full-load current itself. The motor may run at it all day.']),
      number((p.plateA * MOTOR_OCPD.inverse) / 100, 'A', a1, ['You took ', pct(MOTOR_OCPD.inverse, MOTOR_DOMAIN), '. That is for the breaker, which guards against a short, not an overload.']),
    ],
  );
});

/** 430.24. */
const motorFeeder = maker(
  'motor-feeder',
  'motors',
  'calc',
  (r, head) => {
    const hps = r.shuffle(HP3.slice(1, 11)).slice(0, 3);
    const flcs = hps.map((hp) => motorFlc({ phase: 3, hp, volts: 480 })?.flcA ?? 0);
    if (flcs.some((x) => x <= 0)) return null;
    const largest = Math.max(...flcs);
    const sum = flcs.reduce((a, b) => a + b, 0);
    const right = sum + 0.25 * largest;
    const rest = flcs.filter((x, k) => k !== flcs.indexOf(largest));
    const list = listed(hps.map(hpVal));
    return question(
      r,
      {
        ...head,
        given: ['One feeder supplies three motors of ', ...list, ', all three-phase, on ', volts(480), '.'],
        ask: ['What ampacity must the feeder’s wires have at least?'],
        steps: [
          ['Table 430.250 at ', volts(460), ': ', ...flcs.flatMap((x, k): TextPart[] => [...(k ? [', '] : []), amps(x, T430)]), '.'],
          ['430.24: ', pct(125, MOTOR_DOMAIN), ' of the largest motor plus the others as they are.'],
          [num(1.25, MOTOR_DOMAIN), ' × ', amps(largest, T430), ...rest.flatMap((x): TextPart[] => [' + ', amps(x, T430)]), ' = ', val(right, 'A', G, a1), '.'],
        ],
        learn: MOTOR_PAGE,
      },
      number(right, 'A', a1),
      [
        number(sum * 1.25, 'A', a1, ['You put ', pct(125, MOTOR_DOMAIN), ' on all three. Only the largest takes it.']),
        number(sum, 'A', a1, ['You only added the currents. The largest motor counts at ', pct(125, MOTOR_DOMAIN), '.']),
        number(sum + 0.25 * Math.min(...flcs), 'A', a1, ['You added the quarter to the smallest motor. It goes on the largest.']),
        number(1.25 * largest, 'A', a1, ['That is the largest motor alone.']),
        number(sum + (MOTOR_OCPD.inverse / 100 - 1) * largest, 'A', a1, ['You took ', pct(MOTOR_OCPD.inverse, MOTOR_DOMAIN), ' of the largest motor. That is for its breaker.']),
      ],
    );
  },
  'master',
);

/** Table 450.3(B). */
const transformerPrimary = maker(
  'transformer-primary',
  'motors',
  'calc',
  (r, head) => {
    const kva = r.pick([15, 30, 45, 75, 112.5, 150, 225]);
    const v = r.pick([480, 480, 240, 208]);
    const i = ampsFromKva(kva, v);
    if (i < 9) return null;
    const T = TRANSFORMER_PRIMARY.v;
    const D = TRANSFORMER_PRIMARY.domain;
    const most = (i * T.primary_only.from_9A) / 100;
    const right = nextStandard(most);
    const below = standardBelow(most);
    return question(
      r,
      {
        ...head,
        given: ['A ', val(kva, 'kVA'), ' three-phase transformer has a primary of ', volts(v), '. Only the primary gets a breaker.'],
        ask: ['What is the largest standard breaker for the primary?'],
        steps: [
          ['Rated primary current: ', val(kva * 1000, 'VA'), ' ÷ (√3 × ', volts(v), ') = ', val(i, 'A', 'calc:power', a1), '.'],
          ['Table 450.3(B), primary protection only, ', amps(9, D), ' or more: ', pct(T.primary_only.from_9A, D), ' = ', val(most, 'A', G, a1), '.'],
          ['A note to the table allows the next standard rating: ', amps(right, OCPD), '.'],
        ],
        learn: { href: '/calculators/kva-to-amps-calculator', label: 'kVA to amps calculator' },
      },
      number(right, 'A', undefined, undefined, OCPD),
      [
        number(nextStandard(i), 'A', undefined, ['You took the rated current as it is. The table allows ', pct(T.primary_only.from_9A, D), ' of it.']),
        number(standardBelow((i * T.primary_with_secondary) / 100 + 0.01) as number, 'A', undefined, ['You took ', pct(T.primary_with_secondary, D), '. That needs a breaker on the secondary side too.']),
        below ? number(below, 'A', undefined, ['You rounded down. The note allows the next standard rating up.']) : null,
        number(standardAbove(right), 'A', undefined, ['One rating too far.']),
        number(nextStandard((i * Math.sqrt(3) * T.primary_only.from_9A) / 100), 'A', undefined, ['You left out √3 when you worked out the current.']),
      ],
    );
  },
  'master',
);

// ── Appliances ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** 625.41 and 625.42. */
const evCharger = maker('ev-charger', 'appliances', 'calc', (r, head) => {
  const i = r.pick([16, 24, 28, 32, 36, 40, 42, 48, 64, 80]);
  const need = (i * EV_OCPD_PERCENT) / 100;
  const right = nextStandard(need);
  return question(
    r,
    {
      ...head,
      given: ['A wall charger for an electric car draws ', amps(i), ' at ', volts(240), '.'],
      ask: ['What is the smallest breaker for its circuit?'],
      steps: [
        ['625.42: charging a car is a continuous load. 625.41: the breaker needs ', pct(EV_OCPD_PERCENT, NEC_625_DOMAIN), ' of it.'],
        [num(EV_OCPD_PERCENT / 100, NEC_625_DOMAIN), ' × ', amps(i), ' = ', amps(need, G), right === need ? [', a standard rating'] : ['. The next standard rating is ', amps(right, OCPD)], '.'].flat() as TextPart[],
      ],
      learn: EV_PAGE,
    },
    number(right, 'A', undefined, undefined, OCPD),
    [
      number(nextStandard(i), 'A', undefined, ['You left out the ', pct(EV_OCPD_PERCENT, NEC_625_DOMAIN), '. Charging runs for hours.']),
      number(standardAbove(right), 'A', undefined, ['More than the load needs. The question asks for the smallest.']),
      number(nextStandard(i * 1.5), 'A', undefined, ['You added half. The code asks for ', pct(EV_OCPD_PERCENT, NEC_625_DOMAIN), '.']),
      number(nextStandard(i * 0.8), 'A', undefined, ['You took ', pct(80, G), ' of the charger. It is the breaker that may carry only ', pct(80, G), ' of its rating.']),
      number(standardAbove(standardAbove(right)), 'A', undefined, ['More than the load needs. The question asks for the smallest.']),
    ],
  );
});

/** 422.13. */
const waterHeater = maker('water-heater', 'appliances', 'calc', (r, head) => {
  const w = r.pick([3500, 3800, 4500, 4500, 5000, 5500, 6000]);
  const v = r.pick([240, 240, 208]);
  const gal = r.pick([40, 50, 80]);
  const i = w / v;
  const need = (i * WATER_HEATER.v.percent) / 100;
  const right = nextStandard(need);
  const D = WATER_HEATER.domain;
  return question(
    r,
    {
      ...head,
      given: [`${gal === 80 ? 'An' : 'A'} ${gal} gallon storage water heater is rated `, val(w, 'W'), ' at ', volts(v), '.'],
      ask: ['What is the smallest standard breaker for its circuit?'],
      steps: [
        ['Current: ', val(w, 'W'), ' ÷ ', volts(v), ' = ', val(i, 'A', 'calc:power', { upTo: 2 }), '.'],
        [`${WATER_HEATER.ref}: the circuit of a storage heater of up to ${WATER_HEATER.v.max_gal} gallons is rated at least `, pct(WATER_HEATER.v.percent, D), ' of it: ', val(need, 'A', G, { upTo: 2 }), '.'],
        ['The next standard rating is ', amps(right, OCPD), '.'],
      ],
      learn: { href: '/calculators/watts-to-amps-calculator', label: 'Watts to amps calculator' },
    },
    number(right, 'A', undefined, undefined, OCPD),
    [
      number(nextStandard(i), 'A', undefined, ['You left out the ', pct(WATER_HEATER.v.percent, D), ' for storage water heaters.']),
      number(standardAbove(right), 'A', undefined, ['More than the load needs. The question asks for the smallest.']),
      number(nextStandard((w / 120) * 1.25), 'A', undefined, ['You divided by ', volts(120), '. The heater runs on ', volts(v), '.']),
      number(standardAbove(standardAbove(right)), 'A', undefined, ['More than the load needs. The question asks for the smallest.']),
      number(standardBelow(right) as number, 'A', undefined, ['Too small: ', val(need, 'A', G, { upTo: 2 }), ' is needed.']),
      number(nextStandard(i * 0.8), 'A', undefined, ['You took ', pct(80, G), ' of the heater’s current. The breaker needs more than it, not less.']),
    ],
  );
});

/** 424.4(B). */
const baseboard = maker('baseboard-heat', 'appliances', 'calc', (r, head) => {
  const n = r.int(2, 5);
  const w = r.pick([750, 1000, 1250, 1500, 2000]);
  const v = r.pick([240, 240, 208]);
  const total = n * w;
  const i = total / v;
  const need = (i * SPACE_HEAT.v.percent) / 100;
  if (i < 8 || need > 55) return null;
  const D = SPACE_HEAT.domain;
  return question(
    r,
    {
      ...head,
      given: [`${Word(n)} baseboard heaters of `, val(w, 'W'), ' each hang on one ', volts(v), ' circuit.'],
      ask: ['What ampacity must the circuit wires have at least?'],
      steps: [
        ['Together ', val(total, 'W', G), ' ÷ ', volts(v), ' = ', val(i, 'A', 'calc:power', a1), '.'],
        [`${SPACE_HEAT.ref}: `, pct(SPACE_HEAT.v.percent, D), ' for fixed electric heating. ', num(SPACE_HEAT.v.percent / 100, D), ' × ', val(i, 'A', 'calc:power', a1), ' = ', val(need, 'A', G, a1), '.'],
      ],
      learn: { href: '/calculators/watts-to-amps-calculator', label: 'Watts to amps calculator' },
    },
    number(need, 'A', a1),
    [
      number(i, 'A', a1, ['You left out the ', pct(SPACE_HEAT.v.percent, D), ' for fixed electric heating.']),
      number((need * v) / 120, 'A', a1, ['You divided by ', volts(120), '. The heaters run on ', volts(v), '.']),
      number(i * 0.8, 'A', a1, ['You took ', pct(80, G), ' of the load. The wires need more than the load, not less.']),
      number(need / n, 'A', a1, ['That is one heater. The circuit carries all of them.']),
      number(need * 1.25, 'A', a1, ['You took ', pct(SPACE_HEAT.v.percent, D), ' twice.']),
    ],
  );
});

/** 220.14(I). */
const receptacles = maker('receptacle-count', 'appliances', 'calc', (r, head) => {
  const a = r.pick([15, 20]);
  const va = a * 120;
  const each = RECEPTACLE_LOAD.v.va_per_yoke;
  const D = RECEPTACLE_LOAD.domain;
  const right = Math.floor(va / each);
  const ans = (n: number, why?: TextPart[]): Answer => ({ key: n, parts: [num(n, G)], why });
  return question(
    r,
    {
      ...head,
      given: ['In an office, a ', amps(a), ', ', volts(120), ' circuit feeds only duplex receptacles for general use, not for continuous loads.'],
      ask: ['How many of them may it have?'],
      steps: [
        [`${RECEPTACLE_LOAD.ref}: each yoke counts `, val(each, 'VA', D), ', and a duplex receptacle is one yoke.'],
        ['The circuit gives ', volts(120), ' × ', amps(a), ' = ', val(va, 'VA', G), '.'],
        [val(va, 'VA', G), ' ÷ ', val(each, 'VA', D), ' = ', num(va / each, G, { upTo: 1 }), ', so ', num(right, G), ' receptacles.'],
      ],
      learn: { href: '/guides/wire-size-for-20-amp', label: 'Wire for a 20 amp circuit' },
    },
    ans(right),
    [
      ans(Math.floor((va * 0.8) / each), ['You kept to ', pct(80, G), ' of the breaker. That is for continuous loads.']),
      ans(Math.floor(va / (2 * each)), ['You counted ', val(2 * each, 'VA', G), ' for a duplex receptacle. It is one yoke and counts ', val(each, 'VA', D), '.']),
      ans(Math.floor(((a === 15 ? 20 : 15) * 120) / each), ['That is the number for a ', amps(a === 15 ? 20 : 15), ' circuit.']),
      ans(2 * right, ['You halved the load of each. A duplex receptacle counts ', val(each, 'VA', D), ', not half of it.']),
    ],
  );
});

/** 630.12(A). */
const welderBreaker = maker('welder-breaker', 'appliances', 'calc', (r, head) => {
  const i = r.pick([22, 26, 28, 31, 34, 38, 42, 46, 48, 52, 57, 62, 71]);
  const most = (i * WELDER_OCPD.pctOfI1max) / 100;
  const right = nextStandard(most);
  return question(
    r,
    {
      ...head,
      given: ['The plate of an arc welder names ', amps(i), ' as its largest supply current.'],
      ask: ['What is the largest standard breaker that may protect the welder?'],
      steps: [
        ['630.12(A): not more than ', pct(WELDER_OCPD.pctOfI1max, NEC_630_DOMAIN), ' of that current: ', amps(most, G), '.'],
        right === most ? ['That is a standard rating.'] : ['That is not a standard rating, so the next one up is allowed: ', amps(right, OCPD), '.'],
      ],
      learn: WELDER_PAGE,
    },
    number(right, 'A', undefined, undefined, OCPD),
    [
      number(nextStandard(i * 1.25), 'A', undefined, ['You took ', pct(125, G), '. That is for continuous loads.']),
      number(nextStandard((i * MOTOR_OCPD.inverse) / 100), 'A', undefined, ['You took ', pct(MOTOR_OCPD.inverse, MOTOR_DOMAIN), '. That is for motors.']),
      number(standardAbove(right), 'A', undefined, ['One rating too far.']),
      standardBelow(most) ? number(standardBelow(most) as number, 'A', undefined, ['You rounded down. The next standard rating up is allowed.']) : null,
      number(nextStandard(i), 'A', undefined, ['You took the current on the plate as it is. The code allows twice that.']),
    ],
  );
});

/** 440.4(B): the wire goes by MCA, the breaker by MOCP. */
const acWire = maker('ac-wire', 'appliances', 'calc', (r, head) => {
  const mca = r.int(130, 390) / 10;
  const mocp = nextStandard(mca * (1.35 + 0.35 * r.next()));
  if (mocp > 60) return null;
  const first = (load: number, c: 60 | 90) => TABLE_310_16_SIZES.find((s) => s !== '18' && s !== '16' && (table31016(s, columnKey('Cu', c)) ?? 0) >= load) as SizeKey;
  const right = first(mca, 60);
  const byBreaker = first(mocp, 60);
  const by90 = first(mca, 90);
  const by125 = first(mca * 1.25, 60);
  if (right === '14' && mca > 15) return null;
  const has = (s: SizeKey): TextPart[] => [size(s), ' has ', amps(table31016(s, columnKey('Cu', 60)) as number, T310)];
  const all: SizeKey[] = ['14', '12', '10', '8', '6', '4'];
  return question(
    r,
    {
      ...head,
      given: ['An air conditioner with this plate is wired with copper NM cable.'],
      ask: ['What is the smallest wire size for it?'],
      figure: { kind: 'ac-plate', mca, mocp },
      steps: [
        ['MCA is the smallest ampacity the wires may have, ', val(mca, 'A', NEC_440_DOMAIN, a1), ' here (440.4(B)). MOCP is only for the breaker.'],
        ['NM cable takes the ', val(60, '°C', T310), ' column of Table 310.16. ', ...has(right), '.'],
        ['The maker works out MCA for the whole unit, so add nothing to it.'],
      ],
      learn: AC_PAGE,
    },
    wire(right, 'Cu'),
    [
      byBreaker !== right ? wire(byBreaker, 'Cu', ['You sized the wire for the breaker. An air conditioner’s breaker may be larger than its wire: the wire goes by MCA.']) : null,
      by90 !== right ? wire(by90, 'Cu', ['You read the ', val(90, '°C', T310), ' column. NM cable is held to the ', val(60, '°C', T310), ' column.']) : null,
      by125 !== right ? wire(by125, 'Cu', ['You added a quarter. MCA is already the least ampacity the wires may have.']) : null,
      ...all.filter((s) => s !== right).map((s) => wire(s, 'Cu', (table31016(s, columnKey('Cu', 60)) as number) < mca ? ['Too small: ', ...has(s), '.'] : ['It would do, but ', size(right), ' is already enough.'])),
    ],
  );
});

export const WORK_MAKERS: Maker[] = [
  boxVolume, boxCount, pullBox,
  conduitSize, conduitCount, conduitMixed,
  lightingDemand, fixedAppliances, kitchenDemand, rangeDemand, dryerDemand, serviceSize, optionalLoad, rvPark, rangeNeutral, apartments,
  motorWire, motorBreaker, motorOverload, motorFeeder, transformerPrimary,
  evCharger, waterHeater, baseboard, receptacles, welderBreaker, acWire,
];
