// The practice test (WSZ-058): what a question is. Questions are made, not stored: a maker picks values, asks the site's own
// calculators for the answer and builds the wrong answers from the usual mistakes, so each of them can say what went wrong. All text
// is in text parts, so every number keeps its source on the screen, in print and in the prerendered page.
import type { TextPart } from '../calculations/format';
import type { SizeKey } from '../verified/awg';

export type Level = 'journeyman' | 'master';
/** Worked out with numbers, or looked up in the code. */
export type Kind = 'calc' | 'code';

export type TopicId = 'theory' | 'wire' | 'drop' | 'breakers' | 'grounding' | 'boxes' | 'conduit' | 'loads' | 'motors' | 'appliances' | 'places';

/** A wire of the drawing of a box. */
export interface CableIn {
  size: SizeKey;
  /** Insulated conductors in the cable; a bare ground comes with each. */
  conductors: 2 | 3;
}

/** What a question shows beside its text. Every number in a drawing carries its source like the text does. */
export type Figure =
  | { kind: 'nameplate'; hp: string; phase: '1' | '3'; volts: number; amps: number; serviceFactor: number }
  | { kind: 'circuit'; wiring: 'series' | 'parallel'; volts: number; ohms: number[] }
  | { kind: 'box'; cables: CableIn[]; device: SizeKey | null; clamps: boolean }
  | { kind: 'pull-box'; largestIn: number; othersIn: number[] }
  | { kind: 'run'; volts: number; three: boolean; amps: number; lengthFt: number; size: SizeKey; metal: 'Cu' | 'Al' }
  | { kind: 'ac-plate'; mca: number; mocp: number };

/** What the worked answer shows. */
export type AnswerFigure = { kind: 'conduit'; racewayId: string; trade: string; typeId: string; wires: { size: SizeKey; n: number }[] };

export interface Option {
  parts: TextPart[];
  /** The mistake that leads here; null on the right answer. */
  why: TextPart[] | null;
  /** A wire size: drawn to scale beside the text, in its metal. */
  size?: SizeKey;
  aluminum?: boolean;
}

export interface Question {
  /** The maker's name; one maker makes many questions. */
  maker: string;
  topic: TopicId;
  kind: Kind;
  level: Level;
  /** The situation, and the question itself. */
  given: TextPart[];
  ask: TextPart[];
  figure: Figure | null;
  options: Option[];
  /** The index of the right answer. */
  right: number;
  /** The way to the right answer, step by step. */
  steps: TextPart[][];
  answerFigure: AnswerFigure | null;
  /** The page of this site that teaches it. */
  learn: { href: string; label: string };
}

export interface Topic {
  id: TopicId;
  /** The name on the panel's directory and in the results. */
  name: string;
  /** The page to read when the topic went wrong. */
  href: string;
  page: string;
}

export const TOPICS: Topic[] = [
  { id: 'theory', name: 'Ohm’s law', href: '/calculators/ohms-law-calculator', page: 'Ohm’s law calculator' },
  { id: 'wire', name: 'Wire size', href: '/guides/nec-table-310-16', page: 'Table 310.16 with worked problems' },
  { id: 'drop', name: 'Voltage drop', href: '/guides/voltage-drop-formula', page: 'Voltage drop formula' },
  { id: 'breakers', name: 'Breakers', href: '/calculators/circuit-breaker-calculator', page: 'Breaker size calculator' },
  { id: 'grounding', name: 'Grounding', href: '/calculators/ground-wire-calculator', page: 'Ground wire size calculator' },
  { id: 'boxes', name: 'Boxes', href: '/calculators/box-fill-calculator', page: 'Box fill calculator' },
  { id: 'conduit', name: 'Conduit', href: '/guides/conduit-fill-chart', page: 'Conduit fill chart' },
  { id: 'loads', name: 'Loads', href: '/calculators/residential-load-calculator', page: 'Residential load calculator' },
  { id: 'motors', name: 'Motors', href: '/calculators/horsepower-to-amps-calculator', page: 'Motor amps by horsepower' },
  { id: 'appliances', name: 'Appliances', href: '/guides/wire-size-for-30-amp', page: 'Wire for 30 amp circuits' },
  { id: 'places', name: 'Distances', href: '#numbers', page: 'Numbers worth knowing by heart' },
];

export function topic(id: TopicId): Topic {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw new Error(`practice: no topic ${id}`);
  return t;
}
