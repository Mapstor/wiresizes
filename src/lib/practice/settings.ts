// The practice test's settings, its link and its score (WSZ-058): what the page needs before any question is made, so the tool
// can load without the makers and their tables. src/lib/calculations/practice-test.ts deals the questions.
import { TOPICS } from './types';
import type { Kind, Level, Question, TopicId } from './types';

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
/** The test the page opens with, the same for every visitor and every crawler: ten topics, five of them with a drawing. */
export const FIRST_TEST: TestSettings = { seed: '45s81x', count: 10, kinds: 'both', level: 'journeyman', topics: [] };

const SEED_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const SEED_PATTERN = /^[a-z0-9]{4,8}$/;
/** A name for a new test from a random number source; six letters and digits without the ones that look alike. */
export function newSeed(random: () => number): string {
  return Array.from({ length: 6 }, () => SEED_LETTERS[Math.floor(random() * SEED_LETTERS.length)]).join('');
}

export function sameTest(a: TestSettings, b: TestSettings): boolean {
  return a.seed === b.seed && a.count === b.count && a.kinds === b.kinds && a.level === b.level && [...a.topics].sort().join() === [...b.topics].sort().join();
}

/** The part of a link after the #, so that no test is a page of its own: "test=45s81x&n=25&level=master". */
export function testHash(s: TestSettings): string {
  const p = [`test=${s.seed}`];
  if (s.count !== FIRST_TEST.count) p.push(`n=${s.count}`);
  if (s.level !== 'journeyman') p.push(`level=${s.level}`);
  if (s.kinds !== 'both') p.push(`kind=${s.kinds}`);
  if (s.topics.length) p.push(`topics=${s.topics.join('.')}`);
  return p.join('&');
}

/**
 * The settings a link asks for, or null when it asks for no test. "#topics=motors" (from another page of the site) names topics but
 * no test: it gets the seed passed in. Anything unknown falls back to the usual setting.
 */
export function settingsFromHash(hash: string, seed: string): TestSettings | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const topics = (p.get('topics') ?? '').split('.').filter((t): t is TopicId => TOPICS.some((x) => x.id === t));
  const named = p.get('test') ?? '';
  if (!SEED_PATTERN.test(named) && topics.length === 0) return null;
  const n = Number(p.get('n'));
  const kind = p.get('kind');
  return {
    seed: SEED_PATTERN.test(named) ? named : seed,
    count: (COUNTS as readonly number[]).includes(n) ? n : FIRST_TEST.count,
    level: p.get('level') === 'master' ? 'master' : 'journeyman',
    kinds: kind === 'calc' || kind === 'code' ? kind : 'both',
    topics,
  };
}

export type Chosen = (number | null)[];

/** The answers right so far, by topic, in the order of the test. */
export function scoreByTopic(questions: Question[], chosen: Chosen): { topic: TopicId; right: number; asked: number }[] {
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
