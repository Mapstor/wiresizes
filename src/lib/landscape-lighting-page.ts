// The worked numbers of /calculators/landscape-lighting-voltage-drop-calculator (WSZ-053), all from the calculation the page's
// tool runs (src/lib/calculations/lighting-run.ts). The example is the run the calculator opens with.
import { LIGHT_MARGIN_PCT, lightCableLimitA, lightChartSize, lightLongestRun, lightRun, lightShown, lightWirings } from './calculations/lighting-run';
import type { LightInput, LightRun, LightWiring, WiringResult } from './calculations/lighting-run';
import type { SizeKey } from './verified/awg';

const START: LightInput = { system: 12, supplyV: 12, size: '12', placement: 'along', lights: 8, watts: 5, firstFt: 20, gapFt: 20 };

function must<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`landscape lighting page: no ${what}`);
  return value;
}

/** Eight 5 W lights, 20 ft apart on 12 AWG, from 12 V; and the same on 24 V. */
export const EXAMPLE: LightRun = must(lightRun(START), 'example');
export const EXAMPLE_24: LightRun = must(lightRun({ ...START, system: 24, supplyV: 24 }), '24 V example');

/** The lowest voltage the page works to on 12 V: 10 % under it. */
export const LOWEST_12 = lightShown((12 * (100 - LIGHT_MARGIN_PCT)) / 100);

const wirings = must(lightWirings(START), 'wirings');
export const WIRED = Object.fromEntries(wirings.map((w) => [w.wiring, w])) as Record<LightWiring, WiringResult>;

/** The first light's voltage with the supply that gives the last one its full voltage. */
export const raisedFirst = lightShown(EXAMPLE.supplyNeededV) - EXAMPLE.first.dropV;

// the sentences under the table of five ways, checked against the numbers they describe
const farDrop = (w: WiringResult) => START.supplyV - w.volts[w.volts.length - 1];
if (Math.abs(farDrop(WIRED.loop) * 2 - farDrop(WIRED.run)) > 1e-9 || WIRED.loop.cableFt !== 2 * WIRED.run.cableFt)
  throw new Error('landscape lighting page: the loop sentence no longer holds');
if (!(WIRED.tee.highestV < WIRED.run.lowestV) || wirings.some((w) => w.lowestV > WIRED.each.lowestV))
  throw new Error('landscape lighting page: the middle feed or hub sentence no longer holds');

/** The chart: total watts down, feet of cable to the last light across. */
export const CHART_WATTS = [25, 50, 75, 100, 150, 200, 250, 300];
export const CHART_FT = [25, 50, 75, 100, 125, 150, 200, 250];

/** The cell the text under the chart explains: the current, not the drop, asks for the thicker wire. */
export const CROWDED: { watts: number; ft: number; size: SizeKey; thinner: SizeKey; amps: number } = (() => {
  const watts = 100;
  const ft = 25;
  const size = must(lightChartSize(12, watts, ft, LOWEST_12), 'size for 100 W');
  const thinner: SizeKey = '16';
  const run = must(
    lightRun({ ...START, size: thinner, watts: watts / START.lights, firstFt: ft / START.lights, gapFt: ft / START.lights }),
    'thinner run',
  );
  if (size !== '14' || run.carries || lightShown(run.last.volts) < LOWEST_12 || !(run.totalAmps > lightCableLimitA(thinner)))
    throw new Error('landscape lighting page: the current example changed');
  return { watts, ft, size, thinner, amps: run.totalAmps };
})();

/** How far 100 W reaches, and the sizes the questions name. */
export const REACH = {
  watts: 100,
  awg12: must(lightLongestRun(12, 100, '12', LOWEST_12), 'reach of 12 AWG'),
  awg10: must(lightLongestRun(12, 100, '10', LOWEST_12), 'reach of 10 AWG'),
  size100: must(lightChartSize(12, 100, 100, LOWEST_12), 'size for 100 W over 100 ft'),
  size50: must(lightChartSize(12, 50, 100, LOWEST_12), 'size for 50 W over 100 ft'),
};
