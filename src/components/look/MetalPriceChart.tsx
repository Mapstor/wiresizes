// What a pound of copper and a pound of aluminum cost in the United States, 2021 to 2025 (WSZ-052; DESIGN.md "Charts"), from
// the U.S. Geological Survey's commodity sheets through src/lib/verified/metal-prices.ts. The last year is an estimate, so
// its stretch of each line is dashed. A wide and a narrow drawing swap at 768 px (.swap-md-*).
import { clsx } from 'clsx';
import { Num } from '@/components/content/Num';
import { ALUMINUM_PRICE_DOMAIN, COPPER_PRICE_DOMAIN, PRICE_YEAR, PRICE_YEARS, metalCentsPerLb } from '@/lib/verified/metal-prices';
import type { Material } from '@/lib/verified/awg';

const INK = '#111111';
const MUTED = '#555555';
const GRID = '#ebe7e2';
const HALO = { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 5, strokeLinejoin: 'round' } as const;
const SERIES: { material: Material; name: string; color: string; domain: string }[] = [
  { material: 'Cu', name: 'Copper', color: '#a95a26', domain: COPPER_PRICE_DOMAIN },
  { material: 'Al', name: 'Aluminum', color: '#2f6aa3', domain: ALUMINUM_PRICE_DOMAIN },
];

function Plot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 300 : 720;
  const H = narrow ? 280 : 300;
  const left = 38;
  const right = narrow ? 20 : 98;
  const top = 26;
  const bottom = 34;
  const TOP = 500;
  const x = (year: number) => left + ((year - PRICE_YEARS[0]) / (PRICE_YEAR - PRICE_YEARS[0])) * (W - left - right);
  const y = (cents: number) => top + (1 - cents / TOP) * (H - top - bottom);
  const id = narrow ? 'metal-price-narrow' : 'metal-price-wide';
  const actual = PRICE_YEARS.slice(0, -1);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('viz-scope h-auto font-display', narrow ? 'swap-md-narrow max-w-[420px]' : 'swap-md-wide w-full max-w-[720px]')}
      data-src={COPPER_PRICE_DOMAIN}
    >
      <title id={`${id}-title`}>
        {`Average United States price in cents per pound, by year. ${SERIES.map((s) => `${s.name}: ${PRICE_YEARS.map((yr) => `${yr} ${metalCentsPerLb(s.material, yr)}`).join(', ')}`).join('. ')}. ${PRICE_YEAR} is an estimate.`}
      </title>
      {[0, 100, 200, 300, 400, 500].map((c) => (
        <g key={c}>
          <line x1={left} x2={W - right} y1={y(c)} y2={y(c)} stroke={c === 0 ? INK : GRID} strokeWidth={1} />
          <text x={left - 7} y={y(c) + 4.5} textAnchor="end" fontSize={13} fill={MUTED}>
            <Num v={c} src={COPPER_PRICE_DOMAIN} svg />
          </text>
        </g>
      ))}
      {PRICE_YEARS.map((yr) => (
        <text key={yr} x={x(yr)} y={H - 12} textAnchor="middle" fontSize={13} fill={MUTED}>
          {yr}
        </text>
      ))}
      {SERIES.map((s) => (
        <g key={s.material}>
          <path
            d={actual.map((yr, i) => `${i === 0 ? 'M' : 'L'}${x(yr).toFixed(1)},${y(metalCentsPerLb(s.material, yr)).toFixed(1)}`).join('')}
            fill="none"
            stroke={s.color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            className="viz-draw"
          />
          <line
            x1={x(PRICE_YEAR - 1)}
            y1={y(metalCentsPerLb(s.material, PRICE_YEAR - 1))}
            x2={x(PRICE_YEAR)}
            y2={y(metalCentsPerLb(s.material))}
            stroke={s.color}
            strokeWidth={3}
            strokeDasharray="7 6"
            className="viz-end-fade"
          />
          {PRICE_YEARS.map((yr) => (
            <g key={yr} className="viz-end-fade">
              <circle
                cx={x(yr)}
                cy={y(metalCentsPerLb(s.material, yr))}
                r={4.5}
                fill={yr === PRICE_YEAR ? '#ffffff' : s.color}
                stroke={yr === PRICE_YEAR ? s.color : '#ffffff'}
                strokeWidth={2}
              />
              <text
                x={x(yr) + (yr === PRICE_YEARS[0] ? 3 : 0)}
                y={y(metalCentsPerLb(s.material, yr)) - 12}
                textAnchor={yr === PRICE_YEARS[0] ? 'start' : 'middle'}
                fontSize={13} fontWeight={yr === PRICE_YEAR ? 700 : 500} fill={INK} style={HALO}>
                <Num v={metalCentsPerLb(s.material, yr)} src={s.domain} format={{ fixed: 0 }} svg />
              </text>
            </g>
          ))}
          <text
            x={narrow ? x(actual[1]) : x(PRICE_YEAR) + 14}
            y={narrow ? y(metalCentsPerLb(s.material, actual[1])) + 26 : y(metalCentsPerLb(s.material)) + 5}
            textAnchor={narrow ? 'middle' : 'start'}
            fontSize={14}
            fontWeight={700}
            fill={s.color}
            style={HALO}
          >
            {s.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Average United States prices of the two metals, cents per pound, 2021 to 2025. */
export function MetalPriceChart() {
  return (
    <div className="fit-text">
      <Plot narrow={false} />
      <Plot narrow />
    </div>
  );
}
