// data/verified/electrician-exams.json (WSZ-058): the journeyman electrician exams of 20 states as their own bulletins describe
// them (registry domain state-exam-bulletins, one link per state), Texas's published results by topic (tdlr-exam-results) and
// California's pass rates (dir-exam-results).
import data from '../../../data/verified/electrician-exams.json';

if (data.status !== 'verified') throw new Error('electrician-exams.json: not verified');

export const EXAMS_DOMAIN = data.domain;
export const TEXAS_DOMAIN = data.texas.domain;
export const CALIFORNIA_DOMAIN = data.california.domain;

export interface ExamPart {
  /** Null where the exam has one part. */
  name: string | null;
  questions: number;
  minutes: number;
}

export interface StateExam {
  code: string;
  state: string;
  license: string;
  parts: ExamPart[];
  passPct: number;
  /** Editions of the NEC the exam uses; empty where the state's papers do not say. */
  nec: string[];
  url: string;
  note: string | null;
  questions: number;
  minutes: number;
  /** Minutes for one question. */
  pace: number;
}

const total = (parts: ExamPart[], key: 'questions' | 'minutes') => parts.reduce((sum, p) => sum + p[key], 0);

export const STATE_EXAMS: StateExam[] = data.states.map((s) => {
  const questions = total(s.parts, 'questions');
  const minutes = total(s.parts, 'minutes');
  return { code: s.code, state: s.state, license: s.license, parts: s.parts, passPct: s.pass_pct, nec: s.nec, url: s.url, note: s.note, questions, minutes, pace: minutes / questions };
});
if (STATE_EXAMS.length !== 20 || new Set(STATE_EXAMS.map((s) => s.code)).size !== 20) throw new Error('electrician-exams.json: expected 20 states');

export function stateExam(code: string): StateExam | null {
  return STATE_EXAMS.find((s) => s.code === code) ?? null;
}

export interface MasterExam {
  code: string;
  state: string;
  questions: number;
  minutes: number;
  passPct: number;
}
export const MASTER_EXAMS: MasterExam[] = data.masters.map((m) => ({
  code: m.code,
  state: stateExam(m.code)?.state ?? m.code,
  questions: total(m.parts, 'questions'),
  minutes: total(m.parts, 'minutes'),
  passPct: m.pass_pct,
}));

const passed = (rows: number[][]) => {
  const [won, sat] = rows.reduce(([a, b], [p, n]) => [a + p, b + n], [0, 0]);
  return { passed: won, attempts: sat, pct: (100 * won) / sat };
};

/** Texas, journeyman, September 2025 to March 2026: all attempts, first ones and repeats together. */
export const TEXAS_PASS = {
  calculations: passed(data.texas.attempts.calculations),
  knowledge: passed(data.texas.attempts.knowledge),
};
export const TEXAS_REPORT = { url: data.texas.url, document: data.texas.document };

export interface TopicScore {
  topic: string;
  /** Scored questions on the topic. */
  max: number;
  /** Mean score of candidates on their first try. */
  mean: number;
  pct: number;
}
/** The calculations part, first-time candidates, best topic first. */
export const TEXAS_TOPICS: TopicScore[] = (data.texas.first_time.calculations.topics as [string, string, number, number][])
  .map(([, topic, max, mean]) => ({ topic, max, mean, pct: (100 * mean) / max }))
  .sort((a, b) => b.pct - a.pct);
export const TEXAS_MEAN = { max: data.texas.first_time.calculations.total_max, mean: data.texas.first_time.calculations.total_mean };

export const CALIFORNIA_PASS = {
  year: data.california.year,
  attempts: data.california.general.attempts,
  firstPct: data.california.general.first_time_pct,
  repeatPct: data.california.general.repeat_pct,
  url: data.california.url,
};
