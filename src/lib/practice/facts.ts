// What the end of a practice test compares with (WSZ-058): passed from the page, so the tool doesn't carry the exam bulletins' data.
export interface ExamFacts {
  /** How many states' exams the page lists. */
  states: number;
  /** The two pass marks they ask for, percent, and how many ask for each. */
  low: { pct: number; states: number };
  high: { pct: number; states: number };
  /** The exam with the least time for a question. */
  fastest: { state: string; minutes: number };
  domain: string;
}
