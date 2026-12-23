// The parts every question maker shares (WSZ-058): values with their sources, and the four answers. A wrong answer that reads like
// the right one, or like another wrong one, is dropped; a question with fewer than four different answers is thrown away and the
// maker tries other values.
import { awgRow, formatSize, kcmilRow } from '../verified/awg';
import type { Material, SizeKey } from '../verified/awg';
import { TABLE_310_16_SIZES } from '../verified/nec-310-16';
import { indefiniteArticle, materialName, partsText } from '../calculations/format';
import type { NumberPart, SizePart, TextPart, UnitSymbol, ValueFormat, ValuePart } from '../calculations/format';
import type { Rng } from './rng';
import type { AnswerFigure, Figure, Kind, Level, Option, Question, TopicId } from './types';

/** The source of the values a question makes up. */
export const GIVEN = 'calc:practice-test';

export const val = (v: number, unit: UnitSymbol, src: string = GIVEN, format?: ValueFormat): ValuePart => ({ v, unit, src, format });
export const num = (n: number, src: string = GIVEN, format?: ValueFormat): NumberPart => ({ n, src, format });
export const amps = (v: number, src: string = GIVEN): ValuePart => val(v, 'A', src, Number.isInteger(v) ? undefined : { upTo: 2 });
export const volts = (v: number, src: string = GIVEN): ValuePart => val(v, 'V', src);
export const pct = (v: number, src: string = GIVEN): ValuePart => val(v, '%', src);
export const feet = (v: number, src: string = GIVEN): ValuePart => val(v, 'ft', src, Number.isInteger(v) ? undefined : { fraction: true });
export const inches = (v: number, src: string = GIVEN): ValuePart => val(v, 'in', src, Number.isInteger(v) ? undefined : { fraction: true });
/** Inches in a sentence: "24 inches", "¾ inch". The answers keep the short "24 in". */
export const inchesLong = (v: number, src: string = GIVEN): ValuePart => val(v, v > 1 ? 'inches' : 'inch', src, Number.isInteger(v) ? undefined : { fraction: true });
/** The same before a noun: "a 24 inch conduit". */
export const inchSize = (v: number, src: string = GIVEN): ValuePart => val(v, 'inch', src, Number.isInteger(v) ? undefined : { fraction: true });
/** "120/240 V". */
export const twoVolts = (a: number, b: number, src: string = GIVEN): TextPart[] => [num(a, src), '/', volts(b, src)];
/** "a, b and c". */
export const listed = (parts: TextPart[][]): TextPart[] => parts.flatMap((p, k): TextPart[] => [...(k === 0 ? [] : [k === parts.length - 1 ? ' and ' : ', ']), ...p]);
export const size = (s: SizeKey): SizePart => ({ size: s });
export const metal = (m: Material): string => materialName(m);

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** A count below a hundred in words, so that it never runs into a wire size ("thirteen 10 AWG wires"). */
export const word = (n: number): string => {
  if (!Number.isInteger(n) || n < 0 || n > 99) throw new Error(`practice: no word for ${n}`);
  return WORDS[n] ?? `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${WORDS[n % 10]}` : ''}`;
};
export const Word = (n: number): string => {
  const w = word(n);
  return w[0].toUpperCase() + w.slice(1);
};

/** An answer before it is checked against the others. `key` orders the answers and tells them apart. */
export interface Answer {
  key: number;
  parts: TextPart[];
  why?: TextPart[];
  size?: SizeKey;
  aluminum?: boolean;
}

export const text = (parts: TextPart[]): string => partsText(parts, formatSize);

/** A number as an answer. */
export function number(v: number, unit: UnitSymbol, format: ValueFormat | undefined, why?: TextPart[], src: string = GIVEN): Answer {
  return { key: v, parts: [val(v, unit, src, format)], why };
}
/** A wire size as an answer, drawn to scale beside the text. */
export function wire(s: SizeKey, m: Material | null, why?: TextPart[]): Answer {
  return { key: sizeRank(s), parts: m ? [size(s), ` ${metal(m)}`] : [size(s)], why, size: s, aluminum: m === 'Al' };
}
/** Words as an answer; `key` only tells it from the others. */
export function words(parts: TextPart[] | string, why?: TextPart[]): Answer {
  return { key: NaN, parts: typeof parts === 'string' ? [parts] : parts, why };
}

const ORDER = TABLE_310_16_SIZES;
export function sizeRank(s: SizeKey): number {
  const k = ORDER.indexOf(s);
  if (k < 0 || (!awgRow(s) && !kcmilRow(s))) throw new Error(`practice: no size ${s}`);
  return k;
}
/** The size `steps` places up or down the table's list, or null past its ends. */
export function sizeStep(s: SizeKey, steps: number): SizeKey | null {
  return ORDER[sizeRank(s) + steps] ?? null;
}

export interface Draft {
  maker: string;
  topic: TopicId;
  kind: Kind;
  level?: Level;
  given: TextPart[];
  ask: TextPart[];
  figure?: Figure | null;
  answerFigure?: AnswerFigure | null;
  steps: TextPart[][];
  learn: { href: string; label: string };
}

/** Worked-out numbers closer than this share of each other are not offered side by side: rounding must not decide. */
const GAP = 0.025;

function apart(a: Answer, b: Answer, kind: Kind): boolean {
  if (text(a.parts) === text(b.parts)) return false;
  if (kind === 'code' || a.size !== undefined || Number.isNaN(a.key) || Number.isNaN(b.key)) return true;
  return Math.abs(a.key - b.key) > GAP * Math.max(Math.abs(a.key), Math.abs(b.key));
}

/** "a" or "an" before a number that follows it as a part of its own: "An 80 A breaker", "an 8 AWG wire". */
function articles(parts: TextPart[]): TextPart[] {
  return parts.map((p, k) => {
    const next = parts[k + 1];
    if (typeof p !== 'string' || next === undefined || typeof next === 'string' || !/(^|[\s“(])[Aa] $/.test(p)) return p;
    return indefiniteArticle(text([next])) === 'an' ? `${p.slice(0, -1)}n ` : p;
  });
}

/** Three wrong answers out of a list, by place, for lists of up to eight. */
function triples(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) out.push([i, j, k]);
  return out;
}

/**
 * The question, or null when no three wrong answers differ from the right one and from each other. Numbers and sizes stand in
 * order, smallest first, so which three wrong answers are taken decides where the right one stands: a place is drawn first, among
 * those the list can give, and then the likeliest mistakes for it (a maker lists the likeliest first). Words are shuffled.
 */
export function question(r: Rng, draft: Draft, right: Answer, wrong: (Answer | null)[]): Question | null {
  const pool = wrong.filter((w): w is Answer => w !== null && w.why !== undefined && apart(right, w, draft.kind)).slice(0, 8);
  const inWords = [right, ...pool].some((x) => Number.isNaN(x.key));
  const byPlace = new Map<number, [number, number, number][]>();
  for (const pick of triples(pool.length)) {
    const [a, b, c] = pick.map((k) => pool[k]);
    if (!apart(a, b, draft.kind) || !apart(a, c, draft.kind) || !apart(b, c, draft.kind)) continue;
    const place = inWords ? 0 : pick.filter((k) => pool[k].key < right.key).length;
    byPlace.set(place, [...(byPlace.get(place) ?? []), pick]);
  }
  if (byPlace.size === 0) return null;
  const picks = byPlace.get(r.pick([...byPlace.keys()].sort())) as [number, number, number][];
  const likeliest = picks.sort((x, y) => x[0] + x[1] + x[2] - (y[0] + y[1] + y[2])).slice(0, 3);
  const all = [right, ...r.pick(likeliest).map((k) => pool[k])];
  const listed = inWords ? r.shuffle(all) : [...all].sort((a, b) => a.key - b.key);
  const options: Option[] = listed.map((a) => ({ parts: a.parts, why: a === right ? null : articles(a.why as TextPart[]), ...(a.size ? { size: a.size } : {}), ...(a.size && a.aluminum ? { aluminum: true } : {}) }));
  return {
    maker: draft.maker,
    topic: draft.topic,
    kind: draft.kind,
    level: draft.level ?? 'journeyman',
    given: articles(draft.given),
    ask: articles(draft.ask),
    figure: draft.figure ?? null,
    options,
    right: listed.indexOf(right),
    steps: draft.steps.map(articles),
    answerFigure: draft.answerFigure ?? null,
    learn: draft.learn,
  };
}

export interface Maker {
  id: string;
  topic: TopicId;
  kind: Kind;
  level: Level;
  make: (r: Rng) => Question | null;
}

export function maker(id: string, topic: TopicId, kind: Kind, make: (r: Rng, head: Pick<Draft, 'maker' | 'topic' | 'kind' | 'level'>) => Question | null, level: Level = 'journeyman'): Maker {
  return { id, topic, kind, level, make: (r) => make(r, { maker: id, topic, kind, level }) };
}
