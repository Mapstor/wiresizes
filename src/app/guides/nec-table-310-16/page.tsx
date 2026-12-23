import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { AmpGuideLink } from '@/components/content/AmpGuideLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { DatasetSchema } from '@/components/seo/DatasetSchema';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { CountingTable } from '@/components/content/CountingTable';
import { EditionSummary } from '@/components/content/EditionSummary';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { OnThisPage } from '@/components/look/OnThisPage';
import { AmbientChart, AmpacityDumbbell, BundlingBars } from '@/components/look/Charts';
import { SourceLine } from '@/components/content/SourceLine';
import { PageTitle } from '@/components/look/PageTitle';
import {
  LOOK_BYLINE,
  LOOK_BYLINE_LINK,
  LOOK_H2 as H2,
  LOOK_H3 as H3,
  LOOK_LEAD,
  LOOK_LINK as LINK,
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { PracticeLink } from '@/components/content/PracticeLink';
import { Size } from '@/components/content/Size';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { BUNDLED, FOR_LOAD, HOT, HOT_AND_BUNDLED, LARGE, LARGE_BREAKER_A, LOAD_A, LOAD_COLUMN, ON_BREAKER, atTerminals } from '@/lib/ampacity-problems';
import { calculateAmpacity } from '@/lib/calculations/ampacity';
import { minimumServiceAmpacity } from '@/lib/calculations/service-lookup';
import { articleDates, formatDate } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { TERMINATION_RULES } from '@/lib/verified/nec-110-14c';
import { conditions240_4D, max240_4D, ROWS_240_4_D } from '@/lib/verified/nec-240-4-d';
import type { Row240_4D } from '@/lib/verified/nec-240-4-d';
import { NEC_2026_DOMAIN, NEC_2026_EFFECTIVE, NEC_2026_ISSUANCE_DOMAIN, NEC_2026_ISSUED, NEC_2026_MIN_SIZES } from '@/lib/verified/nec-2026-edition';
import { NEC_2017_TABLE_DOMAIN, RENUMBERED, SAME_AMPACITIES } from '@/lib/verified/nec-2017-table';
import { ADOPTION_AS_OF, ADOPTION_TABLE_HREF, NEC_ADOPTION_DOMAIN, editionGroups, joinNames, stateName } from '@/lib/verified/nec-adoption';
import { SERVICE_AMPACITY_PERCENT, TABLE_310_12_ROWS, table31012 } from '@/lib/verified/nec-310-12';
import { AMBIENT_ROWS } from '@/lib/verified/nec-310-15-B-1-1';
import { ADJUSTMENT_ROWS } from '@/lib/verified/nec-310-15-C-1';
import { COUNTING_DOMAIN, SHORT_RACEWAY, bandOf } from '@/lib/verified/nec-310-15-counting';
import { AMPACITY_COLUMNS, COLUMN_TYPES, TABLE_310_16_ROWS, TABLE_AMBIENT, table31016 } from '@/lib/verified/nec-310-16';
import type { Table31016Column } from '@/lib/verified/nec-310-16';
import { attribution } from '@/lib/verified/registry';
import { assertNominal } from '@/lib/verified/us-nominal-voltages';

// /guides/nec-table-310-16 (WSZ-005a): all 30 rows of the 2023 NEC Table 310.16, both correction tables, the 240.4(D)
// limits, the Table 310.12 dwelling sizes and the final 2026-edition facts, every value from src/lib/verified, the
// registry or an engine. Spec: research/page-specs.md "WSZ-005". The worked problems (WSZ-049, src/lib/ampacity-problems.ts)
// answer the kinds of question the page is found for, terminations by 110.14(C) included. The table's number in the 2017 code,
// 310.15(B)(16), with proof that the values are the same, is WSZ-056's (nec-2017-310-15-b-16). Not here: NM cable, Table 310.17.
// NFPA's text is not quoted; values are shown as data with attribution.
const ROUTE = '/guides/nec-table-310-16';
const URL = `https://wiresizes.com${ROUTE}`;
const H1 = 'NEC Table 310.16 Ampacity Chart (2023 NEC)';
const TITLE = 'NEC Table 310.16 Ampacity Chart (2023 NEC)';
const DESCRIPTION =
  'All 30 rows of 2023 NEC Table 310.16, which the 2017 code called 310.15(B)(16): copper and aluminum at 60, 75 and 90 °C, with the derating factors.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: {
    type: 'article',
    locale: 'en_US',
    siteName: 'WireSizes.com',
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    images: shareImages(ROUTE),
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const AMP = 'nec-310-16';
const COR = 'nec-310-15-corrections';
const COUNT = COUNTING_DOMAIN;
const VOLTS = 'us-nominal-voltages';
const TERM = 'nec-110-14c';
const OCPD = 'nec-240-4-d';
const SVC = 'nec-310-12';
const ED = NEC_2026_DOMAIN;
const ISSUE = NEC_2026_ISSUANCE_DOMAIN;
const ADOPT = NEC_ADOPTION_DOMAIN;
const CALC_AMP = 'calc:ampacity';
const CALC_SVC = 'calc:service-lookup';
const OLD = NEC_2017_TABLE_DOMAIN;
const SOURCE_DOMAINS = [AMP, COR, COUNT, TERM, OCPD, SVC, OLD, ISSUE, ED, ADOPT];
/** The states whose code is still the 2017 edition, by name. */
const ON_2017 = (editionGroups().find((g) => g.edition === '2017')?.states ?? []).map(stateName);


const COLUMNS: Table31016Column[] = ['cu_60', 'cu_75', 'cu_90', 'al_60', 'al_75', 'al_90'];
const amp = (size: string, column: Table31016Column) => table31016(size, column) as number;
/** Sizes with a 240.4(D) row (conditional rows included). */
const LIMITED = new Set(ROWS_240_4_D.map((r) => r.size));
const unconditional = (size: string, material: 'Cu' | 'Al') => {
  const row = max240_4D(size, material);
  return row && row.conditions === null ? row.max_ocpd_a : null;
};

// The worked example: the golden case "6 AWG cu_90 at 41–45 °C, 4–6 current-carrying" through the ampacity engine
const EXAMPLE = { size: '6', material: 'Cu' as const, column: 90 as const, ambientRow: '41–45', band: '4–6' };
function required<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`nec-table-310-16 page: no ${what}`);
  return value;
}
const RESULT = calculateAmpacity(EXAMPLE);
const EXAMPLE_RESULT = {
  tableAmpacity: required(RESULT.tableAmpacity, 'worked example table value'),
  correctionFactor: required(RESULT.correctionFactor, 'worked example correction factor'),
  adjustmentPercent: RESULT.adjustmentPercent,
  ampacity: required(RESULT.ampacity, 'worked example result'),
};
const EXAMPLE_AMBIENT = required(AMBIENT_ROWS.find((r) => r.key === EXAMPLE.ambientRow), 'worked example ambient row');

// Which wires count: three 120 V circuits with a neutral each in one conduit, so three hots and three neutrals
assertNominal([120, 240], 'nec-table-310-16 page: counting example');
const SHARED_COUNT = 3 * 2;

const SERVICE_200 = required(table31012(200), 'Table 310.12 row for 200 A');
const MIN_200 = minimumServiceAmpacity(SERVICE_200.ratingA);

function Dash({ label = 'no value' }: { label?: string }) {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">{label}</span>
    </>
  );
}

const monthYear = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const materialName = (m: string) => (m === 'Cu' ? 'copper' : m === 'Al' ? 'aluminum' : 'copper-clad aluminum');

/** A 240.4(D) row's conditions in plain words; numbers from the data text (conditions240_4D). */
function ConditionWords({ row }: { row: Row240_4D }) {
  const c = conditions240_4D(row);
  if (!c) return null;
  return (
    <>
      a continuous load of no more than <Val v={c.continuousMaxA} unit="A" src={OCPD} />, and a breaker or fuse listed and marked for{' '}
      <Size s={row.size} /> {materialName(row.material)}
      {c.fuseClasses && <>, or Class {c.fuseClasses.slice(0, -1).join(', ')} or {c.fuseClasses[c.fuseClasses.length - 1]} fuses</>}
    </>
  );
}

// ── SVGs ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// In the look (D-33, DESIGN.md): ink on white, square corners, labels in Archivo at 13 px or more on screen. The three
// conductors are schematic, not to scale, so they are drawn in ink, not copper (The Measured Copper Rule).

/** What the table assumes: up to three current-carrying conductors together, in 30 °C (86 °F) surroundings. Labels
 *  beside the raceway from sm up, below it on narrow screens. */
function BaseConditions({ narrow = false }: { narrow?: boolean }) {
  const id = narrow ? 'base-narrow-title' : 'base-title';
  const [w, h] = narrow ? [300, 330] : [520, 210];
  const [cx, cy] = narrow ? [150, 100] : [130, 105];
  const labelX = narrow ? 24 : 230;
  const labelY = narrow ? 210 : 70;
  const font = narrow ? 16 : 14;
  const conductor = (dx: number, dy: number, n: number) => (
    <g key={n}>
      <circle cx={cx + dx} cy={cy + dy} r={22} fill="#ffffff" stroke="#111111" strokeWidth={1.5} />
      <text x={cx + dx} y={cy + dy + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="#111111" aria-hidden="true">
        {n}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width="100%"
      role="img"
      aria-labelledby={id}
      className={clsx('h-auto font-display', narrow ? 'max-w-[360px] sm:hidden' : 'hidden max-w-[560px] sm:block')}
      data-src={AMP}
    >
      <title id={id}>{`Table 310.16 conditions: not more than three current-carrying conductors, in ${TABLE_AMBIENT.c} °C (${TABLE_AMBIENT.f} °F) surroundings`}</title>
      <circle cx={cx} cy={cy} r={70} fill="#ffffff" stroke="#111111" strokeWidth={3} />
      {conductor(-26, -17, 1)}
      {conductor(26, -17, 2)}
      {conductor(0, 27, 3)}
      <text x={labelX} y={labelY} fontSize={font} fontWeight={700} fill="#111111">
        Not more than three
      </text>
      <text x={labelX} y={labelY + font + 5} fontSize={font} fill="#2b2b2b">
        current-carrying conductors
      </text>
      <text x={labelX} y={labelY + 3 * font + 8} fontSize={font} fontWeight={700} fill="#111111">
        Ambient temperature
      </text>
      <text x={labelX} y={labelY + 4 * font + 13} fontSize={font} fill="#2b2b2b">
        <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} svg /> (<Val v={TABLE_AMBIENT.f} unit="°F" src={AMP} svg />)
      </text>
    </svg>
  );
}

/** The worked example as four boxes: table value, ambient factor, adjustment percent, result. One row from sm up, two
 *  rows of two on narrow screens. */
function CorrectionChain({ narrow = false }: { narrow?: boolean }) {
  const steps = [
    { label: 'Table 310.16', value: <Val v={EXAMPLE_RESULT.tableAmpacity} unit="A" src={AMP} svg />, sub: `${EXAMPLE.column} °C column` },
    { label: 'Ambient', value: <Num v={EXAMPLE_RESULT.correctionFactor} src={COR} format={{ fixed: 2 }} prefix="× " svg />, sub: `${EXAMPLE.ambientRow} °C` },
    { label: 'Conductors', value: <Val v={EXAMPLE_RESULT.adjustmentPercent} unit="%" src={COR} svg />, sub: `${EXAMPLE.band} together` },
    { label: 'Ampacity', value: <Val v={EXAMPLE_RESULT.ampacity} unit="A" src={CALC_AMP} format={{ fixed: 1 }} svg />, sub: 'corrected' },
  ];
  const w = 128;
  const gap = 8;
  const perRow = narrow ? 2 : 4;
  const rowsCount = Math.ceil(steps.length / perRow);
  const id = narrow ? 'chain-narrow-title' : 'chain-title';
  return (
    <svg
      viewBox={`0 0 ${perRow * w + (perRow - 1) * gap} ${rowsCount * 120 + (rowsCount - 1) * gap}`}
      width="100%"
      role="img"
      aria-labelledby={id}
      className={clsx('h-auto font-display', narrow ? 'max-w-[300px] sm:hidden' : 'hidden max-w-[560px] sm:block')}
      data-src={COR}
    >
      <title id={id}>{`Worked example: ${EXAMPLE.size} AWG copper, ${EXAMPLE.column} °C column, ${EXAMPLE.ambientRow} °C ambient, ${EXAMPLE.band} current-carrying conductors`}</title>
      {steps.map((s, i) => {
        const x = (i % perRow) * (w + gap);
        const y = Math.floor(i / perRow) * (120 + gap);
        const last = i === steps.length - 1;
        return (
          <g key={s.label} data-src={i === 0 ? AMP : i === 3 ? CALC_AMP : COR}>
            <rect x={x + 1} y={y + 1} width={w - 2} height={118} fill={last ? '#111111' : '#ffffff'} stroke="#111111" strokeWidth={1.5} />
            <text x={x + w / 2} y={y + 30} textAnchor="middle" fontSize={14} fontWeight={600} fill={last ? '#ffffff' : '#2b2b2b'}>
              {s.label}
            </text>
            <text x={x + w / 2} y={y + 68} textAnchor="middle" fontSize={23} fontWeight={800} fill={last ? '#ffffff' : '#111111'}>
              {s.value}
            </text>
            <text x={x + w / 2} y={y + 98} textAnchor="middle" fontSize={13.5} fill={last ? '#e8e8e8' : '#555555'}>
              {s.sub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const TOC: [string, string][] = [
  ['table', 'Table 310.16, all sizes'],
  ['columns', 'Reading the columns'],
  ['ambient', 'Derating for heat'],
  ['bundling', 'Derating for bundled wires'],
  ['example', 'Worked example'],
  ['problems', 'Ampacity problems by type'],
  ['small-conductors', 'Small conductors and 240.4(D)'],
  ['dwellings', 'Dwelling services and Table 310.12'],
  ['old-number', 'NEC 310.15(B)(16), the 2017 number'],
  ['nec-2026', 'What the 2026 NEC changed'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: H1, description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

export default function NecTable31016Page() {
  const dates = articleDates(ROUTE);
  return (
    <div className={LOOK_PAGE}>
    <article className="table-first container pb-16">
      <ArticleSchema article={articleData} />
      <DatasetSchema
        path={ROUTE}
        name="NEC Table 310.16 allowable ampacities (2023)"
        alternateName={['NEC 310.16', 'Table 310.16 ampacity chart', 'NEC Table 310.15(B)(16) (2017)']}
        description="Allowable ampacities of insulated copper and aluminum or copper-clad aluminum conductors, 18 AWG to 2000 kcmil, in the 60, 75 and 90 °C columns of NFPA 70 (NEC) 2023 Table 310.16, with the Table 310.15(B)(1)(1) ambient correction factors and Table 310.15(C)(1) adjustment percents. Values shown as data with attribution to NFPA."
        variableMeasured={[
          { name: 'Allowable ampacity', unitText: 'ampere', unitCode: 'AMP' },
          { name: 'Ambient temperature correction factor' },
          { name: 'Adjustment for more than three current-carrying conductors', unitText: 'percent', unitCode: 'P1' },
        ]}
        keywords={['NEC Table 310.16', 'ampacity', 'ampacity chart', 'NFPA 70', '2023 NEC']}
        isBasedOn={[AMP, COR].map((d) => ({ name: attribution(d).publisher, url: attribution(d).url }))}
        datePublished={dates.datePublished}
        dateModified={dates.dateModified}
      />

      {/* The look (D-33): the H1 across the top, then the answer beside the drawing of the table's two conditions. On phones the
          table moves up between the answer and the drawing, and the page list follows the drawing (.table-first, WSZ-048, D-47). */}
      <header className="tf-head pt-10 sm:pt-12">
        <PageTitle main="NEC Table 310.16 Ampacity Chart" sub="(2023 NEC)" />
      </header>

      <div className="tf-contents mt-6 grid items-center gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-10">
        <p className={clsx(LOOK_LEAD, 'tf-lead')} data-src={AMP}>
          <strong>NEC Table 310.16 gives the allowable ampacity of insulated copper and aluminum conductors</strong> for not more than three
          current-carrying conductors in raceway, cable or earth at an ambient temperature of <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} /> (
          <Val v={TABLE_AMBIENT.f} unit="°F" src={AMP} />). For example, <Size s="12" /> copper is rated{' '}
          <Val v={amp('12', 'cu_60')} unit="A" src={AMP} />, <Val v={amp('12', 'cu_75')} unit="A" src={AMP} /> and{' '}
          <Val v={amp('12', 'cu_90')} unit="A" src={AMP} /> in the 60, 75 and 90 °C columns, and 2023 NEC 240.4(D) limits its breaker or fuse
          to <AmpGuideLink a={unconditional('12', 'Cu') as number} className={LINK}><Val v={unconditional('12', 'Cu') as number} unit="A" src={OCPD} /></AmpGuideLink>.
        </p>

      <Figure
        className="tf-figure"
        caption={
          <span data-src={AMP}>
            Every value in the table assumes these two conditions. Hotter surroundings or more conductors together lower the ampacity through
            the two correction tables below.
          </span>
        }
      >
        <BaseConditions />
        <BaseConditions narrow />
      </Figure>
      </div>

      <LookGuideBody tableFirst className="mt-12 border-t border-cut-rule pt-10">
      <OnThisPage items={TOC} className="tf-toc" />

      <section aria-labelledby="table" className="tf-main space-y-4">
        <h2 id="table" className={H2}>
          Table 310.16, all sizes
        </h2>
        <p className={P} data-src={AMP}>
          Amperes per conductor from the 2023 edition, for every size the table lists. A dash means the table gives no value in that column.
          Sizes marked † have an overcurrent protection limit under 240.4(D), listed under{' '}
          <a href="#small-conductors" className={LINK}>
            small conductors
          </a>
          .
        </p>
        <DataTable variant="ruled" dense id="ampacity-table" src={AMP} caption="2023 NEC Table 310.16, allowable ampacities in amperes">
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
                Size
              </th>
              <th scope="colgroup" colSpan={3} className={clsx(RTH, '!text-center')}>
                Copper
              </th>
              <th scope="colgroup" colSpan={3} className={clsx(RTH, '!text-center')}>
                Aluminum or copper-clad aluminum
              </th>
            </tr>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c} scope="col" className={clsx(RTH, 'whitespace-nowrap')}>
                  {c.split('_')[1]} °C
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TABLE_310_16_ROWS.map((r) => (
              <tr key={r.size}>
                <th scope="row" className={RSTICKY_TD}>
                  <Size s={r.size} />
                  {LIMITED.has(r.size) && (
                    <a href="#small-conductors" className="ml-1 text-cut-line no-underline" aria-label="240.4(D) limit applies">
                      †
                    </a>
                  )}
                </th>
                {COLUMNS.map((c) => (
                  <td key={c} className={RTD}>
                    {r[c] === null ? <Dash /> : <Num v={r[c] as number} src={AMP} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </DataTable>
        <ChartPicture id="wire-ampacity-chart-nec-table-310-16" />
        <Figure
          caption={
            <>
              <span data-src={AMP}>
                Copper beside aluminum or copper-clad aluminum in the <Val v={75} unit="°C" src={AMP} /> column, every size that both list.
                Aluminum carries less current than copper of the same size. Point at a size to read both values.
              </span>
              <SourceLine domains={[AMP]} />
            </>
          }
        >
          <AmpacityDumbbell />
        </Figure>
      </section>

      <section aria-labelledby="columns" className="space-y-4">
        <h2 id="columns" className={H2}>
          Reading the columns
        </h2>
        <p className={P} data-src={AMP}>
          The three temperatures are insulation ratings: the highest temperature the conductor&apos;s insulation is rated to run at. A hotter
          rating allows more current through the same metal. The table groups insulation types under each column:
        </p>
        <dl className="grid max-w-[44rem] gap-x-4 gap-y-2 border-y border-ink py-3 text-[15px] sm:grid-cols-[6rem_1fr]" data-src={AMP}>
          {AMPACITY_COLUMNS.map((c) => (
            <div key={c} className="contents">
              <dt className="font-semibold text-ink">
                <Val v={c} unit="°C" src={AMP} />
              </dt>
              <dd className="text-ink">{COLUMN_TYPES[c]}</dd>
            </div>
          ))}
        </dl>
        <p className={P} data-src={AMP}>
          The copper columns are for copper conductors. The other three are for aluminum and copper-clad aluminum, which carry less current at
          the same size: <Size s="4/0" /> is <Val v={amp('4/0', 'cu_75')} unit="A" src={AMP} /> in copper and{' '}
          <Val v={amp('4/0', 'al_75')} unit="A" src={AMP} /> in aluminum at 75 °C. The 2023 table lists <Size s="18" /> and <Size s="16" />{' '}
          copper only in the 90 °C column, and starts aluminum at <Size s="12" />. The{' '}
          <Link href="/guides/copper-vs-aluminum-wire" className={LINK}>
            copper to aluminum size chart
          </Link>{' '}
          pairs the sizes with the same rating.
        </p>
        <p className={P} data-src={AMP}>
          The table sizes a conductor for its current, whatever its length. On a long run, look up the drop in the{' '}
          <Link href="/guides/voltage-drop-chart" className={LINK}>
            voltage drop chart
          </Link>{' '}
          or work it out with the{' '}
          <Link href="/calculators/voltage-drop-calculator" className={LINK}>
            voltage drop calculator
          </Link>{' '}
          before settling on a size.
        </p>
      </section>

      <section aria-labelledby="ambient" className="space-y-4">
        <h2 id="ambient" className={H2}>
          Derating for heat: ambient temperature correction
        </h2>
        <p className={P} data-src={COR}>
          Where the conductors run in surroundings other than <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} />, multiply the Table 310.16 value
          by the factor for the ambient temperature, taken from the same temperature column. Factors above 1 apply in cooler surroundings. A
          dash means conductors of that rating may not be used at that temperature.
        </p>
        <Figure
          caption={
            <>
              <span data-src={COR}>
                Each step is one band of the table. Every column&apos;s factor is 1.00 at 26 to 30 °C, and a column&apos;s line ends where
                conductors of that rating may not be used. Point at a band to read its three factors.
              </span>
              <SourceLine domains={[COR]} />
            </>
          }
        >
          <AmbientChart />
        </Figure>
        <DataTable variant="ruled" wrapLabels id="ambient-table" src={COR} caption="2023 NEC Table 310.15(B)(1)(1), correction factors based on 30 °C (86 °F)">
          <thead>
            <tr>
              <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                Ambient, °C
              </th>
              <th scope="col" className={RTH}>
                Ambient, °F
              </th>
              <th scope="col" className={RTH}>
                60 °C column
              </th>
              <th scope="col" className={RTH}>
                75 °C column
              </th>
              <th scope="col" className={RTH}>
                90 °C column
              </th>
            </tr>
          </thead>
          <tbody>
            {AMBIENT_ROWS.map((r) => (
              <tr key={r.key}>
                <th scope="row" className={RSTICKY_TD}>
                  {r.key}
                </th>
                <td className={clsx(RTD, 'max-sm:!whitespace-normal')}>{r.ambientF}</td>
                {[r.f_60, r.f_75, r.f_90].map((f, i) => (
                  <td key={i} className={RTD}>
                    {f === null ? <Dash label="not permitted" /> : <Num v={f} src={COR} format={{ fixed: 2 }} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </DataTable>
      </section>

      <section aria-labelledby="bundling" className="space-y-4">
        <h2 id="bundling" className={H2}>
          Derating for more than three current-carrying conductors
        </h2>
        <p className={P} data-src={COR}>
          Table 310.16 assumes no more than three current-carrying conductors in a raceway or cable. With more, multiply by the percent below,
          after any ambient correction. A raceway of <Val v={SHORT_RACEWAY.in} unit="in" src={COUNT} /> (
          <Val v={SHORT_RACEWAY.mm} unit="mm" src={COUNT} />) or less needs no adjustment. How many wires a raceway holds is a limit of its own:
          the{' '}
          <Link href="/guides/conduit-fill-chart" className={LINK}>
            conduit fill chart
          </Link>{' '}
          gives it for each trade size.
        </p>
        <Figure
          caption={
            <>
              <span data-src={COR}>The percent of the Table 310.16 value for each count of current-carrying conductors.</span>
              <SourceLine domains={[COR]} />
            </>
          }
        >
          <BundlingBars />
        </Figure>
        <DataTable variant="ruled" id="adjustment-table" src={COR} caption="2023 NEC Table 310.15(C)(1), percent of the Table 310.16 value">
          <thead>
            <tr>
              <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                Current-carrying conductors
              </th>
              <th scope="col" className={RTH}>
                Percent of table value
              </th>
            </tr>
          </thead>
          <tbody>
            {ADJUSTMENT_ROWS.map((r) => (
              <tr key={r.key}>
                <th scope="row" className={RSTICKY_TD}>
                  {r.key}
                </th>
                <td className={RTD}>
                  <Val v={r.percent} unit="%" src={COR} />
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        <h3 id="counting" className={clsx(H3, 'scroll-mt-24')}>
          Do the neutral and the ground wire count?
        </h3>
        <p className={P} data-src={COUNT}>
          The ground wire never does (310.15(F)). A neutral counts unless it carries only the unbalanced current of its own circuit (310.15(E)),
          so the neutral of a two-wire circuit is in the count and the neutral of a{' '}
          <span className="whitespace-nowrap" data-src={VOLTS}>
            120/240 V
          </span>{' '}
          feeder is not.
        </p>
        <CountingTable />
        <p className={P} data-src={COUNT}>
          Three <Val v={120} unit="V" src={VOLTS} /> circuits in one conduit, each with its own neutral, plus a ground wire: three hots and three
          neutrals count, <Num v={SHARED_COUNT} src={COUNT} /> in all, and each keeps <Val v={bandOf(SHARED_COUNT).percent} unit="%" src={COR} /> of
          its table value.
        </p>
      </section>

      <section aria-labelledby="example" className="space-y-4">
        <h2 id="example" className={H2}>
          Worked example
        </h2>
        <p className={P} data-src={AMP}>
          <Size s={EXAMPLE.size} /> copper with <Val v={EXAMPLE.column} unit="°C" src={AMP} /> insulation, in a space that reaches{' '}
          <span data-src={COR}>
            {EXAMPLE_AMBIENT.key} °C ({EXAMPLE_AMBIENT.ambientF} °F)
          </span>
          , with <span data-src={COR}>{EXAMPLE.band}</span> current-carrying conductors in the raceway. The ampacity calculator
          works it out the same way, in three steps:
        </p>
        <Figure
          caption={
            <>
              <Val v={EXAMPLE_RESULT.tableAmpacity} unit="A" src={AMP} /> ×{' '}
              <Num v={EXAMPLE_RESULT.correctionFactor} src={COR} format={{ fixed: 2 }} /> ×{' '}
              <Val v={EXAMPLE_RESULT.adjustmentPercent} unit="%" src={COR} /> ={' '}
              <Val v={EXAMPLE_RESULT.ampacity} unit="A" src={CALC_AMP} format={{ fixed: 1 }} />. The same arithmetic runs in the{' '}
              <Link href="/calculators/ampacity-calculator" className={LINK}>
                ampacity calculator
              </Link>{' '}
              for any size and condition.
            </>
          }
        >
          <CorrectionChain />
          <CorrectionChain narrow />
        </Figure>
        <ol className="max-w-[35rem] list-decimal space-y-2 pl-6 text-[17px] leading-[1.65] text-ink marker:font-bold marker:text-cut-line" data-src={AMP}>
          <li>
            Table 310.16 gives <Val v={EXAMPLE_RESULT.tableAmpacity} unit="A" src={AMP} /> for <Size s={EXAMPLE.size} /> copper in
            the <Val v={EXAMPLE.column} unit="°C" src={AMP} /> column.
          </li>
          <li>
            Table 310.15(B)(1)(1) gives <Num v={EXAMPLE_RESULT.correctionFactor} src={COR} format={{ fixed: 2 }} /> for that ambient in the
            same column.
          </li>
          <li>
            Table 310.15(C)(1) gives <Val v={EXAMPLE_RESULT.adjustmentPercent} unit="%" src={COR} /> for that number of conductors, which
            leaves <Val v={EXAMPLE_RESULT.ampacity} unit="A" src={CALC_AMP} format={{ fixed: 1 }} />.
          </li>
        </ol>
      </section>

      <section aria-labelledby="problems" className="space-y-6">
        <div className="space-y-4">
          <h2 id="problems" className={H2}>
            Ampacity problems by type
          </h2>
          <p className={P} data-src={AMP}>
            Most ampacity questions, on a job or in an exam, take the same four steps. Pick the column by the insulation, multiply by the factor
            for the surrounding temperature, multiply by the percentage for the number of current-carrying conductors, then hold the result to
            the value in the terminals&apos; column.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className={H3} data-src={AMP}>
            Heat: three <Size s={HOT.run.size} /> <span className="whitespace-nowrap">{HOT.insulation}</span> copper conductors at{' '}
            <Val v={HOT.run.temp} unit="°F" src="input" />
          </h3>
          <p className={P} data-src={AMP}>
            <strong>
              <Val v={HOT.ampacity} unit="A" src={CALC_AMP} format={{ upTo: 1 }} />.
            </strong>{' '}
            <span className="whitespace-nowrap">{HOT.insulation}</span> belongs to the <Val v={HOT.run.column} unit="°C" src={AMP} /> column, which
            gives <Val v={HOT.tableA} unit="A" src={AMP} />, and{' '}
            <span data-src={COR}>
              the {HOT.run.row?.ambientF} °F row has the factor <Num v={HOT.factor} src={COR} format={{ fixed: 2 }} />:
            </span>{' '}
            <Val v={HOT.tableA} unit="A" src={AMP} /> × <Num v={HOT.factor} src={COR} format={{ fixed: 2 }} /> ={' '}
            <Val v={HOT.ampacity} unit="A" src={CALC_AMP} format={{ upTo: 2 }} />. Three conductors need no adjustment.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className={H3} data-src={AMP}>
            Bundling: eight <Size s={BUNDLED.run.size} /> {BUNDLED.insulation} copper conductors in one conduit
          </h3>
          <p className={P} data-src={AMP}>
            <strong>
              <Val v={BUNDLED.ampacity} unit="A" src={CALC_AMP} format={{ upTo: 1 }} />.
            </strong>{' '}
            The <Val v={BUNDLED.run.column} unit="°C" src={AMP} /> column gives <Val v={BUNDLED.tableA} unit="A" src={AMP} />, and{' '}
            <span data-src={COR}>{BUNDLED.run.band}</span> current-carrying conductors keep <Val v={BUNDLED.percent} unit="%" src={COR} /> of it:{' '}
            <Val v={BUNDLED.tableA} unit="A" src={AMP} /> × <Val v={BUNDLED.percent} unit="%" src={COR} /> ={' '}
            <Val v={BUNDLED.ampacity} unit="A" src={CALC_AMP} format={{ upTo: 2 }} />.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className={H3} data-src={AMP}>
            Both: ten <Size s={HOT_AND_BUNDLED.run.size} /> {HOT_AND_BUNDLED.insulation} copper conductors at{' '}
            <Val v={HOT_AND_BUNDLED.run.temp} unit="°F" src="input" />
          </h3>
          <p className={P} data-src={AMP}>
            <strong>
              <Val v={HOT_AND_BUNDLED.ampacity} unit="A" src={CALC_AMP} format={{ upTo: 1 }} />.
            </strong>{' '}
            {HOT_AND_BUNDLED.insulation} is a <Val v={HOT_AND_BUNDLED.run.column} unit="°C" src={AMP} /> type:{' '}
            <Val v={HOT_AND_BUNDLED.tableA} unit="A" src={AMP} /> × <Num v={HOT_AND_BUNDLED.factor} src={COR} format={{ fixed: 2 }} /> for the
            heat × <Val v={HOT_AND_BUNDLED.percent} unit="%" src={COR} /> for <span data-src={COR}>{HOT_AND_BUNDLED.run.band}</span> conductors ={' '}
            <Val v={HOT_AND_BUNDLED.ampacity} unit="A" src={CALC_AMP} format={{ upTo: 2 }} />. Both corrections start from the wire&apos;s own column.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className={H3} data-src={TERM}>
            Terminals: <Size s={ON_BREAKER.run.size} /> {ON_BREAKER.insulation} copper on a breaker marked{' '}
            <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src={TERM} />
          </h3>
          <p className={P} data-src={TERM}>
            <strong>
              <Val v={atTerminals(ON_BREAKER, TERMINATION_RULES.columnAboveLimit)} unit="A" src={CALC_AMP} />.
            </strong>{' '}
            The wire alone could carry its <Val v={ON_BREAKER.run.column} unit="°C" src={AMP} /> value,{' '}
            <Val v={ON_BREAKER.tableA} unit="A" src={AMP} />, but 110.14(C) lets no conductor run hotter than the terminal it lands on. With no
            marking, a circuit of <Val v={TERMINATION_RULES.limitA} unit="A" src={TERM} /> or less uses the{' '}
            <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src={TERM} /> column:{' '}
            <Val v={atTerminals(ON_BREAKER, TERMINATION_RULES.columnAtOrBelowLimit)} unit="A" src={CALC_AMP} />.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className={H3} data-src={TERM}>
            Over <Val v={TERMINATION_RULES.limitA} unit="A" src={TERM} />: <Size s={LARGE.run.size} />{' '}
            <span className="whitespace-nowrap">{LARGE.insulation}</span> aluminum on a{' '}
            <Val v={LARGE_BREAKER_A} unit="A" src="input" /> breaker
          </h3>
          <p className={P} data-src={TERM}>
            <strong>
              <Val v={atTerminals(LARGE, TERMINATION_RULES.columnAboveLimit)} unit="A" src={CALC_AMP} />.
            </strong>{' '}
            Above <Val v={TERMINATION_RULES.limitA} unit="A" src={TERM} /> the terminals count as{' '}
            <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src={TERM} /> ones when nothing is marked, so the{' '}
            <Val v={LARGE.tableA} unit="A" src={AMP} /> of the <Val v={LARGE.run.column} unit="°C" src={AMP} /> column serves only for the
            corrections.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className={H3} data-src={AMP}>
            From amps to a size: <Val v={LOAD_A} unit="A" src="input" /> at <Val v={LOAD_COLUMN} unit="°C" src={AMP} />
          </h3>
          <p className={P} data-src={AMP}>
            <strong>
              <Size s={FOR_LOAD.cu.size} /> copper or <Size s={FOR_LOAD.al.size} /> aluminum.
            </strong>{' '}
            Go down the column to the first size that reaches the current: <Size s={FOR_LOAD.cu.below.size} /> copper stops at{' '}
            <Val v={FOR_LOAD.cu.below.a} unit="A" src={AMP} /> and <Size s={FOR_LOAD.cu.size} /> carries{' '}
            <Val v={FOR_LOAD.cu.a} unit="A" src={AMP} />; <Size s={FOR_LOAD.al.below.size} /> aluminum stops at{' '}
            <Val v={FOR_LOAD.al.below.a} unit="A" src={AMP} /> and <Size s={FOR_LOAD.al.size} /> carries{' '}
            <Val v={FOR_LOAD.al.a} unit="A" src={AMP} />.
          </p>
        </div>
        <p className={P}>
          For any other size, insulation, temperature or count, the{' '}
          <Link href="/calculators/ampacity-calculator" className={LINK}>
            ampacity calculator
          </Link>{' '}
          shows the same steps with your numbers. To do some on your own, take <PracticeLink topics={['wire']}>ten practice questions on wire size</PracticeLink>.
        </p>
      </section>

      <section aria-labelledby="small-conductors" className="space-y-4">
        <h2 id="small-conductors" className={H2}>
          Small conductors and 240.4(D)
        </h2>
        <p className={P} data-src={OCPD}>
          For the smallest sizes, 2023 NEC 240.4(D) caps the breaker or fuse rating below what the ampacity columns would allow. The cap
          applies after the ambient and conductor-count corrections. <Size s="14" /> copper, for instance, has{' '}
          <Val v={amp('14', 'cu_75')} unit="A" src={AMP} /> in the 75 °C column but may not be protected above{' '}
          <AmpGuideLink a={unconditional('14', 'Cu') as number} className={LINK}><Val v={unconditional('14', 'Cu') as number} unit="A" src={OCPD} /></AmpGuideLink>. Three of
          the limits, marked *, come with conditions.
        </p>
        <DataTable variant="ruled" id="limits-table" src={OCPD} caption="2023 NEC 240.4(D), maximum overcurrent protection">
          <thead>
            <tr>
              <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                Size
              </th>
              <th scope="col" className={RTH}>
                Material
              </th>
              <th scope="col" className={RTH}>
                Maximum protection
              </th>
              <th scope="col" className={RTH}>
                Item
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS_240_4_D.map((r) => (
              <tr key={`${r.item}-${r.material}`}>
                <th scope="row" className={RSTICKY_TD}>
                  <Size s={r.size} />
                </th>
                <td className={clsx(RTD, '!font-display max-sm:!whitespace-normal')}>{materialName(r.material)}</td>
                <td className={RTD}>
                  <Val v={r.max_ocpd_a} unit="A" src={OCPD} />
                  <span aria-hidden="true" className={clsx('ml-1 text-cut-line', r.conditions === null && 'invisible')}>
                    *
                  </span>
                  {r.conditions !== null && <span className="sr-only">with conditions</span>}
                </td>
                <td className={RTD}>{r.item}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        <ul className="max-w-[35rem] list-disc space-y-2 pl-6 text-[17px] leading-[1.65] text-ink marker:text-cut-line" data-src={OCPD}>
          {ROWS_240_4_D.filter((r) => r.conditions !== null).map((r) => (
            <li key={r.item}>
              <Size s={r.size} /> {materialName(r.material)}, <Val v={r.max_ocpd_a} unit="A" src={OCPD} />: <ConditionWords row={r} />.
            </li>
          ))}
        </ul>
        <p className={P} data-src={OCPD}>
          The{' '}
          <Link href="/calculators/circuit-breaker-calculator" className={LINK}>
            circuit breaker calculator
          </Link>{' '}
          keeps to these limits when it picks a breaker and wire for a load.
        </p>
      </section>

      <section aria-labelledby="dwellings" className="space-y-4">
        <h2 id="dwellings" className={H2}>
          Dwelling services and Table 310.12
        </h2>
        <p className={P} data-src={SVC}>
          For a 120/240 V single-phase service, or a feeder, that carries the entire load of one dwelling unit, Table 310.12 may be used instead. Its conductors need
          an ampacity of at least <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src={SVC} /> of the service rating, so the sizes are smaller than
          Table 310.16 alone would give. Corrections for hot surroundings or more than three conductors still apply. The{' '}
          <Link href="/guides/wire-size-for-200-amp" className={LINK}>
            200 amp service guide
          </Link>{' '}
          and the{' '}
          <Link href="/calculators/service-entrance-calculator" className={LINK}>
            service entrance calculator
          </Link>{' '}
          use this table.
        </p>
        <DataTable variant="ruled" id="service-table" src={SVC} caption="2023 NEC Table 310.12, single-phase dwelling services and feeders">
          <thead>
            <tr>
              <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                Service rating, A
              </th>
              <th scope="col" className={RTH}>
                Copper
              </th>
              <th scope="col" className={RTH}>
                Aluminum or copper-clad aluminum
              </th>
            </tr>
          </thead>
          <tbody>
            {TABLE_310_12_ROWS.map((r) => (
              <tr key={r.ratingA}>
                <th scope="row" className={RSTICKY_TD}>
                  <Num v={r.ratingA} src={SVC} />
                </th>
                <td className={RTD}>
                  <Size s={r.cu} />
                </td>
                <td className={RTD}>
                  <Size s={r.alCca} />
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </section>

      <section aria-labelledby="old-number" className="space-y-4">
        <h2 id="old-number" className={H2}>
          NEC <span className="whitespace-nowrap">310.15(B)(16):</span> the same table in the 2017 code
        </h2>
        <p className={P} data-src={OLD}>
          A book or label that sends you to Table 310.15(B)(16) means this table. The 2017 NEC printed it under that number, and its two derating
          tables under others. The values did not change: all <Num v={SAME_AMPACITIES} src={OLD} /> ampacities and every derating factor are the
          same in both editions.
        </p>
        <DataTable id="table-numbers" variant="ruled" wrapLabels src={OLD} caption="The ampacity tables by their numbers in the 2017 and the 2023 NEC">
          <thead>
            <tr>
              <th scope="col" className={clsx(RTH, '!text-left')}>
                Table
              </th>
              <th scope="col" className={clsx(RTH, '!text-left')}>
                In the 2017 NEC
              </th>
              <th scope="col" className={clsx(RTH, '!text-left')}>
                In the 2023 NEC
              </th>
            </tr>
          </thead>
          <tbody>
            {RENUMBERED.map((t) => (
              <tr key={t.id}>
                <th scope="row" className={clsx(RSTICKY_TD, '!static !whitespace-normal !font-display !font-normal')}>
                  {t.gives}
                </th>
                <td className={clsx(RTD, '!text-left !font-display !text-[15px]')}>{t.ref2017.replace('Table ', '')}</td>
                <td className={clsx(RTD, '!text-left !font-display !text-[15px]')}>{t.ref2023.replace('Table ', '')}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        {ON_2017.length > 0 && (
          <p className={P} data-src={ADOPT}>
            The 2017 edition is still the code in {joinNames(ON_2017)}.
          </p>
        )}
      </section>

      <section aria-labelledby="nec-2026" className="space-y-4">
        <h2 id="nec-2026" className={H2}>
          What the 2026 NEC changed
        </h2>
        <p className={P} data-src={ED}>
          NFPA issued the 2026 edition on{' '}
          <time dateTime={NEC_2026_ISSUED} data-src={ISSUE}>
            {formatDate(NEC_2026_ISSUED)}
          </time>
          , effective{' '}
          <time dateTime={NEC_2026_EFFECTIVE} data-src={ISSUE}>
            {formatDate(NEC_2026_EFFECTIVE)}
          </time>
          . It moves the minimum-size rule from 310.3(A) to 310.5, with
          minimum sizes of <Size s={NEC_2026_MIN_SIZES.Cu} /> copper, <Size s={NEC_2026_MIN_SIZES.CCA} /> copper-clad aluminum and{' '}
          <Size s={NEC_2026_MIN_SIZES.Al} /> aluminum, and it renumbers the load-calculation article from 220 to 120.
        </p>
        <p className={P} data-src={AMP}>
          NFPA&apos;s 2026 revision drafts show the Table 310.16 rows from <Size s="12" /> to <Size s="2000" /> unchanged. This site has not seen
          the final 2026 table, so this page shows the 2023 values. Which edition applies depends on what your state or city has adopted.
        </p>
        <aside aria-labelledby="edition-panel" className="max-w-[44rem] space-y-3 border-t-2 border-ink pt-4" data-src={ADOPT}>
          <h3 id="edition-panel" className={H3}>
            The edition each state has adopted, as of{' '}
            <time dateTime={ADOPTION_AS_OF} data-src={ADOPT}>
              {monthYear(ADOPTION_AS_OF)}
            </time>
          </h3>
          <EditionSummary />
          <p className={P}>
            Scope and start dates differ from state to state, and cities and counties can amend the state code.{' '}
            <Link href="/guides/nec-code-compliance" className={LINK}>
              NEC edition by state
            </Link>{' '}
            gives each state&apos;s code, start date and scope, with a link to the state&apos;s record.
          </p>
        </aside>
      </section>

      <section aria-labelledby="faq" className="space-y-5">
        <h2 id="faq" className={H2}>
          Questions
        </h2>
        <div className="space-y-1">
          <h3 className={H3}>What is NEC Table 310.16?</h3>
          <p className={P} data-src={AMP}>
            The National Electrical Code table of allowable ampacities for insulated conductors, from <Size s="18" /> to <Size s="2000" />, for
            copper and for aluminum or copper-clad aluminum, at 60, 75 and 90 °C insulation ratings. Its values assume no more than three
            current-carrying conductors and <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} /> surroundings.
          </p>
        </div>
        <div className="space-y-1">
          <h3 className={H3}>
            What is the ampacity of <Size s="10" /> copper?
          </h3>
          <p className={P} data-src={AMP}>
            <Val v={amp('10', 'cu_60')} unit="A" src={AMP} />, <Val v={amp('10', 'cu_75')} unit="A" src={AMP} /> and{' '}
            <Val v={amp('10', 'cu_90')} unit="A" src={AMP} /> in the 60, 75 and 90 °C columns. 240.4(D) limits its overcurrent protection to{' '}
            <AmpGuideLink a={unconditional('10', 'Cu') as number} className={LINK}><Val v={unconditional('10', 'Cu') as number} unit="A" src={OCPD} /></AmpGuideLink>.
          </p>
        </div>
        <div className="space-y-1">
          <h3 className={H3}>
            What is the ampacity of <Size s="8" /> copper?
          </h3>
          <p className={P} data-src={AMP}>
            <Val v={amp('8', 'cu_60')} unit="A" src={AMP} />, <Val v={amp('8', 'cu_75')} unit="A" src={AMP} /> and{' '}
            <Val v={amp('8', 'cu_90')} unit="A" src={AMP} /> in the 60, 75 and 90 °C columns. 240.4(D) does not cover this size.
          </p>
        </div>
        <div className="space-y-1">
          <h3 className={H3}>
            What is the ampacity of <Size s="14" /> copper, and why is it protected at <Val v={unconditional('14', 'Cu') as number} unit="A" src={OCPD} />?
          </h3>
          <p className={P} data-src={AMP}>
            <Val v={amp('14', 'cu_60')} unit="A" src={AMP} />, <Val v={amp('14', 'cu_75')} unit="A" src={AMP} /> and{' '}
            <Val v={amp('14', 'cu_90')} unit="A" src={AMP} /> in the 60, 75 and 90 °C columns. 240.4(D) separately caps the breaker or fuse
            for <Size s="14" /> copper at <Val v={unconditional('14', 'Cu') as number} unit="A" src={OCPD} />, whatever the column.
          </p>
        </div>
        <div className="space-y-1">
          <h3 className={H3}>
            Why does a <Val v={SERVICE_200.ratingA} unit="A" src={SVC} /> dwelling service use <Size s={SERVICE_200.alCca} /> aluminum when
            Table 310.16 lists <Val v={amp(SERVICE_200.alCca, 'al_75')} unit="A" src={AMP} />?
          </h3>
          <p className={P} data-src={SVC}>
            Because Table 310.12 applies to dwelling services, and it needs only{' '}
            <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src={SVC} /> of the service rating: <Val v={MIN_200} unit="A" src={CALC_SVC} /> for a{' '}
            <Val v={SERVICE_200.ratingA} unit="A" src={SVC} /> service. It lists <Size s={SERVICE_200.alCca} /> aluminum or copper-clad
            aluminum and <Size s={SERVICE_200.cu} /> copper for that rating. Other services and feeders are sized from Table 310.16.
          </p>
        </div>
        <div className="space-y-1">
          <h3 className={H3}>Did the 2026 NEC change Table 310.16?</h3>
          <p className={P} data-src={AMP}>
            NFPA&apos;s 2026 revision drafts show the rows from <Size s="12" /> to <Size s="2000" /> unchanged. This site has not seen the
            final 2026 table text, so it cannot confirm the smaller sizes; the values here are from the 2023 edition.
          </p>
        </div>
      </section>

      <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
        <Sources
          domains={SOURCE_DOMAINS}
          hrefs={{ [ADOPT]: ADOPTION_TABLE_HREF }}
          headingClassName={LOOK_SOURCES_HEADING}
          listClassName={LOOK_SOURCES_LIST}
          linkClassName={LINK}
        />
        <p data-src={AMP}>
          Values are shown as data with attribution; NFPA&apos;s table notes are not reproduced. The{' '}
          <Link href="/methodology" className={LINK}>
            methodology page
          </Link>{' '}
          describes each source. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the National Fire Protection
          Association; wiresizes.com is not affiliated with or endorsed by NFPA.
        </p>
        <p>
          For sizes, diameters and resistance of each gauge, see the{' '}
          <Link href="/guides/awg-wire-size-chart" className={LINK}>
            AWG wire size chart
          </Link>
          .
        </p>
      </section>
        <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
      </LookGuideBody>
    </article>
    </div>
  );
}
