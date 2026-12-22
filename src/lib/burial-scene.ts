// The buried run's geometry (WSZ-056), shared by the page's drawing (src/components/look/BuriedRun.tsx) and its sharing card
// (scripts/render-chart-pictures.mjs): what stands over each place of Table 300.5(A), in a box 166 wide with its foot at 0, and
// the conduit's center line through all of them. Pure data and strings, no JSX.
import type { RunPlace } from './calculations/burial-depth';

/** "ink" on the page is white on the card's dark ground, and the other way round. */
export type SceneColor = 'ink' | 'paper' | 'steel';
export type SceneShape =
  | { d: string; fill?: SceneColor; stroke?: SceneColor; w?: number }
  | { cx: number; cy: number; r: number; fill: SceneColor }
  | { x: number; y: number; width: number; height: number; fill: SceneColor; stroke?: SceneColor; w?: number };

const wheels = (xs: number[]): SceneShape[] =>
  xs.flatMap((cx) => [
    { cx, cy: -11, r: 13, fill: 'paper' as const },
    { cx, cy: -11, r: 11, fill: 'ink' as const },
    { cx, cy: -11, r: 4.6, fill: 'paper' as const },
  ]);

/** The same scatter on server, client and card. */
export function scatter(n: number, seed: number): [number, number, number][] {
  let s = seed;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: n }, () => [next(), next(), next()]);
}

/** Blades of grass, one to each strip of the lawn so no part of it is bare. */
const GRASS: SceneShape[] = scatter(54, 300).map(([a, b, c], i, all) => {
  const x = 4 + ((i + a) / all.length) * 158;
  const h = 6 + b * 9;
  return { d: `M${x.toFixed(1)} 0Q${x.toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(x + (c - 0.5) * 9).toFixed(1)} ${(-h).toFixed(1)}`, stroke: 'steel', w: 1.3 };
});

export const SCENE_WIDTH = 166.7;
export const SCENES: Record<RunPlace, SceneShape[]> = {
  building: [
    { d: 'M0 -92L96 -92L158 -58', stroke: 'ink', w: 3 },
    { x: 138, y: -69, width: 9, height: 69, fill: 'ink' },
    { x: 138, y: -52, width: 9, height: 24, fill: 'paper', stroke: 'ink', w: 1.4 },
    { x: 0, y: -6, width: 147, height: 6, fill: 'steel' },
  ],
  slab: [
    { d: 'M46 -60L64 -22L104 -22M64 -22L54 0M104 -22L112 0M56 -39L100 -39L103 -22', stroke: 'ink', w: 2.6 },
    { d: 'M126 0V-24M116 -25H138', stroke: 'ink', w: 2.2 },
  ],
  'dwelling-driveway': [
    { d: 'M9 -11V-21Q9 -28 18 -30L42 -34L58 -49Q61 -52 66 -52H100Q105 -52 109 -48L124 -33L146 -29Q154 -27 154 -19V-11Z', fill: 'ink' },
    { d: 'M50 -34L62 -46H80V-34ZM85 -46H99Q102 -46 104 -44L114 -34H85Z', fill: 'paper' },
    ...wheels([41, 123]),
  ],
  general: GRASS,
  'trench-concrete': GRASS,
  street: [
    { d: 'M10 -13V-72H104V-13Z', fill: 'paper', stroke: 'ink', w: 2.6 },
    { d: 'M108 -12V-58H132Q137 -58 139 -54L149 -35L156 -32V-12Z', fill: 'ink' },
    { d: 'M114 -52H131L140 -35H114Z', fill: 'paper' },
    { d: 'M10 -13H108', stroke: 'ink', w: 3 },
    ...wheels([32, 58, 133]),
  ],
};

/** The run's center line: down from its panel, then one step at each border between two places. Every path has the same
 *  commands, so a browser that can turns one into the next. */
export function runPath(rise: { x: number; y: number }, borders: number[], ys: number[], end: number, bend: number): string {
  const f = (v: number) => v.toFixed(1);
  const first = Math.min(bend, Math.max(0, ys[0] - rise.y) / 1.2);
  let d = `M${f(rise.x)} ${f(rise.y)}V${f(ys[0] - first)}Q${f(rise.x)} ${f(ys[0])} ${f(rise.x + first)} ${f(ys[0])}`;
  borders.forEach((x, i) => {
    const from = ys[i];
    const to = ys[i + 1];
    const r = Math.min(bend, Math.abs(to - from) / 2);
    const way = Math.sign(to - from);
    d += `H${f(x - r)}Q${f(x)} ${f(from)} ${f(x)} ${f(from + way * r)}V${f(to - way * r)}Q${f(x)} ${f(to)} ${f(x + r)} ${f(to)}`;
  });
  return `${d}H${f(end)}`;
}
