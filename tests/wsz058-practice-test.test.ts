// WSZ-058: the practice test. Every maker is run many hundred times: one right answer among four different ones, a reason for
// each wrong one, every value with a checked source, every code section on the site's list, no word the reader should not see. The
// right answers of the calculations are worked out here a second time from the raw tables, not with the site's calculators. The
// same name gives the same test. The states' exam facts add up.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { necRefs, textHits } from '../scripts/lib/gate-rules.mjs';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import type { TextPart } from '../src/lib/calculations/format';
import { DOMAINS, FIRST_TEST, MAKERS, SEED_PATTERN, makeQuestion, makeTest, makerById, newSeed, poolFor, scoreByTopic } from '../src/lib/calculations/practice-test';
import type { TestSettings } from '../src/lib/calculations/practice-test';
import { text } from '../src/lib/practice/build';
import { settingsFromHash, testHash } from '../src/lib/practice/settings';
import { TOPICS } from '../src/lib/practice/types';
import type { Question } from '../src/lib/practice/types';
import { ROUTES } from '../src/lib/routes';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = (name: string) => JSON.parse(read(`../data/verified/${name}.json`));
const RUNS = 400;
const samples = new Map(MAKERS.map((m) => [m.id, Array.from({ length: RUNS }, (_, i) => makeQuestion(m, `t${i}`))]));
const all = [...samples.values()].flat();
const sentences = (q: Question): TextPart[][] => [q.given, q.ask, ...q.options.map((o) => o.parts), ...q.options.flatMap((o) => (o.why ? [o.why] : [])), ...q.steps];

describe('every question', () => {
  it('has four different answers, one of them right, and says what is wrong with the others', () => {
    for (const q of all) {
      const answers = q.options.map((o) => text(o.parts));
      assert.equal(answers.length, 4, q.maker);
      assert.equal(new Set(answers).size, 4, `${q.maker}: ${answers.join(' | ')}`);
      assert.equal(q.options.filter((o) => o.why === null).length, 1, q.maker);
      assert.equal(q.options[q.right].why, null, q.maker);
      for (const o of q.options) if (o.why) assert.match(text(o.why), /^[A-Z0-9“(½¼¾].*\.$/, `${q.maker}: ${text(o.why)}`);
      assert.match(text(q.ask), /^[A-Z][^?]*\?$/, q.maker);
      assert.match(text(q.given), /^[A-Z0-9].*\.$/, `${q.maker}: ${text(q.given)}`);
      assert.ok(q.steps.length >= 1 && q.steps.length <= 4, q.maker);
      for (const s of q.steps) assert.match(text(s), /\.$/, `${q.maker}: ${text(s)}`);
    }
  });

  it('reads cleanly: no broken value, no "a 8", no doubled space, no word of ours', () => {
    for (const q of all) {
      const whole = sentences(q).map(text);
      for (const s of whole) {
        assert.doesNotMatch(s, /NaN|undefined|Infinity|null| {2}|\.\.| [,.;]/, `${q.maker}: ${s}`);
        assert.doesNotMatch(s, /\b[Aa] (8|11|18)(?!\d)|\b[Aa] (8\d|80\d|8,\d{3}|11,\d{3}|18,\d{3})(?!\d)/, `${q.maker}: ${s}`);
        assert.doesNotMatch(s, /\b[Aa]n (1[02-79]|[2-79])\b/, `${q.maker}: ${s}`);
        assert.doesNotMatch(s, /—|\$\d/, `${q.maker}: ${s}`);
        const hits = textHits(s);
        assert.deepEqual(hits.map((h: { match: string }) => h.match), [], `${q.maker}: ${s}`);
      }
    }
  });

  it('names only code sections on the site’s list', () => {
    const rows = parseCsv(read('../research/nec-sections-allowlist.csv')) as Record<string, string>[];
    const allowed = new Set(rows.filter((r) => r.status !== 'held').map((r) => r.ref.trim()));
    const articles = new Set(rows.map((r) => Number(r.ref.replace(/^Article\s+/, '').split('.')[0])));
    const missing = new Set<string>();
    let refs = 0;
    for (const q of all) for (const s of sentences(q)) for (const { ref } of necRefs(text(s), articles)) {
      refs++;
      if (!allowed.has(ref)) missing.add(`${q.maker}: ${ref}`);
    }
    assert.deepEqual([...missing], []);
    assert.ok(refs > 10_000, String(refs));
  });

  it('gives every value a checked source, and the engine names each of them', () => {
    const rows = parseCsv(read('../research/data-sources.csv')) as Record<string, string>[];
    const status = new Map(rows.map((r) => [r.domain, r.status]));
    const engines = new Set(readdirSync(new URL('../src/lib/calculations/', import.meta.url)).map((f) => f.replace(/\.ts$/, '')));
    const used = new Set<string>();
    for (const q of all) for (const s of sentences(q)) for (const p of s) if (typeof p !== 'string' && 'src' in p) used.add(p.src);
    for (const src of used) {
      if (src.startsWith('calc:')) assert.ok(engines.has(src.slice(5)), src);
      else assert.equal(status.get(src), 'verified', src);
    }
    assert.deepEqual([...used].filter((s) => !s.startsWith('calc:') && !DOMAINS.includes(s)).sort(), [], 'sources the engine does not name');
    assert.deepEqual(DOMAINS.filter((d) => !used.has(d)), [], 'sources no question uses');
  });

  it('keeps numbers with units in parts that carry a source', () => {
    // plain strings may hold sizes ("12/2"), table and section numbers, and years; a number with a unit must be a part
    for (const q of all) for (const s of sentences(q)) for (const p of s) {
      if (typeof p === 'string') assert.doesNotMatch(p, /\d ?(A|V|VA|W|kW|kVA|hp|ft|in|inches|%|°[CF]|Ω|cmil|in³)(?![A-Za-z-])/, `${q.maker}: "${p}"`);
    }
  });

  it('sends the reader to a page that exists', () => {
    const live = new Set(ROUTES.map((r) => r.path));
    for (const { learn } of [...all, ...TOPICS.map((t) => ({ learn: { href: t.href, label: t.page } }))]) {
      assert.ok(learn.href === '#numbers' || live.has(learn.href.split('#')[0]), learn.href);
      assert.ok(learn.label.length > 8);
    }
  });

  it('the right answer is not always in the same place', () => {
    const places = [0, 0, 0, 0];
    for (const q of all) places[q.right]++;
    for (const n of places) assert.ok(n / all.length > 0.14 && n / all.length < 0.38, places.join(' '));
    for (const [id, qs] of samples) {
      const most = Math.max(...[0, 1, 2, 3].map((k) => qs.filter((q) => q.right === k).length));
      assert.ok(most / RUNS < 0.8, `${id}: ${most} of ${RUNS} in one place`);
    }
  });
});

// ── the calculations, worked out again ─────────────────────────────────────────────────────────────────────────────

/** The numbers of the values in a sentence, in order. */
const values = (parts: TextPart[]): number[] => parts.flatMap((p) => (typeof p !== 'string' && 'v' in p ? [p.v] : typeof p !== 'string' && 'n' in p ? [p.n] : []));
const rightValue = (q: Question): number => values(q.options[q.right].parts)[0];
const close = (a: number, b: number, share = 1e-9) => Math.abs(a - b) <= share * Math.max(Math.abs(a), Math.abs(b));
const of = (id: string): Question[] => samples.get(id) as Question[];

describe('the right answers, worked out a second time', () => {
  const t310 = json('nec-310-16').rows as Record<string, unknown>[];
  const ratings = (json('nec-240-6-a').ratings_a as number[]).filter((x) => x >= 15);
  const up = (a: number) => ratings.find((x) => x >= a - 1e-9) as number;

  it('Ohm’s law, power and the square of the voltage', () => {
    for (const q of of('element-current')) {
      const [ohms, volts] = values(q.given);
      assert.ok(close(rightValue(q), volts / ohms));
    }
    for (const q of of('heater-on-less-voltage')) {
      const [w, rated, given] = values(q.given);
      assert.ok(close(rightValue(q), w * (given / rated) ** 2));
    }
    for (const q of of('heat-in-wires')) {
      const [ohms, amps] = values(q.given);
      assert.ok(close(rightValue(q), amps * amps * ohms));
    }
    for (const q of of('transformer-current')) {
      const [kva, volts] = values(q.given);
      assert.ok(close(rightValue(q), (kva * 1000) / volts / (/three-phase/.test(text(q.given)) ? Math.sqrt(3) : 1)));
    }
    for (const q of of('three-phase-kw')) {
      const [volts, amps, pf] = values(q.given);
      assert.ok(close(rightValue(q), (Math.sqrt(3) * volts * amps * pf) / 1000));
    }
  });

  it('resistors', () => {
    for (const q of of('parallel-ohms')) {
      const f = q.figure as { ohms: number[] };
      assert.ok(close(rightValue(q), 1 / f.ohms.reduce((a, r) => a + 1 / r, 0)));
    }
    for (const q of of('series-volts')) {
      const f = q.figure as { ohms: number[]; volts: number };
      const [ohm] = values(q.ask);
      assert.ok(close(rightValue(q), (f.volts * ohm) / f.ohms.reduce((a, r) => a + r, 0)));
    }
  });

  it('voltage drop, the longest run and the ohms of a roll from Table 8', () => {
    const rows = json('nec-ch9-table8').stranded as { size: string; cu: number; al: number }[];
    const ohms = (size: string, metal: string) => (rows.find((r) => r.size === size) as { cu: number; al: number })[metal === 'Cu' ? 'cu' : 'al'];
    for (const q of of('drop-volts')) {
      const f = q.figure as { volts: number; three: boolean; amps: number; lengthFt: number; size: string; metal: string };
      assert.ok(close(rightValue(q), ((f.three ? Math.sqrt(3) : 2) * f.amps * ohms(f.size, f.metal) * f.lengthFt) / 1000), text(q.given));
    }
    const sizeIn = (parts: TextPart[]) => (parts.find((p) => typeof p !== 'string' && 'size' in p) as { size: string }).size;
    for (const q of of('drop-length')) {
      const [volts, amps] = values(q.given);
      const three = /three-phase/.test(text(q.given));
      assert.equal(rightValue(q), Math.floor((volts * 0.03 * 1000) / ((three ? Math.sqrt(3) : 2) * amps * ohms(sizeIn(q.given), 'Cu')) + 1e-9), text(q.given));
    }
    for (const q of of('wire-ohms')) assert.ok(close(rightValue(q), (ohms(sizeIn(q.given), 'Cu') * values(q.given)[0]) / 1000));
  });

  it('box volume counted from the drawing, pull box from the drawing', () => {
    const vol: Record<string, number> = { '14': 2, '12': 2.25 };
    for (const q of of('box-volume')) {
      const f = q.figure as { cables: { size: string; conductors: number }[]; device: string | null; clamps: boolean };
      const largest = f.cables.some((c) => c.size === '12') ? '12' : '14';
      const want = f.cables.reduce((a, c) => a + c.conductors * vol[c.size], 0) + vol[largest] + (f.clamps ? vol[largest] : 0) + (f.device ? 2 * vol[f.device] : 0);
      assert.ok(close(rightValue(q), want), text(q.given));
    }
    for (const q of of('pull-box')) {
      const f = q.figure as { largestIn: number; othersIn: number[] };
      assert.equal(rightValue(q), 6 * f.largestIn + f.othersIn.reduce((a, b) => a + b, 0));
      assert.ok(f.othersIn.every((o) => o <= f.largestIn));
    }
  });

  it('motors: the wire and the breaker from the table, the overload device from the nameplate', () => {
    const flc = (q: Question) => values(q.steps[0]).slice(-1)[0];
    const m = json('nec-430-440-2023');
    const cell = (hp: string, phase: string, volts: number): number => {
      const t = phase === '3' ? { rows: m.table_430_250.induction_rows } : m.table_430_248;
      return t.rows.find((r: { hp: string }) => String(r.hp) === hp)[String(volts)];
    };
    for (const id of ['motor-wire', 'motor-breaker', 'motor-overload']) {
      for (const q of of(id)) {
        const f = q.figure as { hp: string; phase: string; volts: number; amps: number; serviceFactor: number };
        const table = cell(f.hp, f.phase, f.volts);
        assert.ok(f.amps < table, 'the nameplate shows less than the table');
        if (id !== 'motor-overload') assert.equal(flc(q), table, text(q.given));
        const want = id === 'motor-wire' ? 1.25 * table : id === 'motor-breaker' ? up(2.5 * table) : (f.serviceFactor >= 1.15 ? 1.25 : 1.15) * f.amps;
        assert.ok(close(rightValue(q), want), `${id}: ${text(q.given)} ${rightValue(q)} ${want}`);
      }
    }
    for (const q of of('motor-feeder')) {
      const hps = values(q.given).slice(0, 3);
      const amps = hps.map((hp) => cell(hp === 7.5 ? '7-1/2' : String(hp), '3', 460));
      assert.ok(close(rightValue(q), amps.reduce((a, b) => a + b, 0) + 0.25 * Math.max(...amps)));
    }
  });

  it('loads', () => {
    for (const q of of('lighting-demand')) {
      const [ft2, va] = values(q.given);
      const total = ft2 * va + 4500;
      assert.ok(close(rightValue(q), 3000 + 0.35 * (total - 3000)));
    }
    for (const q of of('fixed-appliances')) {
      const list = values(q.given);
      const sum = list.reduce((a, b) => a + b, 0);
      assert.ok(close(rightValue(q), list.length >= 4 ? 0.75 * sum : sum));
    }
    for (const q of of('optional-load')) {
      const [, general, ac] = values(q.given);
      assert.ok(close(rightValue(q), 10_000 + 0.4 * (general - 10_000) + ac));
    }
    for (const q of of('service-size')) {
      const [va] = values(q.given);
      const right = rightValue(q);
      assert.ok(right >= va / 240 && [100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400].includes(right), `${va} ${right}`);
      assert.ok(!ratings.some((x) => x >= Math.max(100, va / 240) && x < right), `${va}: ${right} is not the first`);
    }
    for (const q of of('range-demand')) {
      const [kw] = values(q.given);
      if (/one electric range/.test(text(q.given))) assert.ok(close(rightValue(q), 8 * (1 + 0.05 * Math.max(0, Math.ceil(kw - 12 - 1e-9)))), `${kw}`);
    }
    const kitchen = [0, 100, 100, 90, 80, 70, 65, 65, 65, 65];
    for (const q of of('kitchen-demand')) {
      const [total] = values(q.steps[0]).slice(-1);
      const n = values(q.steps[0])[0];
      const right = rightValue(q);
      assert.ok(close(right, (total * kitchen[n]) / 100));
      assert.ok(right >= (2 * total) / n - 1e-9, 'never below the two largest');
    }
    const apartments = json('nec-220-2023').rules.find((r: { ref: string }) => r.ref === '220.84').table as { units: string; pct: number }[];
    for (const q of of('apartment-house')) {
      const [n] = values(q.steps[1]);
      const [each] = values(q.given);
      const row = apartments.find((r) => { const [a, b] = r.units.split('–').map((x) => parseInt(x, 10)); return n >= a && n <= (b ?? (/over/.test(r.units) ? Infinity : a)); });
      assert.ok(close(rightValue(q), (n * each * (row as { pct: number }).pct) / 100), text(q.given));
    }
    for (const q of of('range-neutral')) assert.ok(close(rightValue(q), 0.7 * (values(q.steps[0])[0] as number)));
  });

  it('continuous loads, chargers, water heaters, baseboard heat, welders', () => {
    for (const q of of('breaker-for-load')) {
      const [c, n = 0] = values(q.given);
      assert.equal(rightValue(q), up(1.25 * c + n));
    }
    for (const q of of('continuous-on-breaker')) assert.ok(close(rightValue(q), 0.8 * values(q.given)[0]));
    for (const q of of('ev-charger')) assert.equal(rightValue(q), up(1.25 * values(q.given)[0]));
    for (const q of of('water-heater')) {
      const [w, v] = values(q.given);
      assert.equal(rightValue(q), up((1.25 * w) / v));
    }
    for (const q of of('welder-breaker')) assert.equal(rightValue(q), up(2 * values(q.given)[0]));
    for (const q of of('transformer-primary')) {
      const [kva, v] = values(q.given);
      assert.equal(rightValue(q), up((1.25 * kva * 1000) / (Math.sqrt(3) * v)));
    }
  });

  it('wire sizes and ampacities stand in Table 310.16', () => {
    assert.ok(t310.length > 25);
    const amp = (size: string, col: string) => Number((t310.find((r) => String(r.size) === size) as Record<string, unknown>)[col]);
    const cu75 = Object.keys(t310[5]).find((k) => /75/.test(k) && /cu/i.test(k)) as string;
    const cu60 = Object.keys(t310[5]).find((k) => /60/.test(k) && /cu/i.test(k)) as string;
    const order = t310.map((r) => String(r.size));
    for (const q of of('wire-for-load')) {
      const need = 1.25 * values(q.given)[0];
      const size = q.options[q.right].size as string;
      assert.ok(amp(size, cu75) >= need, `${need}: ${size}`);
      assert.ok(amp(order[order.indexOf(size) - 1], cu75) < need, `${need}: ${size} is not the smallest`);
    }
    for (const q of of('ac-wire')) {
      const f = q.figure as { mca: number };
      const size = q.options[q.right].size as string;
      assert.ok(amp(size, cu60) >= f.mca && (size === '14' || amp(order[order.indexOf(size) - 1], cu60) < f.mca), `${f.mca}: ${size}`);
    }
  });

  it('conduit sizes hold the wires at 40 %', () => {
    for (const id of ['conduit-size', 'conduit-count']) {
      for (const q of of(id)) {
        const wires = q.answerFigure?.wires ?? [];
        assert.ok(wires.length === 1 && wires[0].n >= 3, id);
        if (id === 'conduit-count') assert.equal(rightValue(q), wires[0].n);
      }
    }
    for (const q of of('conduit-mixed')) {
      const [nBig, big, nSmall, small, area] = values(q.steps[1]);
      assert.ok(close(nBig * big + nSmall * small, area));
      const [holds, before] = values(q.steps[2]).slice(2);
      assert.ok(holds >= area && before < area, text(q.given));
    }
  });
});

// ── the test ───────────────────────────────────────────────────────────────────────────────────────────────────────

const settings = (s: Partial<TestSettings>): TestSettings => ({ ...FIRST_TEST, ...s });
const print = (qs: Question[]) => qs.map((q) => sentences(q).map(text).join('\n')).join('\n\n');

describe('a test', () => {
  it('is the same for the same name and settings, and another for another name', () => {
    assert.equal(print(makeTest(FIRST_TEST)), print(makeTest({ ...FIRST_TEST })));
    assert.notEqual(print(makeTest(settings({ seed: 'abcdef' }))), print(makeTest(settings({ seed: 'abcdeg' }))));
    assert.equal(print(makeTest(settings({ topics: ['motors', 'loads'], seed: 'xy12' }))), print(makeTest(settings({ topics: ['loads', 'motors'], seed: 'xy12' }))));
  });

  it('has the questions asked for, no two alike, six to work out and four to look up in ten', () => {
    for (const count of [10, 25, 50]) for (const level of ['journeyman', 'master'] as const) for (const kinds of ['both', 'calc', 'code'] as const) for (let i = 0; i < 25; i++) {
      const qs = makeTest(settings({ seed: `n${i}`, count, level, kinds }));
      assert.equal(qs.length, count, `${count} ${level} ${kinds}`);
      assert.equal(new Set(qs.map((q) => `${text(q.given)}${text(q.ask)}${JSON.stringify(q.figure)}`)).size, count);
      if (kinds === 'both') assert.equal(qs.filter((q) => q.kind === 'calc').length, Math.round(count * 0.6));
      else assert.ok(qs.every((q) => q.kind === kinds));
      if (level === 'journeyman') assert.ok(qs.every((q) => q.level === 'journeyman'));
      else if (kinds !== 'code') assert.ok(qs.filter((q) => q.level === 'master').length >= Math.floor(count * (kinds === 'calc' ? 0.38 : 0.24)));
    }
  });

  it('goes through the topics before one comes back', () => {
    for (let i = 0; i < 40; i++) {
      const qs = makeTest(settings({ seed: `r${i}` }));
      const calc = qs.filter((q) => q.kind === 'calc').map((q) => q.topic);
      assert.equal(new Set(calc).size, calc.length, calc.join(' '));
      assert.ok(new Set(qs.map((q) => q.topic)).size >= 6);
    }
  });

  it('keeps to the topics chosen, and gives fewer questions rather than the same one twice', () => {
    for (const { id } of TOPICS) for (const kinds of ['both', 'calc', 'code'] as const) {
      const s = settings({ seed: 'only', topics: [id], kinds, count: 25, level: 'master' });
      if (poolFor(s).length === 0) continue;
      const qs = makeTest(s);
      assert.ok(qs.length > 0 && qs.length <= 25, `${id} ${kinds}`);
      assert.ok(qs.every((q) => q.topic === id));
      assert.equal(new Set(qs.map((q) => `${text(q.given)}${text(q.ask)}${JSON.stringify(q.figure)}`)).size, qs.length, id);
    }
  });

  it('has the ten questions that a link to one topic says, and 25 where asked', () => {
    for (const { id } of TOPICS) for (const level of ['journeyman', 'master'] as const) for (const count of [10, 25]) for (let i = 0; i < 6; i++) {
      const qs = makeTest(settings({ seed: `ten${i}`, topics: [id], level, count }));
      assert.equal(qs.length, count, `${id} ${level} ${count}`);
      assert.equal(new Set(qs.map((q) => `${text(q.given)}${text(q.ask)}${JSON.stringify(q.figure)}`)).size, count, id);
    }
  });

  it('asks chosen topics equally often, as long as they have different questions left', () => {
    for (let i = 0; i < 20; i++) {
      const qs = makeTest(settings({ seed: `even${i}`, topics: ['loads', 'motors', 'boxes'], count: 25 }));
      const n = (kind: string) => ['loads', 'motors', 'boxes'].map((t) => qs.filter((q) => q.topic === t && q.kind === kind).length);
      assert.deepEqual(n('calc'), [5, 5, 5]);
      // there are only two different look-ups on motors
      const code = n('code');
      assert.ok(code[1] === 2 && Math.abs(code[0] - code[2]) <= 2, code.join(' '));
    }
  });

  it('opens with ten topics, five of them drawn', () => {
    const qs = makeTest(FIRST_TEST);
    assert.equal(qs.length, 10);
    assert.equal(new Set(qs.map((q) => q.topic)).size, 10);
    assert.ok(qs.filter((q) => q.figure || q.answerFigure || q.options.some((o) => o.size)).length >= 5);
  });

  it('travels in a link and comes back from it', () => {
    const all = [FIRST_TEST, settings({ seed: 'ab23cd', count: 50, level: 'master', kinds: 'code', topics: ['loads', 'places'] }), settings({ seed: 'zz9999', count: 25 })];
    for (const s of all) assert.deepEqual(settingsFromHash(`#${testHash(s)}`, 'other1'), s);
    assert.equal(testHash(FIRST_TEST), 'test=45s81x');
    // a link from another page names topics only and gets a fresh test
    assert.deepEqual(settingsFromHash('#topics=motors', 'fresh2'), settings({ seed: 'fresh2', topics: ['motors'] }));
    assert.deepEqual(settingsFromHash('#topics=grounding&level=master', 'fresh2'), settings({ seed: 'fresh2', topics: ['grounding'], level: 'master' }));
    // the page's own anchors and nonsense ask for no test
    for (const h of ['', '#', '#numbers', '#exam-note-3', '#topics=', '#topics=cats', '#test=!!']) assert.equal(settingsFromHash(h, 'fresh2'), null, h);
    // unknown settings fall back
    assert.deepEqual(settingsFromHash('#test=ab23cd&n=7&level=x&kind=y&topics=cats.boxes', 'fresh2'), settings({ seed: 'ab23cd', topics: ['boxes'] }));
  });

  it('every topic of the panel is the subject of a link on the page that teaches it', () => {
    for (const { id, href } of TOPICS) {
      if (href.startsWith('#') || id === 'appliances') continue;
      const page = read(`../src/app${href}/page.tsx`);
      assert.ok(page.includes(`<PracticeLink topics={['${id}']}`), `${href} has no link to ${id}`);
    }
  });

  it('every topic has questions, and every maker a topic of the panel', () => {
    const ids = TOPICS.map((t) => t.id);
    for (const m of MAKERS) assert.ok(ids.includes(m.topic), m.id);
    for (const id of ids) assert.ok(MAKERS.filter((m) => m.topic === id).length >= 3, id);
    assert.ok(MAKERS.length >= 85, String(MAKERS.length));
    assert.equal(makerById('box-volume').topic, 'boxes');
    assert.throws(() => makerById('nothing'));
  });

  it('counts the score by topic', () => {
    const qs = makeTest(FIRST_TEST);
    const chosen = qs.map((q, i) => (i % 3 === 2 ? null : i % 2 ? q.right : (q.right + 1) % 4));
    const rows = scoreByTopic(qs, chosen);
    assert.equal(rows.reduce((a, r) => a + r.asked, 0), chosen.filter((x) => x !== null).length);
    assert.equal(rows.reduce((a, r) => a + r.right, 0), chosen.filter((x, i) => x === qs[i].right).length);
  });

  it('names new tests with letters and digits nobody confuses', () => {
    let k = 0;
    const random = () => ((k = (k * 16807 + 11) % 2147483647) % 1000) / 1000;
    for (let i = 0; i < 200; i++) {
      const s = newSeed(random);
      assert.match(s, SEED_PATTERN);
      assert.doesNotMatch(s, /[il1o0]/);
    }
  });
});
