// WSZ-057: the wire color guide. What a color means follows the code where the code speaks (neutral, ground, high leg, dc) and
// the custom of seven owners' own rules where it doesn't; the drawing leads every wire to its column; cables, tapes and charts
// say what their sources say; and the page is in every list it belongs to.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import { deltaVolts } from '../src/lib/calculations/high-leg';
import { INSULATION } from '../src/lib/insulation';
import { CITED_PAGE_NAMES, METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { ROUTES } from '../src/lib/routes';
import { HIGH_LEG_VOLTS, PHASE_COLORS, PLACE_VOLTS, WIRE_COLORS, WIRE_PLACES, WIRE_START, wireMeaning } from '../src/lib/wire-colors';
import type { WirePlace } from '../src/lib/wire-colors';
import { CABLE_ROWS, COLOR_ROWS, FAN_DIMS, SYSTEM_ROWS, TAPE_ROWS } from '../src/lib/wire-colors-page';
import { fanStrands } from '../src/lib/wire-fan';
import type { FanSpec } from '../src/lib/wire-fan';
import { CERROWIRE_JACKETS, HOT_VOLTS, JACKETS_SINCE, JACKET_BY_SIZE, NEUTRAL_VOLTS, NO_JACKET_CODE_FROM } from '../src/lib/verified/house-wire-colors';
import { COLORED_THROUGH, CORD_NEUTRAL, DC_POLARITY, HIGH_LEG, MARKED_AT_ENDS, NEUTRAL_2026, NEUTRAL_STRIPES, WHITE_RULE_FROM_V } from '../src/lib/verified/nec-wire-colors';
import { NM_CABLES } from '../src/lib/verified/nm-cable-southwire';
import { FOLLOW_208, FOLLOW_480, PHASE_OWNERS, phaseOwner } from '../src/lib/verified/phase-color-owners';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const registry = parseCsv(read('../research/data-sources.csv')) as Record<string, string>[];
const pageMap = parseCsv(read('../research/page-map.csv')) as Record<string, string>[];
const ROUTE = '/guides/wire-color-code';
const PAGE = read('../src/app/guides/wire-color-code/page.tsx');

describe('what the code fixes', () => {
  it('neutral and ground by size, dc, the high leg, cords', () => {
    assert.deepEqual([COLORED_THROUGH, MARKED_AT_ENDS, NEUTRAL_STRIPES, WHITE_RULE_FROM_V], ['6', '4', 3, 50]);
    assert.deepEqual(DC_POLARITY, { overVolts: 60, maxAwg: '6', positive: 'red', negative: 'black', ref: '210.5(C)(2)' });
    assert.deepEqual([HIGH_LEG.color, HIGH_LEG.phase, HIGH_LEG.ref, HIGH_LEG.phaseRef], ['orange', 'B', '110.15', '408.3(E)(1)']);
    assert.deepEqual([CORD_NEUTRAL.colors, CORD_NEUTRAL.applianceColor], [['white', 'gray'], 'light blue']);
    assert.deepEqual([NEUTRAL_2026.from, NEUTRAL_2026.to, NEUTRAL_2026.stripeRef], [['200.6', '200.7'], ['200.7', '200.8'], '200.7(A)(9)']);
  });

  it('the high leg of a delta stands √3 times as far from ground as the other two', () => {
    const v = deltaVolts(240);
    assert.deepEqual([v.line, v.leg, Math.round(v.highLeg * 10) / 10], [240, 120, 207.8]);
    assert.ok(Math.abs(v.highLeg / v.leg - Math.sqrt(3)) < 1e-12);
    // the triangle: from the middle of one side to the opposite corner, and to the corners of that side
    assert.ok(Math.abs(v.highLeg ** 2 + v.leg ** 2 - v.line ** 2) < 1e-9);
    assert.equal(HIGH_LEG_VOLTS, v.highLeg);
    for (const bad of [0, -240, NaN, Infinity]) assert.throws(() => deltaVolts(bad), RangeError);
  });

  it('no page file says the NEC gives the phase colors', () => {
    assert.match(PAGE, /The NEC names no phase colors/);
    const files = ['../src/app/guides/wire-color-code/page.tsx', '../src/components/calculators/WireColorFinder.tsx', '../src/app/methodology/page.tsx', '../public/llms.txt', '../src/lib/chart-pictures.ts'];
    for (const f of files) assert.doesNotMatch(read(f), /NEC (requires|asks for|calls for|says|wants) (brown|black, red)/i, f);
  });
});

describe('where a color can deceive', () => {
  const FINDER = read('../src/components/calculators/WireColorFinder.tsx');

  it('green is the ground, but the code lets a two-wire cord be green all over (400.23; 250.119(A), Exception No. 2)', () => {
    assert.match(FINDER, /place === 'cord' && color === 'green' \? 'the ground, unless the cord is green all over'/);
    assert.match(FINDER, /Green all over\? Then it is no ground\./);
    const row = COLOR_ROWS.find((r) => r.id === 'green');
    assert.deepEqual([row?.what, row?.by], ['Ground. Only a two-wire cord without one may be green all over.', '250.119, 400.23']);
    assert.match(PAGE, /such a cord has no ground \(400\.23\)/);
    // below 50 V green may do another job (Exception No. 1), so the chart says what it is about
    assert.match(PAGE, /All of it is about power wiring/);
    for (const text of [FINDER, PAGE]) assert.doesNotMatch(text, /never anything else|In a cord, green or green/);
  });

  it('a white wire can be hot without its tape: where it is connected decides, not the mark', () => {
    assert.match(FINDER, /'hot if it is on a screw, else neutral' : 'hot in two-wire cable, else neutral'/);
    assert.match(FINDER, /both are hot, even if nobody has taped the white one/);
    assert.match(FINDER, /A white wire joined to a black one is hot: it feeds a switch\./);
    for (const text of [FINDER, PAGE, ...COLOR_ROWS.map((r) => r.what)]) assert.doesNotMatch(text, /hot (only where|if it is taped|when it is taped)|white is when it is taped/i);
  });
});

describe('seven owners and the custom', () => {
  it('their colors, in the order of their documents', () => {
    const line = (id: string) => {
      const o = phaseOwner(id);
      return [o.y208.colors.join(' '), o.y480.colors.join(' '), o.high].join(' | ');
    };
    assert.deepEqual(PHASE_OWNERS.map((o) => `${o.id}: ${line(o.id)}`), [
      'dod: black red blue | brown orange yellow | orange',
      'va: black red blue | brown orange yellow | ',
      'chicago: black red blue | brown orange yellow | orange',
      'tucson: black red blue | brown orange yellow | orange',
      'sf: black red blue | brown orange yellow | purple',
      'umd: black red blue | orange brown yellow | ',
      'umich: yellow orange brown | red blue black | ',
    ]);
    assert.deepEqual([FOLLOW_208, FOLLOW_480], [6, 5]);
    assert.deepEqual(phaseOwner('tucson').delta, ['black', 'orange', 'red']);
    for (const o of PHASE_OWNERS) assert.match(o.url, /^https:\/\//, o.id);
  });
});

describe('a color and a place give one answer', () => {
  // one letter per color, in the order of WIRE_COLORS: H hot, A B C hot on that phase, L the high leg, N neutral, v white that may
  // be either, G ground, + and − on dc; then the wires that hang at full length there
  const LETTER = (id: (typeof WIRE_COLORS)[number]['id'], place: WirePlace) => {
    const m = wireMeaning(id, place);
    return { hot: m.phase ?? 'H', 'high-leg': 'L', neutral: 'N', either: 'v', ground: 'G', positive: '+', negative: '−' }[m.role];
  };
  const EXPECT: Record<WirePlace, [string, string]> = {
    //        bk rd bl br or ye pu wh gy gr gy ba
    outlet: ['HHHHHHHNNGGG', 'black red white green bare'],
    switch: ['HHHHHHHvNGGG', 'black red white green bare'],
    v240: ['HHHHHHHvNGGG', 'black red white green bare'],
    y208: ['ABCHHHHNNGGG', 'black red blue white green'],
    y480: ['HHHABCHNNGGG', 'brown orange yellow gray green'],
    delta: ['ACHHLHLNNGGG', 'black red orange white green'],
    cord: ['HHNHHHHNNGGG', 'black blue brown white green green-yellow'],
    dc: ['−+HHHHHNNGGG', 'black red green bare'],
  };

  it('all 96 of them', () => {
    assert.deepEqual(WIRE_COLORS.map((c) => c.id), ['black', 'red', 'blue', 'brown', 'orange', 'yellow', 'purple', 'white', 'gray', 'green', 'green-yellow', 'bare']);
    assert.deepEqual(WIRE_PLACES.map((p) => p.id), Object.keys(EXPECT));
    for (const { id: place } of WIRE_PLACES) {
      assert.equal(WIRE_COLORS.map((c) => LETTER(c.id, place)).join(''), EXPECT[place][0], place);
      assert.equal(WIRE_COLORS.filter((c) => wireMeaning(c.id, place).usual).map((c) => c.id).join(' '), EXPECT[place][1], `${place}: hanging at full length`);
    }
  });

  it('green, green with yellow and bare are the ground everywhere; no hot color is ever called a neutral outside a cord', () => {
    for (const { id: place } of WIRE_PLACES) {
      for (const c of ['green', 'green-yellow', 'bare'] as const) assert.equal(wireMeaning(c, place).role, 'ground');
      for (const c of ['black', 'red', 'brown', 'orange', 'yellow', 'purple'] as const) assert.notEqual(wireMeaning(c, place).role, 'neutral');
      assert.equal(wireMeaning('blue', place).role === 'neutral', place === 'cord');
    }
  });

  it('a color of the other three-phase system says so', () => {
    assert.equal(wireMeaning('brown', 'y208').belongsTo, 'y480');
    assert.equal(wireMeaning('black', 'y480').belongsTo, 'y208');
    assert.equal(wireMeaning('yellow', 'delta').belongsTo, 'y480');
    assert.equal(wireMeaning('purple', 'y480').belongsTo, null);
    assert.equal(wireMeaning('black', 'y208').belongsTo, null);
  });

  it('opens on the black wire of an outlet: hot, 120 V', () => {
    assert.deepEqual(WIRE_START, { color: 'black', place: 'outlet' });
    assert.deepEqual([HOT_VOLTS, NEUTRAL_VOLTS], [120, 0]);
    assert.deepEqual(Object.values(PLACE_VOLTS).map((p) => [p.nominal, p.ground, p.line].join(' ')), ['120/240 120 240', '208Y/120 120 208', '480Y/277 277 480', '240/120 120 240']);
  });
});

describe('the dressed wires', () => {
  const SPEC: FanSpec = { width: 720, pad: 0, perIn: 132, mouth: 34, bend: 24, gap: 4, end: 244 };

  /** Points along a path of M, V, H, A (quarter circles) and C, and its length. */
  function walk(d: string): { points: [number, number][]; length: number } {
    const points: [number, number][] = [];
    let [x, y] = [0, 0];
    const to = (nx: number, ny: number) => {
      points.push([nx, ny]);
      [x, y] = [nx, ny];
    };
    for (const [, cmd, args] of d.matchAll(/([MVHAC])([^MVHAC]*)/g)) {
      const n = args.trim().split(/[\s,]+/).map(Number);
      if (cmd === 'M') to(n[0], n[1]);
      else if (cmd === 'V') for (let i = 1, y0 = y; i <= 40; i++) to(x, y0 + ((n[0] - y0) * i) / 40);
      else if (cmd === 'H') for (let i = 1, x0 = x; i <= 40; i++) to(x0 + ((n[0] - x0) * i) / 40, y);
      else if (cmd === 'A') {
        const [r, , , , sweep, x1, y1] = n;
        // a quarter circle: its center has one coordinate of each end
        const vertical = points.length > 1 && Math.abs(points[points.length - 2][0] - x) < 1e-6;
        const [cx, cy] = vertical ? [x1, y] : [x, y1];
        const a0 = Math.atan2(y - cy, x - cx);
        let a1 = Math.atan2(y1 - cy, x1 - cx);
        if (sweep === 1 && a1 < a0) a1 += 2 * Math.PI;
        if (sweep === 0 && a1 > a0) a1 -= 2 * Math.PI;
        assert.ok(Math.abs(Math.abs(a1 - a0) - Math.PI / 2) < 0.02, 'a quarter turn');
        for (let i = 1; i <= 40; i++) to(cx + r * Math.cos(a0 + ((a1 - a0) * i) / 40), cy + r * Math.sin(a0 + ((a1 - a0) * i) / 40));
      } else {
        const [x0, y0] = [x, y];
        for (let i = 1; i <= 80; i++) {
          const t = i / 80;
          const u = 1 - t;
          to(u ** 3 * x0 + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4], u ** 3 * y0 + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5]);
        }
      }
    }
    let length = 0;
    for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    return { points, length };
  }

  it('each wire ends in the middle of its own column, and its stated length is the path’s', () => {
    const strands = fanStrands(SPEC, FAN_DIMS, WIRE_COLORS.length);
    assert.equal(strands.length, 12);
    strands.forEach((s, i) => {
      assert.equal(s.x, 30 + 60 * i);
      const { points, length } = walk(s.d);
      const [ex, ey] = points[points.length - 1];
      assert.ok(Math.abs(ex - s.x) < 0.01 && Math.abs(ey - SPEC.end) < 0.01, `wire ${i} ends at ${ex}, ${ey}`);
      assert.ok(Math.abs(length - s.length) < 0.6, `wire ${i}: ${s.length} against ${length}`);
    });
  });

  it('starts inside the conduit, and wires of one side never touch once they are out of it', () => {
    const strands = fanStrands(SPEC, FAN_DIMS, WIRE_COLORS.length).map((s) => walk(s.d).points);
    const wire = FAN_DIMS.wireIn * SPEC.perIn;
    const inside = FAN_DIMS.insideIn * SPEC.perIn;
    for (const p of strands) assert.ok(Math.abs(p[0][0] - SPEC.width / 2) + wire / 2 <= inside / 2 + 0.02);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [7, 8], [8, 9], [9, 10], [10, 11]]) {
      // side by side outside the bundle: a wire's middle keeps a wire's width from the next one's
      const out = (p: [number, number][]) => p.filter(([x, y]) => Math.abs(x - SPEC.width / 2) > inside / 2 + SPEC.bend && y < SPEC.end);
      let nearest = Infinity;
      for (const [x, y] of out(strands[a])) for (const [u, v] of out(strands[b])) nearest = Math.min(nearest, Math.hypot(x - u, y - v));
      assert.ok(nearest >= wire, `wires ${a} and ${b}: ${nearest} px apart, a wire is ${wire}`);
    }
  });

  it('is to scale: twelve 12 AWG THHN wires and a trade size 3/4 EMT', () => {
    assert.deepEqual(FAN_DIMS, { wireIn: 0.13, copperIn: FAN_DIMS.copperIn, outsideIn: 0.922, insideIn: 0.824 });
    assert.ok(Math.abs(FAN_DIMS.copperIn - 0.0808) < 1e-4);
  });

  it('every insulation has its color, its rim on paper and on ink', () => {
    for (const [id, t] of Object.entries(INSULATION)) for (const c of [t.fill, t.rim, t.rimOnInk]) assert.match(c, /^#[0-9a-f]{6}$/, id);
    assert.deepEqual(Object.entries(INSULATION).filter(([, t]) => t.stripe).map(([id]) => id), ['green-yellow', 'white-stripe']);
  });
});

describe('the tables', () => {
  it('thirteen rows, and the code’s own colors name their section', () => {
    assert.equal(COLOR_ROWS.length, 13);
    const by = Object.fromEntries(COLOR_ROWS.map((r) => [r.id, r.by]));
    assert.deepEqual([by.white, by.green, by.orange, by.yellow], ['200.6, 200.7', '250.119, 400.23', 'Custom; high leg 110.15', 'Custom']);
    // what a row says of a color is what the finder says
    for (const c of WIRE_COLORS) {
      const row = COLOR_ROWS.find((r) => r.id === c.id);
      assert.ok(row, c.id);
      const role = { black: 'Hot', red: 'Hot', blue: 'Hot', brown: 'Hot', orange: 'Hot', yellow: 'Hot', purple: 'Hot', white: 'Neutral', gray: 'Neutral', green: 'Ground', 'green-yellow': 'Ground', bare: 'Ground' }[c.id];
      assert.ok(row.what.startsWith(role), `${c.id}: ${row.what}`);
      (['y208', 'y480'] as const).forEach((place, k) => {
        const i = PHASE_COLORS[place].indexOf(c.id);
        assert.equal(row.what.includes(`Phase ${'ABC'[i]} at ${['120/208', '277/480'][k]} V`), i >= 0, `${c.id} ${place}`);
      });
    }
  });

  it('four systems by voltage', () => {
    assert.deepEqual(SYSTEM_ROWS.map((r) => [r.name, ...r.phases.map((p) => p ?? '–'), r.neutral].join(' ')), [
      '120/240 V black red – white',
      '120/208 V black red blue white',
      '277/480 V brown orange yellow gray',
      '120/240 V delta black orange red white',
    ]);
  });

  it('NM-B cable: NEMA’s colors by size, two makers’ colors by cable, the amps of the 60 °C column', () => {
    assert.deepEqual([JACKETS_SINCE, JACKET_BY_SIZE, NO_JACKET_CODE_FROM], [2001, { 14: 'white', 12: 'yellow', 10: 'orange' }, '8']);
    assert.deepEqual(CABLE_ROWS.map((r) => [r.size, r.amps, ...r.cables.map((c) => `${c.name} ${c.jacket}`)].join(' ')), [
      '14 15 14/2 white 14/3 blue',
      '12 20 12/2 yellow 12/3 purple',
      '10 30 10/2 orange 10/3 pink',
      '8 40 8/2 black 8/3 black',
      '6 55 6/2 black 6/3 black',
    ]);
    for (const c of NM_CABLES) {
      const other = CERROWIRE_JACKETS[c.name];
      if (other) assert.ok(other.endsWith(c.jacket), `${c.name}: ${c.jacket} at Southwire, ${other} at Cerrowire`);
      assert.ok(c.copperIn < c.insulatedIn && c.insulatedIn * c.conductors < c.widthIn * 2.2, c.name);
    }
    for (const r of CABLE_ROWS) assert.ok(ROUTES.some((x) => x.path === r.guide), r.guide);
  });

  it('tape is enough from 4 AWG up', () => {
    assert.deepEqual(TAPE_ROWS.map((r) => `${r.size} ${r.taped ? 'tape' : 'all along'}`), ['10 all along', '8 all along', '6 all along', '4 tape', '2 tape', '1/0 tape']);
    for (let i = 1; i < TAPE_ROWS.length; i++) assert.ok(TAPE_ROWS[i].wireIn > TAPE_ROWS[i - 1].wireIn && TAPE_ROWS[i].copperIn > TAPE_ROWS[i - 1].copperIn);
  });
});

describe('every list the page belongs to', () => {
  const gates = JSON.parse(read('../scripts/gates.config.json')) as { numberTrace: { enforce: string[] }; necRefs: { enforce: string[] } };
  it('routes, gates, dates and the methodology names', () => {
    const dates = JSON.parse(read('../src/data/page-dates.json')) as Record<string, { published: string; modified: string }>;
    assert.ok(ROUTES.some((r) => r.path === ROUTE));
    assert.equal(dates[ROUTE].published, '2026-12-23');
    assert.ok(gates.numberTrace.enforce.includes(ROUTE) && gates.necRefs.enforce.includes(ROUTE));
    assert.equal(CITED_PAGE_NAMES[ROUTE], 'Wire Color Code');
  });

  it('/methodology, the registry and the page map list the page under exactly the sources it cites', () => {
    const domains = [
      'esfi-test-wires', 'iet-cord-colors', 'mfr-cerrowire-nm', 'mfr-southwire-nm', 'mfr-steel-conduit', 'nec-2026-edition', 'nec-310-16', 'nec-cable-rules', 'nec-ch9-fill', 'nec-conductor-colors',
      'nec-cord-colors', 'nec-high-leg', 'nec-phase-colors', 'nema-nm-jackets', 'niosh-2009-113', 'osha-1910-304', 'phase-color-owners', 'uh-switch-wiring', 'us-nominal-voltages',
    ];
    assert.deepEqual(METHODOLOGY_SECTIONS.filter((s) => s.citedOn.includes(ROUTE)).map((s) => s.domain).sort(), domains, '/methodology');
    assert.deepEqual(registry.filter((r) => r.pages_served.split(';').includes(ROUTE)).map((r) => r.domain).sort(), domains, 'registry');
    assert.deepEqual(pageMap.find((r) => r.slug === ROUTE)?.data_sources_all.split(';').sort(), domains, 'page map');
    for (const d of domains) assert.equal(registry.find((r) => r.domain === d)?.status, 'verified', d);
  });

  it('older pages send the reader to the part that answers', () => {
    const LINKS: [string, string][] = [
      ['guides/awg-wire-size-chart', '#romex'],
      ['guides/wire-size-for-15-amp', '#romex'],
      ['guides/wire-size-for-20-amp', '#romex'],
      ['guides/wire-size-for-30-amp', '#two-forty'],
      ['guides/wire-size-for-50-amp', '#two-forty'],
      ['guides/wire-size-for-100-amp', '#tape'],
      ['guides/single-vs-three-phase', '#three-phase'],
      ['calculators/three-phase-calculator', '#three-phase'],
      ['calculators/ground-wire-calculator', '#tape'],
      ['calculators/garage-subpanel-calculator', '#tape'],
      ['calculators/dryer-calculator', '#two-forty'],
      ['calculators/range-calculator', '#two-forty'],
      ['calculators/low-voltage-calculator', '#cords'],
    ];
    for (const [page, hash] of LINKS) {
      assert.ok(read(`../src/app/${page}/page.tsx`).includes(`href="${ROUTE}${hash}"`), page);
      assert.ok(PAGE.includes(`id="${hash.slice(1)}"`), hash);
    }
  });
});
