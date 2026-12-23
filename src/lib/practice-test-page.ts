// What /guides/electrician-practice-test shows around the test (WSZ-058): the worked problems, the exam facts of 20 states, Texas's
// results by topic and the tables worth finding fast. The numbers worth knowing by heart are in exam-numbers.ts. Every value comes
// from src/lib/verified or one of the site's calculators; the page types none.
import { FIRST_TEST, MAKERS, makeQuestion, makeTest, makerById } from '@/lib/calculations/practice-test';
import { pct, size } from '@/lib/practice/build';
import type { ExamFacts } from '@/lib/practice/facts';
import { TOPICS } from '@/lib/practice/types';
import type { Question, TopicId } from '@/lib/practice/types';
import {
  CALIFORNIA_DOMAIN,
  CALIFORNIA_PASS,
  EXAMS_DOMAIN,
  MASTER_EXAMS,
  STATE_EXAMS,
  TEXAS_DOMAIN,
  TEXAS_MEAN,
  TEXAS_PASS,
  TEXAS_REPORT,
  TEXAS_TOPICS,
  stateExam,
} from '@/lib/verified/electrician-exams';
import type { StateExam } from '@/lib/verified/electrician-exams';

// ── The test ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const FIRST_QUESTIONS = makeTest(FIRST_TEST);

/** How many kinds of questions there are. */
export const KINDS = {
  all: MAKERS.length,
  calc: MAKERS.filter((m) => m.kind === 'calc').length,
  code: MAKERS.filter((m) => m.kind === 'code').length,
  master: MAKERS.filter((m) => m.level === 'master').length,
};

export interface Problem {
  id: string;
  title: string;
  q: Question;
  topic: TopicId;
  /** "Ohm's law", as the topic is called in "Ten more on …". */
  name: string;
}

/** One problem per topic, and three-phase power, with values an electrician meets: the name behind each picks them. */
export const PROBLEMS: Problem[] = (
  [
    // side by side on a wide screen, so each pair is about as high
    ['series-volts', 'worked-6', 'Ohm’s law, a series circuit'],
    ['drop-volts', 'worked-8', 'Voltage drop'],
    ['ampacity-corrected', 'worked-1', 'Wire ampacity with heat and bundling'],
    ['breaker-for-load', 'worked-5', 'Breaker size'],
    ['pull-box', 'worked-1', 'Pull box'],
    ['motor-breaker', 'worked-4', 'Motor breaker'],
    ['lighting-demand', 'worked-5', 'Load calculation'],
    ['ground-upsized', 'worked-11', 'Ground wire for upsized wires'],
    ['three-phase-kw', 'worked-2', 'Three-phase power'],
    ['conduit-mixed', 'worked-1', 'Conduit fill'],
    ['water-heater', 'worked-12', 'Water heater circuit'],
    ['working-depth', 'worked-11', 'Code look-up, working space'],
  ] as const
).map(([maker, name, title]) => {
  const q = makeQuestion(makerById(maker), name);
  const topic = TOPICS.find((t) => t.id === q.topic);
  if (!topic) throw new Error(`practice test page: no topic of ${maker}`);
  return { id: `problem-${maker}`, title, q, topic: q.topic, name: topic.name };
});

// ── The exams ──────────────────────────────────────────────────────────────────────────────────────────────────────

const marks = [...new Set(STATE_EXAMS.map((s) => s.passPct))].sort((a, b) => a - b);
if (marks.length !== 2) throw new Error('practice test page: the states no longer ask for one of two pass marks');
const askFor = (p: number) => STATE_EXAMS.filter((s) => s.passPct === p).length;
const byPace = [...STATE_EXAMS].sort((a, b) => a.pace - b.pace);
const byLength = [...STATE_EXAMS].sort((a, b) => a.questions - b.questions);

export const EXAM_FACTS: ExamFacts = {
  states: STATE_EXAMS.length,
  low: { pct: marks[0], states: askFor(marks[0]) },
  high: { pct: marks[1], states: askFor(marks[1]) },
  fastest: { state: byPace[0].state, minutes: byPace[0].pace },
  domain: EXAMS_DOMAIN,
};
export const LONGEST = byLength[byLength.length - 1];
export const SHORTEST = byLength[0];
export const SLOWEST = byPace[byPace.length - 1];

/** "4:25" for 265 minutes. */
export const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

export interface ExamRow extends StateExam {
  /** The mark of its footnote, or null. */
  mark: number | null;
}
let marked = 0;
export const EXAM_ROWS: ExamRow[] = STATE_EXAMS.map((s) => ({ ...s, mark: s.note ? ++marked : null }));

/** The editions the 20 exams use, newest first: the states whose papers name one edition. The page names the other three itself. */
export const EDITIONS = (['2026', '2023', '2020'] as const).map((edition) => ({
  edition,
  states: STATE_EXAMS.filter((s) => s.nec.length === 1 && s.nec[0] === edition).map((s) => s.state),
}));
if (STATE_EXAMS.filter((s) => s.nec.length !== 1).map((s) => `${s.code}:${s.nec.join('/')}`).join() !== 'AR:2023/2026,CT:2020/2023,OR:') {
  throw new Error('practice test page: other states than Arkansas, Connecticut and Oregon have two editions or none');
}

/** How many of the states give three to four hours. */
export const THREE_TO_FOUR_HOURS = STATE_EXAMS.filter((s) => s.minutes >= 180 && s.minutes <= 240).length;

export const MASTERS = MASTER_EXAMS.map((m) => {
  const j = stateExam(m.code);
  if (!j) throw new Error(`practice test page: no journeyman exam for ${m.code}`);
  return { ...m, journeyman: { questions: j.questions, minutes: j.minutes } };
}).sort((a, b) => a.state.localeCompare(b.state));
/** How many more questions the shortest and the longest step up brings. */
export const MASTER_MORE = [Math.min(...MASTERS.map((m) => m.questions - m.journeyman.questions)), Math.max(...MASTERS.map((m) => m.questions - m.journeyman.questions))];

/** The topics of this test that match a topic of the Texas exam. */
const TEXAS_PRACTICE: Record<string, TopicId[]> = {
  'Electrical theory': ['theory'],
  'EV chargers and solar': ['appliances'],
  'Conduit and boxes': ['conduit', 'boxes'],
  'Branch circuits and conductors': ['wire', 'breakers'],
  'Appliances, heating and air conditioning': ['appliances'],
  'Services, grounding and transformers': ['grounding', 'loads'],
  'Motors and generators': ['motors'],
  'Control devices and disconnects': ['motors', 'places'],
  Feeders: ['loads', 'drop'],
  'RV parks, marinas and special equipment': ['loads'],
};
export const TEXAS_ROWS = TEXAS_TOPICS.map((t) => {
  const practice = TEXAS_PRACTICE[t.topic];
  if (!practice) throw new Error(`practice test page: no topics for ${t.topic}`);
  return { ...t, practice };
});
/** The four topics that cost first-time candidates the most points: how many of the questions they hold, and of the points lost. */
const costly = [...TEXAS_TOPICS].sort((a, b) => b.max - b.mean - (a.max - a.mean)).slice(0, 4);
if (costly.map((t) => t.topic).join('; ') !== 'Services, grounding and transformers; Branch circuits and conductors; RV parks, marinas and special equipment; Feeders') {
  throw new Error('practice test page: the topics that cost the most points in Texas changed');
}
export const TEXAS = {
  domain: TEXAS_DOMAIN,
  costly: {
    questions: costly.reduce((n, t) => n + t.max, 0),
    lostPct: (100 * costly.reduce((n, t) => n + t.max - t.mean, 0)) / (TEXAS_MEAN.max - TEXAS_MEAN.mean),
  },
  pass: TEXAS_PASS,
  mean: TEXAS_MEAN,
  /** Right answers that pass the calculations part. */
  needed: Math.ceil((TEXAS_MEAN.max * (stateExam('TX')?.passPct ?? NaN)) / 100),
  url: TEXAS_REPORT.url,
};
export const CALIFORNIA = { domain: CALIFORNIA_DOMAIN, ...CALIFORNIA_PASS };
