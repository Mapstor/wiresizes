// Charts in the look (WSZ-028, DESIGN.md "Charts"; the dataviz method): every value from a data module, every number
// inside an element whose data-src names its source, a table on the same page with the same values. Marks grow, draw
// or appear as the chart scrolls into view (globals.css .viz-grow, .viz-draw, .viz-pop; CSS only, none under reduced
// motion), and a mark's value shows while the pointer is on it (.viz-mark, .viz-tip). Colors, validated with the dataviz
// palette script on white: copper #a95a26 and aluminum #2f6aa3 for the two materials (The Material Color Rule), an
// ordinal copper ramp for the 60, 75 and 90 °C columns, an ordinal gray ramp for NEC editions. Text stays ink.
// Wide and phone versions swap by visibility at 768 px (.swap-md-*), so text stays at 13 px or more on screen.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { areaRatio } from '@/lib/calculations/awg-geometry';
import { resistanceAt, resistanceSig } from '@/lib/calculations/resistance';
import { AWG_TABLE, sizeKeyFromAwgName } from '@/lib/verified/awg';
import { AMBIENT_ROWS } from '@/lib/verified/nec-310-15-B-1-1';
import type { CorrectionColumn } from '@/lib/verified/nec-310-15-B-1-1';
import { ADJUSTMENT_ROWS } from '@/lib/verified/nec-310-15-C-1';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { TABLE_310_16_ROWS, table31016 } from '@/lib/verified/nec-310-16';
import { decimalsAtSig, formatValue } from '@/lib/calculations/format';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import { ENGINE_ID as NEC_DROP, NEC_SIG, necDrop, necLongestRun } from '@/lib/calculations/nec-voltage-drop';
import { lowVoltageSize, lvLengthForDrop } from '@/lib/calculations/dc-sizing';
import { SQRT3, TP_WYE_SYSTEMS } from '@/lib/calculations/power';
import type { TpResult } from '@/lib/calculations/power';
import { COMPARE_KW, COMPARE_ROWS, GUIDE_EXAMPLES, PF_BARS, PF_BAR_ROWS, PF_EXAMPLE, WATTS_PER_AMP_ROWS } from '@/lib/power-guides';
import { GUIDE_200 } from '@/lib/service-guides';
import { LENGTH_MAX_FT_CHART, LENGTH_TRACKS } from '@/lib/wire-size-page';
import { MIXED } from '@/lib/breaker-page';
import { EXAMPLE, EXAMPLE_CONNECTED_A, EXAMPLE_CONNECTED_VA } from '@/lib/residential-load-page';
import { RATIO_ROWS } from '@/lib/hp-page';
import { hpText } from '@/lib/calculations/motor-flc';
import { CONTINUOUS_LOAD_PERCENT } from '@/lib/verified/nec-continuous-load-2023';
import type { GuideSide } from '@/lib/service-guides';
import type { AmpacityRun } from '@/lib/calculations/ampacity';
import { areaCmil, conductor, formatSize } from '@/lib/verified/awg';
import { TABLE_250_122_ROWS, egcRow } from '@/lib/verified/nec-250-122';
import { SERVICE_VOLTS, TABLE_310_12_ROWS, serviceEntrance, isServiceError, serviceLookup } from '@/lib/calculations/service-lookup';
import { editionGroups, editionLabel, NEC_ADOPTION_DOMAIN, NOT_VERIFIED, stateName } from '@/lib/verified/nec-adoption';
import { GUIDE_100, SUBPANEL_DROP_LENGTHS, feederDrop } from '@/lib/subpanel-guide';
import { EV_DROP_MAX_FT, EV_HIGH, EV_LOW, EV_ROWS } from '@/lib/ev-guide';
import { GENERAL_COVERS } from '@/lib/garage-page';
import { EXAMPLE_12, EXAMPLE_14, EXAMPLE_BOX } from '@/lib/box-fill-page';
import { DEMAND_FACTORS } from '@/lib/verified/nec-551';
import { CHART_ROWS as WP_ROWS, CHART_SIZE as WP_SIZE } from '@/lib/well-pump-page';
import { DROP_ROWS as HT_DROP_ROWS, HT_DROP_PCT, HT_MAIN_A } from '@/lib/hot-tub-page';
import { AC_DROP_PCT, AC_VOLTS, DROP_ROWS as AC_DROP_ROWS, EXAMPLE as AC_EXAMPLE } from '@/lib/ac-page';
import { DROP_ROWS as WD_DROP_ROWS, EXAMPLE_WELDER as WD_EXAMPLE, WD_DROP_PCT } from '@/lib/welder-page';
import { WD_VOLTS } from '@/lib/calculations/welder';
import { COMPARE as CF_COMPARE, COMPARE_SIZE as CF_SIZE, COMPARE_TRADE as CF_TRADE } from '@/lib/conduit-fill-page';
import type { BoxFillResult, FillRule } from '@/lib/calculations/box-fill';
import type { EvRow } from '@/lib/ev-guide';
import type { LadderRow } from '@/lib/subpanel-guide';
import { AMP_VOLTS, ampDrop } from '@/lib/amp-guide';
import type { AmpGuide } from '@/lib/amp-guide';
import { LOW_VOLTS } from '@/lib/amp-guides';
import type { LengthRow, LimitRow } from '@/lib/amp-guides';

export const COPPER = '#a95a26';
export const ALUMINUM = '#2f6aa3';
const TEMP_RAMP: Record<CorrectionColumn, string> = { f_60: '#c8803f', f_75: '#a95a26', f_90: '#6b3112' };
const INK = '#111111';
const MUTED = '#555555';
const GRID = '#ebe7e2';
const CONNECT = '#c4bdb5';

const GEO = 'awg-geometry';
const RES = 'conductor-resistance-20c';
const AMP = 'nec-310-16';
const COR = 'nec-310-15-corrections';
const CALC = 'calc:awg-geometry';
const ADOPT = NEC_ADOPTION_DOMAIN;

/** A legend entry: a short line or dot in the series color beside its name in ink. */
function Key({ x, y, color, children, dot = false }: { x: number; y: number; color: string; children: ReactNode; dot?: boolean }) {
  return (
    <g>
      {dot ? (
        <circle cx={x + 6} cy={y - 5} r={5} fill={color} />
      ) : (
        <line x1={x} x2={x + 18} y1={y - 5} y2={y - 5} stroke={color} strokeWidth={3} strokeLinecap="round" />
      )}
      <text x={x + (dot ? 17 : 25)} y={y} fontSize={14} fill={INK}>
        {children}
      </text>
    </g>
  );
}

/** A bar with a square end at the baseline and a 4 px rounded data end (dataviz mark spec). */
export function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h / 2);
  return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`;
}

// ── Resistance against conductor temperature (wire resistance calculator, WSZ-006) ─────────────────────────────

const TEMP_SIZE = '12';
const TEMP_POINTS = [-40, 90];
const TEMP_MARKS = [20, 75];
const RCALC = 'calc:resistance';

function TemperaturePlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 640;
  const H = narrow ? 300 : 330;
  const left = narrow ? 44 : 52;
  const right = narrow ? 14 : 64;
  const top = narrow ? 70 : 52;
  const bottom = 52;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const tMin = -40;
  const tMax = 90;
  const yMin = 1;
  const yMax = 3.5;
  const x = (t: number) => left + ((t - tMin) / (tMax - tMin)) * pw;
  const y = (v: number) => top + ph - ((v - yMin) / (yMax - yMin)) * ph;
  const series = (['Cu', 'Al'] as const).map((m) => ({
    m,
    color: m === 'Cu' ? COPPER : ALUMINUM,
    pts: TEMP_POINTS.map((t) => ({ t, v: resistanceAt(TEMP_SIZE, m, t) as number })),
    marks: TEMP_MARKS.map((t) => ({ t, v: resistanceAt(TEMP_SIZE, m, t) as number })),
  }));
  const id = narrow ? 'temp-narrow' : 'temp-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('viz-scope h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[640px]')}
      data-src={RCALC}
    >
      <title id={`${id}-title`}>
        Resistance of 12 AWG copper and aluminum EC-H19 per 1,000 ft from −40 °C to 90 °C, calculated from NIST Handbooks 100 and 109
      </title>
      <Key x={0} y={18} color={COPPER}>
        <tspan data-size="12">12 AWG</tspan> copper
      </Key>
      <Key x={narrow ? 0 : 150} y={narrow ? 40 : 18} color={ALUMINUM}>
        <tspan data-size="12">12 AWG</tspan> aluminum EC-H19
      </Key>
      <text x={0} y={narrow ? 62 : 40} fontSize={13} fill={MUTED}>
        Ω per thousand feet
      </text>
      {[1, 1.5, 2, 2.5, 3, 3.5].map((v) => (
        <g key={v}>
          <line x1={left} x2={left + pw} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(v) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={v} src={RCALC} format={{ fixed: 1 }} svg />
          </text>
        </g>
      ))}
      {[-40, -20, 0, 20, 40, 60, 75, 90].filter((t) => !narrow || t % 40 === 0 || t === 20 || t === 75).map((t) => (
        <text key={t} x={x(t)} y={top + ph + 22} textAnchor="middle" fontSize={13} fill={TEMP_MARKS.includes(t) ? INK : MUTED} fontWeight={TEMP_MARKS.includes(t) ? 700 : 400}>
          <Val v={t} unit="°C" src={RCALC} svg />
        </text>
      ))}
      {TEMP_MARKS.map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={top} y2={top + ph} stroke={INK} strokeWidth={1} strokeDasharray="3 4" />
      ))}
      {series.map((s) => (
        <g key={s.m}>
          <path
            d={`M${x(s.pts[0].t).toFixed(1)},${y(s.pts[0].v).toFixed(1)}L${x(s.pts[1].t).toFixed(1)},${y(s.pts[1].v).toFixed(1)}`}
            pathLength={1}
            fill="none"
            stroke={s.color}
            strokeWidth={2}
            strokeLinecap="round"
            className="viz-draw"
          />
          {s.marks.map((p) => (
            <circle key={p.t} cx={x(p.t)} cy={y(p.v)} r={5} fill={s.color} stroke="#ffffff" strokeWidth={2} className="viz-end" />
          ))}
          {/* the lines rise to the right: aluminum's values sit above and left of their dots, copper's below and right */}
          {!narrow &&
            s.marks.map((p) => (
              <text
                key={p.t}
                x={x(p.t) + (s.m === 'Cu' ? 10 : -10)}
                y={y(p.v) + (s.m === 'Cu' ? 19 : -11)}
                textAnchor={s.m === 'Cu' ? 'start' : 'end'}
                fontSize={13}
                fill={INK}
                className="viz-end-fade"
              >
                <Val v={p.v} unit="Ω" src={RCALC} format={{ sig: resistanceSig(TEMP_SIZE, s.m) }} svg />
              </text>
            ))}
        </g>
      ))}
    </svg>
  );
}

/** 12 AWG copper and aluminum per 1,000 ft across the calculator's temperature range, 20 °C and 75 °C marked. */
export function TemperatureChart() {
  return (
    <div>
      <TemperaturePlot narrow={false} />
      <TemperaturePlot narrow />
    </div>
  );
}

// ── Resistance per 1,000 ft, every gauge (AWG chart) ─────────────────────────────────────────────────────────────

const RES_ROWS = AWG_TABLE.map((r, i) => ({
  i,
  key: sizeKeyFromAwgName(r.awg),
  cu: r.r20_cu_ohm_per_1000ft,
  al: 'r20_al_ech19_ohm_per_1000ft_derived' in r ? (r.r20_al_ech19_ohm_per_1000ft_derived ?? null) : null,
}));
const LOG_MIN = Math.log10(0.03);
const LOG_MAX = Math.log10(2000);
const RES_TICKS = [0.1, 1, 10, 100, 1000];

function ResistancePlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 640;
  const H = narrow ? 330 : 380;
  const left = narrow ? 46 : 60;
  const right = narrow ? 14 : 92;
  const top = narrow ? 58 : 44;
  const bottom = 46;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const n = RES_ROWS.length - 1;
  const x = (i: number) => left + (i / n) * pw;
  const y = (v: number) => top + ((LOG_MAX - Math.log10(v)) / (LOG_MAX - LOG_MIN)) * ph;
  const line = (pts: { i: number; v: number }[]) => pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const cuPts = RES_ROWS.map((r) => ({ i: r.i, v: r.cu }));
  const alPts = RES_ROWS.filter((r) => r.al !== null).map((r) => ({ i: r.i, v: r.al as number }));
  const tickKeys = narrow ? ['4/0', '10', '20', '30', '40'] : ['4/0', '1/0', '4', '8', '12', '16', '20', '24', '28', '32', '36', '40'];
  const at = (key: string) => RES_ROWS.find((r) => r.key === key) as (typeof RES_ROWS)[number];
  const p10 = at('10');
  const p20 = at('20');
  const lastCu = RES_ROWS[n];
  const lastAl = alPts[alPts.length - 1];
  const id = narrow ? 'res-chart-narrow' : 'res-chart-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('viz-scope h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={GEO}
    >
      <title id={`${id}-title`}>
        Resistance per 1,000 feet at 20 °C of solid copper and of aluminum, every gauge from 4/0 to 40 AWG, on a logarithmic scale: a
        straight line, ten times higher every ten gauges
      </title>
      <Key x={left} y={narrow ? 18 : 22} color={COPPER}>
        Copper
      </Key>
      <Key x={narrow ? left : left + 100} y={narrow ? 40 : 22} color={ALUMINUM}>
        Aluminum EC-H19 (calculated)
      </Key>
      {RES_TICKS.map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(t) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={t} src={GEO} svg />
          </text>
        </g>
      ))}
      {!narrow && (
        <text x={left} y={top - 8} fontSize={13} fill={MUTED}>
          Ω per thousand feet, log scale
        </text>
      )}
      {tickKeys.map((k) => {
        const r = at(k);
        return (
          <text key={k} x={x(r.i)} y={H - bottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <tspan data-size={k}>{k}</tspan>
          </text>
        );
      })}
      <text x={left + pw / 2} y={H - 8} textAnchor="middle" fontSize={13} fill={MUTED}>
        AWG, thick to thin
      </text>
      {/* ten gauge steps: ×10.16; it appears with the end values, once the lines are drawn */}
      <g className="viz-end-fade">
        <g aria-hidden="true">
          <line x1={x(p10.i)} x2={x(p20.i)} y1={y(p10.cu)} y2={y(p10.cu)} stroke={INK} strokeWidth={1} />
          <line x1={x(p20.i)} x2={x(p20.i)} y1={y(p10.cu)} y2={y(p20.cu)} stroke={INK} strokeWidth={1} />
        </g>
        <text x={x(p20.i) + 6} y={(y(p10.cu) + y(p20.cu)) / 2 + 4} fontSize={13} fontWeight={700} fill={INK}>
          <Num v={areaRatio(10)} src={CALC} format={{ fixed: 2 }} prefix="×" svg />
        </text>
        <text
          x={narrow ? x(p10.i) + 4 : (x(p10.i) + x(p20.i)) / 2}
          y={y(p10.cu) + 17}
          textAnchor={narrow ? 'start' : 'middle'}
          fontSize={13}
          fill={MUTED}
        >
          ten gauges
        </text>
      </g>
      <path d={line(alPts)} pathLength={1} fill="none" stroke={ALUMINUM} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="viz-draw" />
      <path d={line(cuPts)} pathLength={1} fill="none" stroke={COPPER} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="viz-draw" />
      <circle cx={x(lastCu.i)} cy={y(lastCu.cu)} r={4.5} fill={COPPER} stroke="#ffffff" strokeWidth={2} className="viz-end" />
      <circle cx={x(lastAl.i)} cy={y(lastAl.v)} r={4.5} fill={ALUMINUM} stroke="#ffffff" strokeWidth={2} className="viz-end" />
      {!narrow && (
        <g className="viz-end-fade">
          <text x={x(lastCu.i) + 10} y={y(lastCu.cu) + 4.5} fontSize={13} fill={INK}>
            <tspan data-size="40">40 AWG</tspan>
          </text>
          <text x={x(lastCu.i) + 10} y={y(lastCu.cu) + 21} fontSize={13} fill={MUTED} data-src={GEO}>
            <Val v={lastCu.cu} unit="Ω" src={GEO} svg />
          </text>
        </g>
      )}
      {/* the value of each gauge while the pointer is on it */}
      {RES_ROWS.map((r) => {
        const cx = x(r.i);
        const cy = y(r.cu);
        const leftSide = cx > left + pw * 0.55;
        return (
          <g key={r.key} className="viz-mark">
            <circle cx={cx} cy={cy} r={narrow ? 6 : 7} fill="transparent" />
            <g className="viz-tip" aria-hidden="true">
              <circle cx={cx} cy={cy} r={4} fill={COPPER} stroke="#ffffff" strokeWidth={2} />
              <rect x={leftSide ? cx - 138 : cx + 8} y={cy - 30} width={130} height={22} fill="#ffffff" stroke={INK} strokeWidth={1} />
              <text x={leftSide ? cx - 132 : cx + 14} y={cy - 14} fontSize={13} fill={INK}>
                <tspan data-size={r.key} fontWeight={700}>
                  {r.key}
                </tspan>
                {'  '}
                <Val v={r.cu} unit="Ω" src={GEO} svg />
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** Resistance per 1,000 ft at 20 °C for every gauge, copper (NIST) and aluminum (calculated), log scale. */
export function ResistanceChart() {
  return (
    <div data-src={RES}>
      <ResistancePlot narrow={false} />
      <ResistancePlot narrow />
    </div>
  );
}

// ── Copper and aluminum ampacity at 75 °C, 12 AWG to 2000 kcmil (Table 310.16) ───────────────────────────────────

const DUMBBELL_ROWS = TABLE_310_16_ROWS.filter((r) => r.cu_75 !== null && r.al_75 !== null) as {
  size: string;
  cu_75: number;
  al_75: number;
}[];
const AMP_TICKS = [0, 100, 200, 300, 400, 500, 600, 700];

function DumbbellPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 640;
  const rowH = narrow ? 21 : 22;
  const left = narrow ? 82 : 96;
  const right = narrow ? 16 : 70;
  const top = narrow ? 62 : 52;
  const bottom = 40;
  const H = top + DUMBBELL_ROWS.length * rowH + bottom;
  const pw = W - left - right;
  const max = 700;
  const x = (v: number) => left + (v / max) * pw;
  const yRow = (k: number) => top + k * rowH + rowH / 2;
  const ticks = narrow ? [0, 200, 400, 600] : AMP_TICKS;
  const last = DUMBBELL_ROWS[DUMBBELL_ROWS.length - 1];
  const id = narrow ? 'amp-chart-narrow' : 'amp-chart-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={AMP}
    >
      <title id={`${id}-title`}>
        Allowable ampacity in the 75 °C column of 2023 NEC Table 310.16, copper and aluminum, for each size from 12 AWG to 2000 kcmil
      </title>
      {/* on a phone the two keys stack from the left edge, so the longer one fits the 288 px drawing */}
      <Key x={narrow ? 0 : left} y={narrow ? 18 : 20} color={COPPER} dot>
        Copper
      </Key>
      <Key x={narrow ? 0 : left + 92} y={narrow ? 40 : 20} color={ALUMINUM} dot>
        Aluminum or copper-clad aluminum
      </Key>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 4} y2={H - bottom + 4} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={H - bottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Num v={t} src={AMP} svg />
          </text>
        </g>
      ))}
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Amperes, 75 °C column
      </text>
      {DUMBBELL_ROWS.map((r, k) => {
        const cy = yRow(k);
        const tipX = narrow ? W - 150 : x(r.cu_75) + 170 > W ? x(r.al_75) - 160 : x(r.cu_75) + 10;
        return (
          <g key={r.size} className="viz-mark">
            <rect x={0} y={cy - rowH / 2} width={W} height={rowH} fill="transparent" />
            <text x={left - 10} y={cy + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              <Size s={r.size} svg />
            </text>
            <line x1={x(r.al_75)} x2={x(r.cu_75)} y1={cy} y2={cy} stroke={CONNECT} strokeWidth={2} className="viz-grow" />
            <circle cx={x(r.al_75)} cy={cy} r={5} fill={ALUMINUM} stroke="#ffffff" strokeWidth={2} className="viz-pop" />
            <circle cx={x(r.cu_75)} cy={cy} r={5} fill={COPPER} stroke="#ffffff" strokeWidth={2} className="viz-pop" />
            <g className="viz-tip" aria-hidden="true">
              <rect x={tipX} y={cy - 11} width={narrow ? 146 : 150} height={22} fill="#ffffff" stroke={INK} strokeWidth={1} />
              <text x={tipX + 6} y={cy + 4.5} fontSize={13} fill={INK}>
                Cu <Val v={r.cu_75} unit="A" src={AMP} svg /> · Al <Val v={r.al_75} unit="A" src={AMP} svg />
              </text>
            </g>
          </g>
        );
      })}
      {!narrow && (
        <text x={x(last.cu_75) + 10} y={yRow(DUMBBELL_ROWS.length - 1) + 4.5} fontSize={13} fill={INK} className="viz-pop">
          <Val v={last.cu_75} unit="A" src={AMP} svg />
        </text>
      )}
    </svg>
  );
}

/** Copper beside aluminum at 75 °C, every size both columns list. */
export function AmpacityDumbbell() {
  return (
    <div>
      <DumbbellPlot narrow={false} />
      <DumbbellPlot narrow />
    </div>
  );
}

// ── Ambient temperature correction factors (Table 310.15(B)(1)(1)) ──────────────────────────────────────────────

const COLUMNS: { key: CorrectionColumn; label: string }[] = [
  { key: 'f_60', label: '60' },
  { key: 'f_75', label: '75' },
  { key: 'f_90', label: '90' },
];
/** Band k of the table spans 5 °C: "10 or less" is drawn from 5 to 10 °C, "81–85" from 80 to 85 °C. */
const bandStart = (k: number) => 5 + 5 * k;

function AmbientPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 640;
  const H = narrow ? 300 : 340;
  const left = narrow ? 40 : 52;
  const right = narrow ? 12 : 40;
  const top = narrow ? 40 : 44;
  const bottom = 46;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const x = (c: number) => left + ((c - 5) / 80) * pw;
  const y = (f: number) => top + ((1.35 - f) / (1.35 - 0.2)) * ph;
  const xTicks = narrow ? [10, 30, 50, 70] : [10, 20, 30, 40, 50, 60, 70, 80];
  const id = narrow ? 'ambient-chart-narrow' : 'ambient-chart-wide';
  const steps = (col: CorrectionColumn) => {
    let d = '';
    let end: { x: number; y: number } | null = null;
    AMBIENT_ROWS.forEach((r, k) => {
      const v = r[col];
      if (v === null) return;
      const x0 = x(bandStart(k));
      const x1 = x(bandStart(k) + 5);
      d += `${d ? 'L' : 'M'}${x0.toFixed(1)},${y(v).toFixed(1)}H${x1.toFixed(1)}`;
      end = { x: x1, y: y(v) };
    });
    return { d, end: end as { x: number; y: number } | null };
  };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('viz-scope h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={COR}
    >
      <title id={`${id}-title`}>
        Ambient temperature correction factors of 2023 NEC Table 310.15(B)(1)(1) for the 60, 75 and 90 °C columns: 1.00 at 26 to 30 °C, higher
        when it is cooler, lower when it is hotter, ending where a column is not permitted
      </title>
      {COLUMNS.map((c, k) => (
        <Key key={c.key} x={left + k * (narrow ? 80 : 92)} y={20} color={TEMP_RAMP[c.key]}>
          <Val v={Number(c.label)} unit="°C" src={AMP} svg />
        </Key>
      ))}
      {[0.4, 0.6, 0.8, 1.0, 1.2].map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke={t === 1 ? MUTED : GRID} strokeWidth={1} />
          <text x={left - 8} y={y(t) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={t} src={COR} format={{ fixed: 1 }} svg />
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <text key={t} x={x(t)} y={H - bottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
          <Val v={t} unit="°C" src={COR} svg />
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        Ambient temperature
      </text>
      {COLUMNS.map((c) => {
        const { d, end } = steps(c.key);
        return (
          <g key={c.key}>
            <path d={d} pathLength={1} fill="none" stroke={TEMP_RAMP[c.key]} strokeWidth={2.5} strokeLinejoin="round" className="viz-draw" />
            {end && <circle cx={end.x} cy={end.y} r={4.5} fill={TEMP_RAMP[c.key]} stroke="#ffffff" strokeWidth={2} className="viz-end" />}
            {end && !narrow && (
              <text x={end.x} y={end.y + 22} textAnchor="middle" fontSize={13} fill={INK} className="viz-end-fade">
                <Val v={Number(c.label)} unit="°C" src={AMP} svg />
              </text>
            )}
          </g>
        );
      })}
      {/* each band's factors while the pointer is on it */}
      {AMBIENT_ROWS.map((r, k) => {
        const x0 = x(bandStart(k));
        const x1 = x(bandStart(k) + 5);
        const tipX = Math.min(Math.max(x0 - 40, 2), W - 132);
        return (
          <g key={r.key} className="viz-mark">
            <rect x={x0} y={top} width={x1 - x0} height={ph} fill="transparent" />
            <g className="viz-tip" aria-hidden="true">
              <line x1={(x0 + x1) / 2} x2={(x0 + x1) / 2} y1={top} y2={top + ph} stroke={INK} strokeWidth={1} />
              <rect x={tipX} y={top + 2} width={130} height={72} fill="#ffffff" stroke={INK} strokeWidth={1} />
              <text x={tipX + 8} y={top + 19} fontSize={13} fontWeight={700} fill={INK}>
                {r.key} °C
              </text>
              {COLUMNS.map((c, j) => (
                <text key={c.key} x={tipX + 8} y={top + 36 + j * 16} fontSize={13} fill={INK}>
                  {c.label}:{' '}
                  {r[c.key] === null ? 'not permitted' : <Num v={r[c.key] as number} src={COR} format={{ fixed: 2 }} svg />}
                </text>
              ))}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** The three columns' correction factors against ambient temperature, one step per band of the table. */
export function AmbientChart() {
  return (
    <div>
      <AmbientPlot narrow={false} />
      <AmbientPlot narrow />
    </div>
  );
}

// ── More than three current-carrying conductors (Table 310.15(C)(1)) ────────────────────────────────────────────

function BundlingPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 480;
  const left = narrow ? 96 : 110;
  const right = 52;
  const rowH = narrow ? 30 : 32;
  const barH = 16;
  const H = ADJUSTMENT_ROWS.length * rowH + 8;
  const pw = W - left - right;
  const x = (p: number) => (p / 100) * pw;
  const id = narrow ? 'bundling-narrow' : 'bundling-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[480px]')}
      data-src={COR}
    >
      <title id={`${id}-title`}>
        Percent of the Table 310.16 ampacity allowed for more than three current-carrying conductors, from 2023 NEC Table 310.15(C)(1)
      </title>
      {ADJUSTMENT_ROWS.map((r, k) => {
        const top = 4 + k * rowH;
        const w = x(r.percent);
        return (
          <g key={r.key}>
            <text x={left - 10} y={top + barH / 2 + 4.5} textAnchor="end" fontSize={narrow ? 13 : 14} fill={INK}>
              {r.key}
            </text>
            {/* the track is the full Table 310.16 value (100 %); the bar is the part that remains */}
            <path d={barPath(left, top, pw, barH)} fill={GRID} />
            <path d={barPath(left, top, w, barH)} fill="#57514c" className="viz-grow" />
            <text x={W} y={top + barH / 2 + 4.5} textAnchor="end" fontSize={narrow ? 13 : 14} fontWeight={700} fill={INK}>
              <Val v={r.percent} unit="%" src={COR} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The adjustment percent for each band of conductor counts, one bar each. */
export function BundlingBars() {
  return (
    <div>
      <BundlingPlot narrow={false} />
      <BundlingPlot narrow />
    </div>
  );
}

// ── NEC edition by state: a tile map (NEC Edition by State) ──────────────────────────────────────────────────────

/**
 * Each state's tile in an 11 × 8 grid that keeps the states roughly where they are on a map; Alaska sits above
 * Washington and Hawaii below California, so the grid is one column narrower and its tiles bigger on a phone.
 */
const TILES: Record<string, [number, number]> = {
  AK: [0, 0], ME: [10, 0],
  VT: [9, 1], NH: [10, 1],
  WA: [0, 2], ID: [1, 2], MT: [2, 2], ND: [3, 2], MN: [4, 2], IL: [5, 2], WI: [6, 2], MI: [7, 2], NY: [8, 2], RI: [9, 2], MA: [10, 2],
  OR: [0, 3], NV: [1, 3], WY: [2, 3], SD: [3, 3], IA: [4, 3], IN: [5, 3], OH: [6, 3], PA: [7, 3], NJ: [8, 3], CT: [9, 3],
  CA: [0, 4], UT: [1, 4], CO: [2, 4], NE: [3, 4], MO: [4, 4], KY: [5, 4], WV: [6, 4], VA: [7, 4], MD: [8, 4], DE: [9, 4],
  AZ: [1, 5], NM: [2, 5], KS: [3, 5], AR: [4, 5], TN: [5, 5], NC: [6, 5], SC: [7, 5], DC: [8, 5],
  OK: [3, 6], LA: [4, 6], MS: [5, 6], AL: [6, 6], GA: [7, 6],
  HI: [0, 7], TX: [3, 7], FL: [8, 7],
};

// The newest edition in copper (the page's story), the older ones in grays, darker for newer. Checked with the dataviz
// validator, all pairs: worst normal-vision ΔE 15.8, worst colorblind ΔE 10.3. The lightest gray is 2.7:1 on white, so
// every tile carries its state code and the table below the map lists each state (the validator's relief rule).
const EDITION_RAMP = [COPPER, '#2b2826', '#57514c', '#a39b93'];

/** The fill of an edition by its rank (0 = newest); local adoption and "not verified" are white with an ink outline. */
export function editionStyle(edition: string, newest: string[]): { fill: string; text: string; dashed?: boolean } {
  const rank = newest.indexOf(edition);
  if (edition === 'local') return { fill: '#ffffff', text: INK };
  if (edition === 'not-verified') return { fill: '#ffffff', text: MUTED, dashed: true };
  const fill = EDITION_RAMP[Math.min(rank, EDITION_RAMP.length - 1)];
  return { fill, text: fill === EDITION_RAMP[EDITION_RAMP.length - 1] ? INK : '#ffffff' };
}

function TilePlot({ narrow }: { narrow: boolean }) {
  const groups = editionGroups();
  const editions = groups.filter((g) => g.edition !== 'local').map((g) => g.edition);
  const byState = new Map<string, string>();
  for (const g of groups) for (const s of g.states) byState.set(s, g.edition);
  for (const n of NOT_VERIFIED) byState.set(n.state, 'not-verified');
  // the phone version is 285 px wide, so it fits a 320 px screen at full size; its codes keep 2 px clear of the tile edge
  const tile = narrow ? 25 : 46;
  const gap = narrow ? 1 : 2;
  const step = tile + gap;
  const W = 11 * step - gap;
  const mapH = 8 * step - gap;
  const legendTop = mapH + (narrow ? 22 : 30);
  // legend rows: the editions (the oldest ones together), local adoption, not verified
  const older = editions.slice(3);
  const legend: { key: string; label: ReactNode; count: number; style: { fill: string; text: string; dashed?: boolean } }[] = [
    ...editions.slice(0, 3).map((e) => ({
      key: e,
      label: editionLabel(e),
      count: groups.find((g) => g.edition === e)?.states.length ?? 0,
      style: editionStyle(e, editions),
    })),
    ...(older.length
      ? [
          {
            key: 'older',
            label: `${editionLabel(older[0])} or older`,
            count: older.reduce((n, e) => n + (groups.find((g) => g.edition === e)?.states.length ?? 0), 0),
            style: editionStyle(older[0], editions),
          },
        ]
      : []),
    { key: 'local', label: 'No statewide code', count: groups.find((g) => g.edition === 'local')?.states.length ?? 0, style: editionStyle('local', editions) },
    { key: 'not-verified', label: 'Not verified', count: NOT_VERIFIED.length, style: editionStyle('not-verified', editions) },
  ];
  const perRow = narrow ? 1 : 2;
  const colW = W / perRow;
  const legendRows = Math.ceil(legend.length / perRow);
  const H = legendTop + legendRows * 24;
  const id = narrow ? 'tiles-narrow' : 'tiles-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-sm-narrow max-w-[420px]' : 'swap-sm-wide w-full max-w-[580px]')}
      data-src={ADOPT}
    >
      <title id={`${id}-title`}>
        The NEC edition each state and the District of Columbia has adopted, one square per state: the newest edition in copper, older ones in grays
      </title>
      {Object.entries(TILES).map(([state, [col, row]]) => {
        const edition = byState.get(state) ?? 'not-verified';
        const st = editionStyle(edition, editions);
        const tx = col * step;
        const ty = row * step;
        return (
          <g key={state} className="viz-pop">
            <title>{`${stateName(state)}: ${edition === 'not-verified' ? 'not verified' : edition === 'local' ? 'no statewide code' : editionLabel(edition)}`}</title>
            <rect
              x={tx + (st.fill === '#ffffff' ? 0.5 : 0)}
              y={ty + (st.fill === '#ffffff' ? 0.5 : 0)}
              width={tile - (st.fill === '#ffffff' ? 1 : 0)}
              height={tile - (st.fill === '#ffffff' ? 1 : 0)}
              fill={st.fill}
              stroke={st.fill === '#ffffff' ? INK : 'none'}
              strokeWidth={1}
              strokeDasharray={st.dashed ? '3 2' : undefined}
            />
            <text
              x={tx + tile / 2}
              y={ty + tile / 2 + (narrow ? 4.5 : 5.5)}
              textAnchor="middle"
              fontSize={narrow ? 13 : 15}
              fontWeight={700}
              letterSpacing={narrow ? '-0.03em' : '-0.02em'}
              fill={st.text}
            >
              {state}
            </text>
          </g>
        );
      })}
      {legend.map((l, k) => {
        const lx = (k % perRow) * colW;
        const ly = legendTop + Math.floor(k / perRow) * 24;
        return (
          <g key={l.key}>
            <rect
              x={lx + 0.5}
              y={ly - 13.5}
              width={15}
              height={15}
              fill={l.style.fill}
              stroke={l.style.fill === '#ffffff' ? INK : 'none'}
              strokeDasharray={l.style.dashed ? '3 2' : undefined}
            />
            <text x={lx + 22} y={ly} fontSize={13.5} fill={INK}>
              {l.label} (<Num v={l.count} src={ADOPT} svg />)
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Every state's adopted edition on one picture; the state table on the same page has each record. */
export function EditionTileMap() {
  return (
    <div>
      <TilePlot narrow={false} />
      <TilePlot narrow />
    </div>
  );
}


// ── How far each size runs before a 3 % drop (voltage drop calculator, WSZ-006b; on NEC Tables 8 and 9 since WSZ-049) ──

const VD = `calc:${NEC_DROP}`;
/** The scenario of the chart and of the distance table beside it: copper in PVC conduit carrying its 60 °C ampacity, any power factor. */
export const DROP_CHART = { targetPct: VOLTAGE_DROP_NOTE.feederPct, volts: 120, tempC: 75, column: 'cu_60' as const };
const DROP_CHART_SIZES = ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0'];

/** The one-way length in whole feet within which `size` copper carrying its 60 °C ampacity stays at the target or below. */
export function dropDistanceFt(size: string, volts: number, circuit: 'single' | 'three'): { amps: number; ft: number } {
  const amps = table31016(size, DROP_CHART.column) as number;
  const ft = necLongestRun({ size, material: 'Cu', amps, volts, circuit, raceway: 'pvc', pf: 'worst' }, DROP_CHART.targetPct);
  if (ft === null) throw new Error(`dropDistanceFt: no Table 9 row for ${size}`);
  return { amps, ft };
}

const DROP_ROWS = DROP_CHART_SIZES.map((size) => ({ size, ...dropDistanceFt(size, DROP_CHART.volts, 'single') }));

function DropDistancePlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 62 : 74;
  const right = narrow ? 20 : 56;
  const top = 8;
  const rowH = narrow ? 26 : 28;
  const barH = narrow ? 14 : 16;
  const bottom = 42;
  const H = top + DROP_ROWS.length * rowH + bottom;
  const pw = W - left - right;
  const max = 140;
  const x = (v: number) => left + (v / max) * pw;
  const ticks = narrow ? [0, 40, 80, 120] : [0, 20, 40, 60, 80, 100, 120, 140];
  const id = narrow ? 'drop-distance-narrow' : 'drop-distance-wide';
  const first = DROP_ROWS[0];
  const last = DROP_ROWS[DROP_ROWS.length - 1];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={VD}
    >
      <title id={`${id}-title`}>
        {`Longest one-way run within a ${DROP_CHART.targetPct} % voltage drop on a ${DROP_CHART.volts} V single-phase circuit, for copper from 14 AWG to 4/0 in PVC conduit carrying its ampacity in the 60 °C column of NEC Table 310.16: from ${first.ft} ft for 14 AWG to ${last.ft} ft for 4/0`}
      </title>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 4} y2={H - bottom + 4} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={H - bottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Num v={t} src={VD} svg />
          </text>
        </g>
      ))}
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Feet, one way
      </text>
      {DROP_ROWS.map((r, k) => {
        const y = top + k * rowH + (rowH - barH) / 2;
        const cy = y + barH / 2;
        const tipW = narrow ? 168 : 182;
        const tipX = Math.min(x(r.ft) + 8, W - tipW - 1);
        return (
          <g key={r.size} className="viz-mark">
            <rect x={0} y={top + k * rowH} width={W} height={rowH} fill="transparent" />
            <text x={left - 10} y={cy + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              <Size s={r.size} svg />
            </text>
            <path d={barPath(left, y, x(r.ft) - left, barH)} fill={COPPER} className="viz-grow" />
            {(r === first || r === last) && (
              <text x={x(r.ft) + 6} y={cy + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
                <Val v={r.ft} unit="ft" src={VD} svg />
              </text>
            )}
            <g className="viz-tip" aria-hidden="true">
              <rect x={tipX} y={cy - 11} width={tipW} height={22} fill="#ffffff" stroke={INK} strokeWidth={1} />
              <text x={tipX + 6} y={cy + 4.5} fontSize={13} fill={INK}>
                <Val v={r.ft} unit="ft" src={VD} svg /> at <Val v={r.amps} unit="A" src={AMP} svg />
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * How far each copper size can run on a 120 V circuit within a 3 % drop, carrying the current Table 310.16's 60 °C column
 * allows it, in PVC conduit at any power factor. The page's distance table has the same values and the 240 V and
 * three-phase columns.
 */
export function DropDistanceChart() {
  return (
    <div>
      <DropDistancePlot narrow={false} />
      <DropDistancePlot narrow />
    </div>
  );
}

// ── Where the drop happens: out and back (voltage drop calculator's worked example) ──────────────────────────────

/** The worked example the diagram draws: 12 AWG copper in PVC conduit, 20 A over 75 ft on 120 V, a resistive load. */
export const SPLIT_EXAMPLE = necDrop({ size: '12', material: 'Cu', amps: 20, lengthFt: 75, volts: 120, circuit: 'single', raceway: 'pvc', pf: 1 });

function SplitPlot({ narrow }: { narrow: boolean }) {
  const run = SPLIT_EXAMPLE;
  if (!run) throw new Error('SplitPlot: the worked example has no result');
  const W = narrow ? 288 : 560;
  const H = narrow ? 196 : 176;
  const boxW = narrow ? 66 : 104;
  const loadW = narrow ? 92 : 116;
  const boxTop = narrow ? 52 : 44;
  const boxH = narrow ? 92 : 88;
  const yOut = boxTop + 22;
  const yBack = boxTop + boxH - 22;
  const x1 = boxW;
  const x2 = W - loadW;
  const mid = (x1 + x2) / 2;
  const half = run.vdVolts / 2;
  const { volts, amps, lengthFt } = run.input;
  const sig = { sig: NEC_SIG };
  const load = { fixed: decimalsAtSig(run.vdVolts, NEC_SIG) };
  const id = narrow ? 'drop-split-narrow' : 'drop-split-wide';
  const arrow = (x: number, y: number, dir: 1 | -1) => `M${x - 6 * dir},${y - 5}L${x},${y}L${x - 6 * dir},${y + 5}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={VD}
    >
      <title id={`${id}-title`}>
        {`A ${volts} V supply feeding a load ${lengthFt} ft away through two 12 AWG copper wires at ${amps} A: each wire drops half of the total, and the load gets the supply voltage less the total drop`}
      </title>
      {/* supply and load: square boxes in ink, the conductors as two ink lines with the current's direction */}
      <rect x={1} y={boxTop} width={boxW - 2} height={boxH} fill="#ffffff" stroke={INK} strokeWidth={2} />
      <text x={boxW / 2} y={boxTop + boxH / 2 - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Supply
      </text>
      <text x={boxW / 2} y={boxTop + boxH / 2 + 15} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
        <Val v={volts} unit="V" src={VD} svg />
      </text>
      <rect x={x2 + 1} y={boxTop} width={loadW - 2} height={boxH} fill="#ffffff" stroke={INK} strokeWidth={2} />
      <text x={x2 + loadW / 2} y={boxTop + boxH / 2 - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Load
      </text>
      <text x={x2 + loadW / 2} y={boxTop + boxH / 2 + 15} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
        <Val v={run.loadVolts} unit="V" src={VD} format={load} svg />
      </text>
      <line x1={x1} x2={x2} y1={yOut} y2={yOut} stroke={INK} strokeWidth={3} pathLength={1} className="viz-draw" />
      <line x1={x2} x2={x1} y1={yBack} y2={yBack} stroke={INK} strokeWidth={3} pathLength={1} className="viz-draw" />
      <path d={arrow(mid + 10, yOut, 1)} fill="none" stroke={INK} strokeWidth={2} />
      <path d={arrow(mid - 10, yBack, -1)} fill="none" stroke={INK} strokeWidth={2} />
      <text x={mid} y={yOut - 12} textAnchor="middle" fontSize={13} fill={INK} className="viz-pop">
        Out: drops <Val v={half} unit="V" src={VD} format={sig} svg />
      </text>
      <text x={mid} y={yBack + 22} textAnchor="middle" fontSize={13} fill={INK} className="viz-pop">
        Back: drops <Val v={half} unit="V" src={VD} format={sig} svg />
      </text>
      <text x={mid} y={(yOut + yBack) / 2 + 4.5} textAnchor="middle" fontSize={13} fill={MUTED}>
        <Val v={lengthFt} unit="ft" src={VD} svg /> one way
      </text>
      <text x={0} y={narrow ? 18 : 18} fontSize={13} fill={INK}>
        Total drop <Val v={run.vdVolts} unit="V" src={VD} format={sig} svg />, <Val v={run.vdPct} unit="%" src={VD} format={sig} svg />
      </text>
    </svg>
  );
}

/** The worked example drawn: a supply, two conductors and a load, the drop shared by the two conductors. */
export function DropSplitDiagram() {
  return (
    <div>
      <SplitPlot narrow={false} />
      <SplitPlot narrow />
    </div>
  );
}

// ── Low voltage: the same load at 12, 24 and 48 V, drawn to one scale (low voltage calculator, WSZ-006c) ───────────

const DC = 'calc:dc-sizing';
/** The scenario of the drawing: golden case "12 V, 400 W, 40 ft one way, 2% drop, copper at 75 °C", at three voltages. */
export const DISC_SCENARIO = { watts: 400, lengthFt: 40, dropPct: 2, tempC: 75, volts: [12, 24, 48] };

export const DISC_ROWS = DISC_SCENARIO.volts.map((volts) => {
  const r = lowVoltageSize({ volts, amps: DISC_SCENARIO.watts / volts, lengthFt: DISC_SCENARIO.lengthFt, dropPct: DISC_SCENARIO.dropPct, tempC: DISC_SCENARIO.tempC });
  if (!r?.resultSize) throw new Error(`DISC_ROWS: no size at ${volts} V`);
  const diameterIn = (conductor(r.resultSize)?.diameterMm ?? 0) / 25.4;
  return { volts, amps: r.amps, cmil: r.requiredCmil, size: r.resultSize, diameterIn };
});

function DiscPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const pxPerIn = narrow ? 150 : 280;
  const maxR = (Math.max(...DISC_ROWS.map((d) => d.diameterIn)) * pxPerIn) / 2;
  const top = 30;
  const cy = top + maxR + 6;
  const H = cy + maxR + (narrow ? 50 : 54);
  const id = narrow ? 'lv-discs-narrow' : 'lv-discs-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={DC}
    >
      <title id={`${id}-title`}>
        {`Cross sections drawn to one scale of the copper a ${DISC_SCENARIO.watts} W load ${DISC_SCENARIO.lengthFt} ft away needs for a ${DISC_SCENARIO.dropPct} % drop: ` +
          DISC_ROWS.map((d) => `${d.size} AWG at ${d.volts} V`).join(', ')}
      </title>
      <defs>
        <linearGradient id={`${id}-cu`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#f3c193" />
          <stop offset="0.45" stopColor="#d6904f" />
          <stop offset="1" stopColor="#a95a26" />
        </linearGradient>
      </defs>
      {DISC_ROWS.map((d, k) => {
        const cx = (W / 6) * (2 * k + 1);
        const r = (d.diameterIn * pxPerIn) / 2;
        return (
          <g key={d.volts}>
            <text x={cx} y={18} textAnchor="middle" fontSize={narrow ? 14 : 16} fontWeight={800} fill={INK}>
              <Val v={d.volts} unit="V" src={DC} svg />
            </text>
            <g className="viz-pop">
              <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-cu)`} stroke="#6b3112" strokeWidth={0.8} />
              {2 * r > 14 && <circle cx={cx} cy={cy} r={r - 2.2} fill="none" stroke="#ffe2c4" strokeOpacity={0.55} strokeWidth={1} />}
            </g>
            <text x={cx} y={cy + maxR + 24} textAnchor="middle" fontSize={narrow ? 13 : 14} fontWeight={700} fill={INK}>
              <Size s={d.size} svg />
            </text>
            <text x={cx} y={cy + maxR + (narrow ? 42 : 44)} textAnchor="middle" fontSize={13} fill={MUTED}>
              <Val v={d.amps} unit="A" src={DC} format={{ sig: 3 }} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The copper the same load needs at 12, 24 and 48 V, as cut conductors at one scale (The Measured Copper Rule). */
export function LowVoltageDiscs() {
  return (
    <div>
      <DiscPlot narrow={false} />
      <DiscPlot narrow />
    </div>
  );
}

/** The bar chart's scenario: 10 A at 12 V, a 3 % drop (the informational note's figure), copper at 75 °C. */
export const LV_BAR_SCENARIO = { amps: 10, volts: 12, dropPct: VOLTAGE_DROP_NOTE.feederPct, tempC: 75 };
const LV_BAR_SIZES = ['14', '12', '10', '8', '6', '4', '2', '1/0'];
const LV_BAR_ROWS = LV_BAR_SIZES.map((size) => ({
  size,
  ft: lvLengthForDrop(size, LV_BAR_SCENARIO.volts, LV_BAR_SCENARIO.amps, LV_BAR_SCENARIO.dropPct, LV_BAR_SCENARIO.tempC),
}));

function LvBarPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 62 : 74;
  const right = narrow ? 20 : 64;
  const top = 8;
  const rowH = narrow ? 26 : 28;
  const barH = narrow ? 14 : 16;
  const bottom = 42;
  const H = top + LV_BAR_ROWS.length * rowH + bottom;
  const pw = W - left - right;
  const max = 160;
  const x = (v: number) => left + (v / max) * pw;
  const ticks = narrow ? [0, 50, 100, 150] : [0, 20, 40, 60, 80, 100, 120, 140, 160];
  const id = narrow ? 'lv-bars-narrow' : 'lv-bars-wide';
  const first = LV_BAR_ROWS[0];
  const last = LV_BAR_ROWS[LV_BAR_ROWS.length - 1];
  const sig = { sig: 3 };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={DC}
    >
      <title id={`${id}-title`}>
        {`One-way length at which ${LV_BAR_SCENARIO.amps} A at ${LV_BAR_SCENARIO.volts} V DC reaches a ${LV_BAR_SCENARIO.dropPct} % drop, copper at ${LV_BAR_SCENARIO.tempC} °C, for each size from 14 AWG to 1/0`}
      </title>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 4} y2={H - bottom + 4} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={H - bottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Num v={t} src={DC} svg />
          </text>
        </g>
      ))}
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Feet, one way
      </text>
      {LV_BAR_ROWS.map((r, k) => {
        const y = top + k * rowH + (rowH - barH) / 2;
        const cy = y + barH / 2;
        const tipW = narrow ? 120 : 130;
        const tipX = Math.min(x(r.ft) + 8, W - tipW - 1);
        return (
          <g key={r.size} className="viz-mark">
            <rect x={0} y={top + k * rowH} width={W} height={rowH} fill="transparent" />
            <text x={left - 10} y={cy + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              <Size s={r.size} svg />
            </text>
            <path d={barPath(left, y, Math.max(2, x(r.ft) - left), barH)} fill={COPPER} className="viz-grow" />
            {(r === first || r === last) && (
              <text x={x(r.ft) + 6} y={cy + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
                <Val v={r.ft} unit="ft" src={DC} format={sig} svg />
              </text>
            )}
            <g className="viz-tip" aria-hidden="true">
              <rect x={tipX} y={cy - 11} width={tipW} height={22} fill="#ffffff" stroke={INK} strokeWidth={1} />
              <text x={tipX + 6} y={cy + 4.5} fontSize={13} fill={INK}>
                <Val v={r.ft} unit="ft" src={DC} format={sig} svg />
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** How far each copper size carries 10 A at 12 V before a 3 % drop. */
export function LowVoltageBars() {
  return (
    <div>
      <LvBarPlot narrow={false} />
      <LvBarPlot narrow />
    </div>
  );
}

// ── Three-phase: line to line and line to neutral on a wye system (three-phase calculator, WSZ-006d) ───────────────

const TP = 'calc:power';
const NOMINAL = 'us-nominal-voltages';
const POLY = 'mit-polyphase-networks';
const PFC = 'doe-power-factor-cost';
/** The system the phasor drawing shows: the larger nominal wye system (480Y/277 V). */
export const WYE_DRAWN = TP_WYE_SYSTEMS[TP_WYE_SYSTEMS.length - 1];
const PHASOR = '#57514c';

function PhasorPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const R = narrow ? 96 : 140;
  const cx = W / 2;
  const cy = narrow ? 124 : 176;
  const H = cy + R / 2 + (narrow ? 52 : 58);
  const tip = (deg: number) => ({ x: cx + R * Math.cos((deg * Math.PI) / 180), y: cy - R * Math.sin((deg * Math.PI) / 180) });
  // A up, B lower right, C lower left: 120° apart
  const A = tip(90);
  const B = tip(-30);
  const C = tip(210);
  const head = (to: { x: number; y: number }) => {
    const dx = to.x - cx;
    const dy = to.y - cy;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const bx = to.x - ux * 11;
    const by = to.y - uy * 11;
    return `M${to.x},${to.y}L${bx - uy * 5},${by + ux * 5}L${bx + uy * 5},${by - ux * 5}Z`;
  };
  const arcR = narrow ? 24 : 30;
  const arc = `M${cx},${cy - arcR}A${arcR},${arcR} 0 0 1 ${cx + arcR * Math.cos(Math.PI / 6)},${cy + arcR * Math.sin(Math.PI / 6)}`;
  const fs = narrow ? 13 : 14;
  const id = narrow ? 'tp-phasors-narrow' : 'tp-phasors-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={NOMINAL}
    >
      <title id={`${id}-title`}>
        {`The three line-to-neutral voltages of a ${WYE_DRAWN.lineVolts}Y/${WYE_DRAWN.neutralVolts} V system, ${WYE_DRAWN.neutralVolts} V each and 120° apart, and the ${WYE_DRAWN.lineVolts} V between two lines, √3 times longer`}
      </title>
      {[A, B, C].map((t, k) => (
        <g key={k}>
          <line x1={cx} y1={cy} x2={t.x} y2={t.y} stroke={PHASOR} strokeWidth={2.5} pathLength={1} className="viz-draw" />
          <path d={head(t)} fill={PHASOR} className="viz-pop" />
        </g>
      ))}
      {/* the line-to-line voltage between B and C */}
      <line x1={C.x} y1={C.y} x2={B.x} y2={B.y} stroke={INK} strokeWidth={3.5} pathLength={1} className="viz-draw" />
      <path d={arc} fill="none" stroke={MUTED} strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={4} fill={INK} />
      <text x={cx - 10} y={cy + 5} textAnchor="end" fontSize={fs} fontWeight={700} fill={INK}>
        N
      </text>
      <text x={A.x} y={A.y - 8} textAnchor="middle" fontSize={fs} fontWeight={700} fill={INK}>
        A
      </text>
      <text x={B.x + 8} y={B.y + 5} fontSize={fs} fontWeight={700} fill={INK}>
        B
      </text>
      <text x={C.x - 8} y={C.y + 5} textAnchor="end" fontSize={fs} fontWeight={700} fill={INK}>
        C
      </text>
      <text x={cx + 10} y={cy - R * (narrow ? 0.62 : 0.58)} fontSize={fs} fill={INK} className="viz-pop">
        <Val v={WYE_DRAWN.neutralVolts} unit="V" src={NOMINAL} svg /> to neutral
      </text>
      <text x={cx + arcR + 6} y={cy + 4} fontSize={13} fill={MUTED} data-src={POLY}>
        <Num v={120} src={POLY} svg />°
      </text>
      <text x={cx} y={B.y + (narrow ? 26 : 30)} textAnchor="middle" fontSize={fs} fontWeight={700} fill={INK} className="viz-pop">
        <Val v={WYE_DRAWN.lineVolts} unit="V" src={NOMINAL} svg /> line to line
      </text>
      <text x={cx} y={B.y + (narrow ? 44 : 50)} textAnchor="middle" fontSize={13} fill={MUTED} data-src={TP}>
        = √3 × <Val v={WYE_DRAWN.lineVolts / SQRT3} unit="V" src={TP} format={{ sig: 4 }} svg />
      </text>
    </svg>
  );
}

/** A wye system's three voltages to neutral and the voltage between two lines (MIT 6.061 polyphase notes). */
export function WyePhasors() {
  return (
    <div>
      <PhasorPlot narrow={false} />
      <PhasorPlot narrow />
    </div>
  );
}

// ── Three-phase: the power triangle before and after a capacitor bank (the golden case, 100 kW from PF 0.80 to 0.95) ─


function TrianglePlot({ narrow, example, idPrefix }: { narrow: boolean; example: TpResult; idPrefix: string }) {
  const r = example;
  const c = r.correction;
  if (!c) throw new Error('TrianglePlot: no correction');
  const W = narrow ? 288 : 560;
  // px per kW and per kVAR, one scale for both sides, so the longer side fits 150 px (phones) or 310 px
  const k = Math.min(narrow ? 1.5 : 3.1, (narrow ? 150 : 310) / Math.max(r.kw, r.kvar));
  const x0 = narrow ? 14 : 30;
  const top = narrow ? 24 : 26;
  const base = top + r.kvar * k;
  const H = base + (narrow ? 78 : 44);
  const xP = x0 + r.kw * k;
  const yQ1 = base - r.kvar * k;
  const yQ2 = base - c.kvarAfter * k;
  const sig = { sig: 4 };
  const pf2 = { fixed: 2 };
  const fs = narrow ? 13 : 14;
  const id = `${idPrefix}-${narrow ? 'narrow' : 'wide'}`;
  const lx = xP + 10;
  const before = (
    <>
      <Val v={Number(r.kva.toPrecision(4))} unit="kVA" src={TP} svg /> at PF <Num v={r.pf} src={TP} format={pf2} svg />
    </>
  );
  const after = (
    <>
      <Val v={c.kvaAfter} unit="kVA" src={TP} format={sig} svg /> at PF <Num v={c.targetPf} src={TP} format={pf2} svg />
    </>
  );
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={TP}
    >
      <title id={`${id}-title`}>
        {`Power triangle of a ${r.kw} kW load, drawn to scale: at power factor ${r.pf.toFixed(2)} it draws ${Number(r.kvar.toPrecision(4))} kVAR and ${Number(r.kva.toPrecision(4))} kVA; a ${c.capKvar.toPrecision(4)} kVAR capacitor bank brings it to power factor ${c.targetPf.toFixed(2)}, ${c.kvarAfter.toPrecision(4)} kVAR and ${c.kvaAfter.toPrecision(4)} kVA`}
      </title>
      {/* real power along the bottom, reactive power up the right side, apparent power as the long sides */}
      <line x1={x0} y1={base} x2={xP} y2={base} stroke={INK} strokeWidth={3} pathLength={1} className="viz-draw" />
      <line x1={xP} y1={base} x2={xP} y2={yQ2} stroke={PHASOR} strokeWidth={3} pathLength={1} className="viz-draw" />
      <line x1={xP} y1={yQ2} x2={xP} y2={yQ1} stroke={PHASOR} strokeWidth={3} strokeDasharray="5 4" />
      <line x1={x0} y1={base} x2={xP} y2={yQ1} stroke={MUTED} strokeWidth={2} pathLength={1} className="viz-draw" />
      <line x1={x0} y1={base} x2={xP} y2={yQ2} stroke={INK} strokeWidth={2.5} pathLength={1} className="viz-draw" />
      <text x={(x0 + xP) / 2} y={base + 24} textAnchor="middle" fontSize={fs} fontWeight={700} fill={INK}>
        <Val v={r.kw} unit="kW" src={TP} svg /> real power
      </text>
      <text x={lx} y={yQ1 + 4} fontSize={13} fill={MUTED}>
        <Val v={Number(r.kvar.toPrecision(4))} unit="kVAR" src={TP} svg /> before
      </text>
      {/* the capacitor's share of the side: from the corrected reactive power up to the original */}
      <text x={lx} y={(yQ1 + yQ2) / 2 + 2} fontSize={fs} fontWeight={700} fill={INK} className="viz-pop" data-src={PFC}>
        <Val v={c.capKvar} unit="kVAR" src={TP} format={sig} svg />
      </text>
      <text x={lx} y={(yQ1 + yQ2) / 2 + (narrow ? 18 : 20)} fontSize={13} fill={MUTED} className="viz-pop">
        capacitor
      </text>
      <text x={lx} y={(yQ2 + base) / 2 + 4} fontSize={fs} fill={INK} className="viz-pop">
        <Val v={c.kvarAfter} unit="kVAR" src={TP} format={sig} svg /> after
      </text>
      {narrow ? (
        <>
          <Key x={x0} y={base + 50} color={MUTED}>
            {before}
          </Key>
          <Key x={x0} y={base + 70} color={INK}>
            {after}
          </Key>
        </>
      ) : (
        <>
          <text x={x0 + (xP - x0) * 0.42 - 8} y={base - r.kvar * k * 0.42 - 12} textAnchor="end" fontSize={14} fill={MUTED}>
            {before}
          </text>
          <text x={xP - 12} y={base - 14} textAnchor="end" fontSize={14} fontWeight={700} fill={INK}>
            {after}
          </text>
        </>
      )}
    </svg>
  );
}

/** The power triangle before and after power factor correction, to one scale (DOE/GO-10096-286's triangle). */
export function PowerTriangle({ example = PF_EXAMPLE, idPrefix = 'tp-triangle' }: { example?: TpResult; idPrefix?: string }) {
  return (
    <div>
      <TrianglePlot narrow={false} example={example} idPrefix={idPrefix} />
      <TrianglePlot narrow example={example} idPrefix={idPrefix} />
    </div>
  );
}

// ── Single phase vs three phase: power over one cycle (MIT 6.061 polyphase notes) ──────────────────────────────────

const PHASE_GRAY = '#a39b93';

function PhasePowerPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 34 : 44;
  // room for half of the "360°" label, centred on the plot's right end
  const right = narrow ? 18 : 16;
  const top = narrow ? 62 : 48;
  const ph = narrow ? 130 : 170;
  const H = top + ph + 46;
  const pw = W - left - right;
  const x = (deg: number) => left + (deg / 360) * pw;
  const y = (v: number) => top + ph - (v / 2) * ph;
  const steps = 72;
  const path = (f: (deg: number) => number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const deg = (360 * i) / steps;
      return `${i === 0 ? 'M' : 'L'}${x(deg).toFixed(1)},${y(f(deg)).toFixed(1)}`;
    }).join('');
  const rad = (deg: number) => (deg * Math.PI) / 180;
  // at power factor 1: one phase delivers P(1 − cos 2θ); three phases 120° apart each a third of it, summing to P
  const single = (deg: number) => 1 - Math.cos(2 * rad(deg));
  const phase = (k: number) => (deg: number) => (1 - Math.cos(2 * rad(deg - 120 * k))) / 3;
  const total = (deg: number) => phase(0)(deg) + phase(1)(deg) + phase(2)(deg);
  const id = narrow ? 'phase-power-narrow' : 'phase-power-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={POLY}
    >
      <title id={`${id}-title`}>
        Power delivered over one cycle at the same average power: single-phase rises and falls between zero and twice the average; the
        three phases of a balanced three-phase load add up to a constant
      </title>
      <Key x={0} y={narrow ? 16 : 18} color={INK}>
        Three-phase, the sum
      </Key>
      <Key x={narrow ? 0 : 200} y={narrow ? 36 : 18} color={MUTED}>
        Single-phase
      </Key>
      {!narrow && (
        <Key x={340} y={18} color={PHASE_GRAY}>
          Each phase
        </Key>
      )}
      {[0, 1, 2].map((v) => (
        <g key={v}>
          <line x1={left} x2={W - right} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(v) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={v} src={POLY} svg />×
          </text>
        </g>
      ))}
      {[0, 90, 180, 270, 360].map((d) => (
        <text key={d} x={x(d)} y={top + ph + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
          <Num v={d} src={POLY} svg />°
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        One cycle of the voltage
      </text>
      {!narrow &&
        [0, 1, 2].map((k) => (
          <path key={k} d={path(phase(k))} fill="none" stroke={PHASE_GRAY} strokeWidth={1.5} pathLength={1} className="viz-draw" />
        ))}
      <path d={path(single)} fill="none" stroke={MUTED} strokeWidth={2} pathLength={1} className="viz-draw" />
      <path d={path(total)} fill="none" stroke={INK} strokeWidth={3} pathLength={1} className="viz-draw" />
    </svg>
  );
}

/** Instantaneous power over one cycle, single-phase against the three phases' sum, at the same average power. */
export function PhasePowerChart() {
  return (
    <div>
      <PhasePowerPlot narrow={false} />
      <PhasePowerPlot narrow />
    </div>
  );
}

// ── Single phase vs three phase: the same 10 kW at three voltages (golden cases, power group) ─────────────────────

const POWER_ENGINE = 'calc:power';

const BAR_GRAY = '#57514c';

function CompareBarsPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 104 : 150;
  const right = narrow ? 62 : 80;
  const top = 8;
  const rowH = narrow ? 34 : 36;
  const barH = narrow ? 16 : 18;
  const H = top + COMPARE_ROWS.length * rowH + (narrow ? 46 : 30);
  const pw = W - left - right;
  const max = Math.max(...COMPARE_ROWS.map((r) => r.amps));
  const id = narrow ? 'compare-bars-narrow' : 'compare-bars-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={POWER_ENGINE}
    >
      <title id={`${id}-title`}>
        {`Current of a ${COMPARE_KW} kW load at power factor 1: ` +
          COMPARE_ROWS.map((r) => `${r.amps.toPrecision(4)} A at ${r.volts} V ${r.phases === 1 ? 'single-phase' : 'three-phase'}`).join(', ')}
      </title>
      {COMPARE_ROWS.map((r, k) => {
        const yb = top + k * rowH + (rowH - barH) / 2;
        const w = (r.amps / max) * pw;
        return (
          <g key={r.key}>
            <text x={left - 10} y={yb + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK} data-src={NOMINAL}>
              <Val v={r.volts} unit="V" src={NOMINAL} svg /> {r.phases === 1 ? 'single' : 'three'}
            </text>
            <path d={barPath(left, yb, Math.max(2, w), barH)} fill={BAR_GRAY} className="viz-grow" />
            <text x={left + w + 8} y={yb + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.amps} unit="A" src={POWER_ENGINE} format={{ sig: 4 }} svg />
            </text>
          </g>
        );
      })}
      {narrow ? (
        <>
          <text x={0} y={H - 24} fontSize={13} fill={MUTED}>
            Current per line,
          </text>
          <text x={0} y={H - 8} fontSize={13} fill={MUTED}>
            <Val v={COMPARE_KW} unit="kW" src={POWER_ENGINE} svg /> at power factor <Num v={1} src={POWER_ENGINE} svg />
          </text>
        </>
      ) : (
        <text x={left} y={H - 8} fontSize={13} fill={MUTED}>
          Current per line, <Val v={COMPARE_KW} unit="kW" src={POWER_ENGINE} svg /> at power factor <Num v={1} src={POWER_ENGINE} svg />
        </text>
      )}
    </svg>
  );
}

/** One 10 kW load at 240 V single-phase, 208 V three-phase and 480 V three-phase. */
export function CompareCurrentBars() {
  return (
    <div>
      <CompareBarsPlot narrow={false} />
      <CompareBarsPlot narrow />
    </div>
  );
}

// ── Power factor: current for 100 kW at 480 V as the power factor falls (power factor guide) ──────────────────────


function PfBarsPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 70 : 92;
  const right = narrow ? 58 : 72;
  const top = 8;
  const rowH = narrow ? 26 : 28;
  const barH = narrow ? 14 : 16;
  const H = top + PF_BAR_ROWS.length * rowH + (narrow ? 46 : 30);
  const pw = W - left - right;
  const max = Math.max(...PF_BAR_ROWS.map((r) => r.amps));
  const id = narrow ? 'pf-bars-narrow' : 'pf-bars-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={TP}
    >
      <title id={`${id}-title`}>
        {`Current in each line of a ${PF_BARS.kw} kW three-phase load at ${PF_BARS.volts} V as the power factor falls: ` +
          PF_BAR_ROWS.map((r) => `${r.amps.toPrecision(4)} A at ${r.pf}`).join(', ')}
      </title>
      {PF_BAR_ROWS.map((r, k) => {
        const yb = top + k * rowH + (rowH - barH) / 2;
        const w = (r.amps / max) * pw;
        return (
          <g key={r.pf} className="viz-mark">
            <text x={left - 10} y={yb + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              PF <Num v={r.pf} src={TP} format={{ fixed: 2 }} svg />
            </text>
            <path d={barPath(left, yb, Math.max(2, w), barH)} fill={BAR_GRAY} className="viz-grow" />
            <text x={left + w + 8} y={yb + barH / 2 + 4.5} fontSize={13} fill={INK} className="viz-pop">
              <Val v={r.amps} unit="A" src={TP} format={{ sig: 4 }} svg />
            </text>
          </g>
        );
      })}
      {narrow ? (
        <>
          <text x={0} y={H - 24} fontSize={13} fill={MUTED}>
            Amperes per line,
          </text>
          <text x={0} y={H - 8} fontSize={13} fill={MUTED}>
            <Val v={PF_BARS.kw} unit="kW" src={TP} svg /> at <Val v={PF_BARS.volts} unit="V" src={NOMINAL} svg /> three-phase
          </text>
        </>
      ) : (
        <text x={left} y={H - 8} fontSize={13} fill={MUTED}>
          Amperes per line, <Val v={PF_BARS.kw} unit="kW" src={TP} svg /> at <Val v={PF_BARS.volts} unit="V" src={NOMINAL} svg /> three-phase
        </text>
      )}
    </svg>
  );
}

/** The current of one load as its power factor falls. */
export function PfCurrentBars() {
  return (
    <div>
      <PfBarsPlot narrow={false} />
      <PfBarsPlot narrow />
    </div>
  );
}

// ── Volts to amps: the current of one 4,500 W load against voltage, as a fixed power and as a fixed resistance ───────

/** Golden case "4500 W at 240 V" (power) and the 12.8 Ω the same element has at 240 V (R = V² ÷ P). */
export const VA_CHART = { watts: 4500, volts: 240, voltsFrom: 100, voltsTo: 300 };
export const VA_CHART_OHMS = (VA_CHART.volts * VA_CHART.volts) / VA_CHART.watts;

function VoltsAmpsPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 40 : 48;
  const right = narrow ? 16 : 24;
  const top = narrow ? 84 : 66;
  const ph = narrow ? 170 : 210;
  const H = top + ph + 46;
  const pw = W - left - right;
  const { watts, volts, voltsFrom, voltsTo } = VA_CHART;
  const ampsMax = 50;
  const x = (v: number) => left + ((v - voltsFrom) / (voltsTo - voltsFrom)) * pw;
  const y = (a: number) => top + ph - (Math.min(a, ampsMax) / ampsMax) * ph;
  const steps = 80;
  const path = (f: (v: number) => number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const v = voltsFrom + ((voltsTo - voltsFrom) * i) / steps;
      return `${i === 0 ? 'M' : 'L'}${x(v).toFixed(1)},${y(f(v)).toFixed(1)}`;
    }).join('');
  const atPower = (v: number) => watts / v;
  const atOhms = (v: number) => v / VA_CHART_OHMS;
  const meet = atPower(volts);
  const id = narrow ? 'volts-amps-narrow' : 'volts-amps-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={TP}
    >
      <title id={`${id}-title`}>
        {`Current against voltage for a ${watts} W load: held at ${watts} W the current falls as the voltage rises; as a fixed ${VA_CHART_OHMS} Ω resistance it rises with the voltage. Both give ${meet} A at ${volts} V.`}
      </title>
      <Key x={0} y={narrow ? 16 : 18} color={INK}>
        Fixed power, <Val v={watts} unit="W" src={TP} svg />
      </Key>
      <Key x={narrow ? 0 : 230} y={narrow ? 36 : 18} color={MUTED}>
        Fixed resistance, <Val v={VA_CHART_OHMS} unit="Ω" src={TP} svg />
      </Key>
      <Key x={0} y={narrow ? 56 : 42} color={INK} dot>
        Both: <Val v={meet} unit="A" src={TP} svg /> at <Val v={volts} unit="V" src={TP} svg />
      </Key>
      {[0, 10, 20, 30, 40, 50].map((a) => (
        <g key={a}>
          <line x1={left} x2={W - right} y1={y(a)} y2={y(a)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(a) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={a} src={TP} svg />
          </text>
        </g>
      ))}
      {[100, 150, 200, 250, 300].map((v) => (
        <text key={v} x={x(v)} y={top + ph + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
          <Num v={v} src={TP} svg />
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        Volts (amps on the left)
      </text>
      <path d={path(atPower)} fill="none" stroke={INK} strokeWidth={3} pathLength={1} className="viz-draw" />
      <path d={path(atOhms)} fill="none" stroke={MUTED} strokeWidth={2} pathLength={1} className="viz-draw" />
      <circle cx={x(volts)} cy={y(meet)} r={5} fill={INK} stroke="#fff" strokeWidth={2} className="viz-pop" />
    </svg>
  );
}

/** The current of one load against voltage: held at a fixed power, and as a fixed resistance. */
export function VoltsAmpsChart() {
  return (
    <div>
      <VoltsAmpsPlot narrow={false} />
      <VoltsAmpsPlot narrow />
    </div>
  );
}

// ── Electrical power calculations (WSZ-007e): one load's power triangle, and watts per ampere ──────────────────────

/** Golden case "50 A three-phase 480 V PF 0.92 to watts" (power), drawn to one scale for kW and kVAR. */
function WorkedTrianglePlot({ narrow }: { narrow: boolean }) {
  const r = GUIDE_EXAMPLES.fromAmps;
  const kw = r.kw;
  const kvar = r.kvar;
  const pf = r.pf;
  if (kw === null || kvar === null || pf === null) throw new Error('WorkedTrianglePlot: the example has no power factor');
  const W = narrow ? 288 : 560;
  const x0 = narrow ? 14 : 30;
  const top = narrow ? 22 : 24;
  // px per kW and per kVAR: the real power side spans 170 px (phones) or 360 px
  const k = (narrow ? 170 : 360) / kw;
  const xP = x0 + kw * k;
  const base = top + kvar * k;
  const H = base + (narrow ? 64 : 44);
  const sig = { sig: 4 };
  const fs = narrow ? 13 : 14;
  const arcR = narrow ? 46 : 54;
  const phi = Math.acos(pf);
  // the label sits right of the arc, where the long side has risen clear of its cap height
  const labelX = x0 + arcR + 14;
  const id = narrow ? 'worked-triangle-narrow' : 'worked-triangle-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H.toFixed(1)}`}
      width={W}
      height={Number(H.toFixed(1))}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={TP}
    >
      <title id={`${id}-title`}>
        {`Power triangle of ${r.amps} A on ${r.volts} V three-phase at power factor ${pf}, drawn to scale: ${Number(kw.toPrecision(4))} kW real power, ${Number(kvar.toPrecision(4))} kVAR reactive power and ${Number(r.kva.toPrecision(4))} kVA apparent power`}
      </title>
      {/* real power along the bottom, reactive power up the right side at 90°, apparent power as the long side */}
      <line x1={x0} y1={base} x2={xP} y2={base} stroke={INK} strokeWidth={3} pathLength={1} className="viz-draw" />
      <line x1={xP} y1={base} x2={xP} y2={top} stroke={PHASOR} strokeWidth={3} pathLength={1} className="viz-draw" />
      <line x1={x0} y1={base} x2={xP} y2={top} stroke={MUTED} strokeWidth={2} pathLength={1} className="viz-draw" />
      <path d={`M${xP - 10},${base}V${base - 10}H${xP}`} fill="none" stroke={MUTED} strokeWidth={1} />
      <path
        d={`M${x0 + arcR},${base}A${arcR} ${arcR} 0 0 0 ${(x0 + arcR * Math.cos(phi)).toFixed(1)},${(base - arcR * Math.sin(phi)).toFixed(1)}`}
        fill="none"
        stroke={MUTED}
        strokeWidth={1.5}
      />
      <text x={labelX} y={base - 8} fontSize={13} fill={INK} className="viz-pop">
        PF <Num v={pf} src={TP} svg />
      </text>
      <text x={(x0 + xP) / 2} y={base + 24} textAnchor="middle" fontSize={fs} fontWeight={700} fill={INK}>
        <Val v={kw} unit="kW" src={TP} format={sig} svg /> real power
      </text>
      <text x={xP + 10} y={(top + base) / 2} fontSize={fs} fontWeight={700} fill={INK} className="viz-pop">
        <Val v={kvar} unit="kVAR" src={TP} format={sig} svg />
      </text>
      <text x={xP + 10} y={(top + base) / 2 + 18} fontSize={13} fill={MUTED} className="viz-pop">
        {narrow ? 'reactive' : 'reactive power'}
      </text>
      {narrow ? (
        <Key x={x0} y={base + 52} color={MUTED}>
          <Val v={r.kva} unit="kVA" src={TP} format={sig} svg /> apparent power
        </Key>
      ) : (
        <text x={(x0 + xP) / 2 - 14} y={(top + base) / 2 - 10} textAnchor="end" fontSize={14} fill={INK} className="viz-pop">
          <Val v={r.kva} unit="kVA" src={TP} format={sig} svg /> apparent power
        </text>
      )}
    </svg>
  );
}

/** The real, reactive and apparent power of 50 A on 480 V three-phase at power factor 0.92, to one scale. */
export function WorkedPowerTriangle() {
  return (
    <div>
      <WorkedTrianglePlot narrow={false} />
      <WorkedTrianglePlot narrow />
    </div>
  );
}

function WattsPerAmpPlot({ narrow }: { narrow: boolean }) {
  const rows = WATTS_PER_AMP_ROWS;
  const W = narrow ? 288 : 560;
  const left = narrow ? 104 : 150;
  const right = narrow ? 62 : 80;
  const top = 8;
  const rowH = narrow ? 34 : 36;
  const barH = narrow ? 16 : 18;
  const H = top + rows.length * rowH + (narrow ? 46 : 30);
  const pw = W - left - right;
  const max = Math.max(...rows.map((r) => r.watts));
  const w4 = (v: number) => Number(v.toPrecision(4));
  const id = narrow ? 'watts-per-amp-narrow' : 'watts-per-amp-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={TP}
    >
      <title id={`${id}-title`}>
        {'Watts per ampere of line current at power factor 1: ' +
          rows.map((r) => `${w4(r.watts)} W at ${r.volts} V ${r.phases === 1 ? 'single-phase' : 'three-phase'}`).join(', ')}
      </title>
      {rows.map((r, i) => {
        const yb = top + i * rowH + (rowH - barH) / 2;
        const w = (r.watts / max) * pw;
        return (
          <g key={r.key}>
            <text x={left - 10} y={yb + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK} data-src={NOMINAL}>
              <Val v={r.volts} unit="V" src={NOMINAL} svg /> {r.phases === 1 ? 'single' : 'three'}
            </text>
            <path d={barPath(left, yb, Math.max(2, w), barH)} fill={BAR_GRAY} className="viz-grow" />
            <text x={left + w + 8} y={yb + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={w4(r.watts)} unit="W" src={TP} svg />
            </text>
          </g>
        );
      })}
      {narrow ? (
        <>
          <text x={0} y={H - 24} fontSize={13} fill={MUTED}>
            Watts per amp of line current,
          </text>
          <text x={0} y={H - 8} fontSize={13} fill={MUTED}>
            at power factor <Num v={1} src={TP} svg />
          </text>
        </>
      ) : (
        <text x={left} y={H - 8} fontSize={13} fill={MUTED}>
          Watts per amp of line current, at power factor <Num v={1} src={TP} svg />
        </text>
      )}
    </svg>
  );
}

/** Watts per ampere at power factor 1 at 120 and 240 V single-phase and 208 and 480 V three-phase. */
export function WattsPerAmpBars() {
  return (
    <div>
      <WattsPerAmpPlot narrow={false} />
      <WattsPerAmpPlot narrow />
    </div>
  );
}

// ── Ground wire calculator (WSZ-008a): Table 250.122 as steps, and a 200 A service's wires to one scale ─────────────

const GND = 'nec-250-grounding';
const GND_CALC = 'calc:grounding';
const EGC_TICKS_A = [15, 100, 600, 6000];
const EGC_TICK_SIZES = ['14', '8', '2', '2/0', '250', '750'];

function EgcStepPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 76;
  const right = narrow ? 14 : 92;
  const top = narrow ? 62 : 40;
  const ph = narrow ? 200 : 230;
  const H = top + ph + 48;
  const pw = W - left - right;
  const aMin = Math.log10(15);
  const aMax = Math.log10(6000);
  const cMin = Math.log10(areaCmil('14') * 0.85);
  const cMax = Math.log10(areaCmil('1250') * 1.1);
  const x = (a: number) => left + ((Math.log10(a) - aMin) / (aMax - aMin)) * pw;
  const y = (size: string) => top + ph - ((Math.log10(areaCmil(size)) - cMin) / (cMax - cMin)) * ph;
  const steps = (pick: (r: (typeof TABLE_250_122_ROWS)[number]) => string) => {
    let d = '';
    let from = 15;
    TABLE_250_122_ROWS.forEach((r, k) => {
      const yy = y(pick(r)).toFixed(1);
      d += `${k === 0 ? 'M' : 'L'}${x(from).toFixed(1)},${yy}H${x(r.rowA).toFixed(1)}`;
      from = r.rowA;
    });
    return d;
  };
  const last = TABLE_250_122_ROWS[TABLE_250_122_ROWS.length - 1];
  const id = narrow ? 'egc-steps-narrow' : 'egc-steps-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={GND}
    >
      <title id={`${id}-title`}>
        {`Equipment grounding conductor size against the breaker or fuse rating, NEC Table 250.122: from 14 AWG copper and 12 AWG aluminum at 15 A to ${last.cu} kcmil copper and ${last.alCca} kcmil aluminum at 6000 A`}
      </title>
      <Key x={0} y={16} color={COPPER}>
        Copper
      </Key>
      <Key x={narrow ? 0 : 110} y={narrow ? 36 : 16} color={ALUMINUM}>
        Aluminum or copper-clad aluminum
      </Key>
      {EGC_TICK_SIZES.map((s) => (
        <g key={s}>
          <line x1={left} x2={W - right} y1={y(s)} y2={y(s)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(s) + 4.5} textAnchor="end" fontSize={13} fill={MUTED} data-size={s}>
            <Size s={s} svg />
          </text>
        </g>
      ))}
      {EGC_TICKS_A.map((a) => (
        <text key={a} x={x(a)} y={top + ph + 20} textAnchor={a === 6000 ? 'end' : a === 15 ? 'start' : 'middle'} fontSize={13} fill={MUTED}>
          <Val v={a} unit="A" src={GND} svg />
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        Breaker or fuse rating (size on the left)
      </text>
      <path d={steps((r) => r.alCca)} fill="none" stroke={ALUMINUM} strokeWidth={2.5} pathLength={1} className="viz-draw" />
      <path d={steps((r) => r.cu)} fill="none" stroke={COPPER} strokeWidth={2.5} pathLength={1} className="viz-draw" />
      {!narrow && (
        <>
          <text x={W - right + 8} y={y(last.alCca) + 4.5} fontSize={13} fill={INK} className="viz-pop">
            <Size s={last.alCca} svg />
          </text>
          <text x={W - right + 8} y={y(last.cu) + 4.5} fontSize={13} fill={INK} className="viz-pop">
            <Size s={last.cu} svg />
          </text>
        </>
      )}
    </svg>
  );
}

/** Table 250.122 as two step lines, copper and aluminum, against the rating on a log scale. */
export function EgcStepChart() {
  return (
    <div>
      <EgcStepPlot narrow={false} />
      <EgcStepPlot narrow />
    </div>
  );
}

/** A dwelling service's copper conductor (Table 310.12) and electrode conductor (Table 250.66), and the EGC of a feeder on a breaker of the same rating (Table 250.122). */
export function serviceDiscs(ratingA: number) {
  const s = serviceLookup(ratingA);
  const egc = egcRow(ratingA);
  if (!s || !egc) throw new Error(`serviceDiscs: no ${ratingA} A row`);
  const disc = (size: string) => ({ size, diameterIn: (conductor(size)?.diameterMm ?? 0) / 25.4 });
  return [
    { key: 'service', label: 'Service', note: 'Table 310.12', src: 'nec-310-12', ...disc(s.cu) },
    { key: 'gec', label: 'GEC', note: 'Table 250.66', src: GND, ...disc(s.gecForCuService.cu) },
    { key: 'egc', label: 'EGC', note: 'Table 250.122', src: GND, ...disc(egc.cu) },
  ];
}

/** Golden case "200 A 120/240 V dwelling service" (service-lookup): its copper service conductor and GEC, and the EGC of a 200 A feeder. */
export const SERVICE_200 = serviceDiscs(200);

// one scale for every rating, so the 100 A and 200 A guides draw a 4 AWG conductor the same size
const DISC_PX_PER_IN = { narrow: 170, wide: 300 };

function ServiceDiscPlot({ narrow, ratingA }: { narrow: boolean; ratingA: number }) {
  const discs = ratingA === 200 ? SERVICE_200 : serviceDiscs(ratingA);
  const W = narrow ? 288 : 560;
  const pxPerIn = narrow ? DISC_PX_PER_IN.narrow : DISC_PX_PER_IN.wide;
  const maxR = (Math.max(...discs.map((d) => d.diameterIn)) * pxPerIn) / 2;
  const top = 30;
  const cy = top + maxR + 6;
  const H = cy + maxR + (narrow ? 50 : 54);
  const id = `service-discs${ratingA === 200 ? '' : `-${ratingA}`}-${narrow ? 'narrow' : 'wide'}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={GND_CALC}
    >
      <title id={`${id}-title`}>
        {`Cross sections drawn to one scale, as solid copper: a ${ratingA} A dwelling service's ${discs[0].size} AWG conductor, its ${discs[1].size} AWG grounding electrode conductor, and the ${discs[2].size} AWG equipment grounding conductor of a ${ratingA} A feeder`}
      </title>
      <defs>
        <linearGradient id={`${id}-cu`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#f3c193" />
          <stop offset="0.45" stopColor="#d6904f" />
          <stop offset="1" stopColor="#a95a26" />
        </linearGradient>
      </defs>
      {discs.map((d, k) => {
        const cx = (W / 6) * (2 * k + 1);
        const r = (d.diameterIn * pxPerIn) / 2;
        return (
          <g key={d.key}>
            <text x={cx} y={18} textAnchor="middle" fontSize={narrow ? 14 : 16} fontWeight={800} fill={INK}>
              {d.label}
            </text>
            <g className="viz-pop">
              <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-cu)`} stroke="#6b3112" strokeWidth={0.8} />
              {2 * r > 14 && <circle cx={cx} cy={cy} r={r - 2.2} fill="none" stroke="#ffe2c4" strokeOpacity={0.55} strokeWidth={1} />}
            </g>
            <text x={cx} y={cy + maxR + 24} textAnchor="middle" fontSize={narrow ? 13 : 14} fontWeight={700} fill={INK} data-src={d.src}>
              <Size s={d.size} svg />
            </text>
            <text x={cx} y={cy + maxR + (narrow ? 42 : 44)} textAnchor="middle" fontSize={13} fill={MUTED} data-src={d.src}>
              {d.note}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A dwelling service's copper conductor and grounding electrode conductor, and a feeder's EGC at the same rating, to one scale. */
export function ServiceGroundDiscs({ ratingA = 200 }: { ratingA?: number }) {
  return (
    <div>
      <ServiceDiscPlot narrow={false} ratingA={ratingA} />
      <ServiceDiscPlot narrow ratingA={ratingA} />
    </div>
  );
}

// ── Service entrance calculator (WSZ-008b): Table 310.12 as steps, and a 200 A service's voltage drop by length ──────

const SVC_SRC = 'nec-310-12';
const SVC_CALC = 'calc:service-lookup';
const SVC_TICK_SIZES = ['4', '1', '2/0', '4/0', '350', '600'];

function ServiceStepPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 76;
  const right = narrow ? 14 : 92;
  const top = narrow ? 62 : 40;
  const ph = narrow ? 200 : 230;
  const H = top + ph + 48;
  const pw = W - left - right;
  // each row's step runs from its rating to the next row's; the last one runs past 400 A to the edge
  const aMin = 100;
  const aMax = 425;
  const cMin = Math.log10(areaCmil('4') * 0.8);
  const cMax = Math.log10(areaCmil('600') * 1.12);
  const x = (a: number) => left + ((a - aMin) / (aMax - aMin)) * pw;
  const y = (size: string) => top + ph - ((Math.log10(areaCmil(size)) - cMin) / (cMax - cMin)) * ph;
  const steps = (pick: (r: (typeof TABLE_310_12_ROWS)[number]) => string) =>
    TABLE_310_12_ROWS.map((r, k) => {
      const to = k + 1 < TABLE_310_12_ROWS.length ? TABLE_310_12_ROWS[k + 1].ratingA : aMax;
      return `${k === 0 ? 'M' : 'L'}${x(r.ratingA).toFixed(1)},${y(pick(r)).toFixed(1)}H${x(to).toFixed(1)}`;
    }).join('');
  const last = TABLE_310_12_ROWS[TABLE_310_12_ROWS.length - 1];
  const id = narrow ? 'service-steps-narrow' : 'service-steps-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={SVC_SRC}
    >
      <title id={`${id}-title`}>
        {`Service conductor size against the service rating, NEC Table 310.12: from ${TABLE_310_12_ROWS[0].cu} AWG copper and ${TABLE_310_12_ROWS[0].alCca} AWG aluminum at ${TABLE_310_12_ROWS[0].ratingA} A to ${last.cu} kcmil copper and ${last.alCca} kcmil aluminum at ${last.ratingA} A`}
      </title>
      <Key x={0} y={16} color={COPPER}>
        Copper
      </Key>
      <Key x={narrow ? 0 : 110} y={narrow ? 36 : 16} color={ALUMINUM}>
        Aluminum or copper-clad aluminum
      </Key>
      {SVC_TICK_SIZES.map((sz) => (
        <g key={sz}>
          <line x1={left} x2={W - right} y1={y(sz)} y2={y(sz)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(sz) + 4.5} textAnchor="end" fontSize={13} fill={MUTED} data-size={sz}>
            <Size s={sz} svg />
          </text>
        </g>
      ))}
      {[100, 200, 300, 400].map((a) => (
        <text key={a} x={x(a)} y={top + ph + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
          <Val v={a} unit="A" src={SVC_SRC} svg />
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        Service rating (size on the left)
      </text>
      <path d={steps((r) => r.alCca)} fill="none" stroke={ALUMINUM} strokeWidth={2.5} pathLength={1} className="viz-draw" />
      <path d={steps((r) => r.cu)} fill="none" stroke={COPPER} strokeWidth={2.5} pathLength={1} className="viz-draw" />
      {!narrow && (
        <>
          <text x={W - right + 8} y={y(last.alCca) + 4.5} fontSize={13} fill={INK} className="viz-pop">
            <Size s={last.alCca} svg />
          </text>
          <text x={W - right + 8} y={y(last.cu) + 4.5} fontSize={13} fill={INK} className="viz-pop">
            <Size s={last.cu} svg />
          </text>
        </>
      )}
    </svg>
  );
}

/** Table 310.12 as two step lines, copper and aluminum, against the service rating. */
export function ServiceStepChart() {
  return (
    <div>
      <ServiceStepPlot narrow={false} />
      <ServiceStepPlot narrow />
    </div>
  );
}

/** A 200 A dwelling service at full load: its Table 310.12 copper and aluminum conductors' voltage drop by one-way length. */
export const SERVICE_DROP = { ratingA: 200, lengthsFt: [0, 100, 200, 300, 400, 500] };

function dropPct(material: 'Cu' | 'Al', lengthFt: number): number {
  if (lengthFt === 0) return 0;
  const r = serviceEntrance(SERVICE_DROP.ratingA, material, { lengthFt, amps: SERVICE_DROP.ratingA });
  if (isServiceError(r) || !r.drop) throw new Error('SERVICE_DROP: no drop');
  return r.drop.result.vdPct;
}

function ServiceDropPlot({ narrow, note }: { narrow: boolean; note: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 40 : 48;
  const right = narrow ? 16 : 24;
  const top = narrow ? 62 : 44;
  const ph = narrow ? 170 : 210;
  const H = top + ph + 46;
  const pw = W - left - right;
  const maxFt = SERVICE_DROP.lengthsFt[SERVICE_DROP.lengthsFt.length - 1];
  const maxPct = 10;
  const x = (ft: number) => left + (ft / maxFt) * pw;
  const y = (pct: number) => top + ph - (pct / maxPct) * ph;
  const s = serviceLookup(SERVICE_DROP.ratingA);
  if (!s) throw new Error('SERVICE_DROP: no row');
  const line = (m: 'Cu' | 'Al') => SERVICE_DROP.lengthsFt.map((ft, k) => `${k === 0 ? 'M' : 'L'}${x(ft).toFixed(1)},${y(dropPct(m, ft)).toFixed(1)}`).join('');
  const endCu = dropPct('Cu', maxFt);
  const endAl = dropPct('Al', maxFt);
  const id = `service-drop${note ? '-note' : ''}-${narrow ? 'narrow' : 'wide'}`;
  const notePct = VOLTAGE_DROP_NOTE.feederPct;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={SVC_CALC}
    >
      <title id={`${id}-title`}>
        {`Voltage drop of a ${SERVICE_DROP.ratingA} A dwelling service at full load against one-way length: at ${maxFt} ft, ${endCu.toFixed(2)} % on ${s.cu} AWG copper and ${endAl.toFixed(2)} % on ${s.alCca} AWG aluminum of ${SERVICE_VOLTS} V`}
      </title>
      <Key x={0} y={16} color={COPPER}>
        <Size s={s.cu} svg /> copper
      </Key>
      <Key x={narrow ? 0 : 150} y={narrow ? 36 : 16} color={ALUMINUM}>
        <Size s={s.alCca} svg /> aluminum
      </Key>
      {[0, 2, 4, 6, 8, 10].map((p) => (
        <g key={p}>
          <line x1={left} x2={W - right} y1={y(p)} y2={y(p)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(p) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={p} src={SVC_CALC} svg />
          </text>
        </g>
      ))}
      {SERVICE_DROP.lengthsFt.map((ft) => (
        <text key={ft} x={x(ft)} y={top + ph + 20} textAnchor={ft === maxFt ? 'end' : ft === 0 ? 'start' : 'middle'} fontSize={13} fill={MUTED}>
          <Num v={ft} src={SVC_CALC} svg />
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        One-way length, ft (drop in % on the left)
      </text>
      {note && (
        <g data-src="nec-continuous-load">
          <line x1={left} x2={W - right} y1={y(notePct)} y2={y(notePct)} stroke={INK} strokeWidth={1.5} strokeDasharray="5 4" />
          <text x={W - right} y={y(notePct) + 18} textAnchor="end" fontSize={13} fill={INK}>
            <Val v={notePct} unit="%" src="nec-continuous-load" svg />: the feeder note
          </text>
        </g>
      )}
      <path d={line('Al')} fill="none" stroke={ALUMINUM} strokeWidth={2.5} pathLength={1} className="viz-draw" />
      <path d={line('Cu')} fill="none" stroke={COPPER} strokeWidth={2.5} pathLength={1} className="viz-draw" />
    </svg>
  );
}

/**
 * A 200 A service at full load: voltage drop against one-way length on its copper and aluminum conductors; with `note`,
 * the 215.2(A) informational note's feeder figure as a dashed line.
 */
export function ServiceDropChart({ note = false }: { note?: boolean }) {
  return (
    <div>
      <ServiceDropPlot narrow={false} note={note} />
      <ServiceDropPlot narrow note={note} />
    </div>
  );
}

// ── 200 A guide (WSZ-008c): the 75 °C ampacities around a 200 A service's sizes, against 83 % of 200 A and 200 A ─────

const LADDER_SRC = 'nec-310-16';

function LadderPlot({ narrow }: { narrow: boolean }) {
  const g = GUIDE_200;
  const W = narrow ? 288 : 560;
  const left = narrow ? 84 : 112;
  const right = narrow ? 14 : 30;
  const top = narrow ? 64 : 56;
  const rowH = narrow ? 24 : 26;
  const headH = narrow ? 24 : 26;
  const gap = 10;
  const groups: { side: GuideSide; name: string; color: string }[] = [
    { side: g.cu, name: 'Copper', color: COPPER },
    { side: g.al, name: 'Aluminum', color: ALUMINUM },
  ];
  const bodyH = groups.reduce((h, grp) => h + headH + grp.side.ladder.length * rowH, 0) + gap;
  const H = top + bodyH + 44;
  const pw = W - left - right;
  const aMin = 140;
  // room right of the largest dot for its label on a phone
  const aMax = narrow ? 260 : 250;
  const x = (a: number) => left + ((a - aMin) / (aMax - aMin)) * pw;
  const ticks = narrow ? [150, 200, 250] : [150, 175, 200, 225, 250];
  const plotTop = top - 6;
  const plotBottom = top + bodyH;
  const id = narrow ? 'ladder-200-narrow' : 'ladder-200-wide';
  let yAt = top;
  const rows = groups.map((grp, gi) => {
    const head = yAt + (gi === 0 ? 0 : gap);
    yAt = head + headH;
    const items = grp.side.ladder.map((r) => {
      const cy = yAt + rowH / 2;
      yAt += rowH;
      return { ...r, cy };
    });
    return { ...grp, head, items };
  });
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={LADDER_SRC}
    >
      <title id={`${id}-title`}>
        {`Allowable ampacity at ${g.column} °C, NEC Table 310.16, of the sizes around a ${g.ratingA} A service: ${g.cu.ladder.map((r) => `${formatSize(r.size)} copper ${r.amps} A`).join(', ')}; ${g.al.ladder.map((r) => `${formatSize(r.size)} aluminum ${r.amps} A`).join(', ')}. Sizes whose ampacity falls between ${g.minA} A (83 % of ${g.ratingA} A) and ${g.ratingA} A meet Table 310.12 for a dwelling service but do not carry the full ${g.ratingA} A.`}
      </title>
      <rect x={x(g.minA)} y={plotTop} width={x(g.ratingA) - x(g.minA)} height={plotBottom - plotTop} fill="#f5f2ee" />
      <text x={x(g.minA)} y={narrow ? 18 : 20} fontSize={13} fill={INK}>
        Dwelling service only
      </text>
      <text x={x(g.minA)} y={narrow ? 36 : 38} fontSize={13} fill={MUTED}>
        <Val v={g.minA} unit="A" src="calc:service-lookup" svg /> to <Val v={g.ratingA} unit="A" src="nec-310-12" svg />
      </text>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={plotTop} y2={plotBottom} stroke={t === g.ratingA ? INK : GRID} strokeWidth={t === g.ratingA ? 1.5 : 1} />
          <text x={x(t)} y={plotBottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Val v={t} unit="A" src={LADDER_SRC} svg />
          </text>
        </g>
      ))}
      {!ticks.includes(g.ratingA) && <line x1={x(g.ratingA)} x2={x(g.ratingA)} y1={plotTop} y2={plotBottom} stroke={INK} strokeWidth={1.5} />}
      <line x1={x(g.minA)} x2={x(g.minA)} y1={plotTop} y2={plotBottom} stroke={INK} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Ampacity, {g.column} °C column
      </text>
      {rows.map((grp) => (
        <g key={grp.name}>
          <text x={0} y={grp.head + headH - 8} fontSize={13} fontWeight={600} fill={INK}>
            {grp.name}
          </text>
          {grp.items.map((r) => {
            const pick = r.size === grp.side.dwelling || r.size === grp.side.feeder;
            return (
              <g key={r.size} className="viz-mark">
                <text x={left - 12} y={r.cy + 4.5} textAnchor="end" fontSize={13} fill={INK} fontWeight={pick ? 600 : 400}>
                  <Size s={r.size} svg />
                </text>
                <line x1={left} x2={W - right} y1={r.cy} y2={r.cy} stroke={GRID} strokeWidth={1} />
                <circle cx={x(r.amps)} cy={r.cy} r={6} fill={grp.color} stroke="#ffffff" strokeWidth={2} className="viz-pop" />
                <text x={x(r.amps) + 11} y={r.cy + 4.5} fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                  <Val v={r.amps} unit="A" src={LADDER_SRC} svg />
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/**
 * The 200 A guide's answer as a picture: each size's 75 °C ampacity as a dot, with the band from 83 % of 200 A to
 * 200 A where Table 310.12 allows a size for a dwelling service that Table 310.16 doesn't allow for another feeder.
 */
export function Service200Ladder() {
  return (
    <div>
      <LadderPlot narrow={false} />
      <LadderPlot narrow />
    </div>
  );
}

// ── Ampacity calculator (WSZ-009a): one run's steps as bars, with the termination caps as lines ─────────────────────

function AmpacityStepsPlot({ run, id, narrow }: { run: AmpacityRun; id: string; narrow: boolean }) {
  const { result, caps } = run;
  if (result.tableAmpacity === null || result.correctionFactor === null || result.ampacity === null) {
    throw new Error('AmpacityStepsChart: the run has no corrected ampacity');
  }
  const afterAmbient = result.tableAmpacity * result.correctionFactor;
  const bars = [
    { key: 'table', label: 'Table 310.16', sub: `${run.column} °C column`, v: result.tableAmpacity, src: AMP },
    { key: 'ambient', label: 'Heat', sub: `× ${result.correctionFactor.toFixed(2)}`, v: afterAmbient, src: 'calc:ampacity' },
    { key: 'bundle', label: 'Bundling', sub: `${result.adjustmentPercent} %`, v: result.ampacity, src: 'calc:ampacity' },
  ];
  const W = narrow ? 288 : 560;
  const left = narrow ? 92 : 120;
  const right = narrow ? 52 : 64;
  const top = narrow ? 30 : 34;
  const rowH = narrow ? 46 : 50;
  const barH = narrow ? 22 : 24;
  const H = top + bars.length * rowH + 52;
  const pw = W - left - right;
  const max = Math.max(result.tableAmpacity, ...caps.map((c) => c.tableA ?? 0)) * 1.08;
  const x = (v: number) => left + (v / max) * pw;
  const capLines = caps.filter((c) => c.tableA !== null) as { column: number; tableA: number }[];
  const fullId = `${id}-${narrow ? 'narrow' : 'wide'}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${fullId}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src="calc:ampacity"
    >
      <title id={`${fullId}-title`}>
        {`${formatSize(run.size)} ${run.material === 'Cu' ? 'copper' : 'aluminum'} from the ${run.column} °C column of Table 310.16: ${result.tableAmpacity} A, ${afterAmbient.toFixed(2)} A after the ambient factor ${result.correctionFactor.toFixed(2)}, ${result.ampacity.toFixed(2)} A after ${result.adjustmentPercent} % for bundling; the terminal columns allow ${capLines.map((c) => `${c.tableA} A at ${c.column} °C`).join(' and ')}`}
      </title>
      {/* the limits first, so the bar labels and their halos sit over the lines */}
      {capLines.map((c, k) => (
        <g key={c.column} data-src="nec-110-14c">
          <line x1={x(c.tableA)} x2={x(c.tableA)} y1={top - 10} y2={top + bars.length * rowH - 12} stroke={INK} strokeWidth={1.5} strokeDasharray={k === 0 ? '5 4' : undefined} />
          <text x={x(c.tableA)} y={top + bars.length * rowH + (k === 0 ? 6 : 24)} textAnchor="middle" fontSize={13} fill={INK}>
            <Val v={c.column} unit="°C" src="nec-110-14c" svg /> terminals: <Val v={c.tableA} unit="A" src={AMP} svg />
          </text>
        </g>
      ))}
      {bars.map((b, k) => {
        const y = top + k * rowH;
        return (
          <g key={b.key}>
            <text x={left - 12} y={y + barH / 2 - 1} textAnchor="end" fontSize={13} fill={INK}>
              {b.label}
            </text>
            <text x={left - 12} y={y + barH / 2 + 15} textAnchor="end" fontSize={13} fill={MUTED}>
              {b.sub}
            </text>
            <path d={barPath(left, y, x(b.v) - left, barH)} fill={COPPER} className="viz-grow" />
            {/* a white plate under the value, so a limit line never runs through it (about 7.5 px a character at 13 px) */}
            <rect x={x(b.v) + 4} y={y + barH / 2 - 9} width={(String(Number(b.v.toFixed(2))).length + 2) * 7.5 + 6} height={18} fill="#ffffff" />
            <text x={x(b.v) + 8} y={y + barH / 2 + 4.5} fontSize={13} fill={INK}>
              <Val v={Number(b.v.toFixed(2))} unit="A" src={b.src} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** One ampacity run as three bars (table value, after heat, after bundling) against its termination caps. */
export function AmpacityStepsChart({ run, id }: { run: AmpacityRun; id: string }) {
  return (
    <div>
      <AmpacityStepsPlot run={run} id={id} narrow={false} />
      <AmpacityStepsPlot run={run} id={id} narrow />
    </div>
  );
}

// ── Wire size calculator (WSZ-009b): the size two common circuits need as the run gets longer ─────────────────────

const SIZING = 'calc:conductor-sizing';

function LengthBandsPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 78;
  const right = narrow ? 10 : 24;
  const top = 4;
  const headH = narrow ? 28 : 30;
  const rowH = narrow ? 26 : 28;
  const barH = narrow ? 14 : 16;
  const gap = 14;
  const max = LENGTH_MAX_FT_CHART;
  const pw = W - left - right;
  const x = (ft: number) => left + (ft / max) * pw;
  const ticks = narrow ? [0, 80, 160, 240] : [0, 60, 120, 180, 240];
  // each track: its heading row, then one row per band, with a gap between the tracks
  const groups = LENGTH_TRACKS.map((track, gi) => {
    const before = LENGTH_TRACKS.slice(0, gi).reduce((h, t) => h + gap + headH + t.bands.length * rowH, 0);
    const head = top + before;
    const items = track.bands.map((band, k) => ({ ...band, cy: head + headH + k * rowH + rowH / 2, last: k === track.bands.length - 1 }));
    return { track, head, items };
  });
  const lastGroup = groups[groups.length - 1];
  const plotBottom = lastGroup.head + headH + lastGroup.items.length * rowH + 4;
  const H = plotBottom + 44;
  const id = narrow ? 'length-bands-narrow' : 'length-bands-wide';
  const summary = LENGTH_TRACKS.map(
    (t) =>
      `a ${t.ratingA} A circuit at ${t.volts} V needs ${t.bands
        .map((b, k) => (k === t.bands.length - 1 ? `${formatSize(b.size)} from ${b.fromFt} ft` : `${formatSize(b.size)} to ${b.toFt} ft`))
        .join(', ')}`,
  ).join('; ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={SIZING}
    >
      <title id={`${id}-title`}>
        {`Smallest copper size for each one-way length in NM cable, the circuit carrying its rating, with the voltage drop held to ${LENGTH_TRACKS[0].targetPct} %: ${summary}.`}
      </title>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top + headH - 6} y2={plotBottom} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={plotBottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Num v={t} src={SIZING} svg />
          </text>
        </g>
      ))}
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Feet, one way
      </text>
      {groups.map(({ track, head, items }) => (
        <g key={track.ratingA}>
          <text x={0} y={head + headH - 9} fontSize={13} fontWeight={600} fill={INK}>
            <Val v={track.ratingA} unit="A" src="input" svg /> at <Val v={track.volts} unit="V" src="input" svg />
          </text>
          {items.map((b) => {
            const x0 = x(b.fromFt);
            const x1 = x(b.toFt);
            const y = b.cy - barH / 2;
            const tipW = narrow ? 150 : 164;
            const tipX = Math.max(0, Math.min(x0, W - tipW - 1));
            return (
              <g key={b.size} className="viz-mark">
                <rect x={0} y={b.cy - rowH / 2} width={W} height={rowH} fill="transparent" />
                <text x={left - 10} y={b.cy + 4.5} textAnchor="end" fontSize={13} fill={INK}>
                  <Size s={b.size} svg />
                </text>
                <path d={barPath(x0, y, Math.max(x1 - x0, 2), barH)} fill={COPPER} className="viz-grow" />
                {b.last ? (
                  <text x={x0 - 6} y={b.cy + 4.5} textAnchor="end" fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                    from <Val v={b.fromFt} unit="ft" src={SIZING} svg />
                  </text>
                ) : (
                  <text x={x1 + 6} y={b.cy + 4.5} fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                    to <Val v={b.toFt} unit="ft" src={SIZING} svg />
                  </text>
                )}
                <g className="viz-tip" aria-hidden="true">
                  <rect x={tipX} y={b.cy - rowH / 2 - 22} width={tipW} height={22} fill="#ffffff" stroke={INK} strokeWidth={1} />
                  <text x={tipX + 6} y={b.cy - rowH / 2 - 6.5} fontSize={13} fill={INK}>
                    <Size s={b.size} svg />: <Val v={b.fromFt} unit="ft" src={SIZING} svg />
                    {b.last ? ' and up' : <> to <Val v={b.toFt} unit="ft" src={SIZING} svg /></>}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/**
 * The wire size calculator's answer to "how far": for a 20 A circuit at 120 V and a 30 A circuit at 240 V in copper NM
 * cable, carrying their ratings, the size each one-way length needs to keep the drop within the default target.
 */
export function LengthBandsChart() {
  return (
    <div>
      <LengthBandsPlot narrow={false} />
      <LengthBandsPlot narrow />
    </div>
  );
}

// ── Circuit breaker calculator (WSZ-009c): a mixed load to its breaker and wire, as bars ─────────────────────────────

const BRK = 'calc:breaker-sizing';
const NONCONT = '#c8803f';
const BREAKER_BAR = '#57514c';

function BreakerStepsPlot({ narrow }: { narrow: boolean }) {
  const { continuousA: c, noncontinuousA: n, run } = MIXED;
  const scaled = (c * CONTINUOUS_LOAD_PERCENT) / 100;
  const rows: { key: string; label: string; sub: ReactNode; parts: { v: number; fill: string }[]; total: number; src: string }[] = [
    {
      key: 'load',
      label: 'The load',
      sub: 'as it runs',
      parts: [
        { v: n, fill: NONCONT },
        { v: c, fill: COPPER },
      ],
      total: n + c,
      src: 'input',
    },
    {
      key: 'minimum',
      label: 'Smallest rating',
      sub: <><Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src={CONT_SRC} svg /> rule</>,
      parts: [
        { v: n, fill: NONCONT },
        { v: scaled, fill: COPPER },
      ],
      total: run.minOcpdA,
      src: BRK,
    },
    { key: 'breaker', label: 'Breaker', sub: 'Table 240.6(A)', parts: [{ v: run.breakerA, fill: BREAKER_BAR }], total: run.breakerA, src: BRK },
    {
      key: 'wire',
      label: formatSize(run.size),
      sub: <><Val v={run.columnC} unit="°C" src={BRK} svg /> column</>,
      parts: [{ v: run.ampacity, fill: BREAKER_BAR }],
      total: run.ampacity,
      src: BRK,
    },
  ];
  const W = narrow ? 288 : 560;
  const left = narrow ? 104 : 132;
  const right = narrow ? 48 : 60;
  const top = narrow ? 30 : 32;
  const rowH = narrow ? 46 : 50;
  const barH = narrow ? 20 : 22;
  const H = top + rows.length * rowH + 40;
  const pw = W - left - right;
  const max = Math.max(...rows.map((r) => r.total)) * 1.05;
  const x = (v: number) => left + (v / max) * pw;
  const ticks = Array.from({ length: Math.floor(max / 10) + 1 }, (_, k) => k * 10);
  const id = narrow ? 'breaker-steps-narrow' : 'breaker-steps-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={BRK}
    >
      <title id={`${id}-title`}>
        {`A load of ${n} A noncontinuous and ${c} A continuous: ${n + c} A as it runs; the smallest rating is ${n} A plus ${CONTINUOUS_LOAD_PERCENT} % of ${c} A, ${run.minOcpdA} A; the next standard breaker is ${run.breakerA} A; ${formatSize(run.size)} copper carries ${run.ampacity} A in the ${run.columnC} °C column.`}
      </title>
      {/* the legend starts at the left edge on a phone, where the plot's left margin leaves no room for both entries */}
      <Key x={narrow ? 0 : left} y={14} color={NONCONT} dot>
        Noncontinuous
      </Key>
      <Key x={(narrow ? 0 : left) + 130} y={14} color={COPPER} dot>
        Continuous
      </Key>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 6} y2={top + rows.length * rowH - 12} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={top + rows.length * rowH + 6} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Val v={t} unit="A" src={BRK} svg />
          </text>
        </g>
      ))}
      {rows.map((r, k) => {
        const y = top + k * rowH;
        // each part starts where the parts before it end, with a 2 px gap between parts
        const segments = r.parts.map((part, i) => ({ ...part, from: r.parts.slice(0, i).reduce((sum, p) => sum + p.v, 0) }));
        return (
          <g key={r.key}>
            <text x={left - 12} y={y + barH / 2 - 1} textAnchor="end" fontSize={13} fill={INK}>
              {r.label}
            </text>
            <text x={left - 12} y={y + barH / 2 + 15} textAnchor="end" fontSize={13} fill={MUTED}>
              {r.sub}
            </text>
            {segments.map((part, i) => {
              const x0 = x(part.from) + (i > 0 ? 2 : 0);
              const w = x(part.from + part.v) - x0;
              const last = i === segments.length - 1;
              return last ? (
                <path key={i} d={barPath(x0, y, w, barH)} fill={part.fill} className="viz-grow" />
              ) : (
                <rect key={i} x={x0} y={y} width={w} height={barH} fill={part.fill} className="viz-grow" />
              );
            })}
            <text x={x(r.total) + 8} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.total} unit="A" src={r.src} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const CONT_SRC = 'nec-continuous-load';

/** The circuit breaker page's mixed example as bars: the load, the smallest rating, the breaker and the wire's ampacity. */
export function BreakerStepsChart() {
  return (
    <div>
      <BreakerStepsPlot narrow={false} />
      <BreakerStepsPlot narrow />
    </div>
  );
}

// ── Residential load calculator (WSZ-010a): one house, its connected load and both NEC methods, in amperes ────────

const LOAD_CALC = 'calc:load-calc-2023';
const CONNECTED_BAR = '#a39b93';

function LoadMethodsPlot({ narrow }: { narrow: boolean }) {
  const { standard, optional } = EXAMPLE;
  const service = (row: { ratingA: number } | null) => {
    if (!row) throw new Error('LoadMethodsChart: the example has no Table 310.12 service');
    return row.ratingA;
  };
  const rows = [
    { key: 'connected', label: 'Connected load', amps: EXAMPLE_CONNECTED_A, va: EXAMPLE_CONNECTED_VA, fill: CONNECTED_BAR, service: null },
    { key: 'standard', label: 'Standard method', amps: standard.amps, va: standard.totalVa, fill: BAR_GRAY, service: service(standard.serviceRow) },
    { key: 'optional', label: 'Optional method', amps: optional.amps, va: optional.totalVa, fill: BAR_GRAY, service: service(optional.serviceRow) },
  ];
  const W = narrow ? 288 : 560;
  const left = narrow ? 120 : 150;
  const right = narrow ? 56 : 80;
  const top = 8;
  const rowH = narrow ? 64 : 58;
  const barH = narrow ? 20 : 22;
  const H = top + rows.length * rowH + 30;
  const pw = W - left - right;
  // a phone gets fewer ticks, so their labels never touch
  const step = narrow ? 100 : 50;
  const max = Math.ceil((Math.max(...rows.map((r) => r.amps)) * 1.02) / 50) * 50;
  const x = (v: number) => left + (v / max) * pw;
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, k) => k * step);
  const id = narrow ? 'load-methods-narrow' : 'load-methods-wide';
  const amps = (v: number) => formatValue(v, { upTo: 2 });
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={LOAD_CALC}
    >
      <title id={`${id}-title`}>
        {`One house at 240 V: its connected load, ${amps(EXAMPLE_CONNECTED_A)} A; the standard method, ${amps(standard.amps)} A, a ${service(standard.serviceRow)} A service; the optional method of 220.82, ${amps(optional.amps)} A, a ${service(optional.serviceRow)} A service.`}
      </title>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top} y2={top + rows.length * rowH - 14} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={top + rows.length * rowH + 4} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Val v={t} unit="A" src={LOAD_CALC} svg />
          </text>
        </g>
      ))}
      {rows.map((r, k) => {
        const y = top + k * rowH;
        return (
          <g key={r.key}>
            <text x={left - 12} y={y + barH / 2 - 1} textAnchor="end" fontSize={13} fill={INK}>
              {r.label}
            </text>
            <text x={left - 12} y={y + barH / 2 + 15} textAnchor="end" fontSize={13} fill={MUTED}>
              <Val v={r.va} unit="VA" src={LOAD_CALC} format={{ upTo: 1 }} svg />
            </text>
            <path d={barPath(left, y, x(r.amps) - left, barH)} fill={r.fill} className="viz-grow" />
            <text x={x(r.amps) + 8} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.amps} unit="A" src={LOAD_CALC} format={{ upTo: 2 }} svg />
            </text>
            <text x={left} y={y + barH + 16} fontSize={13} fill={MUTED}>
              {r.service === null ? (
                'every load at its rating'
              ) : (
                <>
                  <Val v={r.service} unit="A" src="nec-310-12" svg /> service
                </>
              )}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The residential load page's example house in amperes: connected load, standard method, optional method. */
export function LoadMethodsChart() {
  return (
    <div>
      <LoadMethodsPlot narrow={false} />
      <LoadMethodsPlot narrow />
    </div>
  );
}

// ── Horsepower to amps (WSZ-011): Table 430.248's current as a multiple of the current of the rated power alone ──────

const HP_FLC = 'nec-430-flc';
const HP_CALC = 'calc:motor-flc';
const HP_TICKS = [1, 2, 3, 4];

function HpRatioPlot({ narrow }: { narrow: boolean }) {
  const rows = RATIO_ROWS;
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 92;
  const right = narrow ? 48 : 64;
  const top = 8;
  const rowH = narrow ? 26 : 25;
  const barH = narrow ? 14 : 14;
  const plotH = rows.length * rowH;
  const H = top + plotH + (narrow ? 64 : 48);
  const pw = W - left - right;
  const max = Math.ceil(Math.max(...rows.map((r) => r.ratio)));
  const x = (v: number) => left + (v / max) * pw;
  const id = narrow ? 'hp-ratio-narrow' : 'hp-ratio-wide';
  const times = (v: number) => formatValue(v, { upTo: 2 });
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={HP_CALC}
    >
      <title id={`${id}-title`}>
        {'Single-phase motors in the 230 V column: the Table 430.248 full-load current as a multiple of the current of the rated power alone ' +
          '(horsepower × 746 W ÷ 230 V): ' +
          rows.map((r) => `${hpText(r.hp)} hp ${times(r.ratio)} times (${formatValue(r.flcA)} A against ${times(r.powerAmps)} A)`).join(', ')}
      </title>
      {HP_TICKS.filter((t) => t <= max).map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top} y2={top + plotH} stroke={t === 1 ? INK : GRID} strokeWidth={1} strokeDasharray={t === 1 ? '4 3' : undefined} />
          <text x={x(t)} y={top + plotH + 16} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Num v={t} src={HP_CALC} svg />×
          </text>
        </g>
      ))}
      {rows.map((r, k) => {
        const yb = top + k * rowH + (rowH - barH) / 2;
        return (
          <g key={r.hp}>
            <text x={left - 10} y={yb + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK} data-src={HP_FLC}>
              {hpText(r.hp)} hp
            </text>
            <path d={barPath(left, yb, x(r.ratio) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.ratio) + 6} y={yb + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Num v={r.ratio} src={HP_CALC} format={{ upTo: 2 }} svg />×
            </text>
          </g>
        );
      })}
      {narrow ? (
        <>
          <text x={0} y={H - 26} fontSize={13} fill={MUTED}>
            Table current ÷ current of the
          </text>
          <text x={0} y={H - 8} fontSize={13} fill={MUTED}>
            rated power alone, at <Val v={230} unit="V" src={HP_FLC} svg />
          </text>
        </>
      ) : (
        <text x={left} y={H - 8} fontSize={13} fill={MUTED}>
          Table current ÷ current of the rated power alone, at <Val v={230} unit="V" src={HP_FLC} svg />
        </text>
      )}
    </svg>
  );
}

/** Single-phase motors at 230 V: Table 430.248's current as a multiple of hp × 746 W ÷ 230 V, for every rating. */
export function HpRatioBars() {
  return (
    <div>
      <HpRatioPlot narrow={false} />
      <HpRatioPlot narrow />
    </div>
  );
}

// ── 100 A guide (WSZ-008d): 60 °C and 75 °C ampacity of the sizes around 100 A; the drop of a 100 A feeder by length;
// a feeder to a separate building as four wires ────────────────────────────────────────────────────────────────

const OCPD_SRC = 'nec-240-ocpd';

function SubpanelLadderPlot({ narrow }: { narrow: boolean }) {
  const g = GUIDE_100;
  const W = narrow ? 288 : 560;
  const left = narrow ? 84 : 88;
  const right = narrow ? 16 : 56;
  const top = narrow ? 92 : 70;
  const rowH = narrow ? 24 : 26;
  const headH = narrow ? 24 : 26;
  const gap = 10;
  const groups: { rows: LadderRow[]; name: string; color: string; picks: string[] }[] = [
    { rows: g.ladder.cu, name: 'Copper', color: COPPER, picks: [g.service.cu, g.at75.cu.size, g.at60.cu.size] },
    { rows: g.ladder.al, name: 'Aluminum', color: ALUMINUM, picks: [g.service.alCca, g.at75.al.size, g.at60.al.size] },
  ];
  const bodyH = groups.reduce((h, grp) => h + headH + grp.rows.length * rowH, 0) + gap;
  const H = top + bodyH + 44;
  const pw = W - left - right;
  const aMin = 60;
  const aMax = 160;
  const x = (a: number) => left + ((a - aMin) / (aMax - aMin)) * pw;
  const ticks = narrow ? [60, 100, 140] : [60, 80, 100, 120, 140, 160];
  const plotTop = top - 6;
  const plotBottom = top + bodyH;
  const id = narrow ? 'ladder-100-narrow' : 'ladder-100-wide';
  let yAt = top;
  const rows = groups.map((grp, gi) => {
    const head = yAt + (gi === 0 ? 0 : gap);
    yAt = head + headH;
    const items = grp.rows.map((r) => {
      const cy = yAt + rowH / 2;
      yAt += rowH;
      return { ...r, cy };
    });
    return { ...grp, head, items };
  });
  const words = (rs: LadderRow[], m: string) => rs.map((r) => `${formatSize(r.size)} ${m} ${r.a60} A at 60 °C, ${r.a75} A at 75 °C`).join('; ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={AMP}
    >
      <title id={`${id}-title`}>
        {`Allowable ampacity, NEC Table 310.16, of the sizes around ${g.ratingA} A in the 60 °C and 75 °C columns: ${words(g.ladder.cu, 'copper')}; ${words(g.ladder.al, 'aluminum')}. A ${g.ratingA} A feeder needs a size that reaches ${g.ratingA} A in the column its terminals allow; a dwelling service may stop at ${g.minA} A (Table 310.12).`}
      </title>
      <g>
        <circle cx={6} cy={15} r={5.5} fill="#ffffff" stroke={INK} strokeWidth={2} />
        <text x={18} y={20} fontSize={14} fill={INK}>
          <Val v={g.low} unit="°C" src={AMP} svg /> column
        </text>
        <circle cx={narrow ? 6 : 150} cy={narrow ? 37 : 15} r={5.5} fill={INK} />
        <text x={narrow ? 18 : 162} y={narrow ? 42 : 20} fontSize={14} fill={INK}>
          <Val v={g.high} unit="°C" src={AMP} svg /> column
        </text>
      </g>
      <rect x={x(g.minA)} y={plotTop} width={x(g.ratingA) - x(g.minA)} height={plotBottom - plotTop} fill="#f5f2ee" />
      <text x={x(g.minA)} y={narrow ? 64 : 44} fontSize={13} fill={INK}>
        Dwelling service only
      </text>
      <text x={x(g.minA)} y={narrow ? 80 : 60} fontSize={13} fill={MUTED}>
        <Val v={g.minA} unit="A" src="calc:service-lookup" svg /> to <Val v={g.ratingA} unit="A" src={OCPD_SRC} svg />
      </text>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={plotTop} y2={plotBottom} stroke={t === g.ratingA ? INK : GRID} strokeWidth={t === g.ratingA ? 1.5 : 1} />
          <text x={x(t)} y={plotBottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Val v={t} unit="A" src={AMP} svg />
          </text>
        </g>
      ))}
      <line x1={x(g.minA)} x2={x(g.minA)} y1={plotTop} y2={plotBottom} stroke={INK} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Ampacity (size on the left)
      </text>
      {rows.map((grp) => (
        <g key={grp.name}>
          <text x={0} y={grp.head + headH - 8} fontSize={13} fontWeight={600} fill={INK}>
            {grp.name}
          </text>
          {grp.items.map((r) => {
            const pick = grp.picks.includes(r.size);
            return (
              <g key={r.size} className="viz-mark">
                <text x={left - 12} y={r.cy + 4.5} textAnchor="end" fontSize={13} fill={INK} fontWeight={pick ? 600 : 400}>
                  <Size s={r.size} svg />
                </text>
                <line x1={left} x2={W - right} y1={r.cy} y2={r.cy} stroke={GRID} strokeWidth={1} />
                <line x1={x(r.a60)} x2={x(r.a75)} y1={r.cy} y2={r.cy} stroke={CONNECT} strokeWidth={3} />
                <circle cx={x(r.a60)} cy={r.cy} r={5.5} fill="#ffffff" stroke={grp.color} strokeWidth={2.5} className="viz-pop" />
                <circle cx={x(r.a75)} cy={r.cy} r={6} fill={grp.color} stroke="#ffffff" strokeWidth={2} className="viz-pop" />
                {!narrow && (
                  <>
                    <text x={x(r.a60) - 10} y={r.cy + 4.5} textAnchor="end" fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                      <Val v={r.a60} unit="A" src={AMP} svg />
                    </text>
                    <text x={x(r.a75) + 10} y={r.cy + 4.5} fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                      <Val v={r.a75} unit="A" src={AMP} svg />
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/**
 * The 100 A guide's answer as a picture: each size's 60 °C (open) and 75 °C (filled) ampacity, with the band from 83 % of
 * 100 A to 100 A where Table 310.12 allows a size for a dwelling service that no 100 A feeder may use.
 */
export function Subpanel100Ladder() {
  return (
    <div>
      <SubpanelLadderPlot narrow={false} />
      <SubpanelLadderPlot narrow />
    </div>
  );
}

const SUBPANEL_LINES = [
  { key: 'cu60', material: 'Cu' as const, size: GUIDE_100.at60.cu.size, column: GUIDE_100.low, color: COPPER, dash: undefined },
  { key: 'al60', material: 'Al' as const, size: GUIDE_100.at60.al.size, column: GUIDE_100.low, color: ALUMINUM, dash: undefined },
  { key: 'cu75', material: 'Cu' as const, size: GUIDE_100.at75.cu.size, column: GUIDE_100.high, color: COPPER, dash: '6 4' },
  { key: 'al75', material: 'Al' as const, size: GUIDE_100.at75.al.size, column: GUIDE_100.high, color: ALUMINUM, dash: '6 4' },
];

function SubpanelDropPlot({ narrow }: { narrow: boolean }) {
  const g = GUIDE_100;
  const W = narrow ? 288 : 560;
  const left = narrow ? 40 : 48;
  const right = narrow ? 16 : 24;
  const top = narrow ? 100 : 62;
  const ph = narrow ? 170 : 210;
  const H = top + ph + 46;
  const pw = W - left - right;
  const maxFt = SUBPANEL_DROP_LENGTHS[SUBPANEL_DROP_LENGTHS.length - 1];
  const pct = (m: 'Cu' | 'Al', size: string, ft: number) => (ft === 0 ? 0 : feederDrop(size, m, g.ratingA, ft).vdPct);
  const maxPct = 12;
  const x = (ft: number) => left + (ft / maxFt) * pw;
  const y = (p: number) => top + ph - (p / maxPct) * ph;
  const notePct = VOLTAGE_DROP_NOTE.feederPct;
  const id = narrow ? 'subpanel-drop-narrow' : 'subpanel-drop-wide';
  const ends = SUBPANEL_LINES.map((l) => `${formatSize(l.size)} ${l.material === 'Cu' ? 'copper' : 'aluminum'} ${pct(l.material, l.size, maxFt).toFixed(2)} %`).join(', ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src="calc:voltage-drop"
    >
      <title id={`${id}-title`}>
        {`Voltage drop of a ${g.ratingA} A feeder at full load, single-phase at ${SERVICE_VOLTS} V, against one-way length, on the 60 °C picks (solid) and the 75 °C picks (dashed): at ${maxFt} ft, ${ends}`}
      </title>
      {SUBPANEL_LINES.map((l, k) => {
        const kx = narrow ? 0 : k % 2 === 0 ? 0 : 270;
        const ky = narrow ? 16 + k * 20 : 16 + Math.floor(k / 2) * 22;
        return (
          <g key={l.key}>
            <line x1={kx} x2={kx + 18} y1={ky - 5} y2={ky - 5} stroke={l.color} strokeWidth={3} strokeDasharray={l.dash} />
            <text x={kx + 25} y={ky} fontSize={14} fill={INK}>
              <Size s={l.size} svg /> {l.material === 'Cu' ? 'copper' : 'aluminum'}, <Val v={l.column} unit="°C" src="nec-110-14c" svg />
            </text>
          </g>
        );
      })}
      {[0, 3, 6, 9, 12].map((p) => (
        <g key={p}>
          <line x1={left} x2={W - right} y1={y(p)} y2={y(p)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(p) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={p} src="calc:voltage-drop" svg />
          </text>
        </g>
      ))}
      {SUBPANEL_DROP_LENGTHS.map((ft) => (
        <text key={ft} x={x(ft)} y={top + ph + 20} textAnchor={ft === maxFt ? 'end' : ft === 0 ? 'start' : 'middle'} fontSize={13} fill={MUTED}>
          <Num v={ft} src="calc:voltage-drop" svg />
        </text>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        One-way length, ft (drop in % on the left)
      </text>
      <g data-src="nec-continuous-load">
        <line x1={left} x2={W - right} y1={y(notePct)} y2={y(notePct)} stroke={INK} strokeWidth={1.5} strokeDasharray="2 3" />
        <text x={W - right} y={y(notePct) + 18} textAnchor="end" fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
          <Val v={notePct} unit="%" src="nec-continuous-load" svg />: the feeder note
        </text>
      </g>
      {SUBPANEL_LINES.map((l) => (
        <path
          key={l.key}
          d={SUBPANEL_DROP_LENGTHS.map((ft, k) => `${k === 0 ? 'M' : 'L'}${x(ft).toFixed(1)},${y(pct(l.material, l.size, ft)).toFixed(1)}`).join('')}
          fill="none"
          stroke={l.color}
          strokeWidth={2.5}
          strokeDasharray={l.dash}
          className={l.dash ? undefined : 'viz-draw'}
          pathLength={l.dash ? undefined : 1}
        />
      ))}
    </svg>
  );
}

/** A 100 A feeder at full load: voltage drop by one-way length on the 60 °C and 75 °C picks, with the 215.2(A) note. */
export function SubpanelDropChart() {
  return (
    <div>
      <SubpanelDropPlot narrow={false} />
      <SubpanelDropPlot narrow />
    </div>
  );
}

// the amp-rating guides (WSZ-041): one rating's sizes as dots at 60 and 75 °C, and its drop by length ─────────────

interface LadderOptions {
  /** Breaker ratings to draw as lines; default the guide's own. */
  ratings?: number[];
  /** A shaded band from `fromA` to the first rating (the 125 A guide's dwelling service); the caption names it. */
  band?: { fromA: number };
  /** Bold size labels: default the guide's 60 and 75 °C picks. */
  picks?: { cu: string[]; al: string[] };
  /** Legend lines in place of the column and terminal pair. */
  legend?: [ReactNode, ReactNode];
  /** The ids' and title's name for the chart, default the rating. */
  name?: string;
  /** The title's last sentence, default the guide's answer. */
  answer?: string;
}

function AmpLadderPlot({ narrow, guide, opts = {} }: { narrow: boolean; guide: AmpGuide; opts?: LadderOptions }) {
  const g = guide;
  const ratings = opts.ratings ?? [g.ratingA];
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 88;
  const right = narrow ? 16 : 56;
  const top = 84;
  const rowH = narrow ? 24 : 26;
  const headH = narrow ? 24 : 26;
  const gap = 10;
  const groups: { rows: LadderRow[]; name: string; color: string; picks: string[] }[] = [
    { rows: g.ladder.cu, name: 'Copper', color: COPPER, picks: opts.picks?.cu ?? [g.c75.cu.size, g.nm.cu.size] },
    { rows: g.ladder.al, name: 'Aluminum', color: ALUMINUM, picks: opts.picks?.al ?? [g.c75.al.size, g.nm.al.size] },
  ];
  const all = groups.flatMap((grp) => grp.rows);
  const lowest = Math.min(...all.map((r) => r.a60), ...(opts.band ? [opts.band.fromA] : []));
  const aMax = Math.ceil((Math.max(...all.map((r) => r.a75), ...ratings) + 5) / 10) * 10;
  const bodyH = groups.reduce((h, grp) => h + headH + grp.rows.length * rowH, 0) + gap;
  const H = top + bodyH + 44;
  const pw = W - left - right;
  // the wide chart writes each 60 °C value left of its dot: leave room for it after the size labels
  let aMin = Math.floor((lowest - 5) / 10) * 10;
  if (!narrow && ((lowest - aMin) / (aMax - aMin)) * pw < 44) aMin -= 10;
  const x = (a: number) => left + ((a - aMin) / (aMax - aMin)) * pw;
  const span = aMax - aMin;
  const step = (narrow ? 20 : 10) * (span > 100 ? 2 : 1);
  const ticks: number[] = [];
  for (let t = aMin + (narrow ? step / 2 : 0); t <= aMax; t += step) ticks.push(t);
  const plotTop = top - 6;
  const plotBottom = top + bodyH;
  const id = `amp-ladder-${opts.name ?? g.ratingA}-${narrow ? 'narrow' : 'wide'}`;
  let yAt = top;
  const rows = groups.map((grp, gi) => {
    const head = yAt + (gi === 0 ? 0 : gap);
    yAt = head + headH;
    const items = grp.rows.map((r) => {
      const cy = yAt + rowH / 2;
      yAt += rowH;
      return { ...r, cy };
    });
    return { ...grp, head, items };
  });
  const words = (rs: LadderRow[], m: string) => rs.map((r) => `${formatSize(r.size)} ${m} ${r.a60} A at ${g.low} °C, ${r.a75} A at ${g.high} °C`).join('; ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={AMP}
    >
      <title id={`${id}-title`}>
        {`Allowable ampacity, NEC Table 310.16, of the sizes around ${ratings.join(', ')} A in the ${g.low} °C and ${g.high} °C columns: ${words(g.ladder.cu, 'copper')}; ${words(g.ladder.al, 'aluminum')}. ${opts.answer ?? `A ${g.ratingA} A breaker needs a size that reaches ${g.ratingA} A in the column its terminations allow: ${formatSize(g.nm.cu.size)} copper or ${formatSize(g.nm.al.size)} aluminum at ${g.low} °C, ${formatSize(g.c75.cu.size)} copper or ${formatSize(g.c75.al.size)} aluminum at ${g.high} °C.`}`}
      </title>
      <g>
        <circle cx={6} cy={15} r={5.5} fill="#ffffff" stroke={INK} strokeWidth={2} />
        <text x={18} y={20} fontSize={14} fill={INK}>
          {opts.legend ? (
            opts.legend[0]
          ) : (
            <>
              <Val v={g.low} unit="°C" src={AMP} svg />: NM cable, <Val v={g.low} unit="°C" src="nec-110-14c" svg /> terminals
            </>
          )}
        </text>
        <circle cx={6} cy={39} r={5.5} fill={INK} />
        <text x={18} y={44} fontSize={14} fill={INK}>
          {opts.legend ? (
            opts.legend[1]
          ) : (
            <>
              <Val v={g.high} unit="°C" src={AMP} svg />: <Val v={g.high} unit="°C" src="nec-110-14c" svg /> terminations
            </>
          )}
        </text>
      </g>
      {opts.band && (
        <g data-src="nec-310-12">
          <rect x={x(opts.band.fromA)} y={plotTop} width={x(ratings[0]) - x(opts.band.fromA)} height={plotBottom - plotTop} fill="#f5f2ee" />
          <line x1={x(opts.band.fromA)} x2={x(opts.band.fromA)} y1={plotTop} y2={plotBottom} stroke={INK} strokeWidth={1.5} strokeDasharray="5 4" />
        </g>
      )}
      {ratings.map((a, k) => (
        <text key={a} x={x(a)} y={plotTop - 10} textAnchor={ratings.length > 1 ? (k === 0 ? 'end' : k === ratings.length - 1 ? 'start' : 'middle') : 'middle'} fontSize={13} fontWeight={600} fill={INK}>
          <Val v={a} unit="A" src={OCPD_SRC} svg />
          {ratings.length === 1 && ' breaker'}
        </text>
      ))}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={plotTop} y2={plotBottom} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={plotBottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Val v={t} unit="A" src={AMP} svg />
          </text>
        </g>
      ))}
      {ratings.map((a) => (
        <line key={a} x1={x(a)} x2={x(a)} y1={plotTop} y2={plotBottom} stroke={INK} strokeWidth={1.5} />
      ))}
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Ampacity (size on the left)
      </text>
      {rows.map((grp) => (
        <g key={grp.name}>
          <text x={0} y={grp.head + headH - 8} fontSize={13} fontWeight={600} fill={INK}>
            {grp.name}
          </text>
          {grp.items.map((r) => {
            const pick = grp.picks.includes(r.size);
            return (
              <g key={r.size} className="viz-mark">
                <text x={left - 12} y={r.cy + 4.5} textAnchor="end" fontSize={13} fill={INK} fontWeight={pick ? 600 : 400}>
                  <Size s={r.size} svg />
                </text>
                <line x1={left} x2={W - right} y1={r.cy} y2={r.cy} stroke={GRID} strokeWidth={1} />
                <line x1={x(r.a60)} x2={x(r.a75)} y1={r.cy} y2={r.cy} stroke={CONNECT} strokeWidth={3} />
                <circle cx={x(r.a60)} cy={r.cy} r={5.5} fill="#ffffff" stroke={grp.color} strokeWidth={2.5} className="viz-pop" />
                <circle cx={x(r.a75)} cy={r.cy} r={6} fill={grp.color} stroke="#ffffff" strokeWidth={2} className="viz-pop" />
                {!narrow && (
                  <>
                    <text x={x(r.a60) - 10} y={r.cy + 4.5} textAnchor="end" fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                      <Val v={r.a60} unit="A" src={AMP} svg />
                    </text>
                    <text x={x(r.a75) + 10} y={r.cy + 4.5} fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                      <Val v={r.a75} unit="A" src={AMP} svg />
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** An amp guide's answer as a picture: each size's 60 °C (open) and 75 °C (filled) ampacity against the breaker rating. */
export function AmpLadder({ guide, opts }: { guide: AmpGuide; opts?: LadderOptions }) {
  return (
    <div>
      <AmpLadderPlot narrow={false} guide={guide} opts={opts} />
      <AmpLadderPlot narrow guide={guide} opts={opts} />
    </div>
  );
}

/** One line of an amp guide's drop chart: a size in one metal; `label` replaces "<size> <metal>, <column>". */
export interface AmpDropLine {
  key: string;
  material: 'Cu' | 'Al';
  size: string;
  column: number;
  dashed: boolean;
  label?: ReactNode;
  /** Words for the chart's title, with `label`. */
  words?: string;
}

/** The guide's four sizes; where the 60 and 75 °C sizes are the same, one line for both columns. */
function defaultDropLines(g: AmpGuide): AmpDropLine[] {
  const lines: AmpDropLine[] = [
    { key: 'cu-low', material: 'Cu', size: g.nm.cu.size, column: g.low, dashed: false },
    { key: 'al-low', material: 'Al', size: g.nm.al.size, column: g.low, dashed: false },
    { key: 'cu-high', material: 'Cu', size: g.c75.cu.size, column: g.high, dashed: true },
    { key: 'al-high', material: 'Al', size: g.c75.al.size, column: g.high, dashed: true },
  ];
  return lines
    .filter((l) => !(l.dashed && lines.some((o) => !o.dashed && o.material === l.material && o.size === l.size)))
    .map((l) =>
      !l.dashed && lines.some((o) => o.dashed && o.material === l.material && o.size === l.size)
        ? {
            ...l,
            label: (
              <>
                <Size s={l.size} svg /> {l.material === 'Cu' ? 'copper' : 'aluminum'}, <Val v={g.low} unit="°C" src="nec-110-14c" svg /> and{' '}
                <Val v={g.high} unit="°C" src="nec-110-14c" svg />
              </>
            ),
            words: `${formatSize(l.size)} ${l.material === 'Cu' ? 'copper' : 'aluminum'} at ${g.low} and ${g.high} °C`,
          }
        : l,
    );
}

function AmpDropPlot({ narrow, guide, lengths, custom }: { narrow: boolean; guide: AmpGuide; lengths: number[]; custom?: AmpDropLine[] }) {
  const g = guide;
  const lines = (custom ?? defaultDropLines(g)).map((l) => ({ ...l, color: l.material === 'Cu' ? COPPER : ALUMINUM, dash: l.dashed ? '6 4' : undefined }));
  const W = narrow ? 288 : 560;
  const left = narrow ? 40 : 48;
  const right = narrow ? 16 : 24;
  const top = narrow ? 100 : 62;
  const ph = narrow ? 170 : 210;
  const H = top + ph + 46;
  const pw = W - left - right;
  const maxFt = lengths[lengths.length - 1];
  const pct = (m: 'Cu' | 'Al', size: string, ft: number) => (ft === 0 ? 0 : ampDrop(size, m, g.ratingA, ft).vdPct);
  const maxPct = 12;
  const x = (ft: number) => left + (ft / maxFt) * pw;
  const y = (p: number) => top + ph - (Math.min(p, maxPct) / maxPct) * ph;
  const notePct = VOLTAGE_DROP_NOTE.feederPct;
  const id = `amp-drop-${g.ratingA}-${narrow ? 'narrow' : 'wide'}`;
  const ends = lines.map((l) => `${l.words ?? `${formatSize(l.size)} ${l.material === 'Cu' ? 'copper' : 'aluminum'}`} ${pct(l.material, l.size, maxFt).toFixed(2)} %`).join(', ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src="calc:voltage-drop"
    >
      <title id={`${id}-title`}>
        {`Voltage drop of a ${g.ratingA} A circuit at full load, single-phase at ${AMP_VOLTS} V, against one-way length, ${custom ? 'on the sizes in the key' : `on the ${g.low} °C sizes (solid) and the ${g.high} °C sizes (dashed)`}: at ${maxFt} ft, ${ends}`}
      </title>
      {lines.map((l, k) => {
        const kx = narrow ? 0 : k % 2 === 0 ? 0 : 270;
        const ky = narrow ? 16 + k * 20 : 16 + Math.floor(k / 2) * 22;
        return (
          <g key={l.key}>
            <line x1={kx} x2={kx + 18} y1={ky - 5} y2={ky - 5} stroke={l.color} strokeWidth={3} strokeDasharray={l.dash} />
            <text x={kx + 25} y={ky} fontSize={14} fill={INK}>
              {l.label ?? (
                <>
                  <Size s={l.size} svg /> {l.material === 'Cu' ? 'copper' : 'aluminum'}, <Val v={l.column} unit="°C" src="nec-110-14c" svg />
                </>
              )}
            </text>
          </g>
        );
      })}
      {[0, 3, 6, 9, 12].map((p) => (
        <g key={p}>
          <line x1={left} x2={W - right} y1={y(p)} y2={y(p)} stroke={GRID} strokeWidth={1} />
          <text x={left - 8} y={y(p) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={p} src="calc:voltage-drop" svg />
          </text>
        </g>
      ))}
      {lengths
        .filter((ft, k) => !narrow || k % 2 === 0)
        .map((ft) => (
          <text key={ft} x={x(ft)} y={top + ph + 20} textAnchor={ft === maxFt ? 'end' : ft === 0 ? 'start' : 'middle'} fontSize={13} fill={MUTED}>
            <Num v={ft} src="calc:voltage-drop" svg />
          </text>
        ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        One-way length, ft (drop in % on the left)
      </text>
      <g data-src="nec-continuous-load">
        <line x1={left} x2={W - right} y1={y(notePct)} y2={y(notePct)} stroke={INK} strokeWidth={1.5} strokeDasharray="2 3" />
        <text x={W - right} y={y(notePct) + 18} textAnchor="end" fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
          <Val v={notePct} unit="%" src="nec-continuous-load" svg />: the feeder note
        </text>
      </g>
      {lines.map((l) => (
        <path
          key={l.key}
          d={lengths.map((ft, k) => `${k === 0 ? 'M' : 'L'}${x(ft).toFixed(1)},${y(pct(l.material, l.size, ft)).toFixed(1)}`).join('')}
          fill="none"
          stroke={l.color}
          strokeWidth={2.5}
          strokeDasharray={l.dash}
          className={l.dash ? undefined : 'viz-draw'}
          pathLength={l.dash ? undefined : 1}
        />
      ))}
    </svg>
  );
}

/** An amp guide's circuit at full load: voltage drop by one-way length on the 60 °C and 75 °C sizes, with the 215.2(A) note. */
export function AmpDropChart({ guide, lengths, lines }: { guide: AmpGuide; lengths: number[]; lines?: AmpDropLine[] }) {
  return (
    <div>
      <AmpDropPlot narrow={false} guide={guide} lengths={lengths} custom={lines} />
      <AmpDropPlot narrow guide={guide} lengths={lengths} custom={lines} />
    </div>
  );
}

// the 15, 20 and 30 A guides: Table 310.16 against the 240.4(D) limits, and how far the rating runs at 120 and 240 V ──

const LIMIT_SRC = 'nec-240-4-d';
const LIMIT_BAR = '#57514c';

function LimitPlot({ narrow, rows, highlight, ratingA, low, high }: { narrow: boolean; rows: LimitRow[]; highlight: string[]; ratingA: number; low: number; high: number }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 92;
  const right = narrow ? 14 : 40;
  const top = narrow ? 92 : 70;
  const rowH = narrow ? 40 : 42;
  const headH = 26;
  const gap = 10;
  const groups = (['Cu', 'Al'] as const).map((m) => ({ m, name: m === 'Cu' ? 'Copper' : 'Aluminum', color: m === 'Cu' ? COPPER : ALUMINUM, rows: rows.filter((r) => r.material === m) }));
  const bodyH = groups.reduce((h, grp) => h + headH + grp.rows.length * rowH, 0) + gap;
  const H = top + bodyH + 44;
  const pw = W - left - right;
  const aMax = Math.ceil((Math.max(...rows.map((r) => r.a75)) + 5) / 10) * 10;
  const x = (a: number) => left + (a / aMax) * pw;
  const ticks: number[] = [];
  for (let t = 0; t <= aMax; t += narrow ? 20 : 10) ticks.push(t);
  const plotTop = top - 6;
  const plotBottom = top + bodyH;
  const id = `limit-${ratingA}-${narrow ? 'narrow' : 'wide'}`;
  let yAt = top;
  const placed = groups.map((grp, gi) => {
    const head = yAt + (gi === 0 ? 0 : gap);
    yAt = head + headH;
    const items = grp.rows.map((r) => {
      const cy = yAt + rowH / 2;
      yAt += rowH;
      return { ...r, cy };
    });
    return { ...grp, head, items };
  });
  const words = rows
    .map((r) => `${formatSize(r.size)} ${r.material === 'Cu' ? 'copper' : 'aluminum'}: ${r.a60} A at ${low} °C and ${r.a75} A at ${high} °C, breaker at most ${r.maxA} A`)
    .join('; ');
  const key = (r: LimitRow) => `${r.size}-${r.material}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={AMP}
    >
      <title id={`${id}-title`}>{`Allowable ampacity in NEC Table 310.16 of the small conductors that 240.4(D) limits, against the largest breaker 240.4(D) allows on each: ${words}.`}</title>
      <g>
        <path d={barPath(0, 9, 18, 10)} fill={LIMIT_BAR} />
        <text x={25} y={19} fontSize={14} fill={INK}>
          Largest breaker, 240.4(D)
        </text>
        <circle cx={narrow ? 6 : 230} cy={narrow ? 37 : 14} r={5.5} fill="#ffffff" stroke={INK} strokeWidth={2} />
        <circle cx={narrow ? 26 : 250} cy={narrow ? 37 : 14} r={5.5} fill={INK} />
        <text x={narrow ? 38 : 262} y={narrow ? 42 : 19} fontSize={14} fill={INK}>
          Table 310.16 at <Val v={low} unit="°C" src={AMP} svg /> and <Val v={high} unit="°C" src={AMP} svg />
        </text>
      </g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={plotTop} y2={plotBottom} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={plotBottom + 20} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Val v={t} unit="A" src={AMP} svg />
          </text>
        </g>
      ))}
      <line x1={x(ratingA)} x2={x(ratingA)} y1={plotTop} y2={plotBottom} stroke={INK} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={x(ratingA)} y={plotTop - 8} textAnchor="middle" fontSize={13} fontWeight={600} fill={INK} data-src={OCPD_SRC}>
        <Val v={ratingA} unit="A" src={OCPD_SRC} svg /> breaker
      </text>
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        Amperes (size on the left)
      </text>
      {placed.map((grp) => (
        <g key={grp.m}>
          <text x={0} y={grp.head + headH - 8} fontSize={13} fontWeight={600} fill={INK}>
            {grp.name}
          </text>
          {grp.items.map((r) => {
            const on = highlight.includes(key(r));
            return (
              <g key={key(r)} className="viz-mark">
                <text x={left - 12} y={r.cy + 4.5} textAnchor="end" fontSize={13} fill={INK} fontWeight={on ? 600 : 400}>
                  <Size s={r.size} svg />
                </text>
                <path d={barPath(left, r.cy - 13, x(r.maxA) - left, 9)} fill={LIMIT_BAR} opacity={on ? 1 : 0.55} className="viz-grow" data-src={LIMIT_SRC} />
                {!narrow && (
                  <text x={x(r.maxA) + 6} y={r.cy - 5} fontSize={13} fill={INK} fontWeight={on ? 600 : 400} data-src={LIMIT_SRC}>
                    <Val v={r.maxA} unit="A" src={LIMIT_SRC} svg />
                  </text>
                )}
                <line x1={x(r.a60)} x2={x(r.a75)} y1={r.cy + 9} y2={r.cy + 9} stroke={CONNECT} strokeWidth={3} />
                <circle cx={x(r.a60)} cy={r.cy + 9} r={5.5} fill="#ffffff" stroke={grp.color} strokeWidth={2.5} className="viz-pop" />
                <circle cx={x(r.a75)} cy={r.cy + 9} r={6} fill={grp.color} stroke="#ffffff" strokeWidth={2} className="viz-pop" />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** Table 310.16 at 60 and 75 °C for the 240.4(D) sizes, under the largest breaker 240.4(D) allows on each. */
export function LimitChart({ rows, highlight, ratingA, low, high }: { rows: LimitRow[]; highlight: string[]; ratingA: number; low: number; high: number }) {
  return (
    <div>
      <LimitPlot narrow={false} rows={rows} highlight={highlight} ratingA={ratingA} low={low} high={high} />
      <LimitPlot narrow rows={rows} highlight={highlight} ratingA={ratingA} low={low} high={high} />
    </div>
  );
}

const LOW_V_BAR = '#a39b93';

function LengthPlot({ narrow, rows, ratingA, highlight }: { narrow: boolean; rows: LengthRow[]; ratingA: number; highlight: string }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 76;
  const right = narrow ? 44 : 64;
  const top = narrow ? 56 : 40;
  const rowH = 46;
  const barH = 13;
  const H = top + rows.length * rowH + 40;
  const pw = W - left - right;
  const maxFt = Math.ceil(Math.max(...rows.map((r) => r.ft240)) / 50) * 50;
  const x = (ft: number) => left + (ft / maxFt) * pw;
  const step = maxFt > 300 ? 100 : 50;
  const ticks: number[] = [];
  for (let t = 0; t <= maxFt; t += narrow ? step * 2 : step) ticks.push(t);
  const id = `lengths-${ratingA}-${narrow ? 'narrow' : 'wide'}`;
  const words = rows.map((r) => `${formatSize(r.size)} ${Math.round(r.ft120)} ft at ${LOW_VOLTS} V and ${Math.round(r.ft240)} ft at ${AMP_VOLTS} V`).join('; ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src="calc:voltage-drop"
    >
      <title id={`${id}-title`}>{`One-way length at which ${ratingA} A drops ${VOLTAGE_DROP_NOTE.feederPct} % on copper conductors at ${RESISTANCE_TEMP_C} °C, single-phase: ${words}.`}</title>
      <Key x={0} y={18} color={LOW_V_BAR}>
        <Val v={LOW_VOLTS} unit="V" src="calc:voltage-drop" svg />
      </Key>
      <Key x={narrow ? 90 : 110} y={18} color={COPPER}>
        <Val v={AMP_VOLTS} unit="V" src="calc:voltage-drop" svg />
      </Key>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 4} y2={top + rows.length * rowH} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={top + rows.length * rowH + 18} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Num v={t} src="calc:voltage-drop" svg />
          </text>
        </g>
      ))}
      <text x={left + pw / 2} y={H - 4} textAnchor="middle" fontSize={13} fill={MUTED}>
        One-way length to a <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src="nec-continuous-load" svg /> drop, ft (copper)
      </text>
      {rows.map((r, i) => {
        const y0 = top + i * rowH + 6;
        const on = r.size === highlight;
        return (
          <g key={r.size} className="viz-mark">
            <text x={left - 12} y={y0 + barH + 4} textAnchor="end" fontSize={13} fill={INK} fontWeight={on ? 600 : 400}>
              <Size s={r.size} svg />
            </text>
            <path d={barPath(left, y0, x(r.ft120) - left, barH)} fill={LOW_V_BAR} className="viz-grow" />
            <path d={barPath(left, y0 + barH + 3, x(r.ft240) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.ft120) + 6} y={y0 + 11} fontSize={13} fill={INK}>
              <Val v={r.ft120} unit="ft" src="calc:voltage-drop" format={{ fixed: 0 }} svg />
            </text>
            <text x={x(r.ft240) + 6} y={y0 + barH + 14} fontSize={13} fill={INK}>
              <Val v={r.ft240} unit="ft" src="calc:voltage-drop" format={{ fixed: 0 }} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** How far a rating runs on each copper size before the drop reaches 3 %, at 120 and 240 V. */
export function LengthBars({ rows, ratingA, highlight }: { rows: LengthRow[]; ratingA: number; highlight: string }) {
  return (
    <div>
      <LengthPlot narrow={false} rows={rows} ratingA={ratingA} highlight={highlight} />
      <LengthPlot narrow rows={rows} ratingA={ratingA} highlight={highlight} />
    </div>
  );
}

const SEPARATE = 'nec-250-32';
const OUTBUILDING = 'nec-feeders-outbuildings';

/** One wire of the feeder: its name, and where it lands at the separate building. */
const FEEDER_WIRES = [
  { key: 'l1', label: 'L1', to: 'disconnect' },
  { key: 'l2', label: 'L2', to: 'disconnect' },
  { key: 'n', label: 'N', to: 'neutral' },
  { key: 'egc', label: 'EGC', to: 'ground' },
] as const;

function FeederPlot({ narrow, ratingA }: { narrow: boolean; ratingA: number }) {
  const g = { ratingA };
  const id = narrow ? 'detached-feeder-narrow' : 'detached-feeder-wide';
  const title = `A ${g.ratingA} A feeder from a house panel to a panel in a separate building, drawn as four wires: two ungrounded conductors to the building's disconnecting means (225.31), the neutral to a neutral bar that is not connected to the equipment grounding conductor or the grounding electrode, and the equipment grounding conductor to a ground bar bonded to the enclosure and to the building's grounding electrode system (250.32(A) and (B)(1)).`;
  if (!narrow) {
    const W = 560;
    const H = 330;
    const ys = { l1: 98, l2: 118, n: 176, egc: 226 };
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-labelledby={`${id}-title`} className="swap-md-wide h-auto w-full max-w-[560px] font-display" data-src={SEPARATE}>
        <title id={`${id}-title`}>{title}</title>
        <text x={91} y={42} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
          House panel
        </text>
        <text x={469} y={42} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
          Separate building
        </text>
        <rect x={16} y={56} width={150} height={200} rx={6} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
        <rect x={394} y={56} width={150} height={200} rx={6} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
        <g data-src={OCPD_SRC}>
          <rect x={40} y={86} width={92} height={44} rx={4} fill="#f5f2ee" stroke={INK} strokeWidth={1} />
          <text x={86} y={105} textAnchor="middle" fontSize={13} fill={INK}>
            Breaker
          </text>
          <text x={86} y={122} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
            <Val v={g.ratingA} unit="A" src={OCPD_SRC} svg />
          </text>
        </g>
        <g data-src={OUTBUILDING}>
          <rect x={420} y={86} width={100} height={44} rx={4} fill="#f5f2ee" stroke={INK} strokeWidth={1} />
          <text x={470} y={105} textAnchor="middle" fontSize={13} fill={INK}>
            Disconnect
          </text>
          <text x={470} y={122} textAnchor="middle" fontSize={13} fill={MUTED}>
            225.31
          </text>
        </g>
        <rect x={430} y={168} width={80} height={16} rx={2} fill="#ffffff" stroke={INK} strokeWidth={1.2} />
        <text x={470} y={204} textAnchor="middle" fontSize={13} fill={INK}>
          Neutral bar
        </text>
        <rect x={430} y={218} width={80} height={16} rx={2} fill="#ffffff" stroke={INK} strokeWidth={1.2} />
        <line x1={510} x2={544} y1={226} y2={226} stroke={INK} strokeWidth={2} />
        <text x={455} y={250} textAnchor="middle" fontSize={13} fill={INK}>
          Ground bar
        </text>
        {FEEDER_WIRES.map((w) => {
          const y = ys[w.key];
          const x0 = w.to === 'disconnect' ? 132 : 120;
          const x1 = w.to === 'disconnect' ? 420 : 430;
          return (
            <g key={w.key}>
              {w.to !== 'disconnect' && <circle cx={120} cy={y} r={3.5} fill={INK} />}
              <line x1={x0} x2={x1} y1={y} y2={y} stroke={w.key === 'egc' ? MUTED : INK} strokeWidth={2.5} className="viz-draw" pathLength={1} />
              <text x={280} y={y - 6} textAnchor="middle" fontSize={13} fontWeight={600} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                {w.label}
              </text>
            </g>
          );
        })}
        <text x={280} y={150} textAnchor="middle" fontSize={13} fill={MUTED} data-src={SEPARATE}>
          Four wires: two hots, neutral, EGC
        </text>
        <text x={280} y={203} textAnchor="middle" fontSize={13} fill={MUTED} data-src={SEPARATE}>
          Neutral not joined to EGC or electrode
        </text>
        <line x1={500} x2={500} y1={234} y2={296} stroke={MUTED} strokeWidth={2.5} />
        <line x1={482} x2={518} y1={296} y2={296} stroke={INK} strokeWidth={2.5} />
        <line x1={489} x2={511} y1={304} y2={304} stroke={INK} strokeWidth={2.5} />
        <line x1={495} x2={505} y1={312} y2={312} stroke={INK} strokeWidth={2.5} />
        <text x={470} y={305} textAnchor="end" fontSize={13} fill={INK} data-src={SEPARATE}>
          Grounding electrode system, 250.32(A)
        </text>
      </svg>
    );
  }
  const W = 288;
  const H = 424;
  const xs = { l1: 70, l2: 100, n: 160, egc: 214 };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-labelledby={`${id}-title`} className="swap-md-narrow h-auto max-w-[420px] font-display" data-src={SEPARATE}>
      <title id={`${id}-title`}>{title}</title>
      <text x={0} y={18} fontSize={15} fontWeight={700} fill={INK}>
        House panel
      </text>
      <rect x={20} y={28} width={248} height={70} rx={6} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
      <g data-src={OCPD_SRC}>
        <rect x={44} y={40} width={84} height={44} rx={4} fill="#f5f2ee" stroke={INK} strokeWidth={1} />
        <text x={86} y={59} textAnchor="middle" fontSize={13} fill={INK}>
          Breaker
        </text>
        <text x={86} y={76} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          <Val v={g.ratingA} unit="A" src={OCPD_SRC} svg />
        </text>
      </g>
      <rect x={20} y={150} width={248} height={150} rx={6} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
      <g data-src={OUTBUILDING}>
        <rect x={40} y={162} width={90} height={44} rx={4} fill="#f5f2ee" stroke={INK} strokeWidth={1} />
        <text x={85} y={181} textAnchor="middle" fontSize={13} fill={INK}>
          Disconnect
        </text>
        <text x={85} y={198} textAnchor="middle" fontSize={13} fill={MUTED}>
          225.31
        </text>
      </g>
      <rect x={140} y={220} width={40} height={14} rx={2} fill="#ffffff" stroke={INK} strokeWidth={1.2} />
      <text x={160} y={252} textAnchor="middle" fontSize={13} fill={INK}>
        Neutral
      </text>
      <rect x={194} y={220} width={40} height={14} rx={2} fill="#ffffff" stroke={INK} strokeWidth={1.2} />
      <line x1={234} x2={268} y1={227} y2={227} stroke={INK} strokeWidth={2} />
      <text x={208} y={270} textAnchor="end" fontSize={13} fill={INK}>
        Ground
      </text>
      <text x={32} y={290} fontSize={15} fontWeight={700} fill={INK}>
        Separate building
      </text>
      {FEEDER_WIRES.map((w) => {
        const x = xs[w.key];
        const y0 = w.to === 'disconnect' ? 84 : 92;
        const y1 = w.to === 'disconnect' ? 162 : 220;
        return (
          <g key={w.key}>
            {w.to !== 'disconnect' && <circle cx={x} cy={92} r={3.5} fill={INK} />}
            <line x1={x} x2={x} y1={y0} y2={y1} stroke={w.key === 'egc' ? MUTED : INK} strokeWidth={2.5} className="viz-draw" pathLength={1} />
            <text x={x + 6} y={128} fontSize={13} fontWeight={600} fill={INK}>
              {w.label}
            </text>
          </g>
        );
      })}
      <line x1={214} x2={214} y1={234} y2={322} stroke={MUTED} strokeWidth={2.5} />
      <line x1={196} x2={232} y1={322} y2={322} stroke={INK} strokeWidth={2.5} />
      <line x1={203} x2={225} y1={330} y2={330} stroke={INK} strokeWidth={2.5} />
      <line x1={209} x2={219} y1={338} y2={338} stroke={INK} strokeWidth={2.5} />
      <text x={186} y={326} textAnchor="end" fontSize={13} fill={INK} data-src={SEPARATE}>
        Grounding electrode
      </text>
      <text x={186} y={342} textAnchor="end" fontSize={13} fill={INK} data-src={SEPARATE}>
        system, 250.32(A)
      </text>
      <text x={0} y={380} fontSize={13} fill={MUTED} data-src={SEPARATE}>
        Four wires: two hots, neutral, EGC.
      </text>
      <text x={0} y={399} fontSize={13} fill={MUTED} data-src={SEPARATE}>
        The neutral is not joined to the EGC
      </text>
      <text x={0} y={418} fontSize={13} fill={MUTED} data-src={SEPARATE}>
        or the electrode at the building.
      </text>
    </svg>
  );
}

/** A feeder to a separate building as four wires, with the neutral kept apart from the ground bar (250.32(B)(1)). */
export function DetachedFeederDiagram({ ratingA = GUIDE_100.ratingA }: { ratingA?: number }) {
  return (
    <div>
      <FeederPlot narrow={false} ratingA={ratingA} />
      <FeederPlot narrow ratingA={ratingA} />
    </div>
  );
}

// ── EV charger guide (WSZ-008e): charger output → breaker → copper, and how far each circuit runs before 3 % ────────

const EV_MFR = 'mfr-evse';
const EV_RULE = 'nec-625-ev';
const EV_SIZING = 'calc:conductor-sizing';
const EV_VD = 'calc:voltage-drop';
// one scale within each chart; smaller than the service discs' so five rows fit
const EV_DISC_PX_PER_IN = { narrow: 130, wide: 170 };

function discR(size: string, pxPerIn: number): number {
  return (((conductor(size)?.diameterMm ?? 0) / 25.4) * pxPerIn) / 2;
}

function EvCircuitPlot({ narrow }: { narrow: boolean }) {
  const rows = EV_ROWS;
  const W = narrow ? 288 : 560;
  const left = narrow ? 56 : 92;
  const barRight = narrow ? 160 : 318;
  const top = narrow ? 56 : 58;
  const rowH = narrow ? 54 : 50;
  const barH = narrow ? 20 : 24;
  const maxA = Math.max(...rows.map((r) => r.breakerA));
  const x = (a: number) => left + (a / maxA) * (barRight - left);
  const pxPerIn = narrow ? EV_DISC_PX_PER_IN.narrow : EV_DISC_PX_PER_IN.wide;
  // wide: each disc with its size name to the right; phone: the name under the disc
  const colNm = narrow ? 224 : 384;
  const col75 = narrow ? 264 : 474;
  const ticks = [0, maxA / 3, (2 * maxA) / 3, maxA];
  const bodyBottom = top + rows.length * rowH;
  const H = bodyBottom + (narrow ? 22 : 30);
  const id = narrow ? 'ev-circuit-narrow' : 'ev-circuit-wide';
  const words = rows
    .map((r) => `${r.outputA} A (${r.kw} kW) on a ${r.breakerA} A breaker: ${formatSize(r.nm.size)} in NM cable, ${formatSize(r.c75.size)} at 75 °C`)
    .join('; ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={EV_SIZING}
    >
      <title id={`${id}-title`}>{`Level 2 EV charger circuits, copper: ${words}. Cross sections drawn to one scale.`}</title>
      <defs>
        <linearGradient id={`${id}-cu`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#f3c193" />
          <stop offset="0.45" stopColor="#d6904f" />
          <stop offset="1" stopColor="#a95a26" />
        </linearGradient>
      </defs>
      <g>
        <rect x={0.75} y={7.75} width={16.5} height={10.5} rx={2} fill="#ffffff" stroke={COPPER} strokeWidth={1.5} />
        <text x={24} y={18} fontSize={14} fill={INK}>
          Breaker
        </text>
        <rect x={narrow ? 92 : 96} y={7} width={18} height={12} rx={2} fill={COPPER} />
        <text x={narrow ? 116 : 120} y={18} fontSize={14} fill={INK}>
          Charger output
        </text>
      </g>
      <text x={colNm} y={narrow ? 42 : 18} textAnchor={narrow ? 'middle' : 'start'} dx={narrow ? 0 : -18} fontSize={13} fontWeight={600} fill={INK} data-src="nec-cable-rules">
        {narrow ? 'NM' : 'NM cable'}
      </text>
      <text x={col75} y={narrow ? 42 : 18} textAnchor={narrow ? 'middle' : 'start'} dx={narrow ? 0 : -18} fontSize={13} fontWeight={600} fill={INK} data-src="nec-110-14c">
        <Val v={EV_HIGH} unit="°C" src="nec-110-14c" svg />
      </text>
      {!narrow && (
        <>
          <text x={colNm - 18} y={36} fontSize={13} fill={MUTED} data-src="nec-cable-rules">
            <Val v={EV_LOW} unit="°C" src="nec-cable-rules" svg /> column
          </text>
          <text x={col75 - 18} y={36} fontSize={13} fill={MUTED} data-src="nec-110-14c">
            terminals
          </text>
        </>
      )}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 4} y2={bodyBottom - rowH + barH + 10} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={bodyBottom + (narrow ? 6 : 10)} textAnchor="middle" fontSize={13} fill={MUTED}>
            <Val v={t} unit="A" src={EV_RULE} svg />
          </text>
        </g>
      ))}
      {rows.map((r: EvRow, k) => {
        const barY = top + k * rowH + 4;
        const cy = barY + barH / 2;
        const discY = narrow ? cy - 1 : cy;
        const discs = [
          { key: 'nm', size: r.nm.size, cx: colNm, src: 'nec-cable-rules' },
          { key: 'c75', size: r.c75.size, cx: col75, src: 'nec-110-14c' },
        ];
        return (
          <g key={r.outputA} className="viz-mark">
            <text x={left - 10} y={cy + (narrow ? -1 : 0)} textAnchor="end" fontSize={narrow ? 14 : 15} fontWeight={700} fill={INK}>
              <Val v={r.outputA} unit="A" src={EV_MFR} svg />
            </text>
            <text x={left - 10} y={cy + (narrow ? 15 : 17)} textAnchor="end" fontSize={13} fill={MUTED}>
              <Val v={r.kw} unit="kW" src={EV_MFR} svg />
            </text>
            <path d={barPath(left, barY, x(r.breakerA) - left, barH)} fill="#fbf4ee" stroke={COPPER} strokeWidth={1.5} />
            <path d={barPath(left, barY, x(r.outputA) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.breakerA) + 8} y={cy + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.breakerA} unit="A" src={EV_RULE} svg />
            </text>
            {discs.map((d) => {
              const rr = discR(d.size, pxPerIn);
              return (
                <g key={d.key}>
                  <g className="viz-pop">
                    <circle cx={d.cx} cy={discY} r={rr} fill={`url(#${id}-cu)`} stroke="#6b3112" strokeWidth={0.8} />
                    {2 * rr > 14 && <circle cx={d.cx} cy={discY} r={rr - 2.2} fill="none" stroke="#ffe2c4" strokeOpacity={0.55} strokeWidth={1} />}
                  </g>
                  {narrow ? (
                    <text x={d.cx} y={discY + 30} textAnchor="middle" fontSize={13} fontWeight={600} fill={INK} data-src={d.src}>
                      <tspan data-size={d.size}>{formatSize(d.size).replace(' AWG', '')}</tspan>
                    </text>
                  ) : (
                    <text x={d.cx + 22} y={discY + 4.5} fontSize={14} fontWeight={600} fill={INK} data-src={d.src}>
                      <Size s={d.size} svg />
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
      {narrow && (
        <text x={(colNm + col75) / 2} y={bodyBottom + 6} textAnchor="middle" fontSize={13} fill={MUTED}>
          AWG
        </text>
      )}
    </svg>
  );
}

/**
 * The EV guide's answer as a picture: each charger output (filled) inside its breaker (outlined, 125 % of the output),
 * and the copper it takes in NM cable (60 °C column) and with 75 °C terminations, the cross sections to one scale.
 */
export function EvCircuitChart() {
  return (
    <div>
      <EvCircuitPlot narrow={false} />
      <EvCircuitPlot narrow />
    </div>
  );
}

function EvDropPlot({ narrow }: { narrow: boolean }) {
  const rows = EV_ROWS;
  const W = narrow ? 288 : 560;
  const left = narrow ? 50 : 72;
  const right = narrow ? 18 : 30;
  const top = narrow ? 74 : 52;
  const rowH = narrow ? 46 : 44;
  const pw = W - left - right;
  const x = (ft: number) => left + (ft / EV_DROP_MAX_FT) * pw;
  const ticks = [0, 100, 200, EV_DROP_MAX_FT];
  const bodyBottom = top + rows.length * rowH;
  const H = bodyBottom + 46;
  const id = narrow ? 'ev-drop-narrow' : 'ev-drop-wide';
  const words = rows
    .map((r) =>
      r.nm.size === r.c75.size
        ? `${r.outputA} A on ${formatSize(r.c75.size)}: ${Math.round(r.noteFt.c75)} ft`
        : `${r.outputA} A on ${formatSize(r.c75.size)}: ${Math.round(r.noteFt.c75)} ft, on ${formatSize(r.nm.size)}: ${Math.round(r.noteFt.nm)} ft`,
    )
    .join('; ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={EV_VD}
    >
      <title id={`${id}-title`}>{`One-way length at which each charger's full output drops 3 % at 240 V, copper at 75 °C: ${words}`}</title>
      <g>
        <circle cx={7} cy={13} r={5.5} fill="#ffffff" stroke={COPPER} strokeWidth={2.5} />
        <text x={19} y={18} fontSize={14} fill={INK}>
          NM cable size
        </text>
        <circle cx={narrow ? 7 : 150} cy={narrow ? 35 : 13} r={6} fill={COPPER} />
        <text x={narrow ? 19 : 162} y={narrow ? 40 : 18} fontSize={14} fill={INK}>
          <Val v={EV_HIGH} unit="°C" src="nec-110-14c" svg /> size
        </text>
      </g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top - 8} y2={bodyBottom - 10} stroke={GRID} strokeWidth={1} />
          <text x={x(t)} y={bodyBottom + 8} textAnchor={t === EV_DROP_MAX_FT ? 'end' : t === 0 ? 'start' : 'middle'} fontSize={13} fill={MUTED}>
            <Num v={t} src={EV_VD} svg />
          </text>
        </g>
      ))}
      <text x={left + pw / 2} y={H - 6} textAnchor="middle" fontSize={13} fill={MUTED}>
        One-way length, ft
      </text>
      {rows.map((r, k) => {
        const cy = top + k * rowH + rowH / 2 + 4;
        const same = r.nm.size === r.c75.size;
        const xa = x(r.noteFt.c75);
        const xb = x(r.noteFt.nm);
        return (
          <g key={r.outputA} className="viz-mark">
            <text x={left - 12} y={cy + 4.5} textAnchor="end" fontSize={14} fontWeight={700} fill={INK}>
              <Val v={r.outputA} unit="A" src={EV_MFR} svg />
            </text>
            <line x1={left} x2={W - right} y1={cy} y2={cy} stroke={GRID} strokeWidth={1} />
            {!same && <line x1={xa} x2={xb} y1={cy} y2={cy} stroke={CONNECT} strokeWidth={3} />}
            {!same && <circle cx={xb} cy={cy} r={5.5} fill="#ffffff" stroke={COPPER} strokeWidth={2.5} className="viz-pop" />}
            <circle cx={xa} cy={cy} r={6} fill={COPPER} stroke="#ffffff" strokeWidth={2} className="viz-pop" />
            {same && <circle cx={xa} cy={cy} r={9} fill="none" stroke={COPPER} strokeWidth={1.5} className="viz-pop" />}
            <text x={xa} y={cy - 12} textAnchor="middle" fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
              <Size s={r.c75.size} svg />
            </text>
            {!same && (
              <text x={xb} y={cy - 12} textAnchor="middle" fontSize={13} fill={INK} stroke="#ffffff" strokeWidth={4} paintOrder="stroke">
                <Size s={r.nm.size} svg />
              </text>
            )}
            {!narrow && (
              <text x={Math.max(xa, xb) + 14} y={cy + 4.5} fontSize={13} fill={INK} className="viz-tip">
                <Val v={r.noteFt.c75} unit="ft" src={EV_VD} format={{ sig: 3 }} svg />
                {!same && (
                  <>
                    {', '}
                    <Val v={r.noteFt.nm} unit="ft" src={EV_VD} format={{ sig: 3 }} svg />
                  </>
                )}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** How far each charger circuit runs at full output before the drop reaches 3 % (the 215.2(A) note's figure). */
export function EvDropChart() {
  return (
    <div>
      <EvDropPlot narrow={false} />
      <EvDropPlot narrow />
    </div>
  );
}

// ── Garage subpanel calculator (WSZ-008f): minimum cover of the three feeder wiring methods under open ground ────────

const BURY_SRC = 'nec-300-5-burial';
const METAL_RACEWAY = '#57514c';
const SOIL = '#f5f2ee';
/** Each method's name on a phone, where the full names of the caption do not fit. */
const BURY_SHORT: Record<string, [string, string]> = {
  direct: ['Buried', 'directly'],
  nonmetallic: ['Nonmetallic', 'conduit'],
  rmc: ['Metal conduit', 'RMC or IMC'],
};
const BURY_WIDE: Record<string, [string, string]> = {
  direct: ['Cable or conductors', 'buried directly'],
  nonmetallic: ['Nonmetallic conduit', 'listed for direct burial'],
  rmc: ['Rigid or intermediate', 'metal conduit'],
};

function BurialPlot({ narrow }: { narrow: boolean }) {
  const runs = GENERAL_COVERS;
  const W = narrow ? 288 : 560;
  const grade = narrow ? 76 : 66;
  const pxPerIn = narrow ? 7 : 8;
  const maxIn = Math.max(...runs.map((r) => r.cover.inches));
  const ticks = [0, 6, 12, 18, 24].filter((t) => t <= maxIn);
  const bottom = grade + maxIn * pxPerIn + (narrow ? 44 : 46);
  const H = bottom + 8;
  const left = narrow ? 0 : 64;
  const colW = (W - left) / runs.length;
  const xs = runs.map((_, k) => left + colW * (k + 0.5));
  const y = (inches: number) => grade + inches * pxPerIn;
  const id = narrow ? 'burial-depth-narrow' : 'burial-depth-wide';
  const words = runs.map((r) => `${r.label.toLowerCase()} ${r.cover.inches} in (${r.cover.mm} mm)`).join(', ');
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={BURY_SRC}
    >
      <title id={`${id}-title`}>{`Minimum cover under open ground, NEC Table 300.5(A), from the top of the run to finished grade: ${words}.`}</title>
      <rect x={0} y={grade} width={W} height={bottom - grade} fill={SOIL} />
      {!narrow &&
        ticks.map((t) => (
          <g key={t}>
            <line x1={left - 6} x2={W} y1={y(t)} y2={y(t)} stroke={t === 0 ? INK : GRID} strokeWidth={t === 0 ? 2 : 1} />
            <text x={left - 12} y={y(t) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
              <Val v={t} unit="in" src={BURY_SRC} svg />
            </text>
          </g>
        ))}
      {narrow && <line x1={0} x2={W} y1={grade} y2={grade} stroke={INK} strokeWidth={2} />}
      <text x={W - 2} y={grade - 8} textAnchor="end" fontSize={13} fill={MUTED}>
        Finished grade
      </text>
      {runs.map((r, k) => {
        const x = xs[k];
        const [l1, l2] = (narrow ? BURY_SHORT : BURY_WIDE)[r.method];
        const top = y(r.cover.inches);
        const raceway = r.method !== 'direct';
        const radius = raceway ? (narrow ? 12 : 14) : narrow ? 6 : 7;
        const cy = top + radius;
        // On a phone the last run's numbers sit to its left, inside the drawing.
        const flip = narrow && k === runs.length - 1;
        const labelX = flip ? x - (8 + radius) : x + (narrow ? 8 : 10) + radius;
        const anchor = flip ? 'end' : 'start';
        return (
          <g key={r.method} className="viz-mark">
            <text x={x} y={narrow ? 16 : 18} textAnchor="middle" fontSize={narrow ? 13 : 14} fontWeight={700} fill={INK}>
              {l1}
            </text>
            <text x={x} y={narrow ? 32 : 35} textAnchor="middle" fontSize={13} fill={INK}>
              {l2}
            </text>
            <line x1={x} x2={x} y1={grade + 2} y2={top - 1} stroke={INK} strokeWidth={1.5} strokeDasharray="3 3" />
            <line x1={x - 6} x2={x + 6} y1={top} y2={top} stroke={INK} strokeWidth={1.5} />
            <g className="viz-pop">
              {raceway ? (
                <>
                  <circle cx={x} cy={cy} r={radius} fill="#ffffff" stroke={r.method === 'rmc' ? METAL_RACEWAY : MUTED} strokeWidth={r.method === 'rmc' ? 3.5 : 2} />
                  {[
                    [-4, -3],
                    [4, -3],
                    [-4, 4],
                    [4, 4],
                  ].map(([dx, dy], j) => (
                    <circle key={j} cx={x + dx * (narrow ? 0.85 : 1)} cy={cy + dy * (narrow ? 0.85 : 1)} r={narrow ? 2.4 : 2.8} fill={COPPER} />
                  ))}
                </>
              ) : (
                <circle cx={x} cy={cy} r={radius} fill={COPPER} stroke="#6b3112" strokeWidth={0.8} />
              )}
            </g>
            <text
              x={labelX}
              y={top + (r.cover.inches <= 6 ? radius + 4.5 : -(narrow ? 18 : 20))}
              textAnchor={anchor}
              fontSize={narrow ? 14 : 15}
              fontWeight={700}
              fill={INK}
              stroke={SOIL}
              strokeWidth={4}
              paintOrder="stroke"
              className="viz-pop"
            >
              <Val v={r.cover.inches} unit="in" src={BURY_SRC} svg />
            </text>
            <text
              x={labelX}
              y={top + (r.cover.inches <= 6 ? radius + 21 : -(narrow ? 3 : 4))}
              textAnchor={anchor}
              fontSize={13}
              fill={MUTED}
              stroke={SOIL}
              strokeWidth={4}
              paintOrder="stroke"
              className="viz-pop"
            >
              <Val v={r.cover.mm} unit="mm" src={BURY_SRC} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Table 300.5(A)'s minimum cover under open ground for direct burial, nonmetallic conduit and RMC or IMC, to scale. */
export function BurialDepthChart() {
  return (
    <div>
      <BurialPlot narrow={false} />
      <BurialPlot narrow />
    </div>
  );
}

// ── Box fill (WSZ-009d): what fills an 18.0 in³ device box, to scale, on 12 AWG and on 14 AWG ───────────────────────

const BOX_SRC = 'nec-314-16-box-fill';
const BOX_CALC = 'calc:box-fill';
const FILL_COLORS: Record<FillRule, string> = {
  '(B)(1)': COPPER,
  '(B)(4)': '#57514c',
  '(B)(5)': '#a39b93',
  '(B)(2)': '#d9d2ca',
  '(B)(3)': '#d9d2ca',
};
const FILL_ORDER: FillRule[] = ['(B)(1)', '(B)(4)', '(B)(5)', '(B)(2)', '(B)(3)'];

function BoxFillPlot({ narrow }: { narrow: boolean }) {
  const rows: { label: string; r: BoxFillResult }[] = [
    { label: '12 AWG', r: EXAMPLE_12 },
    { label: '14 AWG', r: EXAMPLE_14 },
  ];
  const W = narrow ? 288 : 560;
  const barH = narrow ? 30 : 34;
  const rowH = barH + (narrow ? 60 : 60);
  const top = 4;
  const scale = (W - 2) / EXAMPLE_BOX.in3;
  const legendY = top + rows.length * rowH + 14;
  const legend: { rule: FillRule; text: string }[] = [
    { rule: '(B)(1)', text: 'Conductors' },
    { rule: '(B)(4)', text: 'Receptacle ×2' },
    { rule: '(B)(5)', text: 'Ground wires' },
    { rule: '(B)(2)', text: 'Clamps' },
  ];
  const perRow = narrow ? 2 : 4;
  const legendRowH = 24;
  const H = legendY + Math.ceil(legend.length / perRow) * legendRowH + 4;
  const id = narrow ? 'box-fill-narrow' : 'box-fill-wide';
  const f = (v: number) => formatValue(v, { fixed: 2 });
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={BOX_CALC}
    >
      <title id={`${id}-title`}>
        {`A ${formatValue(EXAMPLE_BOX.in3, { fixed: 1 })} in³ device box with one receptacle, four conductors, two ground wires and cable clamps: on 12 AWG they fill ${f(EXAMPLE_12.fillIn3)} in³, the whole box; on 14 AWG ${f(EXAMPLE_14.fillIn3)} in³, leaving ${f(EXAMPLE_14.spareIn3)} in³.`}
      </title>
      {rows.map(({ label, r }, k) => {
        const y0 = top + k * rowH;
        const by = y0 + 24;
        let x = 1;
        const blocks = FILL_ORDER.flatMap((rule) => r.lines.filter((l) => l.rule === rule));
        return (
          <g key={label}>
            <text x={0} y={y0 + 14} fontSize={14} fontWeight={700} fill={INK}>
              {label}
            </text>
            <text x={W} y={y0 + 14} textAnchor="end" fontSize={13} fill={MUTED}>
              <Val v={r.fillIn3} unit="in³" src={BOX_CALC} format={{ fixed: 2 }} svg /> of <Val v={EXAMPLE_BOX.in3} unit="in³" src={BOX_SRC} format={{ fixed: 1 }} svg />
            </text>
            <rect x={0.75} y={by - 0.75} width={W - 1.5} height={barH + 1.5} fill="#ffffff" stroke={INK} strokeWidth={1.5} strokeDasharray={r.spareIn3 > 0 ? '4 3' : undefined} />
            {blocks.map((l, j) => {
              const w = l.in3 * scale;
              const bx = x;
              x += w;
              const cells = Math.floor(l.allowances + 1e-9);
              return (
                <g key={`${l.rule}-${j}`} className="viz-grow">
                  <rect x={bx + 1} y={by + 1} width={Math.max(0, w - 2)} height={barH - 2} fill={FILL_COLORS[l.rule]} />
                  {Array.from({ length: Math.max(0, cells - 1) }, (_, c) => (
                    <line key={c} x1={bx + (c + 1) * l.perIn3 * scale} x2={bx + (c + 1) * l.perIn3 * scale} y1={by + 1} y2={by + barH - 1} stroke="#ffffff" strokeWidth={2} />
                  ))}
                </g>
              );
            })}
            {r.spareIn3 > 0 && (
              <text x={W} y={by + barH + 18} textAnchor="end" fontSize={13} fill={INK}>
                <Val v={r.spareIn3} unit="in³" src={BOX_CALC} format={{ fixed: 2 }} svg /> free
              </text>
            )}
            <text x={0} y={by + barH + 18} fontSize={13} fill={MUTED}>
              each cell <Val v={r.lines[0].perIn3} unit="in³" src={BOX_SRC} format={{ fixed: 2 }} svg />
            </text>
          </g>
        );
      })}
      {legend.map((e, k) => {
        const col = k % perRow;
        const row = Math.floor(k / perRow);
        const colW = W / perRow;
        const lx = col * colW;
        const ly = legendY + row * legendRowH;
        return (
          <g key={e.rule}>
            <rect x={lx} y={ly - 11} width={14} height={14} fill={FILL_COLORS[e.rule]} />
            <text x={lx + 20} y={ly} fontSize={13} fill={INK}>
              {e.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The box fill page's worked example in one 18.0 in³ device box: every allowance to scale, on 12 AWG and on 14 AWG. */
export function BoxFillBars() {
  return (
    <div>
      <BoxFillPlot narrow={false} />
      <BoxFillPlot narrow />
    </div>
  );
}

// ── RV parks (WSZ-011b): Table 551.73(A), the demand factor by number of sites ──────────────────────────────────────

const RV_SRC = 'nec-551-rv-demand';

function DemandPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 58 : 70;
  const right = narrow ? 44 : 52;
  const rowH = narrow ? 22 : 24;
  const barH = narrow ? 14 : 16;
  const top = 26;
  const H = top + DEMAND_FACTORS.length * rowH + 8;
  const pw = W - left - right;
  const x = (pct: number) => left + (pct / 100) * pw;
  const id = narrow ? 'rv-demand-narrow' : 'rv-demand-wide';
  const label = (r: (typeof DEMAND_FACTORS)[number]) => (r.to === null ? `${r.from} +` : r.from === r.to ? `${r.from}` : `${r.from}–${r.to}`);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={RV_SRC}
    >
      <title id={`${id}-title`}>
        {`NEC Table 551.73(A), the demand factor for RV park feeders and services by number of sites: ${DEMAND_FACTORS.map((r) => `${label(r)} sites ${r.pct} %`).join(', ')}.`}
      </title>
      <text x={0} y={14} fontSize={13} fill={MUTED}>
        Sites
      </text>
      <text x={W - 1} y={14} textAnchor="end" fontSize={13} fill={MUTED}>
        Demand factor
      </text>
      {[0, 50, 100].map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={top - 4} y2={H - 6} stroke={GRID} strokeWidth={1} />
      ))}
      {DEMAND_FACTORS.map((r, k) => {
        const y = top + k * rowH;
        return (
          <g key={r.from}>
            <text x={left - 10} y={y + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              <Num v={r.from} src={RV_SRC} svg />
              {r.to === null ? ' +' : r.from === r.to ? '' : '–'}
              {r.to !== null && r.to !== r.from ? <Num v={r.to} src={RV_SRC} svg /> : null}
            </text>
            <path d={barPath(left, y, x(r.pct) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.pct) + 6} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.pct} unit="%" src={RV_SRC} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Table 551.73(A) as bars: the share of the sites' load an RV park feeder or service is calculated for. */
export function RvDemandChart() {
  return (
    <div>
      <DemandPlot narrow={false} />
      <DemandPlot narrow />
    </div>
  );
}

const WP_SRC = 'mfr-well-pump';

function PumpLengthPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 58 : 70;
  const right = narrow ? 66 : 74;
  const rowH = narrow ? 30 : 32;
  const barH = narrow ? 16 : 18;
  const top = 28;
  const H = top + WP_ROWS.length * rowH + 4;
  const pw = W - left - right;
  const maxFt = 1100;
  const x = (ft: number) => left + (ft / maxFt) * pw;
  const id = narrow ? 'wp-length-narrow' : 'wp-length-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={WP_SRC}
    >
      <title id={`${id}-title`}>
        {`Franklin Electric AIM Manual 2026, the longest cable run on ${WP_SIZE} AWG copper at a 5 % voltage drop for its 4-inch 230 V single-phase motors: ${WP_ROWS.map((r) => `${r.hp} hp ${r.ft.toLocaleString('en-US')} ft`).join(', ')}.`}
      </title>
      <text x={0} y={14} fontSize={13} fill={MUTED}>
        Motor
      </text>
      <text x={W - 1} y={14} textAnchor="end" fontSize={13} fill={MUTED}>
        Longest run, {WP_SIZE} AWG
      </text>
      {[0, 500, 1000].map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 4} stroke={GRID} strokeWidth={1} />
      ))}
      {WP_ROWS.map((r, k) => {
        const y = top + k * rowH;
        return (
          <g key={r.hp}>
            <text x={left - 10} y={y + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              {r.hp} hp
            </text>
            <path d={barPath(left, y, x(r.ft) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.ft) + 6} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.ft} unit="ft" src={WP_SRC} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Franklin's 230 V single-phase motors: the longest run on 10 AWG copper at a 5 % drop. */
export function WellPumpLengthChart() {
  return (
    <div>
      <PumpLengthPlot narrow={false} />
      <PumpLengthPlot narrow />
    </div>
  );
}

const HT_SRC = 'calc:hot-tub';

function TubDropPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 76;
  const right = narrow ? 66 : 74;
  const rowH = narrow ? 30 : 32;
  const barH = narrow ? 16 : 18;
  const top = 28;
  const H = top + HT_DROP_ROWS.length * rowH + 4;
  const pw = W - left - right;
  const maxFt = 500;
  const x = (ft: number) => left + (Math.min(ft, maxFt) / maxFt) * pw;
  const id = narrow ? 'ht-drop-narrow' : 'ht-drop-wide';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={HT_SRC}
    >
      <title id={`${id}-title`}>
        {`The longest one-way run before a ${HT_MAIN_A} A, 240 V hot tub circuit drops ${HT_DROP_PCT} % at the full rating, copper at 75 °C: ${HT_DROP_ROWS.map((r) => `${r.size} AWG ${Math.round(r.ft)} ft`).join(', ')}.`}
      </title>
      <text x={0} y={14} fontSize={13} fill={MUTED}>
        Copper
      </text>
      <text x={W - 1} y={14} textAnchor="end" fontSize={13} fill={MUTED}>
        Longest run at {HT_DROP_PCT} %
      </text>
      {[0, 250, 500].map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 4} stroke={GRID} strokeWidth={1} />
      ))}
      {HT_DROP_ROWS.map((r, k) => {
        const y = top + k * rowH;
        return (
          <g key={r.size}>
            <text x={left - 10} y={y + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              <Size s={r.size} svg />
            </text>
            <path d={barPath(left, y, x(r.ft) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.ft) + 6} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.ft} unit="ft" src={HT_SRC} svg format={{ sig: 3 }} />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A 50 A, 240 V hot tub circuit: the longest one-way copper run at a 3 % drop, by size. */
export function HotTubDropChart() {
  return (
    <div>
      <TubDropPlot narrow={false} />
      <TubDropPlot narrow />
    </div>
  );
}

const AC_SRC = 'calc:ac-circuit';

function AcDropPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 76;
  const right = narrow ? 66 : 74;
  const rowH = narrow ? 30 : 32;
  const barH = narrow ? 16 : 18;
  const top = 28;
  const H = top + AC_DROP_ROWS.length * rowH + 4;
  const pw = W - left - right;
  const maxFt = 500;
  const x = (ft: number) => left + (Math.min(ft, maxFt) / maxFt) * pw;
  const id = narrow ? 'ac-drop-narrow' : 'ac-drop-wide';
  const mca = AC_EXAMPLE.unit.mcaA;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={AC_SRC}
    >
      <title id={`${id}-title`}>
        {`The longest one-way copper run before a ${mca} A MCA at ${AC_VOLTS} V drops ${AC_DROP_PCT} %, copper at 75 °C: ${AC_DROP_ROWS.map((r) => `${r.size} AWG ${Math.round(r.ft)} ft`).join(', ')}.`}
      </title>
      <text x={0} y={14} fontSize={13} fill={MUTED}>
        Copper
      </text>
      <text x={W - 1} y={14} textAnchor="end" fontSize={13} fill={MUTED}>
        Longest run at {AC_DROP_PCT} %
      </text>
      {[0, 250, 500].map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 4} stroke={GRID} strokeWidth={1} />
      ))}
      {AC_DROP_ROWS.map((r, k) => {
        const y = top + k * rowH;
        return (
          <g key={r.size}>
            <text x={left - 10} y={y + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              <Size s={r.size} svg />
            </text>
            <path d={barPath(left, y, x(r.ft) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.ft) + 6} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.ft} unit="ft" src={AC_SRC} svg format={{ sig: 3 }} />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A 3-ton condenser's MCA at 240 V: the longest one-way copper run at a 3 % drop, by size. */
export function AcDropChart() {
  return (
    <div>
      <AcDropPlot narrow={false} />
      <AcDropPlot narrow />
    </div>
  );
}

const WD_SRC = 'calc:welder';

function WelderDropPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 64 : 76;
  const right = narrow ? 66 : 74;
  const rowH = narrow ? 30 : 32;
  const barH = narrow ? 16 : 18;
  const top = 28;
  const H = top + WD_DROP_ROWS.length * rowH + 4;
  const pw = W - left - right;
  const maxFt = 200;
  const x = (ft: number) => left + (Math.min(ft, maxFt) / maxFt) * pw;
  const id = narrow ? 'wd-drop-narrow' : 'wd-drop-wide';
  const amps = WD_EXAMPLE.i1maxA as number;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={WD_SRC}
    >
      <title id={`${id}-title`}>
        {`The longest one-way copper run before an I1max of ${amps} A at ${WD_VOLTS} V drops ${WD_DROP_PCT} %, copper at 75 °C: ${WD_DROP_ROWS.map((r) => `${r.size} AWG ${Math.round(r.ft)} ft`).join(', ')}.`}
      </title>
      <text x={0} y={14} fontSize={13} fill={MUTED}>
        Copper
      </text>
      <text x={W - 1} y={14} textAnchor="end" fontSize={13} fill={MUTED}>
        Longest run at {WD_DROP_PCT} %
      </text>
      {[0, 100, 200].map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 4} stroke={GRID} strokeWidth={1} />
      ))}
      {WD_DROP_ROWS.map((r, k) => {
        const y = top + k * rowH;
        return (
          <g key={r.size}>
            <text x={left - 10} y={y + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              <Size s={r.size} svg />
            </text>
            <path d={barPath(left, y, x(r.ft) - left, barH)} fill={COPPER} className="viz-grow" />
            <text x={x(r.ft) + 6} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Val v={r.ft} unit="ft" src={WD_SRC} svg format={{ sig: 3 }} />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The Millermatic 211 PRO's I1max at 240 V: the longest one-way copper run at a 3 % drop, by size. */
export function WelderDropChart() {
  return (
    <div>
      <WelderDropPlot narrow={false} />
      <WelderDropPlot narrow />
    </div>
  );
}

// ── Conduit fill (WSZ-039): Annex C, one conductor in trade size 1 of every raceway that lists it ─────────────────────

const CF_SRC = 'nec-ch9-fill';
/** Short raceway names for the chart's labels; the page's table and tool use the full names. */
const CF_SHORT: Record<string, string> = {
  emt: 'EMT',
  ent: 'ENT',
  fmc: 'FMC',
  imc: 'IMC',
  'lfnc-a': 'LFNC-A',
  'lfnc-b': 'LFNC-B',
  'lfnc-c': 'LFNC-C',
  lfmc: 'LFMC',
  rmc: 'RMC',
  'pvc-80': 'PVC Sch. 80',
  'pvc-40': 'PVC Sch. 40',
  'pvc-a': 'PVC Type A',
};

function RacewayPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 288 : 560;
  const left = narrow ? 92 : 112;
  const right = 36;
  const rowH = narrow ? 22 : 24;
  const barH = narrow ? 14 : 16;
  const top = 26;
  const H = top + CF_COMPARE.length * rowH + 8;
  const max = Math.max(...CF_COMPARE.map((r) => r.n));
  const x = (n: number) => left + (n / max) * (W - left - right);
  const id = narrow ? 'cf-raceways-narrow' : 'cf-raceways-wide';
  for (const r of CF_COMPARE) if (!CF_SHORT[r.id]) throw new Error(`conduit fill chart: no short name for ${r.id}`);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[560px]')}
      data-src={CF_SRC}
    >
      <title id={`${id}-title`}>
        {`NEC Annex C, the most ${CF_SIZE} AWG THHN conductors in trade size ${CF_TRADE} of each raceway: ${CF_COMPARE.map((r) => `${CF_SHORT[r.id]} ${r.n}`).join(', ')}.`}
      </title>
      <text x={0} y={14} fontSize={13} fill={MUTED}>
        Raceway
      </text>
      <text x={W - 1} y={14} textAnchor="end" fontSize={13} fill={MUTED}>
        Conductors
      </text>
      {CF_COMPARE.map((r, k) => {
        const y = top + k * rowH;
        return (
          <g key={r.id}>
            <text x={left - 10} y={y + barH / 2 + 4.5} textAnchor="end" fontSize={13} fill={INK}>
              {CF_SHORT[r.id]}
            </text>
            <path d={barPath(left, y, x(r.n) - left, barH)} fill={r.id === 'emt' || r.id === 'pvc-40' ? COPPER : '#8a7f74'} className="viz-grow" />
            <text x={x(r.n) + 6} y={y + barH / 2 + 4.5} fontSize={13} fontWeight={700} fill={INK} className="viz-pop">
              <Num v={r.n} src={CF_SRC} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Annex C as bars: how many 12 AWG THHN fit in trade size 1 of each raceway, most first. */
export function ConduitRacewayChart() {
  return (
    <div>
      <RacewayPlot narrow={false} />
      <RacewayPlot narrow />
    </div>
  );
}

