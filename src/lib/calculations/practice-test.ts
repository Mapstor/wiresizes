// The practice test (WSZ-058, /guides/electrician-practice-test): which questions a test holds and in what order. Every question is
// made by a maker of src/lib/practice: a calculation with values picked at random and answered by the site's own calculators, or a
// look-up from the rules in src/lib/verified. The same seed and settings give the same test. DOMAINS are the sources the made-up
// values lean on; every value taken from a table carries that table's own domain.
import { LOOKUP_MAKERS } from '../practice/lookups';
import { THEORY_MAKERS } from '../practice/makers-theory';
import { WIRE_MAKERS } from '../practice/makers-wire';
import { WORK_MAKERS } from '../practice/makers-work';
import { rng, seedOf } from '../practice/rng';
import type { Rng } from '../practice/rng';
import { text } from '../practice/build';
import type { Maker } from '../practice/build';
import type { Kind, Level, Question, TopicId } from '../practice/types';

export const ENGINE_ID = 'practice-test';
export const DOMAINS = [
  'awg-geometry', 'nec-310-16', 'nec-310-15-corrections', 'nec-310-15-counting', 'nec-310-12', 'nec-cable-rules', 'nec-110-14c', 'nec-240-ocpd', 'nec-240-4-d',
  'nec-250-grounding', 'nec-314-16-box-fill', 'nec-ch9-fill', 'nec-ch9-table4', 'nec-ch9-t8-t9', 'nec-210-19-note', 'nec-300-5-burial', 'nec-continuous-load',
  'nec-220-load-calcs', 'nec-2026-edition', 'nec-430-flc', 'nec-430-circuits', 'nec-551-rv-demand', 'nec-625-ev', 'nec-630-welders', 'nec-440-hvac',
  'nec-feeders-outbuildings', 'nec-high-leg', 'phase-color-owners', 'nec-outlet-rules', 'nec-working-space', 'nec-ground-rods', 'nec-nm-support', 'nec-emt-pull-box',
  'nec-wiring-holes', 'nec-service-taps', 'nec-transformer-switch', 'nec-appliance-circuits',
];

export const MAKERS: Maker[] = [...THEORY_MAKERS, ...WIRE_MAKERS, ...WORK_MAKERS, ...LOOKUP_MAKERS];
if (new Set(MAKERS.map((m) => m.id)).size !== MAKERS.length) throw new Error('practice-test: two makers share a name');

export type KindChoice = Kind | 'both';
export interface TestSettings {
  /** Four to eight letters or digits; the test's name in a link. */
  seed: string;
  count: number;
  kinds: KindChoice;
  level: Level;
  /** Empty: all topics. */
  topics: TopicId[];
}

export const COUNTS = [10, 25, 50] as const;
/** The test the page opens with, the same for every visitor and every crawler. */
export const FIRST_TEST: TestSettings = { seed: 'start', count: 10, kinds: 'both', level: 'journeyman', topics: [] };

/** Of ten mixed questions six are worked out and four looked up. */
const CALC_SHARE = 0.6;
/** Of a master test, the share of questions no journeyman test asks, where the topics have them. */
const MASTER_SHARE = 0.4;

const TRIES = 400;

/** One question of a maker, the same for the same name. */
export function makeQuestion(maker: Maker, name: string): Question {
  const r = rng(seedOf(name));
  for (let k = 0; k < TRIES; k++) {
    const q = maker.make(r);
    if (q) return q;
  }
  throw new Error(`practice-test: ${maker.id} found no question for "${name}"`);
}

export function makerById(id: string): Maker {
  const m = MAKERS.find((x) => x.id === id);
  if (!m) throw new Error(`practice-test: no maker ${id}`);
  return m;
}

/** The makers a test may draw from. */
export function poolFor(s: Pick<TestSettings, 'kinds' | 'level' | 'topics'>): Maker[] {
  return MAKERS.filter(
    (m) => (s.kinds === 'both' || m.kind === s.kinds) && (s.level === 'master' || m.level === 'journeyman') && (s.topics.length === 0 || s.topics.includes(m.topic)),
  );
}

const wording = (q: Question) => `${text(q.given)} ${text(q.ask)} ${JSON.stringify(q.figure)}`;

/** Deals makers, each as likely as the next, with no topic twice until none is left without one. A maker without a new question is taken out. */
function dealer(r: Rng, makers: Maker[]) {
  let left = [...makers];
  let deck: Maker[] = [];
  const dealt = new Set<TopicId>();
  return {
    next(): Maker | null {
      if (left.length === 0) return null;
      deck = deck.filter((m) => left.includes(m));
      if (deck.length === 0) deck = r.shuffle(left);
      let k = deck.findIndex((m) => !dealt.has(m.topic));
      if (k < 0) {
        dealt.clear();
        k = 0;
      }
      const [m] = deck.splice(k, 1);
      dealt.add(m.topic);
      return m;
    },
    drop(m: Maker) {
      left = left.filter((x) => x !== m);
    },
  };
}

/**
 * The questions of a test, no two alike. Calculations and look-ups alternate in a mixed one. Fewer than `count` come back when the
 * settings leave too few different questions (look-ups about motors, for one).
 */
export function makeTest(s: TestSettings): Question[] {
  const r = rng(seedOf(`${s.seed}:${s.count}:${s.kinds}:${s.level}:${[...s.topics].sort().join(',')}`));
  const pool = poolFor(s);
  const seen = new Set<string>();
  const fresh = (m: Maker, slot: string): Question | null => {
    for (let k = 0; k < 24; k++) {
      const q = makeQuestion(m, `${s.seed}:${slot}:${m.id}:${k}`);
      if (seen.has(wording(q))) continue;
      seen.add(wording(q));
      return q;
    }
    return null;
  };

  const kinds = (['calc', 'code'] as Kind[]).filter((k) => pool.some((m) => m.kind === k));
  const calc = kinds.length === 2 ? Math.round(s.count * CALC_SHARE) : kinds[0] === 'calc' ? s.count : 0;
  const drawn = kinds.map((k) => {
    const n = k === 'calc' ? calc : s.count - calc;
    const ofKind = pool.filter((m) => m.kind === k);
    const hard = ofKind.filter((m) => m.level === 'master');
    const plain = ofKind.filter((m) => m.level !== 'master');
    const wanted = hard.length === 0 ? 0 : plain.length === 0 ? n : Math.round(n * MASTER_SHARE);
    const list: Question[] = [];
    for (const [makers, until] of [[hard, wanted], [plain.length ? plain : hard, n], [ofKind, n]] as [Maker[], number][]) {
      const d = dealer(r, makers);
      while (list.length < until) {
        const m = d.next();
        if (!m) break;
        const q = fresh(m, `${k}${list.length}`);
        if (q) list.push(q);
        else d.drop(m);
      }
    }
    return wanted ? r.shuffle(list) : list;
  });

  // calculations and look-ups in turn, in the proportion they were drawn
  const sizes = drawn.map((x) => x.length);
  const out: Question[] = [];
  while (drawn.some((x) => x.length)) {
    const k = drawn.length === 1 ? 0 : drawn[0].length * sizes[1] >= drawn[1].length * sizes[0] && drawn[0].length ? 0 : drawn[1].length ? 1 : 0;
    out.push(drawn[k].shift() as Question);
  }
  return out;
}

/** The answers right so far, by topic, in the order of the test. */
export function scoreByTopic(questions: Question[], chosen: (number | null)[]): { topic: TopicId; right: number; asked: number }[] {
  const out: { topic: TopicId; right: number; asked: number }[] = [];
  questions.forEach((q, i) => {
    if (chosen[i] === null || chosen[i] === undefined) return;
    let row = out.find((x) => x.topic === q.topic);
    if (!row) out.push((row = { topic: q.topic, right: 0, asked: 0 }));
    row.asked += 1;
    if (chosen[i] === q.right) row.right += 1;
  });
  return out;
}

const SEED_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const SEED_PATTERN = /^[a-z0-9]{4,8}$/;
/** A name for a new test from a random number source; six letters and digits without the ones that look alike. */
export function newSeed(random: () => number): string {
  return Array.from({ length: 6 }, () => SEED_LETTERS[Math.floor(random() * SEED_LETTERS.length)]).join('');
}
