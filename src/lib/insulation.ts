// What insulation and cable jackets look like (WSZ-057, D-63; DESIGN.md "The Insulation Rule"): a drawn wire or cable wears its
// real color, and only there; the color's name always stands beside it in words. Shared by the wire color guide's drawings,
// the wire chips in its tables and scripts/render-chart-pictures.mjs, so a red wire is the same red everywhere. Pure.
export type Insulation =
  | 'black'
  | 'red'
  | 'blue'
  | 'light-blue'
  | 'brown'
  | 'orange'
  | 'yellow'
  | 'purple'
  | 'pink'
  | 'white'
  | 'gray'
  | 'green'
  | 'green-yellow'
  | 'white-stripe'
  | 'bare';

export interface InsulationTone {
  fill: string;
  /** The outline, a darker step of the same color, so white and yellow hold on white paper. */
  rim: string;
  /** The outline on ink, where the dark colors would drown. */
  rimOnInk: string;
  /** A stripe along the wire. */
  stripe?: string;
}

/** Bare copper wears the metal's own colors (DESIGN.md "Cut Copper"). */
export const COPPER = { light: '#f3c193', mid: '#d6904f', dark: '#a95a26', rim: '#6b3112' };

export const INSULATION: Record<Insulation, InsulationTone> = {
  black: { fill: '#211f1e', rim: '#000000', rimOnInk: '#8f877f' },
  red: { fill: '#c4262b', rim: '#7a1013', rimOnInk: '#ef7a7d' },
  blue: { fill: '#2457a6', rim: '#12325f', rimOnInk: '#7fa8e3' },
  'light-blue': { fill: '#86bfe6', rim: '#3a749c', rimOnInk: '#cfe6f6' },
  brown: { fill: '#7a4825', rim: '#42240c', rimOnInk: '#c08f6b' },
  orange: { fill: '#f07c18', rim: '#9c4904', rimOnInk: '#ffc18a' },
  yellow: { fill: '#f5ca15', rim: '#97780a', rimOnInk: '#fff0a6' },
  purple: { fill: '#70419b', rim: '#3f1f5c', rimOnInk: '#b792d9' },
  pink: { fill: '#ee86ac', rim: '#a04067', rimOnInk: '#ffd3e2' },
  white: { fill: '#fdfcfa', rim: '#6f6862', rimOnInk: '#ffffff' },
  gray: { fill: '#9a9896', rim: '#55524f', rimOnInk: '#d8d5d2' },
  green: { fill: '#1b8748', rim: '#0b4a25', rimOnInk: '#7fd0a0' },
  'green-yellow': { fill: '#1b8748', rim: '#0b4a25', rimOnInk: '#7fd0a0', stripe: '#f7d61f' },
  'white-stripe': { fill: '#fdfcfa', rim: '#6f6862', rimOnInk: '#ffffff', stripe: '#7a4825' },
  bare: { fill: COPPER.mid, rim: COPPER.rim, rimOnInk: COPPER.light },
};
