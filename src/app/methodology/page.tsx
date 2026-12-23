import type { Metadata } from 'next';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { monthOf } from '@/components/content/AsOf';
import { Byline } from '@/components/content/Byline';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { BasicPageSchema } from '@/components/seo/BasicPageSchema';
import { egcCapCases, RATING_MAX_A, RATING_MIN_A, terminationColumn } from '@/lib/calculations/conductor-sizing';
import { BTU_PER_H_PER_TON, W_PER_BTU_PER_H, W_PER_ELECTRICAL_HP } from '@/lib/calculations/conversions';
import { KG_PER_LB, MM2_PER_CMIL, M_PER_FT } from '@/lib/calculations/metal-match';
import { voltageColumns } from '@/lib/calculations/motor-flc';
import { flcTable } from '@/lib/verified/nec-430-440-2023';
import { DISCONNECT_MIN_A, NM_CABLE } from '@/lib/verified/nec-separate-buildings';
import { DC_TEMPERATURE_OPTIONS } from '@/lib/calculations/dc-sizing';
import { formatValue } from '@/lib/calculations/format';
import { GROUND_WIRE_RATINGS } from '@/lib/calculations/grounding';
import { ALUMINUM_ALPHA, COPPER_ALPHA, REFERENCE_TEMP_C } from '@/lib/calculations/resistance';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import { ENGINE_ID as NEC_DROP_ID, NEC_QUICK_VOLTS, NEC_SIG, necImpedance } from '@/lib/calculations/nec-voltage-drop';
import { SINGLE_PHASE_VOLTS, THREE_PHASE_VOLTS } from '@/lib/calculations/inputs';
import { TP_WYE_SYSTEMS, isTpError, threePhase } from '@/lib/calculations/power';
import { DOE_MOTOR, DOE_PF } from '@/lib/verified/power-examples';
import { CONTINUOUS_LOAD_PERCENT, VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { NOMINAL_SINGLE_PHASE, NOMINAL_THREE_PHASE, assertNominal } from '@/lib/verified/us-nominal-voltages';
import { CITED_PAGE_NAMES, METHODOLOGY_EXTRA_SECTIONS, METHODOLOGY_ROUTE, METHODOLOGY_SECTIONS } from '@/lib/methodology';
import type { MethodologySection } from '@/lib/methodology';
import { AWG_CONSTANTS, AWG_DEFINITION, awgRow, kcmilRow } from '@/lib/verified/awg';
import { E24, E24_TOLERANCES_PCT } from '@/lib/verified/e-series';
import { LIGHTING_RULES } from '@/lib/verified/nec-411';
import { NEXT_SIZE_UP_MAX_A, ROWS_240_4_D } from '@/lib/verified/nec-240-4-d';
import { ALUMINUM_PRICE_DOMAIN, COPPER_PRICE_DOMAIN, PRICE_YEAR, metalCentsPerLb } from '@/lib/verified/metal-prices';
import { MOTOR_UNDERVOLTAGE, MOTOR_VOLTAGE_DOMAIN } from '@/lib/verified/motor-voltage';
import { ALLOY_2017, ALUMINUM_DOMAIN, DEVICES_2017, MOTOR_CONDUCTOR } from '@/lib/verified/nec-2017-rules';
import { TABLE_8_ALPHA, TABLE_8_ROWS, TABLE_8_TEMP_C, table8R } from '@/lib/verified/nec-ch9-table8';
import { TABLE_9_ROWS, table9R } from '@/lib/verified/nec-ch9-table9';
import { NOTES, rulePct, voltageDropRule } from '@/lib/verified/nec-voltage-drop-rules';
import { TERMINATION_RULES } from '@/lib/verified/nec-110-14c';
import { ocpdRatings } from '@/lib/verified/nec-240-6-a';
import { TABLE_250_122_ROWS } from '@/lib/verified/nec-250-122';
import { ADJUSTMENT_ROWS } from '@/lib/verified/nec-310-15-C-1';
import { SERVICE_AMPACITY_PERCENT, TABLE_310_12_ROWS } from '@/lib/verified/nec-310-12';
import { OPTIONAL_METHOD, STANDARD_METHOD, TABLE_220_55, cookingRow } from '@/lib/verified/nec-220-2023';
import type { CookingRow } from '@/lib/verified/nec-220-2023';
import { DWELLING_VOLTS } from '@/lib/calculations/load-calc-2023';
import { RANGE_CIRCUITS, RANGE_VOLTS } from '@/lib/calculations/range-circuit';
import { FRIGIDAIRE_RANGE, GE_DBLR333EE, GE_DRYER, WHIRLPOOL_DRYER, WHIRLPOOL_RANGE } from '@/lib/verified/mfr-equipment';
import { DRYER_CIRCUITS } from '@/lib/calculations/dryer-circuit';
import { DISCONNECT_ABOVE, EV_OCPD_PERCENT, INDIVIDUAL_CIRCUIT } from '@/lib/verified/nec-625';
import { CHARGEPOINT, EMPORIA, TESLA } from '@/lib/verified/mfr-evse';
import { OUTDOOR_GFCI } from '@/lib/verified/nec-210-8-f';
import { FILL_AREA_CALC, INSULATED_ALIKE, areaFromCount, countsBehind, insulationAdds, wireArea } from '@/lib/calculations/fill-areas';
import { GARAGE_RATINGS } from '@/lib/calculations/garage-subpanel';
import { MIXED_RACEWAYS } from '@/lib/calculations/pull-size';
import { BURIAL_METHODS, BURIAL_PLACES } from '@/lib/verified/nec-300-5';
import { FILL_NOTES, FILL_PERCENT, RACEWAYS } from '@/lib/verified/nec-annex-c';
import { HIGH_LEG_CALC, deltaVolts } from '@/lib/calculations/high-leg';
import { PLACE_VOLTS } from '@/lib/wire-colors';
import { PHASE_OWNERS } from '@/lib/verified/phase-color-owners';
import {
  ANGLE_PULL, BORED_HOLE, CONTINUOUS_LOAD, COUNTERTOP_RECEPTACLES, EMT_SUPPORT, FOOTING_WIRE, FREE_CONDUCTOR, IN_SIGHT, MOTOR_DOMAIN, MOTOR_OVERLOAD, MOTOR_WIRE, NM_SUPPORT, RECEPTACLE_LOAD,
  ROD_DEPTH, ROD_RESISTANCE, ROD_SPACING, ROD_WIRE, SERVICE_DROP, SMALL_APPLIANCE_CIRCUITS, SPACE_HEAT, SWITCH_HEIGHT, TAP_10_FT, TRANSFORMER_PRIMARY, WALL_RECEPTACLES, WATER_HEATER,
  WORKING_DEPTH, WORKING_HEIGHT, WORKING_WIDTH,
} from '@/lib/verified/nec-exam-rules';
import { CALIFORNIA_PASS, STATE_EXAMS, TEXAS_PASS, TEXAS_TOPICS } from '@/lib/verified/electrician-exams';
import { MAKERS } from '@/lib/calculations/practice-test';
import { NEMA_CONFIGS } from '@/lib/verified/nema-receptacle-configs';
import { AMPACITY_COLUMNS, TABLE_310_16_ROWS, TABLE_310_16_SIZES, TABLE_AMBIENT } from '@/lib/verified/nec-310-16';
import { NEC_2017_TABLE_DOMAIN, SAME_AMPACITIES } from '@/lib/verified/nec-2017-table';
import { NEC_680_11_DOMAIN, POOL_UNDERGROUND } from '@/lib/verified/nec-680-11';
import { attribution, attributionParts, coverage, nextCheck } from '@/lib/verified/registry';
import { NEC_2026_DOMAIN, NEC_2026_EFFECTIVE, NEC_2026_ISSUANCE_DOMAIN, NEC_2026_ISSUED, NEC_2026_MIN_SIZES } from '@/lib/verified/nec-2026-edition';
import { formatDate } from '@/lib/page-dates';
import { ADOPTION_AS_OF, ADOPTION_TABLE_HREF, joinNames, NEC_ADOPTION_DOMAIN, NOT_VERIFIED, stateName } from '@/lib/verified/nec-adoption';
import { STRANDED_SIZES, STRANDED_TEMP_C } from '@/lib/verified/stranded';
import { utility } from '@/lib/verified/utility-service-conduit';
import { PageTitle } from '@/components/look/PageTitle';
import { LOOK_BYLINE, LOOK_BYLINE_LINK, LOOK_H2, LOOK_H3, LOOK_LINK, LOOK_PAGE } from '@/components/look/styles';

const PGE_ROWS = utility('pge').rows;
/** Small counts written out in running text. */
const COUNT_WORDS: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven' };

// /methodology (WSZ-004b): one section per verified source the live calculators cite (src/lib/methodology.ts lists
// them and the pages that cite each; check-structure 24 holds that list to the built pages), the wire size method,
// and the topics not covered yet. Copy written in the WSZ-004b session (WSZ-017 answer 11 gave it to chat; cloud
// sessions carry chat's role since D-21). Every number renders from src/lib/verified or an engine, inside an element
// whose data-src names it; publisher, link and retrieval month come from research/data-sources.csv through registry.ts.
const TITLE = 'Methodology: Sources and Formulas';
const DESCRIPTION =
  'The NEC tables, NIST wire tables and conversion factors behind the wiresizes.com calculators, with the edition of each, the formulas used and their limits.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: METHODOLOGY_ROUTE },
  openGraph: {
    type: 'website',
    siteName: 'WireSizes.com',
    title: TITLE,
    description: DESCRIPTION,
    url: `https://wiresizes.com${METHODOLOGY_ROUTE}`,
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

const LINK = LOOK_LINK;
const H2 = `${LOOK_H2} pt-6`;
const H3 = LOOK_H3;
const LIST = 'list-disc space-y-2 pl-6 marker:text-cut-line';

const SECTION = new Map(METHODOLOGY_SECTIONS.map((s) => [s.domain, s]));
function section(domain: string): MethodologySection {
  const found = SECTION.get(domain);
  if (!found) throw new Error(`METHODOLOGY_SECTIONS has no section for ${domain}`);
  return found;
}

// Values the copy states, all read from the data modules and engines (none typed here)
const minus = (n: number) => formatValue(n).replace('-', '−');
const N_0000 = (awgRow('4/0') as NonNullable<ReturnType<typeof awgRow>>).n;
/** The gauge number of the definition's smaller end (36): 0000 plus the definition's steps. */
const N_SMALL_END = N_0000 + AWG_DEFINITION.steps;
const OUGHT_SIZES = ['4/0', '3/0', '2/0', '1/0'].map((key) => ({ key, n: (awgRow(key) as NonNullable<ReturnType<typeof awgRow>>).n }));
const SMALLEST_AWG = '40';
const FIRST_KCMIL = '250';
const SIZING_COLUMN_C = terminationColumn(RATING_MIN_A, 'unknown', 'cable');
const MAX_COLUMN_C = Math.max(...AMPACITY_COLUMNS);
const LARGEST_SIZE = TABLE_310_16_SIZES[TABLE_310_16_SIZES.length - 1];
const SMALLEST_SIZE = TABLE_310_16_SIZES[0];
const SMALLEST_ALUMINUM = (TABLE_310_16_ROWS.find((row) => row.al_60 !== null) as (typeof TABLE_310_16_ROWS)[number]).size;
const LIMIT_ROWS = ROWS_240_4_D.filter((row) => row.conditions === null);
const COPPER_LIMITS = LIMIT_ROWS.filter((row) => row.material === 'Cu');
const ALUMINUM_LIMITS = LIMIT_ROWS.filter((row) => row.material === 'Al');
const CONDITIONAL_ROWS = ROWS_240_4_D.filter((row) => row.conditions !== null);
const RATINGS = ocpdRatings();
const FIRST_ADJUSTMENT = ADJUSTMENT_ROWS[0];
const LAST_ADJUSTMENT = ADJUSTMENT_ROWS[ADJUSTMENT_ROWS.length - 1];
const EGC_FIRST = TABLE_250_122_ROWS[0];
const EGC_LAST = TABLE_250_122_ROWS[TABLE_250_122_ROWS.length - 1];
// 250.122(A), WSZ-038: the page names the one rating and material where the table EGC is larger than the conductor
const EGC_CAP_CASES = egcCapCases();
if (EGC_CAP_CASES.length !== 1) throw new Error(`methodology: expected one 250.122(A) case, got ${EGC_CAP_CASES.length}`);
const EGC_CAP_CASE = EGC_CAP_CASES[0];
const SERVICE_FIRST = TABLE_310_12_ROWS[0];
const SERVICE_LAST = TABLE_310_12_ROWS[TABLE_310_12_ROWS.length - 1];
const DC_TEMPS = DC_TEMPERATURE_OPTIONS.map((option) => option.value);
// Dwelling load calculations (WSZ-010a), all read from nec-220-2023.json
const LS = STANDARD_METHOD;
const LO = OPTIONAL_METHOD;
const LH = LO.heatingAc;
const [L_FIRST, L_SECOND, L_REST] = LS.lightingTiers;
const [G_FIRST, G_REST] = LO.generalTiers;
const L_COMBINED = LH.heatPumpWithSupplementalHeat.pct as { compressor: number; supplemental_heat: number };
const L_RANGE_KW = (cookingRow(1) as CookingRow).cBaseKw;
const lpct = (item: { pct: number | object }) => item.pct as number;
const LV = (v: number, unit: 'VA' | 'W' | 'kW' | '%') => <Val v={v} unit={unit} src="nec-220-load-calcs" />;
// The IEC 60228 sizes the registry row covers, from its coverage text ("0.5–1600 mm² Class 1 series")
const IEC_RANGE = /([\d.]+)–([\d.]+) mm²/.exec(coverage('iec-60228-metric-sizes'));
if (!IEC_RANGE) throw new Error('data-sources.csv iec-60228-metric-sizes coverage: no "N–N mm²" range');
const IEC_SMALLEST = <Val v={Number(IEC_RANGE[1])} unit="mm²" src="iec-60228-metric-sizes" />;
const IEC_LARGEST = <Val v={Number(IEC_RANGE[2])} unit="mm²" src="iec-60228-metric-sizes" />;

// The DOE fact sheets' examples (their registry rows' coverage), the correction worked by the engine
const DOE_PF_RUN = threePhase({ volts: 480, known: 'kw-kva', kw: DOE_PF.kw, kva: DOE_PF.kva, targetPf: DOE_PF.to });
if (isTpError(DOE_PF_RUN) || !DOE_PF_RUN.correction) throw new Error('methodology: the DOE power factor example has no result');
const DOE_PF_KVAR = DOE_PF_RUN.correction.capKvar;

// The wire areas behind Annex C (WSZ-056): one count worked back, and what the insulation adds on two groups of sizes
function known<T>(v: T | null, what: string): T {
  if (v === null) throw new Error(`methodology: no ${what}`);
  return v;
}
const FROM_COUNT = known(areaFromCount('emt', '4', 'thhn', '12'), 'count of 12 AWG in trade size 4 EMT');
const ONE_12 = known(wireArea('thhn', '12'), 'area of 12 AWG THHN');
const WIDE_500 = known(wireArea('thhn', '500'), 'area of 500 kcmil THHN');
const THHN_ADDS = [known(insulationAdds('thhn', '1'), 'insulation on 1 AWG'), known(insulationAdds('thhn', '500'), 'insulation on 500 kcmil')];
if (INSULATED_ALIKE[0].join() !== '1,1/0,2/0,3/0,4/0' || INSULATED_ALIKE[1].join() !== '250,300,350,400,500') throw new Error('methodology: the insulation groups moved');
const NO_AREAS = RACEWAYS.filter((r) => !MIXED_RACEWAYS.includes(r.id));
if (NO_AREAS.map((r) => r.id).join() !== 'lfnc-c') throw new Error('methodology: the raceways without inside areas changed');
// The high leg of a 120/240 V delta system (WSZ-057)
const HIGH_LEG_EXAMPLE = deltaVolts(PLACE_VOLTS.delta.line);
// The practice test (WSZ-058): how many kinds of questions it has, and the depths of 110.26(A)(1) it asks about
const PRACTICE_KINDS = { all: MAKERS.length, calc: MAKERS.filter((m) => m.kind === 'calc').length };
const [DEPTH_1, DEPTH_2, DEPTH_3] = WORKING_DEPTH.v.depth_ft['151-600'];
const HARDEST_TOPIC = TEXAS_TOPICS[TEXAS_TOPICS.length - 1];
const inch2 = (v: number, digits: number) => (
  <span className="whitespace-nowrap">
    <Num v={v} src={FILL_AREA_CALC} format={{ fixed: digits }} /> in²
  </span>
);

const materialLabel = (material: string) => (material === 'Cu' ? 'copper' : 'aluminum or copper-clad aluminum');

/** "a, b and c" (or "a, b or c") from parts. */
function series(parts: ReactNode[], conjunction: 'and' | 'or' = 'and'): ReactNode {
  return parts.map((part, i) => (
    <span key={i}>
      {i === 0 ? '' : i === parts.length - 1 ? ` ${conjunction} ` : ', '}
      {part}
    </span>
  ));
}

/** "14, 12 or 10 AWG" from AWG size keys (never kcmil). */
function gauges(rows: { size: string }[]): string {
  const keys = rows.map((row) => row.size);
  if (keys.some((key) => kcmilRow(key) !== null || awgRow(key) === null)) throw new Error(`not AWG sizes: ${keys.join(', ')}`);
  return keys.length === 1 ? `${keys[0]} AWG` : `${keys.slice(0, -1).join(', ')} or ${keys[keys.length - 1]} AWG`;
}

// In the look (D-33): a formula sits between two ink rules, flat, with no box
const FORMULA_BOX = 'border-y border-ink py-3 text-ink';
// Symbols in the site's figure face (Azeret Mono, as the tables set figures); a formula written in words stays in the text face
const MONO = 'font-figures text-[14px] sm:text-[15px]';

/** One formula. */
function Formula({ src, words = false, children }: { src: string; words?: boolean; children: ReactNode }) {
  return (
    <p data-src={src} className={clsx(FORMULA_BOX, words ? 'text-base font-medium' : MONO)}>
      {children}
    </p>
  );
}

/** Several formulas, each with a label in the text face. */
function Formulas({ src, rows }: { src: string; rows: [string, ReactNode][] }) {
  return (
    <dl data-src={src} className={clsx(FORMULA_BOX, 'grid gap-x-6 gap-y-1 text-base sm:grid-cols-[auto_1fr]')}>
      {rows.map(([label, formula]) => (
        <Fragment key={label}>
          <dt className="text-cut-muted">{label}</dt>
          <dd className={clsx(MONO, 'mb-2 last:mb-0 sm:mb-0')}>{formula}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** The source's link, publisher, retrieval month and the pages that list it under Sources. `href` replaces the link of a
 *  source whose records are linked one per row on a page (nec-adoption: the editions page's state table). */
function SourceFacts({ s, href }: { s: MethodologySection; href?: string }) {
  const { text, publisher, url, verified_date } = attribution(s.domain);
  const { short } = attributionParts(text);
  return (
    <dl className="grid gap-x-4 gap-y-1 text-[15px] sm:grid-cols-[7rem_1fr]">
      <dt className="font-semibold text-ink">Source</dt>
      <dd>
        <a href={href ?? url} className={LINK}>
          {short}
        </a>
      </dd>
      <dt className="font-semibold text-ink">Publisher</dt>
      <dd>{publisher}</dd>
      <dt className="font-semibold text-ink">Retrieved</dt>
      <dd>
        <time dateTime={verified_date}>{monthOf(verified_date)}</time>
      </dd>
      <dt className="font-semibold text-ink">Cited on</dt>
      <dd data-cited-on="">
        {s.citedOn.map((route, i) => (
          <span key={route}>
            {i > 0 && ', '}
            <Link href={route} data-name="" className={LINK}>
              {CITED_PAGE_NAMES[route]}
            </Link>
          </span>
        ))}
      </dd>
    </dl>
  );
}

function SourceSection({ domain, children }: { domain: string; children: ReactNode }) {
  const s = section(domain);
  return (
    <section id={s.id} data-src={s.domain} aria-labelledby={`${s.id}-title`} className="scroll-mt-24 space-y-4">
      <h2 id={`${s.id}-title`} className={H2}>
        {s.title}
      </h2>
      {children}
    </section>
  );
}

function Limits({ children }: { children: ReactNode }) {
  return (
    <>
      <h3 className={clsx(H3, '!mt-7')}>Limits</h3>
      <ul className={LIST}>{children}</ul>
    </>
  );
}

function SectionLink({ domain, children }: { domain: string; children: ReactNode }) {
  return (
    <a href={`#${section(domain).id}`} className={LINK}>
      {children}
    </a>
  );
}

assertNominal(THREE_PHASE_VOLTS, 'three-phase voltages (inputs.ts)');
assertNominal(NEC_QUICK_VOLTS.single, 'voltage drop calculator quick voltages');
assertNominal(NEC_QUICK_VOLTS.three, 'voltage drop calculator three-phase voltages');

const TOC = [
  METHODOLOGY_EXTRA_SECTIONS.method,
  METHODOLOGY_EXTRA_SECTIONS.breakerMethod,
  METHODOLOGY_EXTRA_SECTIONS.loadMethod,
  METHODOLOGY_EXTRA_SECTIONS.rangeMethod,
  METHODOLOGY_EXTRA_SECTIONS.dryerMethod,
  METHODOLOGY_EXTRA_SECTIONS.hpMethod,
  METHODOLOGY_EXTRA_SECTIONS.garageMethod,
  METHODOLOGY_EXTRA_SECTIONS.boxFillMethod,
  METHODOLOGY_EXTRA_SECTIONS.conduitFillMethod,
  METHODOLOGY_EXTRA_SECTIONS.fillAreasMethod,
  METHODOLOGY_EXTRA_SECTIONS.rvMethod,
  METHODOLOGY_EXTRA_SECTIONS.wellPumpMethod,
  METHODOLOGY_EXTRA_SECTIONS.hotTubMethod,
  METHODOLOGY_EXTRA_SECTIONS.acMethod,
  METHODOLOGY_EXTRA_SECTIONS.welderMethod,
  METHODOLOGY_EXTRA_SECTIONS.practiceMethod,
  ...METHODOLOGY_SECTIONS.map(({ id, title, domain }) => ({ id, title, domain })),
  METHODOLOGY_EXTRA_SECTIONS.notCovered,
  METHODOLOGY_EXTRA_SECTIONS.errors,
];

// The horsepower to amps sections: the system voltages the motor tables' notes give each column, and the last Table
// 430.250 row the Eaton reprint covers
const HP_THREE_SYSTEMS = (() => {
  const columns = voltageColumns('3');
  const ranges = columns
    .filter((c) => c.min !== c.max)
    .map((c, k) => `${formatValue(c.min)}–${formatValue(c.max)} V ${k === 0 ? 'takes ' : ''}the ${formatValue(c.volts)} V column`);
  const own = columns.filter((c) => c.min === c.max).map((c) => `${formatValue(c.volts)} V`);
  return `${ranges.slice(0, -1).join(', ')} and ${ranges[ranges.length - 1]}; ${own.join(' and ')} have columns of their own`;
})();
const HP_EATON_LAST = (() => {
  const rows = flcTable('430.250').rows;
  const last = [...rows].reverse().find((r) => r.status === 'verified-2023');
  if (!last) throw new Error('methodology: no Table 430.250 row matched the Eaton reprint');
  return last.hp;
})();

export default function MethodologyPage() {
  const { method, breakerMethod, loadMethod, rangeMethod, dryerMethod, hpMethod, garageMethod, boxFillMethod, conduitFillMethod, fillAreasMethod, rvMethod, wellPumpMethod, hotTubMethod, acMethod, welderMethod, practiceMethod, notCovered, errors } = METHODOLOGY_EXTRA_SECTIONS;
  return (
    <div className={LOOK_PAGE}>
    <div className="container pb-16">
      <header className="pt-10 sm:pt-12">
        <PageTitle main="Methodology" sub="sources and formulas" joiner=": " />
      </header>
      <article className="mt-10 max-w-[35rem] space-y-6 text-[17px] leading-[1.65] text-ink">

        <p>
          The calculators on wiresizes.com work from the published tables and definitions on this page. Each source
          has a section below: what it is and which edition was used, where it was read, how the calculators use it,
          and where that use stops. The first sections show how the wire size, circuit breaker, residential load, range,
          dryer, horsepower to amps, garage subpanel, box fill, conduit fill, RV hookup, well pump, hot tub, air conditioner and welder
          calculators work from them. Every calculator page, the AWG wire size chart, the NEC Table 310.16 page, NEC edition by state, the
          homepage and the calculators and guides pages also list their sources under Sources, near the bottom of the
          page.
        </p>
        <p>
          Code values are from NFPA 70, the National Electrical Code (NEC), 2023 edition, unless a section says
          otherwise. They were read from documents NFPA publishes openly, such as its records of revisions to the
          code, and from reprints made with NFPA&apos;s permission; each section names its document. States and cities
          adopt NEC editions on their own schedules, and some amend them, so check which edition applies where the
          work is done.
        </p>

        <nav aria-label="On this page" className="border-t-2 border-ink pt-3 text-[16.5px]">
          <p className="text-[15px] font-bold">On this page</p>
          <ul className="mt-2 grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
            {TOC.map((item) => (
              // a title can name a numbered document ("Chapter 9", "Title 24"): its section's source covers it
              <li key={item.id} data-src={'domain' in item ? item.domain : undefined}>
                <a href={`#${item.id}`} className={LINK}>
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section id={method.id} data-src="calc:conductor-sizing" aria-labelledby={`${method.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${method.id}-title`} className={H2}>
            {method.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/wire-size-calculator" className={LINK}>
              wire size calculator
            </Link>{' '}
            starts from the breaker or fuse rating you choose, the conductor material, how the conductors are run and
            the circuit, and works in these steps:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              Pick the column of Table 310.16: <Val v={TERMINATION_RULES.cableColumn} unit="°C" src="nec-110-14c" /> for NM
              or UF cable; for single conductors, the column 110.14(C) allows,{' '}
              <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src="nec-110-14c" /> on circuits rated{' '}
              <Val v={TERMINATION_RULES.limitA} unit="A" src="nec-110-14c" /> or less and{' '}
              <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src="nec-110-14c" /> above, unless you say the terminals
              are marked <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src="nec-110-14c" /> or listed and
              identified for <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src="nec-110-14c" /> conductors (see{' '}
              <SectionLink domain="nec-110-14c">Terminal temperatures</SectionLink>).
            </li>
            <li>
              Take the smallest size whose ampacity in that column is at least the rating (see{' '}
              <SectionLink domain="nec-310-16">Ampacity</SectionLink>). With an ambient other than the table&apos;s{' '}
              <Val v={TABLE_AMBIENT.c} unit="°C" src="nec-310-16" />, or more than three current-carrying conductors, the
              ampacity is first corrected, from the <Val v={MAX_COLUMN_C} unit="°C" src="nec-310-16" /> column for single
              conductors, which it takes as rated <Val v={MAX_COLUMN_C} unit="°C" src="nec-310-16" />, or from the{' '}
              <Val v={TERMINATION_RULES.cableColumn} unit="°C" src="nec-110-14c" /> column for cable, and then held to the
              size&apos;s value in the column of step 1 (see{' '}
              <SectionLink domain="nec-310-15-corrections">Ambient temperature and bundling</SectionLink>).
            </li>
            <li>
              If that size is {gauges(COPPER_LIMITS)} copper, or {gauges(ALUMINUM_LIMITS)} aluminum, move up while the
              rating is above the size&apos;s 240.4(D) limit (see{' '}
              <SectionLink domain="nec-240-4-d">Small-conductor limits</SectionLink>).
            </li>
            <li>
              With a load current marked continuous, check that the rating is at least{' '}
              <Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src="nec-continuous-load" /> of it, as 210.20(A) requires; a size
              that carries the rating then has the ampacity 210.19(A) asks of it (see{' '}
              <SectionLink domain="nec-continuous-load">Continuous loads</SectionLink>).
            </li>
            <li>
              Take the ground wire for the rating from NEC Table 250.122, held at the conductor&apos;s size where the table
              lists a larger one, as 250.122(A) allows (see{' '}
              <SectionLink domain="nec-250-grounding">Ground wires</SectionLink>).
            </li>
            <li>
              Work out the voltage drop at the load current over the one-way length, with conductor resistance at{' '}
              <Val v={RESISTANCE_TEMP_C} unit="°C" src="calc:voltage-drop" />. With no load entered, the rating is the
              load (see <SectionLink domain="conductor-resistance-20c">Conductor resistance</SectionLink>).
            </li>
            <li>
              If the drop is above your target, try each larger size in Table 310.16 until it is not, up to{' '}
              <Size s={LARGEST_SIZE} />, and enlarge the ground wire in proportion to the conductor area, as 250.122(B)
              requires.
            </li>
          </ol>
          <p>
            Where 240.4(B) would let the rating protect the next smaller size, because that size&apos;s ampacity,
            corrected like the others, falls between two standard ratings with the rating the next one up, and 240.4(D)
            allows it, the result says so, with the largest load the smaller size may carry under 210.19(A). The
            calculator&apos;s own answer always carries the full rating. It starts from the rating you choose and does not
            pick one for a load.
          </p>
          <Limits>
            <li>
              NM and UF cable are corrected from the{' '}
              <Val v={TERMINATION_RULES.cableColumn} unit="°C" src="nec-110-14c" /> column; the cable articles&apos; own
              ampacity rules are not covered yet.
            </li>
            <li>
              Single conductors rated below <Val v={MAX_COLUMN_C} unit="°C" src="nec-310-16" /> need the{' '}
              <Link href="/calculators/ampacity-calculator" className={LINK}>
                ampacity calculator
              </Link>
              , which takes the insulation rating.
            </li>
            <li>
              A load is entered as all continuous or all noncontinuous, and you enter the count of{' '}
              <Link href="/guides/nec-table-310-16#counting" className={LINK}>
                current-carrying conductors
              </Link>
              .
            </li>
          </Limits>
        </section>

        <section id={breakerMethod.id} data-src="calc:breaker-sizing" aria-labelledby={`${breakerMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${breakerMethod.id}-title`} className={H2}>
            {breakerMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/circuit-breaker-calculator" className={LINK}>
              circuit breaker calculator
            </Link>{' '}
            starts from a continuous and a noncontinuous load in amperes, the conductor material and how the conductors
            are run:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The smallest rating the load allows is the noncontinuous load plus{' '}
              <Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src="nec-continuous-load" /> of the continuous load, as 210.20(A)
              requires (see <SectionLink domain="nec-continuous-load">Continuous loads</SectionLink>). With no continuous
              load, it is the load.
            </li>
            <li>
              Take the smallest standard rating of Table 240.6(A) at or above it, from{' '}
              <Val v={RATING_MIN_A} unit="A" src="nec-240-ocpd" /> (see{' '}
              <SectionLink domain="nec-240-ocpd">Standard breaker and fuse ratings</SectionLink>).
            </li>
            <li>
              Size the wire for that rating as steps 1 to 3 of the{' '}
              <a href={`#${method.id}`} className={LINK}>
                wire size calculator
              </a>{' '}
              do, at <Val v={TABLE_AMBIENT.c} unit="°C" src="nec-310-16" /> with no more than three current-carrying
              conductors: the column the terminals allow, the smallest size whose ampacity is at least the rating, then
              240.4(D).
            </li>
            <li>
              Take the ground wire for the rating from Table 250.122, not larger than the wire (250.122(A); see{' '}
              <SectionLink domain="nec-250-grounding">Ground wires</SectionLink>).
            </li>
          </ol>
          <p>
            Where 240.4(B) lets the rating protect the next smaller size, and that size&apos;s ampacity still reaches the
            smallest rating the load allows, as 210.19(A) asks of the conductors, the result says so. The page&apos;s table
            of the largest breaker for each wire size runs the same rules the other way: the 240.4(D) limit for{' '}
            {gauges(COPPER_LIMITS)} copper and {gauges(ALUMINUM_LIMITS)} aluminum; above them, the ampacity when it is a
            standard rating, or the next standard rating above it under 240.4(B).
          </p>
          <Limits>
            <li>
              A breaker or fuse whose assembly is listed for operation at{' '}
              <Val v={100} unit="%" src="nec-continuous-load" /> of its rating (the exception to 215.3) is not covered.
            </li>
            <li>
              Motor, air conditioner and other equipment circuits follow rules of their own (see{' '}
              <a href={`#${notCovered.id}`} className={LINK}>
                {notCovered.title}
              </a>
              ).
            </li>
          </Limits>
        </section>

        <section id={loadMethod.id} data-src="calc:load-calc-2023" aria-labelledby={`${loadMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${loadMethod.id}-title`} className={H2}>
            {loadMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/residential-load-calculator" className={LINK}>
              residential load calculator
            </Link>{' '}
            runs both methods of NEC 2023 Article 220 on the same inputs for one dwelling unit and shows every step (see{' '}
            <SectionLink domain="nec-220-load-calcs">Dwelling load calculations</SectionLink>). The standard method adds:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The floor area at {LV(LS.vaPerFt2, 'VA')} per ft² (220.41) and {LV(LS.smallApplianceCircuitVa, 'VA')} for each
              small-appliance and laundry circuit (220.52), through Table 220.45.
            </li>
            <li>
              The water heater and the other appliances fastened in place, at {LV(LS.appliancePct, '%')} of their total when
              there are {LS.minAppliances} or more (220.53).
            </li>
            <li>
              The dryer at {LV(LS.dryerMinW, 'W')} or its nameplate, whichever is larger (220.54), and one range from Table
              220.55, Column C: {LV(L_RANGE_KW, 'kW')} up to {LV(TABLE_220_55.note1.fromKw, 'kW')}, with Note 1 above that.
            </li>
            <li>An EV charger at {LV(LS.evseMinW, 'W')} or its nameplate, whichever is larger (220.57).</li>
            <li>
              The larger of the heating at {LV(LS.spaceHeatPct, '%')} (220.51) and the cooling at{' '}
              {LV(LS.noncoincidentMotorPct, '%')}, read from 220.60 as set out below.
            </li>
          </ol>
          <p>
            The optional method of 220.82 puts the floor area at {LV(LO.vaPerFt2, 'VA')} per ft²,{' '}
            {LV(LO.smallApplianceAndLaundryCircuitVa, 'VA')} per small-appliance and laundry circuit and the nameplates of the
            range, dryer, water heater, other appliances and EV charger into one general load, counts the first{' '}
            {LV(G_FIRST.upToVa, 'VA')} of it at {LV(G_FIRST.pct, '%')} and the rest at {LV(G_REST.pct, '%')}, and adds the
            largest heating or cooling selection of 220.82(C) that applies: air conditioning at{' '}
            {LV(lpct(LH.airConditioning), '%')}; a heat pump at {LV(lpct(LH.heatPumpWithoutSupplementalHeat), '%')}, or at{' '}
            {LV(L_COMBINED.compressor, '%')} plus {LV(L_COMBINED.supplemental_heat, '%')} of its backup heat; electric heat at{' '}
            {LV(lpct(LH.spaceHeatFewUnits), '%')} in fewer than {LO.spaceHeatUnitsLimit} separately controlled units, or{' '}
            {LV(lpct(LH.spaceHeatManyUnits), '%')} in {LO.spaceHeatUnitsLimit} or more. Each method&apos;s total is divided by{' '}
            <Val v={DWELLING_VOLTS} unit="V" src="nec-310-12" />, and the service is the smallest Table 310.12 rating at or
            above the current (see <SectionLink domain="nec-310-12">Dwelling services and feeders</SectionLink>).
          </p>
          <h3 className={H3}>Readings</h3>
          <ul className={LIST}>
            <li>
              220.60 lets a calculation keep only the largest of loads unlikely to run at the same time; where a motor or
              air-conditioning load is not the largest of them, it calls for &ldquo;125 percent of either the motor load or
              air-conditioning load.&rdquo; The calculator compares the heating with the cooling taken at{' '}
              {LV(LS.noncoincidentMotorPct, '%')} and keeps the larger.
            </li>
            <li>
              The standard method names no heat pump. The calculator counts one as heating together with its backup heat
              (220.51) and as cooling on its own.
            </li>
            <li>
              The 2023 optional method has no item for an EV charger. The calculator adds its nameplate to the general load,
              with the appliances 220.82(B) lists as located on a specific circuit.
            </li>
          </ul>
          <Limits>
            <li>One dwelling unit: no multifamily (220.84), existing dwelling (220.83) or two-unit (220.85) calculation.</li>
            <li>
              Motors other than the air conditioning or heat pump count at their rating: the motor and air-conditioning
              rules 220.50 points to are not applied.
            </li>
            <li>One range: a separate cooktop and wall ovens, and the 220.61 neutral load, are not calculated.</li>
            <li>A heat pump whose compressor is locked out while the backup heat runs is still counted with both.</li>
            <li>2023 values only; the 2026 values in Article 120 are not verified yet.</li>
          </Limits>
        </section>

        <section id={rangeMethod.id} data-src="calc:range-circuit" aria-labelledby={`${rangeMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${rangeMethod.id}-title`} className={H2}>
            {rangeMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/range-calculator" className={LINK}>
              range calculator
            </Link>{' '}
            starts from what the circuit supplies, the nameplate ratings in kW, the supply voltage and the circuit rating the
            appliance&apos;s instructions give:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The branch-circuit load from Table 220.55 and its notes (see{' '}
              <SectionLink domain="nec-220-load-calcs">Dwelling load calculations</SectionLink>): one range by Column C with
              Note 1; one wall-mounted oven or one counter-mounted cooking unit at its nameplate; a counter-mounted cooking
              unit with not more than two wall-mounted ovens, on one circuit in one room, added and treated as one range.
            </li>
            <li>
              The current: that load divided by the supply, {RANGE_VOLTS.map((v, k) => (
                <span key={v}>
                  {k > 0 ? ' or ' : ''}
                  <Val v={v} unit="V" src="input" />
                </span>
              ))}
              . The circuit rating entered must reach it.
            </li>
            <li>
              The wire for the circuit rating as steps 1 to 3 of the{' '}
              <a href={`#${method.id}`} className={LINK}>
                wire size calculator
              </a>{' '}
              size it, and the ground wire from Table 250.122, not larger than that wire (250.122(A)).
            </li>
          </ol>
          <p>
            The calculator offers circuit ratings from <Val v={RANGE_CIRCUITS[0]} unit="A" src="nec-240-ocpd" /> to{' '}
            <Val v={RANGE_CIRCUITS[RANGE_CIRCUITS.length - 1]} unit="A" src="nec-240-ocpd" />, the standard ratings of
            Table 240.6(A) between them, and never picks one: the NEC&apos;s minimum circuit for household ranges has not
            been verified here, so the rating comes from the appliance&apos;s instructions (see{' '}
            <SectionLink domain="mfr-dryer-range">Range and dryer makers&apos; instructions</SectionLink>).
          </p>
          <Limits>
            <li>One circuit: a feeder or service with several appliances is counted by the residential load calculator.</li>
            <li>No continuous-load factor: a household range is counted at its Table 220.55 load.</li>
            <li>The neutral, taps and cord sets are not sized.</li>
          </Limits>
        </section>

        <section id={dryerMethod.id} data-src="calc:dryer-circuit" aria-labelledby={`${dryerMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${dryerMethod.id}-title`} className={H2}>
            {dryerMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/dryer-calculator" className={LINK}>
              dryer calculator
            </Link>{' '}
            keeps a dryer&apos;s two numbers apart:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              Its load on a feeder or service: each dryer at <Val v={LS.dryerMinW} unit="W" src="nec-220-load-calcs" /> or its
              nameplate, whichever is larger (220.54), times the number of dryers and Table 220.54&apos;s percent for that
              number, and the current at the supply voltage.
            </li>
            <li>
              Its own circuit: the rating the dryer&apos;s instructions give, from{' '}
              <Val v={DRYER_CIRCUITS[0]} unit="A" src="nec-240-ocpd" /> to{' '}
              <Val v={DRYER_CIRCUITS[DRYER_CIRCUITS.length - 1]} unit="A" src="nec-240-ocpd" />, with the wire and ground wire as
              steps 1 to 3 of the{' '}
              <a href={`#${method.id}`} className={LINK}>
                wire size calculator
              </a>{' '}
              size them.
            </li>
          </ol>
          <Limits>
            <li>The calculator never picks the circuit rating; the dryer&apos;s instructions give it.</li>
            <li>Dryers on a 3-phase feeder and the 220.61 neutral are not calculated.</li>
          </Limits>
        </section>

        <section id={hpMethod.id} data-src="calc:motor-flc" aria-labelledby={`${hpMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${hpMethod.id}-title`} className={H2}>
            {hpMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/horsepower-to-amps-calculator" className={LINK}>
              horsepower to amps calculator
            </Link>{' '}
            reads one cell of an NEC full-load current table and does no arithmetic on it:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The table by motor: Table 430.248 for single-phase AC, Table 430.250&apos;s induction motors for three-phase AC, Table 430.247 for DC
              (see <SectionLink domain="nec-430-flc">Motor full-load currents</SectionLink>).
            </li>
            <li>
              The column by voltage: a single- or three-phase system voltage takes the rated-voltage column the tables&apos; notes give it; a DC
              motor takes the column of its rated voltage.
            </li>
            <li>The cell in the horsepower&apos;s row, or none where the table prints none.</li>
          </ol>
          <p>
            Beside the current it shows the rated power, the horsepower times{' '}
            <Val v={W_PER_ELECTRICAL_HP} unit="W" src="nist-sp811-conversions" />, and the current that power alone would draw at the
            column&apos;s voltage at <Val v={100} unit="%" src="calc:motor-flc" /> efficiency and a power factor of 1, divided by √3 more on
            three-phase. That second current is a comparison, never an answer.
          </p>
          <Limits>
            <li>No conductor, overload or breaker size: the NEC&apos;s motor rules for them are not verified here yet.</li>
            <li>Synchronous motors, two-phase motors (Table 430.249) and Table 430.250&apos;s power factor footnote are left out.</li>
          </Limits>
        </section>

        <section id={garageMethod.id} data-src="calc:garage-subpanel" aria-labelledby={`${garageMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${garageMethod.id}-title`} className={H2}>
            {garageMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/garage-subpanel-calculator" className={LINK}>
              garage subpanel calculator
            </Link>{' '}
            sizes the feeder from a house panel to a subpanel in a separate building, for a breaker from{' '}
            <Val v={GARAGE_RATINGS[0]} unit="A" src="nec-240-ocpd" /> to <Val v={GARAGE_RATINGS[GARAGE_RATINGS.length - 1]} unit="A" src="nec-240-ocpd" />:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The conductors, the ground wire and the voltage drop as the{' '}
              <a href={`#${method.id}`} className={LINK}>
                wire size calculator
              </a>{' '}
              works them out, with the calculated load you enter, if any, for the drop and for one size smaller under 240.4(B).
            </li>
            <li>
              Four wires: two hots, the neutral and the equipment grounding conductor (250.32(B)(1); see{' '}
              <SectionLink domain="nec-250-32">Grounding at a separate building</SectionLink>).
            </li>
            <li>
              The garage&apos;s disconnect: at least the calculated load and never below{' '}
              <Val v={DISCONNECT_MIN_A.allOthers} unit="A" src="nec-feeders-outbuildings" />, or{' '}
              <Val v={DISCONNECT_MIN_A.twoCircuits} unit="A" src="nec-feeders-outbuildings" /> with no more than two 2-wire branch circuits (225.39;
              see <SectionLink domain="nec-feeders-outbuildings">Feeders to a separate building</SectionLink>).
            </li>
            <li>
              The minimum cover from Table 300.5(A) for {COUNT_WORDS[BURIAL_METHODS.length]} wiring methods and{' '}
              {COUNT_WORDS[BURIAL_PLACES.length]} places to bury the run (see <SectionLink domain="nec-300-5-burial">Underground cover</SectionLink>).
            </li>
          </ol>
          <Limits>
            <li>The calculator never picks the feeder&apos;s rating; a load calculation does.</li>
            <li>It sizes the hots; the neutral is sized for the 220.61 neutral load, at most the hots&apos; size.</li>
            <li>
              No electrode size and no conduit size, which the{' '}
              <Link href="/calculators/conduit-fill-calculator" className={LINK}>
                conduit fill calculator
              </Link>{' '}
              gives.
            </li>
          </Limits>
        </section>

        <section id={boxFillMethod.id} data-src="calc:box-fill" aria-labelledby={`${boxFillMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${boxFillMethod.id}-title`} className={H2}>
            {boxFillMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/box-fill-calculator" className={LINK}>
              box fill calculator
            </Link>{' '}
            adds the volume allowances of 314.16(B), each a Table 314.16(B)(1) volume (see{' '}
            <SectionLink domain="nec-314-16-box-fill">Box fill</SectionLink>):
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>Each conductor the reader counts under 314.16(B)(1), at its own size.</li>
            <li>One allowance for internal cable clamps and one for each type of support fitting, on the largest conductor in the box.</li>
            <li>Two allowances for each device yoke and for each extra gang of a wide device, on the largest conductor connected to the devices.</li>
            <li>One allowance for up to four ground wires and a quarter for each more, on the largest ground wire.</li>
          </ol>
          <p>
            The box holds the fill when its volume, from Table 314.16(A) or as marked on it, plus marked rings and covers, is at least the
            sum (314.16). The result also names the smallest box of each kind in Table 314.16(A) with room for the fill.
          </p>
          <Limits>
            <li>The reader counts the conductors; the calculator does not trace cables or splices.</li>
            <li>No terminal blocks (314.16(B)(6)) and no conduit bodies.</li>
          </Limits>
        </section>

        <section id={conduitFillMethod.id} data-src="calc:conduit-fill" aria-labelledby={`${conduitFillMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${conduitFillMethod.id}-title`} className={H2}>
            {conduitFillMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/conduit-fill-calculator" className={LINK}>
              conduit fill calculator
            </Link>{' '}
            reads the answer from Annex C where the wires are all one size and type, and adds up their areas where they are not (see{' '}
            <SectionLink domain="nec-ch9-fill">Conduit fill</SectionLink>).
          </p>
          <p>
            <strong>One size.</strong> The raceway picks the table, Table C.1 for EMT to Table C.13 for Type EB PVC, and compact wire its (A)
            table. The insulation and the wire size pick the row. THW and TW take <Size s="14" /> to <Size s="8" /> from their own rows and
            larger sizes from the rows they share with RHH and RHW without an outer covering; XHHW takes its smaller sizes from the rows it
            shares with ZW. &ldquo;How many fit&rdquo; reads the count under the trade size; &ldquo;Conduit size&rdquo; takes the smallest
            trade size whose count reaches the number entered.
          </p>
          <p>
            <strong>A mix of sizes.</strong> The calculator adds the areas (Chapter 9, Note 6):
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              An insulated wire at the area worked back from Annex C (see{' '}
              <a href={`#${fillAreasMethod.id}`} className={LINK}>
                {fillAreasMethod.title}
              </a>
              ).
            </li>
            <li>A bare copper ground at its diameter in Chapter 9 Table 8 (Note 8).</li>
            <li>
              A cable as a circle as wide as its wider side (Note 9): NM-B at the width Southwire lists (see{' '}
              <SectionLink domain="mfr-southwire-nm">NM-B cable</SectionLink>), any other at the width entered.
            </li>
          </ol>
          <p>
            The smallest trade size that the sum fills to no more than Table 1&apos;s limit is the answer:{' '}
            <Val v={FILL_PERCENT.one} unit="%" src="nec-ch9-fill" /> for one wire or cable,{' '}
            <Val v={FILL_PERCENT.two} unit="%" src="nec-ch9-fill" /> for two and{' '}
            <Val v={FILL_PERCENT.overTwo} unit="%" src="nec-ch9-fill" /> for more.
          </p>
          <Limits>
            <li>
              A mix is not rounded up: Note 7&apos;s <Num v={FILL_NOTES.roundUpDecimal} src="nec-ch9-fill" /> of a wire counts only for wires of
              one size.
            </li>
            <li>LFNC-C can be sized only for wires of one size: its counts give no inside area.</li>
            <li>No fixture wires and no cable trays. The larger fill of a short nipple (Note 4) is named, not calculated.</li>
          </Limits>
        </section>

        <section id={fillAreasMethod.id} data-src={FILL_AREA_CALC} aria-labelledby={`${fillAreasMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${fillAreasMethod.id}-title`} className={H2}>
            {fillAreasMethod.title}
          </h2>
          <p>
            The NEC prints the area of each insulated wire in Chapter 9 Table 5. No NFPA record we have read shows that table. But NFPA made
            Annex C&apos;s counts with it, so the counts give the areas back. For more than two wires:
          </p>
          <Formula src={FILL_AREA_CALC} words>
            count = area that may be filled ÷ area of one wire, up to the next whole number from{' '}
            <Num v={FILL_NOTES.roundUpDecimal} src="nec-ch9-fill" /> (Note 7)
          </Formula>
          <p>
            Each count allows only a narrow range. Trade size 4 EMT may be filled with{' '}
            <span className="whitespace-nowrap">
              <Num v={FROM_COUNT.fill} src="nec-ch9-table4" format={{ fixed: 3 }} /> in²
            </span>{' '}
            and holds <Num v={FROM_COUNT.n} src="nec-ch9-fill" /> THHN wires of <Size s="12" />, so one wire takes between{' '}
            <Num v={FROM_COUNT.range.lo} src={FILL_AREA_CALC} format={{ fixed: 5 }} /> and {inch2(FROM_COUNT.range.hi, 5)}. Where the ranges of all
            trade sizes in five kinds of conduit overlap, there is the wire&apos;s area: {inch2(ONE_12.hi, 4)}. One area per wire reproduces all{' '}
            <Num v={countsBehind()} src={FILL_AREA_CALC} /> counts of those five.
          </p>
          <p>
            Few large wires fit in a conduit, so their ranges are wider: from <Num v={WIDE_500.lo} src={FILL_AREA_CALC} format={{ fixed: 4 }} /> to{' '}
            {inch2(WIDE_500.hi, 4)} for <Size s="500" /> THHN. There the insulation settles it. In each group of sizes, one thickness over the bare
            diameters of Table 8 fits the counts of every size. On THHN the insulation adds{' '}
            <Val v={THHN_ADDS[0]} unit="in" src={FILL_AREA_CALC} format={{ fixed: 3 }} /> to the diameter from <Size s="1" /> to{' '}
            <Size s="4/0" /> and <Val v={THHN_ADDS[1]} unit="in" src={FILL_AREA_CALC} format={{ fixed: 3 }} /> from <Size s="250" /> to{' '}
            <Size s="500" />.
          </p>
          <p>
            The room inside flexible, liquidtight and nonmetallic tubing and in Type A and Type EB PVC follows from the wire areas in the same
            way.
          </p>
          <Limits>
            <li>Where more than one value fits, the calculator takes the largest wire and the smallest conduit, so a doubt never lets a wire too many in.</li>
          </Limits>
        </section>

        <section id={rvMethod.id} data-src="calc:rv-hookup" aria-labelledby={`${rvMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${rvMethod.id}-title`} className={H2}>
            {rvMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/rv-hookup-calculator" className={LINK}>
              RV hookup calculator
            </Link>{' '}
            does two jobs:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              One RV outlet at a house: the circuit of a TT-30R or a 14-50R, sized for its breaker as the{' '}
              <a href={`#${method.id}`} className={LINK}>
                wire size calculator
              </a>{' '}
              sizes it, with the voltage drop at the full rating (120 V for a TT-30R, 240 V between the hots for a 14-50R) and
              the GFCI rule of 210.8(F) for outdoor outlets at dwellings (see{' '}
              <SectionLink domain="nema-receptacle-configs">NEMA receptacle configurations</SectionLink>).
            </li>
            <li>
              An RV park feeder or service: each site&apos;s load from 551.73(A), times the Table 551.73(A) demand factor for the number of
              sites, as current at 120/240 V single-phase and 208Y/120 V three-phase, with the receptacle shares of 551.71 (see{' '}
              <SectionLink domain="nec-551-rv-demand">RV parks</SectionLink>).
            </li>
          </ol>
          <Limits>
            <li>No tent sites, no supply that serves two RVs, and no park buildings or pools, which 551.73 adds on their own.</li>
            <li>The park result is a calculated load; it does not size the feeder conductors or the service.</li>
          </Limits>
        </section>

        <section id={wellPumpMethod.id} data-src="calc:well-pump" aria-labelledby={`${wellPumpMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${wellPumpMethod.id}-title`} className={H2}>
            {wellPumpMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/well-pump-calculator" className={LINK}>
              well pump calculator
            </Link>{' '}
            reads Franklin Electric&apos;s tables for its 4-inch single-phase submersible motors (see{' '}
            <SectionLink domain="mfr-well-pump">Submersible well pumps</SectionLink>):
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The copper size: the smallest size whose longest run in the cable table, at a 5 % drop or 0.6 times that for 3 %, reaches the
              whole cable length; with jacketed cable it skips the shaded cells, which Franklin rates for single conductors only.
            </li>
            <li>The run&apos;s share of that size&apos;s longest run, the number Franklin adds up when a run joins two sizes.</li>
            <li>Aluminum two sizes larger than the copper size, as Franklin asks; none past 4/0 AWG.</li>
            <li>The breaker and fuses from Franklin&apos;s table for the motor, the NEC maximum and the typical size, and the motor&apos;s amps.</li>
          </ol>
          <Limits>
            <li>Franklin&apos;s 4-inch single-phase motors only: no three-phase, 6-inch or 8-inch motors, and no other makers&apos; tables.</li>
            <li>No NEC motor rule is applied on its own; the NEC values are the ones Franklin lists.</li>
          </Limits>
        </section>

        <section id={hotTubMethod.id} data-src="calc:hot-tub" aria-labelledby={`${hotTubMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${hotTubMethod.id}-title`} className={H2}>
            {hotTubMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/hot-tub-calculator" className={LINK}>
              hot tub calculator
            </Link>{' '}
            takes the breaker the hot tub&apos;s manual asks for and sizes the circuit as the{' '}
            <a href={`#${method.id}`} className={LINK}>
              wire size calculator
            </a>{' '}
            sizes it, in copper, at 240 V for hardwired hot tubs and 120 V for plug-in ones, with the voltage drop at the full rating. It counts
            four wires at 240 V and three at 120 V, and reports the makers&apos; GFCI and disconnect requirements (see{' '}
            <SectionLink domain="mfr-spas">Hot tub makers&apos; instructions</SectionLink>).
          </p>
          <Limits>
            <li>Copper only, as the makers ask; no aluminum.</li>
            <li>No NEC Article 680 rule is applied; the GFCI and disconnect lines are the makers&apos;.</li>
          </Limits>
        </section>

        <section id={acMethod.id} data-src="calc:ac-circuit" aria-labelledby={`${acMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${acMethod.id}-title`} className={H2}>
            {acMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/air-conditioner-calculator" className={LINK}>
              air conditioner calculator
            </Link>{' '}
            takes the two numbers 440.4(B) puts on the nameplate, the minimum circuit ampacity (MCA) and the maximum breaker or fuse (MOCP), and
            the run (see <SectionLink domain="nec-440-hvac">Air conditioner circuits</SectionLink>):
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The copper size: the smallest size whose Table 310.16 ampacity, in the column the{' '}
              <SectionLink domain="nec-110-14c">terminal rules</SectionLink> allow for a circuit of the MOCP&apos;s rating, is at least the MCA. The
              240.4(D) limits do not cap the breaker, since Table 240.4(G) sends air-conditioning circuit conductors to Article 440.
            </li>
            <li>The voltage drop at the MCA over the one-way length; past the target, the next size up, as the wire size calculator does.</li>
            <li>
              The ground wire: Table 250.122&apos;s size for a breaker at the MOCP, not larger than the circuit conductors (250.122(A)), and grown
              in proportion when the drop moves the conductors up (250.122(B)).
            </li>
            <li>The breaker or fuse: no larger than the MOCP.</li>
          </ol>
          <Limits>
            <li>Copper only, as both makers&apos; documents ask; single-phase supply at 240 V or 208 V.</li>
            <li>It does not work out an MCA or MOCP, and applies no temperature or bundling correction.</li>
          </Limits>
        </section>

        <section id={welderMethod.id} data-src="calc:welder" aria-labelledby={`${welderMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${welderMethod.id}-title`} className={H2}>
            {welderMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/calculators/welder-calculator" className={LINK}>
              welder calculator
            </Link>{' '}
            takes I1max, the minimum supply wire and the breaker or fuse from the welder&apos;s manual (see{' '}
            <SectionLink domain="mfr-welders">Welder makers&apos; electrical service guides</SectionLink>), and the run:
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>
              The breaker against 630.12(A): at most 200 % of I1max, or the next standard rating where that is not one (see{' '}
              <SectionLink domain="nec-630-welders">Welder circuits</SectionLink>).
            </li>
            <li>
              The copper size: from the manual&apos;s minimum, the first size whose ampacity in the column the{' '}
              <SectionLink domain="nec-110-14c">terminal rules</SectionLink> allow lets 630.12(B) (at most 200 % of the ampacity) take the
              breaker. Table 240.4(G) sends welder circuits to 630.12, so the 240.4(D) limits do not apply.
            </li>
            <li>The voltage drop at I1max over the one-way length; past the target, the next size up.</li>
            <li>
              The ground wire: Table 250.122&apos;s size for the breaker, not larger than the manual&apos;s minimum wire (250.122(A)), grown in
              proportion when the wire is larger (250.122(B)).
            </li>
          </ol>
          <Limits>
            <li>
              The NEC&apos;s own rule for sizing a welder&apos;s supply conductors has not been read in a 2023 source; the calculator starts from
              the manual&apos;s minimum wire.
            </li>
            <li>One welder on its own circuit, single phase, copper; no temperature or bundling correction.</li>
          </Limits>
        </section>

        <section id={practiceMethod.id} data-src="calc:practice-test" aria-labelledby={`${practiceMethod.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${practiceMethod.id}-title`} className={H2}>
            {practiceMethod.title}
          </h2>
          <p>
            The{' '}
            <Link href="/guides/electrician-practice-test" className={LINK}>
              electrician practice test
            </Link>{' '}
            has {PRACTICE_KINDS.all} kinds of questions. In {PRACTICE_KINDS.calc} of them you work something out, in the other {PRACTICE_KINDS.all - PRACTICE_KINDS.calc} you look a rule up. None is copied from an exam or a book.
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-cut-line">
            <li>The six letters and digits in a test&apos;s link decide every random choice, so the same link always brings up the same test.</li>
            <li>Each kind picks its values within limits that make sense for the job, such as a breaker size that exists and a run a house can have.</li>
            <li>
              The right answer comes from the same calculation the matching calculator or guide uses. A look-up question takes its answer from the rules in the sections below.
            </li>
            <li>
              The three wrong answers are what a common mistake gives: a correction left out, a wrong column, the next size too low. Two answers that would look alike, or a wrong one that happens to be right, send the kind back
              for new values.
            </li>
            <li>A mixed test has six questions to work out for every four to look up. Within each of the two, no topic comes twice until every topic has had its turn.</li>
          </ol>
          <Limits>
            <li>An exception or an optional method counts only where the question names it.</li>
            <li>The questions follow the topics that the exam bulletins list. They are not real exam questions, and a score here does not predict one there.</li>
          </Limits>
        </section>

        <SourceSection domain="awg-geometry">
          <p>
            NIST&apos;s Copper Wire Tables (Handbook 100, published in 1966 by the National Bureau of Standards, now
            NIST) list every American Wire Gauge size from <Size s="4/0" /> to <Size s={SMALLEST_AWG} /> with its
            diameter, cross-sectional area, resistance and weight, for solid annealed copper at{' '}
            <Val v={REFERENCE_TEMP_C} unit="°C" src="awg-geometry" />. The site takes AWG diameters and areas from its
            Table 5.
          </p>
          <SourceFacts s={section('awg-geometry')} />
          <p>
            The gauge numbers follow one geometric rule. Gauge {N_SMALL_END} is{' '}
            <Val v={AWG_DEFINITION.d_36_in} unit="in" src="awg-geometry" /> across, <Size s="4/0" /> (written 0000) is{' '}
            <Val v={AWG_DEFINITION.d_0000_in} unit="in" src="awg-geometry" />, and there are {AWG_DEFINITION.steps}{' '}
            equal steps between them, so each step changes the diameter by the same factor, about{' '}
            {formatValue(AWG_DEFINITION.ratio, { fixed: 4 })}. With n the gauge number, counting{' '}
            {series(OUGHT_SIZES.map(({ key, n }) => (
              <span key={key}>
                <Size s={key} /> as {minus(n)}
              </span>
            )))}
            , the diameter is:
          </p>
          <Formula src="awg-geometry">
            d(n) = <Val v={AWG_DEFINITION.d_36_in} unit="in" src="awg-geometry" /> ×{' '}
            {formatValue(AWG_DEFINITION.d_0000_in / AWG_DEFINITION.d_36_in, { upTo: 4 })}
            <span className="sr-only"> to the power </span>
            <sup>
              ({N_SMALL_END} − n)/{AWG_DEFINITION.steps}
            </sup>
          </Formula>
          <p>
            A mil is a thousandth of an inch, and the area in circular mils (cmil) is the diameter in mils, squared.
            Sizes above <Size s="4/0" /> are named by their area in thousands of circular mils: <Size s={FIRST_KCMIL} />{' '}
            is <Val v={(kcmilRow(FIRST_KCMIL) as NonNullable<ReturnType<typeof kcmilRow>>).area_cmil} unit="cmil" src="awg-geometry" />.
          </p>
          <Limits>
            <li>The values are for solid round wire.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="conductor-resistance-20c">
          <p>
            Copper resistance at <Val v={REFERENCE_TEMP_C} unit="°C" src="conductor-resistance-20c" /> comes from the
            same Handbook 100 table, which is based on a resistivity of{' '}
            <Val v={AWG_CONSTANTS.copper_resistivity_ohm_cmil_per_ft_20C} unit="Ω" src="conductor-resistance-20c" />
            ·cmil/ft and a temperature coefficient of {formatValue(COPPER_ALPHA)} per °C. For aluminum, NIST&apos;s
            Aluminum Wire Tables (Handbook 109) give the constants of EC-H19 aluminum: a conductivity of{' '}
            <Val v={AWG_CONSTANTS.aluminum_ECH19_pct_IACS} unit="%" format={{ fixed: 1 }} src="conductor-resistance-20c" /> of
            the International Annealed Copper Standard (IACS), a resistivity of{' '}
            <Val v={AWG_CONSTANTS.aluminum_ECH19_resistivity_ohm_cmil_per_ft_20C} unit="Ω" src="conductor-resistance-20c" />
            ·cmil/ft and a temperature coefficient of {formatValue(ALUMINUM_ALPHA)} per °C. The handbooks also give the
            densities behind the weights of the{' '}
            <Link href="/guides/copper-vs-aluminum-wire" className={LINK}>
              copper and aluminum guide
            </Link>
            , <Num v={AWG_CONSTANTS.copper_density_g_cm3} src="conductor-resistance-20c" /> and{' '}
            <Num v={AWG_CONSTANTS.aluminum_ECH19_density_g_cm3} src="conductor-resistance-20c" /> g/cm³.
          </p>
          <SourceFacts s={section('conductor-resistance-20c')} />
          <p>
            Aluminum resistance, and the resistance of copper kcmil sizes, which Table 5 does not cover, are
            calculated from the resistivity ρ and the area A in circular mils:
          </p>
          <Formula src="conductor-resistance-20c">R per 1000 ft = ρ × 1000 ÷ A</Formula>
          <p>
            Resistance at another temperature T comes from the value at{' '}
            <Val v={REFERENCE_TEMP_C} unit="°C" src="conductor-resistance-20c" /> and the temperature coefficient α:
          </p>
          <Formula src="calc:resistance">
            R(T) = R(<Val v={REFERENCE_TEMP_C} unit="°C" src="calc:resistance" />) × (1 + α × (T −{' '}
            <Val v={REFERENCE_TEMP_C} unit="°C" src="calc:resistance" />))
          </Formula>
          <p>
            The voltage-drop step of the{' '}
            <Link href="/calculators/wire-size-calculator" className={LINK}>
              wire size calculator
            </Link>{' '}
            and of the circuit calculators and guides uses this resistance at{' '}
            <Val v={RESISTANCE_TEMP_C} unit="°C" src="calc:voltage-drop" />. With I the current, R the resistance per 1000 ft of one
            conductor, n the number of conductors in parallel, L the one-way length in feet, V the supply voltage (line to line on
            three-phase), and k = 2 on a DC or single-phase circuit or √3 on a three-phase circuit:
          </p>
          <Formulas
            src="calc:voltage-drop"
            rows={[
              ['Voltage drop', 'VD = k × I × (R ÷ n) × L ÷ 1000'],
              ['Percent drop', '100 × VD ÷ V'],
            ]}
          />
          <p>
            It counts resistance only, for solid wire. The{' '}
            <Link href="/calculators/voltage-drop-calculator" className={LINK}>
              voltage drop calculator
            </Link>{' '}
            and the{' '}
            <Link href="/guides/voltage-drop-chart" className={LINK}>
              voltage drop guides
            </Link>{' '}
            work from the{' '}
            <SectionLink domain="nec-ch9-t8-t9">NEC&apos;s own tables</SectionLink> instead, which are for stranded wire and add reactance on AC.
            Their drop comes out a few percent higher on small wire and more on large feeders.
          </p>
          <p>The power lost in the conductors, in watts:</p>
          <Formulas
            src="calc:resistance"
            rows={[
              ['DC or single-phase', '2 × I² × R × L ÷ 1000'],
              ['Three-phase', '3 × I² × R × L ÷ 1000'],
            ]}
          />
          <p>
            The{' '}
            <Link href="/calculators/wire-resistance-calculator" className={LINK}>
              wire resistance calculator
            </Link>{' '}
            uses the temperature you enter. The{' '}
            <Link href="/calculators/low-voltage-calculator" className={LINK}>
              low voltage calculator
            </Link>{' '}
            lets you choose <Val v={DC_TEMPS[0]} unit="°C" src="calc:dc-sizing" /> or{' '}
            <Val v={DC_TEMPS[DC_TEMPS.length - 1]} unit="°C" src="calc:dc-sizing" /> and finds the copper area a DC
            circuit needs for your voltage-drop target, with the current I you enter (or watts ÷ volts, see{' '}
            <SectionLink domain="nist-sp330-si-units">Watts, volts and ohms</SectionLink>) and the allowed drop VD in volts:
          </p>
          <Formulas
            src="calc:dc-sizing"
            rows={[
              ['Area needed, in cmil', 'CM = 2 × K × I × L ÷ VD'],
              [
                'Copper resistivity at T',
                <>
                  K = <Val v={AWG_CONSTANTS.copper_resistivity_ohm_cmil_per_ft_20C} unit="Ω" src="calc:dc-sizing" />
                  ·cmil/ft × (1 + {formatValue(COPPER_ALPHA)} × (T −{' '}
                  <Val v={REFERENCE_TEMP_C} unit="°C" src="calc:dc-sizing" />))
                </>,
              ],
            ]}
          />
          <p>
            It then takes the smallest Table 310.16 size with at least that area, or the size the current needs in the{' '}
            <Val v={SIZING_COLUMN_C} unit="°C" src="nec-310-16" /> column, whichever is larger.
          </p>
          <Limits>
            <li>Solid conductors: stranded conductors of the same size measure slightly higher.</li>
            <li>DC resistance only: the reactance of AC circuits is not included.</li>
            <li>
              Aluminum values are calculated from the Handbook 109 constants, because the handbook&apos;s rows for
              each size could not be read in the scanned copy. Aluminum starts at <Size s={SMALLEST_ALUMINUM} />, the
              smallest aluminum size in NEC Table 310.16.
            </li>
            <li>These are calculated values, not the conductor tables in Chapter 9 of the NEC.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-ch9-t8-t9">
          <p>
            NEC Chapter 9 Table 8 lists the DC resistance of copper and aluminum conductors at{' '}
            <Val v={TABLE_8_TEMP_C} unit="°C" src="nec-ch9-t8-t9" />, stranded from <Size s={TABLE_8_ROWS[0].size} /> to{' '}
            <Size s={TABLE_8_ROWS[TABLE_8_ROWS.length - 1].size} /> and solid up to <Size s="8" />. Table 9 lists the AC resistance and the
            reactance of three single conductors in PVC, aluminum and steel conduit, from <Size s={TABLE_9_ROWS[0].size} /> to{' '}
            <Size s={TABLE_9_ROWS[TABLE_9_ROWS.length - 1].size} />. The{' '}
            <Link href="/calculators/voltage-drop-calculator" className={LINK}>
              voltage drop calculator
            </Link>
            , the{' '}
            <Link href="/guides/voltage-drop-chart" className={LINK}>
              voltage drop chart
            </Link>{' '}
            and the guide to{' '}
            <Link href="/guides/nec-voltage-drop" className={LINK}>
              NEC voltage drop
            </Link>{' '}
            use them.
          </p>
          <SourceFacts s={section('nec-ch9-t8-t9')} />
          <p>
            With I the current, L the one-way length in feet, n the number of conductors in parallel, Z the impedance of one conductor in
            ohms per 1000 ft, and k = 2 on a DC or single-phase circuit or √3 on a balanced three-phase circuit:
          </p>
          <Formulas
            src={`calc:${NEC_DROP_ID}`}
            rows={[
              ['Voltage drop', 'VD = k × I × Z × L ÷ (1000 × n)'],
              ['DC', 'Z = R of Table 8'],
              ['AC, known power factor', 'Z = R × PF + X × sin(arccos PF)'],
              ['AC, any power factor', 'Z = √(R² + X²)'],
              [
                'Another temperature T',
                <>
                  R × (1 + α × (T − {formatValue(TABLE_8_TEMP_C)})), α {formatValue(TABLE_8_ALPHA.Cu)} copper,{' '}
                  {formatValue(TABLE_8_ALPHA.Al, { fixed: 4 })} aluminum
                </>,
              ],
            ]}
          />
          <p>
            The formula with the power factor is the one in the notes to Table 9. When the power factor is unknown the pages take the largest value
            it can reach. Table 9 rounds small sizes to two figures, so R on AC is the larger of its value and Table 8&apos;s: for <Size s="14" />{' '}
            copper, <Val v={table8R('14', 'Cu') as number} unit="Ω" src="nec-ch9-t8-t9" /> instead of{' '}
            <Val v={table9R('14', 'Cu', 'pvc') as number} unit="Ω" src="nec-ch9-t8-t9" />. Results show three significant figures, and a drop is
            compared with a target as it is shown.
          </p>
          <p>
            Reactance hardly changes with size while resistance falls, so it matters on large wire: <Size s="4/0" /> copper in PVC conduit has{' '}
            <Val v={necImpedance({ circuit: 'single', size: '4/0', material: 'Cu' })?.r as number} unit="Ω" src="nec-ch9-t8-t9" /> of resistance per 1000 ft
            and up to <Val v={necImpedance({ circuit: 'single', size: '4/0', material: 'Cu' })?.z as number} unit="Ω" src={`calc:${NEC_DROP_ID}`} format={{ sig: NEC_SIG }} /> of
            impedance.
          </p>
          <p>
            Checks: the copper column of Table 8, its wire areas and its temperature coefficients are the same in the 2023 edition, which NFPA
            reprints in{' '}
            <a href="https://docinfofiles.nfpa.org/files/AboutTheCodes/70/70_A2025_NEC_P06_PISubmittals.pdf#page=290" className={LINK}>
              a public input for the next one
            </a>
            . All stranded values of the table were worked out again from the <SectionLink domain="conductor-resistance-20c">NIST constants</SectionLink>,
            with the extra length of the strands added, and agree within the rounding of the table.
          </p>
          <Limits>
            <li>Aluminum in Table 8, and Table 9 as a whole, were read in the 2017 edition only.</li>
            <li>Table 9 is for 600-volt cables in conduit. Wires in a cable lie closer together and have less reactance.</li>
            <li>Splices, terminals and the current a motor draws while starting are not in the tables.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="stranded-resistance-75c">
          <p>
            NIST&apos;s wire tables are for solid conductors. For stranded wire the wire resistance calculator reads Table 212.1 of Michigan State
            University&apos;s Electrical Tech Note 212, which gives the direct-current resistance of copper and aluminum at{' '}
            <Val v={STRANDED_TEMP_C} unit="°C" src="stranded-resistance-75c" /> from <Size s={STRANDED_SIZES[0]} /> to{' '}
            <Size s={STRANDED_SIZES[STRANDED_SIZES.length - 1]} />, to three figures. Values at other temperatures follow NIST&apos;s temperature
            coefficients for the two metals.
          </p>
          <SourceFacts s={section('stranded-resistance-75c')} />
          <Limits>
            <li>The note names no coating and no stranding class. For tinned or finely stranded wire, use the maker&apos;s data sheet.</li>
            <li>
              The other calculators use the solid values, except voltage drop, which works from{' '}
              <SectionLink domain="nec-ch9-t8-t9">the NEC&apos;s own tables</SectionLink>.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-310-16">
          <p>
            Table 310.16 of the NEC (2023) gives the allowable ampacity of insulated conductors from{' '}
            <Size s={SMALLEST_SIZE} /> to <Size s={LARGEST_SIZE} /> in three temperature columns,{' '}
            {series(AMPACITY_COLUMNS.map((c) => <Val key={c} v={c} unit="°C" src="nec-310-16" />))}, for copper and for
            aluminum or copper-clad aluminum. Its values assume not more than three current-carrying conductors in a
            raceway, cable or earth, at <Val v={TABLE_AMBIENT.c} unit="°C" src="nec-310-16" /> (
            <Val v={TABLE_AMBIENT.f} unit="°F" src="nec-310-16" />).
          </p>
          <SourceFacts s={section('nec-310-16')} />
          <p>
            The 2023 values were read from NFPA&apos;s reprint of the table in the public comment document for a
            proposed amendment, TIA 1691, in February 2023. The amendment failed, so the printed table stands.
            NFPA&apos;s drafts of the 2026 edition show the same values from <Size s="12" /> to{' '}
            <Size s={LARGEST_SIZE} />.
          </p>
          <p>
            The wire size calculator uses the column the terminals allow (see{' '}
            <SectionLink domain="nec-110-14c">Terminal temperatures</SectionLink>). The ampacity calculator shows the
            column you choose. The voltage drop calculator notes when the current is
            above the size&apos;s <Val v={SIZING_COLUMN_C} unit="°C" src="nec-310-16" /> ampacity, and the low voltage
            calculator never picks a size whose <Val v={SIZING_COLUMN_C} unit="°C" src="nec-310-16" /> copper ampacity
            is below the current.
          </p>
          <Limits>
            <li>
              Other temperatures and more conductors need the corrections in{' '}
              <SectionLink domain="nec-310-15-corrections">Ambient temperature and bundling</SectionLink>.
            </li>
            <li>
              The final 2026 table has not been read. NFPA&apos;s 2026 drafts change only the rows for sizes smaller
              than <Size s="12" />.
            </li>
            <li>
              The wire size calculator does not size from the higher columns: see{' '}
              <a href={`#${notCovered.id}`} className={LINK}>
                {notCovered.title}
              </a>
              .
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-310-15-corrections">
          <p>
            Two NEC tables (2023) adjust Table 310.16 for conditions it does not assume. Table 310.15(B)(1)(1) gives
            correction factors by ambient temperature, based on <Val v={TABLE_AMBIENT.c} unit="°C" src="nec-310-15-corrections" /> (
            <Val v={TABLE_AMBIENT.f} unit="°F" src="nec-310-15-corrections" />), for each temperature column. Table
            310.15(C)(1) gives adjustment percentages for more than three current-carrying conductors in a raceway or
            cable, from <Val v={FIRST_ADJUSTMENT.percent} unit="%" src="nec-310-15-corrections" /> for{' '}
            {FIRST_ADJUSTMENT.key} conductors down to{' '}
            <Val v={LAST_ADJUSTMENT.percent} unit="%" src="nec-310-15-corrections" /> for {LAST_ADJUSTMENT.key}.
          </p>
          <SourceFacts s={section('nec-310-15-corrections')} />
          <p>
            The 2023 values were read from NFPA&apos;s First Draft of the 2026 edition, which prints the 2023 tables as
            its base text; no revision in that draft changed them. The ampacity calculator applies both:
          </p>
          <Formula src="calc:ampacity" words>
            corrected ampacity = Table 310.16 value × correction factor × adjustment percent ÷ 100
          </Formula>
          <p>
            The ampacity calculator reads the row whose printed range holds the temperature you enter, in °C or °F, and
            the band that holds your count of current-carrying conductors. The wire size calculator applies both the
            same way, from the <Val v={MAX_COLUMN_C} unit="°C" src="nec-310-16" /> column for single conductors and the{' '}
            <Val v={TERMINATION_RULES.cableColumn} unit="°C" src="nec-110-14c" /> column for cable.
          </p>
          <Limits>
            <li>
              Where the table has no factor for an ambient temperature, that insulation rating is not permitted there,
              and the calculator says so.
            </li>
            <li>You enter the number of current-carrying conductors; the next section says which wires count.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-2017-310-15-b-16">
          <p data-src={NEC_2017_TABLE_DOMAIN}>
            The 2017 NEC prints the ampacity table as Table 310.15(B)(16), &ldquo;formerly Table 310.16&rdquo;, and its temperature and bundling
            tables as 310.15(B)(2)(a) and 310.15(B)(3)(a). They were read on the page images of the 2017 book. When this site is built, each of
            their values is compared with the 2023 tables: the <Num v={SAME_AMPACITIES} src={NEC_2017_TABLE_DOMAIN} /> ampacities, the temperature
            factors and the bundling percentages are all equal.
          </p>
          <SourceFacts s={section('nec-2017-310-15-b-16')} />
          <Limits>
            <li>The 2011 and 2014 editions were not read, so the page names the 2017 one.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-310-15-counting">
          <p>
            Table 310.15(C)(1) goes by the number of current-carrying conductors, and three rules of the 2023 NEC say which
            wires those are: 310.15(C)(1) with the table&apos;s note, 310.15(E) for neutrals and 310.15(F) for grounding and
            bonding conductors. They were read in NFPA&apos;s First Draft of the 2023 edition, whose First Revision 8336
            rewrote the whole section and passed ballot; no later revision of that cycle touched it.
          </p>
          <SourceFacts s={section('nec-310-15-counting')} />
          <Limits>
            <li>The separate rules for cable trays, for AC and MC cable and for wires leaving a trench are not shown.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-110-14c">
          <p>
            Section 110.14(C) of the NEC (2023) limits the column of Table 310.16 a conductor is sized from: the
            temperature rating used may not exceed the lowest rating of any connected termination, conductor or device.
            The terminals of equipment for circuits rated <Val v={TERMINATION_RULES.limitA} unit="A" src="nec-110-14c" /> or
            less, or marked for <Size s="14" /> through <Size s="1" /> conductors, are used at the{' '}
            <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src="nec-110-14c" /> ampacity unless the equipment is
            listed and identified for higher-rated conductors. Those for circuits rated over{' '}
            <Val v={TERMINATION_RULES.limitA} unit="A" src="nec-110-14c" />, or marked for conductors larger than{' '}
            <Size s="1" />, are used at the <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src="nec-110-14c" />{' '}
            ampacity unless listed and identified for more. A conductor with a higher rating may start from its own column
            for ampacity correction and adjustment.
          </p>
          <SourceFacts s={section('nec-110-14c')} />
          <p>
            The text was read in NFPA&apos;s Second Draft for the 2023 edition, where revision SR-7793 changed only the
            informational notes of 110.14(C). The{' '}
            <Link href="/calculators/ampacity-calculator" className={LINK}>
              ampacity calculator
            </Link>{' '}
            shows a corrected ampacity against the{' '}
            <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src="nec-110-14c" /> and{' '}
            <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src="nec-110-14c" /> values of the same size, never above the
            conductor&apos;s own column, and keeps NM and UF cable at the{' '}
            <Val v={TERMINATION_RULES.cableColumn} unit="°C" src="nec-110-14c" /> column. The{' '}
            <Link href="/guides/wire-size-for-200-amp" className={LINK}>
              200 A guide
            </Link>{' '}
            sizes a feeder rated over <Val v={TERMINATION_RULES.limitA} unit="A" src="nec-110-14c" /> from the{' '}
            <Val v={TERMINATION_RULES.columnAboveLimit} unit="°C" src="nec-110-14c" /> column, and the{' '}
            <Link href="/calculators/wire-size-calculator" className={LINK}>
              wire size calculator
            </Link>{' '}
            sizes single conductors from the column these rules give for the rating, or from the one you confirm for the
            terminals.
          </p>
          <Limits>
            <li>
              Terminals listed and identified for <Val v={MAX_COLUMN_C} unit="°C" src="nec-310-16" /> conductors are not
              covered.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-240-4-d">
          <p>
            Section 240.4(D) of the NEC (2023) sets the largest breaker or fuse allowed on small conductors, whatever
            their ampacity:{' '}
            {series(COPPER_LIMITS.map((row) => (
              <span key={row.size}>
                <Val v={row.max_ocpd_a} unit="A" src="nec-240-4-d" /> for <Size s={row.size} />
              </span>
            )))}{' '}
            {materialLabel('Cu')};{' '}
            {series(ALUMINUM_LIMITS.map((row) => (
              <span key={row.size}>
                <Val v={row.max_ocpd_a} unit="A" src="nec-240-ocpd" /> for <Size s={row.size} />
              </span>
            )))}{' '}
            {materialLabel('Al')}.
          </p>
          <SourceFacts s={section('nec-240-4-d')} />
          <p>
            The limits were read from NFPA&apos;s records of revisions for the 2023 and 2026 editions (SR-8285 and
            SR-8377) and from the 2023 text as Leviton reprinted it with NFPA&apos;s permission. The wire size calculator
            moves up a size whenever the rating is above the limit, and the ampacity calculator shows the limit beside
            its result.
          </p>
          <Limits>
            <li>
              The rows that come with conditions, for{' '}
              {series(CONDITIONAL_ROWS.map((row) => (
                <span key={`${row.size} ${row.material}`}>
                  <Size s={row.size} /> {row.material === 'CCA' ? 'copper-clad aluminum' : 'copper'}
                </span>
              )))}
              , are not used: no calculator recommends a conductor smaller than <Size s="14" /> copper or{' '}
              <Size s={SMALLEST_ALUMINUM} /> aluminum.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-240-ocpd">
          <p>
            Table 240.6(A) of the NEC (2023) lists the standard ampere ratings of fuses and inverse time circuit
            breakers, from <Val v={RATINGS[0]} unit="A" src="nec-240-ocpd" /> to{' '}
            <Val v={RATINGS[RATINGS.length - 1]} unit="A" src="nec-240-ocpd" />. The values come from Eaton&apos;s
            reprint of the 2023 table, made with NFPA&apos;s permission. Section 240.4(B) lets the next higher standard
            rating protect a conductor whose ampacity is not a standard rating, up to{' '}
            <Val v={NEXT_SIZE_UP_MAX_A} unit="A" src="nec-240-ocpd" />, where the conductors are not part of a branch circuit
            supplying more than one receptacle for cord-and-plug-connected portable loads.
          </p>
          <SourceFacts s={section('nec-240-ocpd')} />
          <p>
            The wire size calculator offers the standard ratings from <Val v={RATING_MIN_A} unit="A" src="nec-240-ocpd" /> to{' '}
            <Val v={RATING_MAX_A} unit="A" src="nec-240-ocpd" />, and the{' '}
            <Link href="/calculators/ground-wire-calculator" className={LINK}>
              ground wire calculator
            </Link>{' '}
            those from <Val v={GROUND_WIRE_RATINGS[0]} unit="A" src="nec-240-ocpd" /> to{' '}
            <Val v={GROUND_WIRE_RATINGS[GROUND_WIRE_RATINGS.length - 1]} unit="A" src="nec-240-ocpd" />.
          </p>
          <Limits>
            <li>The extra fuse-only ratings named in the text of 240.6(A) are not offered.</li>
            <li>
              The calculators pick a conductor whose ampacity is at least the rating. The wire size calculator notes where
              240.4(B) would allow the next smaller size, and the{' '}
              <Link href="/guides/wire-size-for-200-amp#subpanel" className={LINK}>
                200 A guide
              </Link>{' '}
              shows the allowance for a feeder of <Size s="4/0" /> aluminum.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-continuous-load">
          <p>
            The 2023 NEC sizes branch circuits (210.19(A) and 210.20(A)), feeders (215.2(A) and 215.3) and service-entrance
            conductors (230.42(A)) for the noncontinuous load plus{' '}
            <Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src="nec-continuous-load" /> of the continuous load, the conductors and
            the breaker or fuse ahead of them alike. 215.2(A) also carries an informational note on voltage drop: feeder
            conductors sized to keep the drop at the farthest outlet under{' '}
            <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src="nec-continuous-load" />, with no more than{' '}
            <Val v={VOLTAGE_DROP_NOTE.totalPct} unit="%" src="nec-continuous-load" /> on feeder and branch circuit together,
            &ldquo;will provide reasonable efficiency of operation.&rdquo;
          </p>
          <SourceFacts s={section('nec-continuous-load')} />
          <p>
            NFPA&apos;s public inputs and First Draft for the 2026 edition print these 2023 sections as their base text; the
            voltage-drop note was read in two public inputs that quote 215.2(A) word for word.
          </p>
          <p>
            The{' '}
            <Link href="/calculators/voltage-drop-calculator" className={LINK}>
              voltage drop calculator
            </Link>{' '}
            quotes the note as advice and starts its search for the smallest size at the note&apos;s{' '}
            <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src="nec-continuous-load" />, a target you can change; the{' '}
            <Link href="/calculators/low-voltage-calculator" className={LINK}>
              low voltage calculator
            </Link>{' '}
            starts at the same figure. The{' '}
            <Link href="/calculators/wire-size-calculator" className={LINK}>
              wire size calculator
            </Link>{' '}
            applies the branch-circuit rules: for a load marked continuous, it asks for a rating of at least{' '}
            <Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src="nec-continuous-load" /> of the load.
          </p>
          <Limits>
            <li>The pages give the note&apos;s figures as advice about efficiency, never as limits.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-210-19-note">
          <p>
            The 2023 NEC&apos;s note for branch circuits stands under 210.19 itself: conductors sized to keep the drop at the farthest outlet to{' '}
            <Val v={NOTES.onePct} unit="%" src="nec-210-19-note" />, with at most <Val v={NOTES.totalPct} unit="%" src="nec-210-19-note" /> on feeders
            and branch circuits together, provide reasonable efficiency of operation. It was read in NFPA&apos;s Second Draft of that edition, Second
            Revision 8042. The feeder note of 215.2(A) points to it, in the 2023 text NFPA&apos;s later public inputs reprint.
          </p>
          <SourceFacts s={section('nec-210-19-note')} />
          <Limits>
            <li>The pages give the note&apos;s figures as advice about efficiency, never as limits.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-2017-vd-rules">
          <p>
            The 2017 edition was read in full text for the rules that do bind: 647.4(D) for sensitive electronic equipment on a{' '}
            <Val v={120} unit="V" src="nec-2017-vd-rules" /> system with <Val v={60} unit="V" src="nec-2017-vd-rules" /> to ground, 695.7 for fire
            pumps, and 310.10(H)(1), which lets conductors run in parallel from <Size s={voltageDropRule('parallel-2017').min_size as string} /> up. It
            also has 90.5(C), which says informational notes are not enforceable, and the older places of the voltage-drop notes, 210.19(A)(1) and
            215.2(A)(1).
          </p>
          <SourceFacts s={section('nec-2017-vd-rules')} />
          <Limits>
            <li>The figures of 647.4(D) and 695.7 were not read in a later edition, so the pages name the 2017 one.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-2017-aluminum">
          <p data-src={ALUMINUM_DOMAIN}>
            The same edition was read for what it asks of aluminum: an {ALLOY_2017.series} series alloy for solid conductors of{' '}
            <Size s={ALLOY_2017.solid[0]} /> to <Size s={ALLOY_2017.solid[2]} /> and stranded building wire of <Size s={ALLOY_2017.strandedFrom} /> to{' '}
            <Size s={ALLOY_2017.strandedTo} /> (310.106(B)), terminals identified for the conductor&apos;s material (110.14), and the mark{' '}
            {DEVICES_2017.marking} on switches and receptacles of <Val v={DEVICES_2017.ratedToA} unit="A" src={ALUMINUM_DOMAIN} /> or less that are wired
            straight to it (404.14(C) and 406.3(C)).
          </p>
          <SourceFacts s={section('nec-2017-aluminum')} />
          <Limits>
            <li>These sections were not read in a later edition, so the page names the 2017 one.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="cpsc-aluminum-wiring">
          <p data-src="cpsc-aluminum-wiring">
            The U.S. Consumer Product Safety Commission&apos;s Publication 516 covers the aluminum branch circuits put into homes from 1965 to the
            mid-1970s: the survey of their connections, the signs of a failing one, and the three repairs the commission accepts as permanent.
          </p>
          <SourceFacts s={section('cpsc-aluminum-wiring')} />
          <Limits>
            <li>It does not cover the larger aluminum cable of services, dryers and ranges.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="usgs-copper-price">
          <p data-src={COPPER_PRICE_DOMAIN}>
            The U.S. Geological Survey&apos;s Mineral Commodity Summaries give the average price of copper for each year. The page uses U.S. producer cathode,{' '}
            <Num v={metalCentsPerLb('Cu')} src={COPPER_PRICE_DOMAIN} /> cents a pound in {PRICE_YEAR}, a figure the survey marks as an estimate.
          </p>
          <SourceFacts s={section('usgs-copper-price')} />
        </SourceSection>

        <SourceSection domain="usgs-aluminum-price">
          <p data-src={ALUMINUM_PRICE_DOMAIN}>
            The aluminum sheet of the same summaries gives the spot price of ingot in the United States: <Num v={metalCentsPerLb('Al')} src={ALUMINUM_PRICE_DOMAIN} />{' '}
            cents a pound in {PRICE_YEAR}, estimated as well.
          </p>
          <SourceFacts s={section('usgs-aluminum-price')} />
          <p data-src="calc:metal-match">
            The worth of the metal in a conductor is its bare weight times this price: the area from NEC Chapter 9 Table 8 over the length, at the density in the{' '}
            <SectionLink domain="conductor-resistance-20c">NIST wire tables</SectionLink>.
          </p>
          <Limits>
            <li>It is the price of the metal alone. Finished wire also carries the cost of making and insulating it.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="chicago-electrical-code">
          <p>
            Chicago&apos;s own electrical code turns the notes into limits: at most <Val v={rulePct('chicago', 'branch_pct')} unit="%" src="chicago-electrical-code" />{' '}
            on branch circuits, <Val v={rulePct('chicago', 'feeder_pct')} unit="%" src="chicago-electrical-code" /> on feeders and{' '}
            <Val v={rulePct('chicago', 'total_pct')} unit="%" src="chicago-electrical-code" /> in total.
          </p>
          <SourceFacts s={section('chicago-electrical-code')} />
        </SourceSection>

        <SourceSection domain="doe-ashrae-901-2016">
          <p>
            The standard itself is sold, so the page cites the U.S. Department of Energy&apos;s determination for the 2016 edition, which describes the
            change: <Val v={rulePct('ashrae-901-2016', 'total_pct')} unit="%" src="doe-ashrae-901-2016" /> on feeders and branch circuits together, in place
            of separate limits.
          </p>
          <SourceFacts s={section('doe-ashrae-901-2016')} />
          <Limits>
            <li>Later editions of the standard were not read.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="ca-title24-2025">
          <p>
            Part 6 of Title 24, California&apos;s building energy standards, limits the drop on feeders and branch circuits together to{' '}
            <Val v={rulePct('title24-2025', 'total_pct')} unit="%" src="ca-title24-2025" /> at the farthest load.
          </p>
          <SourceFacts s={section('ca-title24-2025')} />
        </SourceSection>

        <SourceSection domain="abyc-e11">
          <p>
            The American Boat &amp; Yacht Council&apos;s standard E-11 is sold; its own article on voltage drop states the two categories the pages
            quote, <Val v={rulePct('abyc-critical', 'total_pct')} unit="%" src="abyc-e11" /> for critical circuits and{' '}
            <Val v={rulePct('abyc-other', 'total_pct')} unit="%" src="abyc-e11" /> for the others.
          </p>
          <SourceFacts s={section('abyc-e11')} />
        </SourceSection>

        <SourceSection domain="nec-411">
          <p data-src={LIGHTING_RULES.domain}>
            Article 411 covers low-voltage lighting. It holds the operating voltage to <Val v={LIGHTING_RULES.acV} unit="V" src="nec-411" /> AC or{' '}
            <Val v={LIGHTING_RULES.dcV} unit="V" src="nec-411" /> DC, and to <Val v={LIGHTING_RULES.wetAcV} unit="V" src="nec-411" /> AC or{' '}
            <Val v={LIGHTING_RULES.wetDcV} unit="V" src="nec-411" /> DC where wet contact is likely (411.3); has the output circuits of the power supply
            rated for at most <Val v={LIGHTING_RULES.outputA} unit="A" src="nec-411" /> (411.4); and feeds the system from a branch circuit of at most{' '}
            <Val v={LIGHTING_RULES.branchA} unit="A" src="nec-411" /> (411.8). Public inputs for the 2026 edition, filed in 2023, reprint the 2023 text of the whole
            article. It sets no limit on voltage drop.
          </p>
          <SourceFacts s={section('nec-411')} />
          <p>
            The landscape lighting calculator takes one light&apos;s current as its watts over the system voltage and keeps it fixed. Each stretch of cable
            carries the current of the lights beyond it and loses that current times the resistance of both conductors, stranded copper at{' '}
            <Val v={TABLE_8_TEMP_C} unit="°C" src="nec-ch9-t8-t9" /> from Chapter 9 Table 8; a light&apos;s voltage is the supply less the stretches before it.
            The five ways to wire the lights use the same sums; in a loop each light&apos;s current divides over the two paths, more of it on the shorter one. A size also has to
            carry the current: the <Val v={60} unit="°C" src="nec-310-16" /> column of Table 310.16 from <Size s="14" /> up, and 240.4(D)&apos;s figures for
            continuous loads on <Size s="18" /> and <Size s="16" />.
          </p>
          <Formulas
            src="calc:lighting-run"
            rows={[
              ['Current of a light', 'I = W ÷ V'],
              ['A stretch that feeds n lights', 'VD = n × I × 2 × R × L ÷ 1,000'],
              ['The last light', 'VD = I × 2 × R ÷ 1,000 × (d1 + d2 + … + dn)'],
            ]}
          />
          <Limits>
            <li>Every light on a cable is taken as equal; for a mix, enter the largest for an answer on the safe side.</li>
            <li>LED drivers that hold their watts draw more as the voltage falls; the result names the voltage they would leave.</li>
            <li>The resistance of splices and connectors is not included.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-250-grounding">
          <p>
            NFPA&apos;s 2020 grounding fact sheet, Using the Tables in Article 250 of the NEC, prints two tables the
            calculators use. Table 250.122 sizes the equipment grounding conductor (the ground wire) by the rating of
            the breaker or fuse ahead of the circuit, from <Val v={EGC_FIRST.rowA} unit="A" src="nec-250-grounding" /> to{' '}
            <Val v={EGC_LAST.rowA} unit="A" src="nec-250-grounding" />. Table 250.66 sizes the grounding electrode
            conductor by the largest service-entrance conductor.
          </p>
          <SourceFacts s={section('nec-250-grounding')} />
          <p>
            Table 250.122 is the same in the fact sheet and in NFPA&apos;s record of revisions for the 2026 edition
            (SR-8360), which made no technical change to it. Table 250.66 comes from the fact sheet only; no 2023 or
            2026 printing of it has been read.
          </p>
          <p>
            The ground wire calculator and the wire size calculator take the ground wire from the first row of Table
            250.122 whose rating is at least the breaker or fuse rating, in the copper column or the aluminum and
            copper-clad aluminum column. The ground wire calculator and the{' '}
            <Link href="/calculators/service-entrance-calculator" className={LINK}>
              service entrance calculator
            </Link>{' '}
            take the grounding electrode conductor from Table 250.66 for the largest service conductor.
          </p>
          <p>
            Section 250.122(A) does not require the ground wire to be larger than the circuit conductors. Every
            calculator that sizes the circuit wires therefore holds the table&apos;s size at the smallest conductor the
            rating allows, where the table lists a larger one, and the ground wire calculator says so for that rating.
            That sentence of the 2023 text was read in two of NFPA&apos;s public inputs for the 2026 edition (2573 and
            3150). From <Val v={RATING_MIN_A} unit="A" src="nec-240-ocpd" /> to{' '}
            <Val v={RATING_MAX_A} unit="A" src="nec-240-ocpd" /> only one rating meets it: a{' '}
            <Val v={EGC_CAP_CASE.ocpdA} unit="A" src="nec-240-ocpd" /> breaker on aluminum, where the table gives{' '}
            <Size s={EGC_CAP_CASE.tableEgc} /> and the conductor is <Size s={EGC_CAP_CASE.size} />.
          </p>
          <p>
            When the wire size calculator chooses larger conductors for voltage drop, or when you tell the ground wire
            calculator the circuit wires were upsized, the ground wire grows in proportion, as 250.122(B) requires,
            rounded up to a Table 310.16 size and never larger than the circuit conductors:
          </p>
          <Formula src="calc:conductor-sizing" words>
            ground wire area = starting ground wire area × installed conductor area ÷ minimum conductor area
          </Formula>
          <Limits>
            <li>
              Limits on grounding electrode conductors to ground rods and concrete-encased electrodes are not covered
              yet.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-310-12">
          <p>
            Table 310.12 of the NEC (2023) lists conductor sizes for a 120/240 V single-phase service, or a feeder, that
            carries the entire load of a one-family dwelling or of one dwelling unit, from{' '}
            <Val v={SERVICE_FIRST.ratingA} unit="A" src="nec-310-12" /> to{' '}
            <Val v={SERVICE_LAST.ratingA} unit="A" src="nec-310-12" />, in copper and in aluminum or copper-clad
            aluminum. It applies the rule that these conductors may have an ampacity as low as{' '}
            <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src="nec-310-12" /> of the service rating.
          </p>
          <SourceFacts s={section('nec-310-12')} />
          <p>
            The 2023 values were read from NFPA&apos;s First Draft of the 2026 edition, which carries the 2023 table as
            its base text; the revisions in that draft changed only its wording. The service entrance calculator looks
            up the row for the rating you choose and never interpolates between rows. That the neutral may be smaller than
            the hots, 310.12(D), was read in First Revision 8374 of the 2023 cycle, which passed ballot, and in a 2026
            public input that reprints it.
          </p>
          <Limits>
            <li>
              Only for a 120/240 V single-phase service, or a feeder, that carries the entire load of one dwelling unit.
              Other services and feeders are sized from Table 310.16, as the{' '}
              <Link href="/guides/wire-size-for-200-amp" className={LINK}>
                200 A guide
              </Link>{' '}
              compares.
            </li>
            <li>The corrections for ambient temperature and bundling still apply.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-feeders-outbuildings">
          <p>
            Article 225 of the NEC (2023) covers outside branch circuits and feeders, among them a feeder to a separate
            building on the same property. Its 2023 text is read from NFPA&apos;s report of public inputs for the 2026
            edition: Public Input 140 reprints the whole article as the 2023 edition prints it, with its own proposed
            words marked, and Public Input 3246, which renumbers the article, prints 225.39 word for word the same.
          </p>
          <SourceFacts s={section('nec-feeders-outbuildings')} />
          <p>
            The{' '}
            <Link href="/guides/wire-size-for-100-amp" className={LINK}>
              100 A guide
            </Link>{' '}
            uses three of its rules. Section 225.30 allows one feeder or branch circuit to a building unless one of its
            listed conditions permits more. Section 225.31 gives the building its own disconnecting means, inside or
            outside, readily accessible and nearest the point where the conductors enter. Section 225.39 sets the
            disconnect&apos;s least rating: <Val v={DISCONNECT_MIN_A.oneCircuit} unit="A" src="nec-feeders-outbuildings" />{' '}
            for one branch circuit, <Val v={DISCONNECT_MIN_A.twoCircuits} unit="A" src="nec-feeders-outbuildings" /> for
            two 2-wire branch circuits,{' '}
            <Val v={DISCONNECT_MIN_A.oneFamilyDwelling} unit="A" src="nec-feeders-outbuildings" />,{' '}
            {DISCONNECT_MIN_A.oneFamilyDwellingWires}-wire, for a one-family dwelling and{' '}
            <Val v={DISCONNECT_MIN_A.allOthers} unit="A" src="nec-feeders-outbuildings" /> for all others, and never
            less than the calculated load.
          </p>
          <Limits>
            <li>
              How deep to bury the run is under <SectionLink domain="nec-300-5-burial">Underground cover</SectionLink>.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-250-32">
          <p>
            Section 250.32 of the NEC (2023) covers grounding at a building supplied by a feeder or branch circuit. Its
            2023 text is read from NFPA&apos;s report of public inputs for the 2026 edition, where three submitters
            reprint 250.32(B)(1) as the 2023 edition prints it, each with a different proposed change marked, and a
            fourth reprints 250.32(A).
          </p>
          <SourceFacts s={section('nec-250-32')} />
          <p>
            Section 250.32(A) gives the building its own grounding electrode system, unless a single branch circuit with
            an equipment grounding conductor supplies it. Section 250.32(B)(1) runs the equipment grounding conductor
            with the feeder, connects it to the building&apos;s disconnecting means and electrodes, sizes it by Table
            250.122, and keeps the neutral from being connected to it or to the electrode at that building. Its
            Exception No. 1 lets a three-wire feeder installed under an earlier edition stay while three conditions
            hold.
          </p>
          <Limits>
            <li>Which electrodes make up the system, and how they are installed, are not covered yet.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-300-5-burial">
          <p>
            Table 300.5(A) of the NEC (2023) gives the minimum cover, in inches and millimeters, for underground wiring of up to 1000 V by
            wiring method and location. Three public inputs of the 2026 cycle reprint the published table and agree with each other and with
            NFPA&apos;s Second Revision SR-8551 of the 2023 cycle. Other public inputs reprint the rules on the warning ribbon (300.5(D)(3)),
            on sealing the conduit (300.5(G)) and on ground that moves (300.5(J)), and 340.10 on Type UF cable.
          </p>
          <SourceFacts s={section('nec-300-5-burial')} />
          <p>
            The{' '}
            <Link href="/guides/conduit-burial-depth" className={LINK}>
              burial depth guide
            </Link>{' '}
            shows all seven rows and five columns; EMT stands in the third column, with PVC. The garage subpanel calculator uses three of the
            columns and five of the rows. Cover is measured from the top of the cable, conductor or raceway to the top of finished grade,
            concrete or a similar cover (Note 1), and where a run fits two columns the lesser depth counts (Note 4).
          </p>
          <Limits>
            <li>
              Under a building the table asks for no depth, but the wires must be in a raceway there, or in Type MC or MI cable identified for
              direct burial.
            </li>
            <li>The 2026 edition numbers the table 300.7(A). Both of its drafts keep the depths.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-680-11-underground">
          <p data-src={NEC_680_11_DOMAIN}>
            Section 680.11(A) of the NEC (2023) lists <Num v={POOL_UNDERGROUND.methods.length} src={NEC_680_11_DOMAIN} /> wiring methods that suit the
            ground within <Val v={POOL_UNDERGROUND.withinFt} unit="ft" src={NEC_680_11_DOMAIN} /> of a pool&apos;s inside wall: six kinds of conduit, and
            jacketed Type MC cable listed for burial. The burial depth guide uses the list to say which cable stays away from a pool. It was read in
            NFPA&apos;s Second Draft for the 2023 edition.
          </p>
          <SourceFacts s={section('nec-680-11-underground')} />
          <Limits>
            <li>The section&apos;s other parts, and what Article 680 asks around hot tubs, were not read for this page.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mn-underground-checklist">
          <p>
            Minnesota&apos;s Department of Labor and Industry publishes an electrical inspection checklist for one-family dwellings under the
            2023 NEC. Items 075 to 079 state the burial rules in the department&apos;s own words. The burial depth guide takes one rule from
            it that the NFPA records we have read do not print whole: which conduit protects wires where they come up out of the ground.
          </p>
          <SourceFacts s={section('mn-underground-checklist')} />
          <Limits>
            <li>The checklist&apos;s own depths match Table 300.5(A), but it lists only the most common cases.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="phmsa-811">
          <p>
            The Pipeline and Hazardous Materials Safety Administration, part of the U.S. Department of Transportation, describes how to dig
            safely: a free call to 811 reaches the local one-call center, which has the utilities mark their buried lines. The burial depth
            guide cites it for that step.
          </p>
          <SourceFacts s={section('phmsa-811')} />
        </SourceSection>

        <SourceSection domain="nec-314-16-box-fill">
          <p>
            Section 314.16 of the NEC (2023) sets how much volume a box needs for what it holds: Table 314.16(B)(1) gives the
            volume for each conductor by size, 314.16(B)(1) to (B)(6) say what counts and how often, and Table 314.16(A) lists
            the volume of twenty-four standard metal boxes. The table rows and their footnote are read from public input 3972
            of the 2026 cycle, which reprints the 2023 table, and match First Revision 7727 of the 2023 cycle. The counting
            rules come from NFPA&apos;s revision records of the 2023 and 2026 cycles; the conductor and support fitting
            rules, which the 2023 cycle did not revise, from public input 1291, which reprints the 2020 text.
          </p>
          <SourceFacts s={section('nec-314-16-box-fill')} />
          <Limits>
            <li>The 2026 edition&apos;s changes to 314.16 are not used.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-ch9-fill">
          <p>
            Chapter 9 of the NEC (2023) limits how much of a conduit&apos;s cross section conductors may fill (Table 1 and its Notes), and
            Informative Annex C applies those limits, with the conduit areas of Table 4 and the conductor areas of Table 5 (Table 5A for
            compact stranding), to list the most conductors of one size in each trade size of thirteen raceway types. Annex C&apos;s Tables
            C.1 to C.13(A) are read from public input 1588 of the 2026 cycle, which CMP-8 filed from Tentative Interim Amendment 23-7 and
            which prints the whole 2023 annex; its revision marks touch only the cable tray tables, which the site does not use. Table 1
            and its Notes are read from First Revision 7763 of the 2026 First Draft, whose unmarked and struck text is the 2023 text.
          </p>
          <SourceFacts s={section('nec-ch9-fill')} />
          <Limits>
            <li>
              Table 5, the areas of insulated wire, stands in no NFPA record we have read; the site{' '}
              <a href={`#${fillAreasMethod.id}`} className={LINK}>
                works them back from the counts
              </a>
              .
            </li>
            <li>Two printing slips in the record, a missing dash on two RMC rows and a THHN label in the LFNC-C table, are read as the other tables print them.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-ch9-table4">
          <p>
            Table 4 of Chapter 9 gives the inside of each conduit by trade size. The site uses its column for more than two wires, the area
            that <Val v={FILL_PERCENT.overTwo} unit="%" src="nec-ch9-fill" /> of the inside makes, for EMT, rigid metal conduit, intermediate
            metal conduit and PVC of Schedule 40 and 80. EMT is read from First Revision 7626 of the 2023 cycle, the others from public inputs
            1875 to 1878 of the 2026 cycle.
          </p>
          <SourceFacts s={section('nec-ch9-table4')} />
          <Limits>
            <li>Trade sizes 5 and 6 of EMT and of intermediate metal conduit are left out: their printed areas and Annex C&apos;s counts do not agree.</li>
            <li>The table&apos;s rows for flexible, liquidtight and nonmetallic tubing were not read; their areas follow from the counts.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-steel-conduit">
          <p>
            Wheatland Tube&apos;s brochure lists the outside and inside diameters of EMT, rigid metal conduit and intermediate metal conduit, each
            made to its UL and ANSI standard. The conduit fill chart shows them in inches, and the drawings of cut conduits and trenches are to
            scale with them.
          </p>
          <SourceFacts s={section('mfr-steel-conduit')} />
          <Limits>
            <li>One maker&apos;s sheet. EMT&apos;s inside diameters equal Table 4&apos;s; rigid and intermediate metal conduit come very close to its areas.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-pvc-conduit">
          <p>
            JM Eagle&apos;s sheet lists the average outside and nominal inside diameters of Schedule 40 and Schedule 80 PVC conduit. The conduit
            fill chart shows them in inches, and the burial depth guide adds the outside diameter to the cover to get the depth of a trench.
          </p>
          <SourceFacts s={section('mfr-pvc-conduit')} />
          <Limits>
            <li>The NEC counts with a slightly smaller inside than these nominal ones.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-southwire-nm">
          <p>
            Southwire&apos;s specification 10028 lists the overall size of its copper NM-B cables. The conduit fill calculator takes the wider
            side, because a flat cable counts as a circle that wide. The wire color guide draws seven of the cables from the sheet, with the
            color of the jacket and the wires inside.
          </p>
          <SourceFacts s={section('mfr-southwire-nm')} />
          <Limits>
            <li>Nominal widths of one maker&apos;s cable. Measure another maker&apos;s and enter it by its width.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="utility-pge-063927">
          <p>
            Where a utility pulls its own cable to a house, its service rules set the conduit, not the NEC&apos;s fill tables. PG&amp;E&apos;s document
            063927 (Revision 28, July 2026) covers residential underground services in its territory: the applicant installs the conduit and PG&amp;E
            the cable, and Table 3 lists the conduit by the rating of the main panel. The site shows its rows from{' '}
            <Val v={PGE_ROWS[0].from_a} unit="A" src="utility-pge-063927" /> to{' '}
            <Val v={PGE_ROWS[PGE_ROWS.length - 1].to_a} unit="A" src="utility-pge-063927" />.
          </p>
          <SourceFacts s={section('utility-pge-063927')} />
          <Limits>
            <li>An example of one utility&apos;s rules. For a service of 75 ft or longer PG&amp;E asks to be contacted first.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="utility-idaho-power-conduit">
          <p>
            Idaho Power&apos;s conduit requirements for underground residential services (April 2026) name the conduit size by service rating on
            page 3, gray PVC of Schedule 40 or 80, and a larger one where the company directs it. The site quotes the two sizes.
          </p>
          <SourceFacts s={section('utility-idaho-power-conduit')} />
        </SourceSection>

        <SourceSection domain="utility-pse-1218">
          <p>
            Puget Sound Energy&apos;s Electric Service Handbook (form 1218, March 2026) gives one minimum for the service line conduit of a
            single-family house, in gray Schedule 40 PVC, whatever the run.
          </p>
          <SourceFacts s={section('utility-pse-1218')} />
        </SourceSection>

        <SourceSection domain="nec-338-se-cable">
          <p>
            Article 338 of the NEC (2023) covers service-entrance cable. The site uses six of its rules: what the bare conductor of Type SE
            cable may do in a feeder (338.10(B)(2)), how the cable is installed indoors and when insulation around it lowers its ampacity
            (338.10(B)(4)(a)), and that it may not run underground (338.12). They are read from public inputs to the 2026 edition that reprint
            the 2023 text, and checked against the First Revisions that NFPA&apos;s panel passed for 2023; no later revision of that cycle
            touched the article.
          </p>
          <SourceFacts s={section('nec-338-se-cable')} />
          <Limits>
            <li>The rules for the service conductors themselves, for cable run outdoors and for bending it are not shown.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-southwire-ser">
          <p>
            Southwire&apos;s specification 10041 (updated February 12, 2026) lists its aluminum Style SER cables with the size of the insulated
            conductors, the bare ground and the ampacity it takes from the 2023 Table 310.16. The site shows the ten cables with an insulated
            neutral. Each ampacity is compared with Table 310.16 and each ground with Table 250.122 when the site is built, and a difference
            stops the build. The breaker for a subpanel feeder comes from Table 240.6(A) and 240.4(B), the whole-dwelling rating from Table
            310.12.
          </p>
          <SourceFacts s={section('mfr-southwire-ser')} />
          <Limits>
            <li>One maker&apos;s list. Other makers may use a different ground for the same size, so read the cable you buy.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-551-rv-demand">
          <p>
            Part VI of Article 551 of the NEC (2023) covers RV parks: 551.71 sets the receptacles each site has and where they need GFCI
            protection, and 551.73 the load a park&apos;s feeders and service are calculated for, with Table 551.73(A)&apos;s demand factors
            by number of sites. Both are read from NFPA&apos;s public inputs and First Revisions for the 2026 edition: public input 3113
            strikes the whole 2023 section 551.73 to move it, public input 638 and First Revision 8591 print the same table, and First
            Revision 8657 prints the 2023 section 551.71 it rewrites.
          </p>
          <SourceFacts s={section('nec-551-rv-demand')} />
          <Limits>
            <li>The 2026 edition&apos;s rewrite of 551.71 is not used.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-well-pump">
          <p>
            Franklin Electric&apos;s AIM Manual (application, installation and maintenance of its 60 Hz submersible motors, 2026 edition) lists
            the longest copper cable for each motor at a 5 % voltage drop when the motor runs at its maximum nameplate amps, with the rule
            for 3 %, for aluminum and for shaded cells; the fuse and breaker sizes for each motor, both the NEC maximum and the size typical
            on submersibles; and the motors&apos; amps. The values are read from Franklin&apos;s own PDF, and the shaded cells from the
            fill of the table cells.
          </p>
          <SourceFacts s={section('mfr-well-pump')} />
          <Limits>
            <li>Only the 4-inch single-phase tables; the three-phase, 6-inch and 8-inch tables are not used.</li>
            <li>The amps are Franklin&apos;s standard motors without the &ldquo;G&rdquo; suffix; other series draw slightly different currents.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-spas">
          <p>
            Three hot tub makers&apos; 2026 documents give the circuit their hot tubs need: Hot Spring&apos;s pre-delivery instructions, Bullfrog&apos;s
            A Series owner&apos;s manual and Marquis&apos;s Elite owner&apos;s manual. Each names the breaker, the GFCI protection, the number of wires
            and copper wiring; Marquis also names the conductor sizes, and Marquis and Hot Spring the place of the disconnect.
          </p>
          <SourceFacts s={section('mfr-spas')} />
          <Limits>
            <li>Three makers&apos; current models only; other makers and older models may ask for something else.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-440-hvac">
          <p>
            Article 440 of the NEC covers air-conditioning and refrigerating equipment. The site reads three of its rules in the 2023 text that
            NFPA&apos;s public inputs for the 2026 edition reprint with the proposed changes marked: 440.4(B), the nameplate&apos;s minimum supply
            circuit conductor ampacity and maximum protective device; 440.14, the place of the disconnect; and Table 240.4(G), which sends
            air-conditioning circuit conductors to Parts III, IV and VI of Article 440. The motor-compressor limits of 440.22(A) are read from
            the 2023-cycle Second Draft and Eaton&apos;s reprint of the 2023 values, made with NFPA&apos;s permission.
          </p>
          <SourceFacts s={section('nec-440-hvac')} />
          <Limits>
            <li>The rules for working out an MCA or MOCP, and the room air conditioner rules, have not been checked against a source.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-hvac-specs">
          <p>
            Carrier&apos;s product data for its 26SCA5 air conditioners (Catalog No. 26SCA5-02PD, June 2025) and Amana&apos;s specification
            sheet for its ALXS3N air conditioners (SS-ALXS3N-R32, April 2025) give the MCA and MOCP of each size from 1.5 to 5 tons at 208/230 V
            single phase. Both ask for copper wire; Amana asks for time-delay fuses or HACR-type breakers. Carrier&apos;s coastal 26SCA5C sheet
            prints a higher MOCP for two sizes.
          </p>
          <SourceFacts s={section('mfr-hvac-specs')} />
          <Limits>
            <li>Two makers&apos; current models only; read the nameplate of the unit being installed.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-630-welders">
          <p>
            Article 630 of the NEC covers electric welders. The site reads three of its sections in the 2023 text: 630.12, the welder&apos;s and
            the conductors&apos; overcurrent limits, from the 2026 edition&apos;s Second Draft, whose revision shows the 2023 wording it replaces,
            and a public input that reprints 630.12(A); 630.8, GFCI protection for the receptacles in a welding area, from three public inputs
            that reprint it; and 630.13, the disconnect, from the 2023 edition&apos;s own Second Draft.
          </p>
          <SourceFacts s={section('nec-630-welders')} />
          <Limits>
            <li>
              The section that sets the ampacity of a welder&apos;s supply conductors is in no record of NFPA&apos;s last three revision cycles
              that the site has read, so no calculator applies it.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-welders">
          <p>
            Miller&apos;s owner&apos;s manuals for the Millermatic 211 PRO and Multimatic 215 PRO (April 2026), the Multimatic 220 AC/DC (July
            2023) and the Millermatic 211 (March 2016), and Lincoln Electric&apos;s operator&apos;s manuals for the POWER MIG 210 MP (May 2022) and
            the AC-225C (January 2010), each read from the maker&apos;s own site. Each has an electrical service guide: the supply current, the
            fuse or breaker, the smallest copper supply wire and, for Miller, the longest run and the NEC edition it follows.
          </p>
          <SourceFacts s={section('mfr-welders')} />
          <Limits>
            <li>Six machines; other welders&apos; manuals may ask for something else.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-cable-rules">
          <p>
            Section 334.80 of the NEC (2023) sets the ampacity of NM cable, and 310.15(E) says when a neutral counts as a
            current-carrying conductor. Both are read from NFPA&apos;s public inputs and First Revisions for the 2026
            edition, which reprint the 2023 text with the proposed changes marked.
          </p>
          <SourceFacts s={section('nec-cable-rules')} />
          <p>
            NM cable&apos;s ampacity may not exceed that of a{' '}
            <Val v={NM_CABLE.maxColumnC} unit="°C" src="nec-cable-rules" /> conductor. Its{' '}
            <Val v={NM_CABLE.correctionsFromC} unit="°C" src="nec-cable-rules" /> rating may be the starting point for
            temperature and bundling corrections, with the result held to the{' '}
            <Val v={NM_CABLE.maxColumnC} unit="°C" src="nec-cable-rules" /> value. A neutral that carries only the
            unbalanced current of its own circuit is not counted; the neutral of a 3-wire circuit taken from a 4-wire wye
            system is counted, and so is a wye neutral whose load is mostly nonlinear.
          </p>
          <Limits>
            <li>
              The ampacity rule for UF cable is not covered yet: no NFPA document for the 2026 edition reprints its 2023
              text.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-conductor-colors">
          <p>
            Sections 200.6 and 200.7 of the NEC (2023) say which wires may be white or gray, 250.119 which may be green or bare. The wire color
            guide takes from them how a neutral and a ground are marked by size, and when a cable&apos;s white wire may be hot. The text is read
            from public inputs 180, 3001 and 3643 of the 2026 cycle and compared with First Revisions 8029, 8200, 8275 and 8277 of the 2023 cycle.
          </p>
          <SourceFacts s={section('nec-conductor-colors')} />
          <Limits>
            <li>The other ways to mark a neutral, in mineral-insulated, aerial and photovoltaic cable and in fixture wire, are not shown.</li>
            <li>
              Section 250.119(A) has three exceptions for green: signal cable under 50 V ac or 60 V dc, cords without a ground, and traffic signals.
              The guide names the first two.
            </li>
            <li>The 2026 edition numbers 200.6 as 200.7, and 200.7 as 200.8. The site uses the 2023 numbers.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-phase-colors">
          <p>
            The NEC (2023) names no color for the hot wires of an ac circuit. Section 310.6(C) asks that nobody can take one for a neutral or a
            ground. Where a building has more than one voltage, 210.5(C)(1) and 215.12(C) ask that each hot wire is marked by phase and system,
            with the key posted at the panel or kept at hand. For dc branch circuits over 60 V, 210.5(C)(2) makes the smaller wires red for
            positive and black for negative. The exception in 230.41 allows a bare neutral in service cable. The rules are read from public
            inputs 141, 781, 782 and 3061 of the 2026 cycle and First Revision 8344 of the 2023 cycle.
          </p>
          <SourceFacts s={section('nec-phase-colors')} />
        </SourceSection>

        <SourceSection domain="nec-high-leg">
          <p>
            In a four-wire delta system one hot wire has a higher voltage to ground than the other two. Section 110.15 of the NEC (2023) has it
            marked orange or by other effective means, 230.56 asks the same at the service, and 408.3(E)(1) makes it phase B in panels. They are
            read from public inputs 85 and 755 and First Revision 8946 of the 2026 cycle; Second Revision 7619 prints the text of the 2026
            edition, which wants orange itself. The voltage is ours, from the triangle of the three windings:
          </p>
          <Formula src={HIGH_LEG_CALC}>
            V high leg = V line ÷ 2 × √3 = {HIGH_LEG_EXAMPLE.line} ÷ 2 × √3 = <Val v={HIGH_LEG_EXAMPLE.highLeg} unit="V" src={HIGH_LEG_CALC} format={{ fixed: 0 }} />
          </Formula>
          <SourceFacts s={section('nec-high-leg')} />
        </SourceSection>

        <SourceSection domain="nec-cord-colors">
          <p>
            Section 400.22 of the NEC says how a flexible cord shows its neutral: by white or gray insulation, by light blue in cords that come
            with an appliance, or by ridges, grooves or white stripes outside. Section 400.23 keeps green for the ground, but a two-wire cord
            whose insulation is also its jacket may be green and have none. Both are read in public inputs to the 2023 edition, which reprint the
            2020 text; neither draft of that edition changed them.
          </p>
          <SourceFacts s={section('nec-cord-colors')} />
          <Limits>
            <li>Section 400.22 allows further marks, such as a braid or tinned strands, which the site doesn&apos;t show.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="phase-color-owners">
          <p>
            Since the NEC names no phase colors, the site shows who does. We read {COUNT_WORDS[PHASE_OWNERS.length]} documents in December 2026: the
            guide specification of the Department of Defense (26 20 00), the specification of the Department of Veterans Affairs (26 05 19), the
            electrical codes of Chicago, Tucson and San Francisco, and the design rules of the University of Maryland and the University of
            Michigan. The{' '}
            <Link href="/guides/wire-color-code" className={LINK}>
              wire color guide
            </Link>{' '}
            links each of them beside its colors. What most of them agree on, black, red and blue at 120/208 V and brown, orange and yellow at
            277/480 V, it calls custom.
          </p>
          <SourceFacts s={section('phase-color-owners')} />
          <Limits>
            <li>They are examples, not a count of the country. Another city or owner may ask for other colors.</li>
            <li>Chicago lists its colors without saying which phase is which.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="niosh-2009-113">
          <p>
            The National Institute for Occupational Safety and Health wrote this manual for students of the electrical trades. The wire color
            guide takes from it the voltage of the black, red and white wires in most houses, the usual colors, and the account of a maintenance
            man killed by a white wire that was hot.
          </p>
          <SourceFacts s={section('niosh-2009-113')} />
        </SourceSection>

        <SourceSection domain="uh-switch-wiring">
          <p>
            A free textbook of the University of Hawaiʻi Maui College shows how outlets and switches are wired, wire by wire. The wire color
            guide takes from it which wire goes to which screw, and the colors of travelers and of a switch loop.
          </p>
          <SourceFacts s={section('uh-switch-wiring')} />
          <Limits>
            <li>It teaches the usual way, not a rule. The wires in an old box may have other colors.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="osha-1910-304">
          <p>
            OSHA&apos;s rule for the wiring of workplaces asks that the neutral and the ground can each be told from every other wire. It names no
            color, and the wire color guide cites it for that.
          </p>
          <SourceFacts s={section('osha-1910-304')} />
        </SourceSection>

        <SourceSection domain="esfi-test-wires">
          <p>
            The workbook of the Electrical Safety Foundation International gives the order in which to test the wires in a box once the breaker
            is off. The wire color guide repeats it. The copy linked here is kept by New Jersey&apos;s Department of Community Affairs.
          </p>
          <SourceFacts s={section('esfi-test-wires')} />
        </SourceSection>

        <SourceSection domain="iet-cord-colors">
          <p>
            The Institution of Engineering and Technology, which publishes the wiring rules of the United Kingdom, tells the history of wire
            colors there. The wire color guide takes from it the colors of appliance leads since 1969: brown live, blue neutral, green and yellow
            ground.
          </p>
          <SourceFacts s={section('iet-cord-colors')} />
        </SourceSection>

        <SourceSection domain="nema-nm-jackets">
          <p>
            Bulletin 94 of the National Electrical Manufacturers Association records the jacket colors that makers of NM-B cable have used since
            2001: white for 14 AWG, yellow for 12 AWG, orange for 10 AWG, and no set color from 8 AWG up. It says that neither the NEC nor
            UL 719 requires them, and that the printed legend tells the size.
          </p>
          <SourceFacts s={section('nema-nm-jackets')} />
        </SourceSection>

        <SourceSection domain="mfr-cerrowire-nm">
          <p>
            Cerrowire&apos;s product page names the jacket color of each of its NM-B cables. It is the second maker, beside Southwire, whose
            cables with three insulated wires have colors of their own.
          </p>
          <SourceFacts s={section('mfr-cerrowire-nm')} />
          <Limits>
            <li>Cerrowire calls its 14/3 light blue. Other makers may use other colors for cable with three insulated wires.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-625-ev">
          <p>
            Article 625 of the NEC (2023) covers the circuit of an electric vehicle charger. Its sections 625.40 to 625.44
            and 625.54 are read from NFPA&apos;s public inputs and First Revisions for the 2026 edition, which reprint the
            2023 text with the proposed changes marked; each section is in two inputs from different submitters, filed in
            2023 against the issued edition.
          </p>
          <SourceFacts s={section('nec-625-ev')} />
          <p>
            A charger above <Val v={INDIVIDUAL_CIRCUIT.aboveA} unit="A" src="nec-625-ev" /> or{' '}
            <Val v={INDIVIDUAL_CIRCUIT.aboveV} unit="V" src="nec-625-ev" /> gets its own branch circuit (625.40). Charging is a
            continuous load (625.42), and the breaker is at least <Val v={EV_OCPD_PERCENT} unit="%" src="nec-625-ev" /> of the
            charger&apos;s maximum load (625.41). A charger rated above <Val v={DISCONNECT_ABOVE.a} unit="A" src="nec-625-ev" />{' '}
            or <Val v={DISCONNECT_ABOVE.voltsToGround} unit="V" src="nec-625-ev" /> to ground needs a lockable disconnect
            (625.43). Section 625.44 lists the receptacles a charger may plug into, and 625.54 requires GFCI protection for
            every receptacle installed for EV charging.
          </p>
          <Limits>
            <li>The 2023 text only. Charging stations with several chargers, bidirectional charging and wireless charging are not covered.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-evse">
          <p>
            The installation instructions of three Level 2 chargers: {TESLA.maker}&apos;s Wall Connector, {CHARGEPOINT.maker}
            &apos;s {CHARGEPOINT.model} and {EMPORIA.maker}&apos;s {EMPORIA.model}. Each gives the breaker for each output
            setting, the largest wire its terminals take and whether it may plug into a receptacle; Tesla also gives the
            least wire size at full power for a breaker rated 60 °C and one rated 75 °C.
          </p>
          <SourceFacts s={section('mfr-evse')} href={TESLA.url} />
          <Limits>
            <li>Each value belongs to that maker&apos;s chargers and documents; none is used as a rule for others.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="irs-30c-credit">
          <p>
            The IRS page on the alternative fuel vehicle refueling property credit, which gives the dates of the credit for
            a charger at a home.
          </p>
          <SourceFacts s={section('irs-30c-credit')} />
        </SourceSection>

        <SourceSection domain="nec-220-load-calcs">
          <p>
            Article 220 of the NEC (2023) sets the load calculation for a dwelling: the standard method&apos;s unit loads
            and demand factors, from 220.41 to 220.61, and the optional method of 220.82. The values were read from NFPA
            Public Input 4311, which reproduces the 2023 text under the Article 120 numbers it proposed; the site maps
            them back to Article 220.
          </p>
          <SourceFacts s={section('nec-220-load-calcs')} />
          <p>
            The values the calculator uses: {LV(LS.vaPerFt2, 'VA')} per ft² of floor area; {LV(LS.smallApplianceCircuitVa, 'VA')}{' '}
            for each small-appliance and laundry circuit; Table 220.45&apos;s first {LV(L_FIRST.upToVa, 'VA')} at{' '}
            {LV(L_FIRST.pct, '%')}, up to {LV(L_SECOND.upToVa, 'VA')} at {LV(L_SECOND.pct, '%')} and the rest at{' '}
            {LV(L_REST.pct, '%')}; Table 220.55&apos;s Column C and its Note 1, which adds {LV(TABLE_220_55.note1.pctPerKw, '%')}{' '}
            for each kW, or major fraction of one, over {LV(TABLE_220_55.note1.fromKw, 'kW')}, up to{' '}
            {LV(TABLE_220_55.note1.maxKw, 'kW')}; and the percents of 220.51, 220.53, 220.54, 220.57, 220.60 and 220.82
            listed above.
          </p>
          <Limits>
            <li>
              The numbers of the last two notes to Table 220.55 were inferred from their order, so the site cites those
              notes without a number.
            </li>
            <li>The 2026 edition moved these rules to Article 120; its values have not been verified here.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-dryer-range">
          <p>
            Installation instructions that ranges and dryers ship with. The range calculator quotes two: Whirlpool&apos;s
            freestanding electric range manual {WHIRLPOOL_RANGE.doc} (the same kW table as its earlier W10403811C and
            W10575959A), which gives the circuit for each band of range ratings, the cords and receptacles and the
            direct-wire sizes, and Frigidaire&apos;s 40-inch electric range instructions {FRIGIDAIRE_RANGE.doc}. The dryer
            calculator quotes Whirlpool&apos;s electric dryer instructions {WHIRLPOOL_DRYER.doc}, GE&apos;s {GE_DRYER.doc} and
            GE&apos;s {GE_DBLR333EE.model} spec sheet: the circuit, the cord, the conductors and the ratings.
          </p>
          <SourceFacts s={section('mfr-dryer-range')} href={WHIRLPOOL_RANGE.url} />
          <Limits>
            <li>Each value belongs to that maker&apos;s appliances and documents; none is used as a rule for others.</li>
            <li>The calculator asks for the circuit rating; it shows the Whirlpool band only as an example.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nema-receptacle-configs">
          <p>
            The ratings, poles and wires of NEMA straight-blade receptacles, {NEMA_CONFIGS.length} configurations in all,
            read from Hubbell and Leviton device sheets that state compliance with NEMA WD 6. The standard itself is sold
            through ANSI and was not read.
          </p>
          <SourceFacts s={section('nema-receptacle-configs')} />
          <Limits>
            <li>Only the configurations in the file; a configuration not in it is not named on the site.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-2023-rule-excerpts">
          <p>
            Single sections of the 2023 NEC that the site cites, read from Leviton&apos;s Captain Code 2023 pages, which
            reprint them with NFPA&apos;s permission. The range and dryer calculators cite 210.8(D): GFCI protection for the
            branch circuit or outlet that supplies an electric range, a wall-mounted oven, a counter-mounted cooking unit or
            a clothes dryer. The horsepower to amps calculator cites 430.6(A): the full-load current tables, not the
            nameplate current, for a motor&apos;s conductor ampacity, switch ratings and short-circuit and ground-fault
            protection, and the nameplate current for its separate overload protection. The EV charger guide cites
            210.8(F), as amended by Tentative Interim Amendment 23-3: GFCI protection for outdoor outlets at a dwelling on
            single-phase branch circuits rated <Val v={OUTDOOR_GFCI.maxVoltsToGround} unit="V" src="nec-2023-rule-excerpts" /> or
            less to ground and <Val v={OUTDOOR_GFCI.maxA} unit="A" src="nec-2023-rule-excerpts" /> or less.
          </p>
          <SourceFacts s={section('nec-2023-rule-excerpts')} />
          <Limits>
            <li>Only the sections that source covers; state adoptions can amend them.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-430-flc">
          <p data-src="nec-430-flc">
            NEC 2023 Tables 430.247 to 430.250 list a motor&apos;s full-load current by horsepower and rated voltage: DC,
            single-phase, two-phase and three-phase motors. The values were read from NFPA&apos;s 2023-cycle Second Draft
            (SR-7559 changed the titles and notes only) and from Eaton&apos;s 2023 reprint, which carries NFPA&apos;s
            permission; Table 430.250&apos;s rows up to {HP_EATON_LAST} hp match that reprint cell for cell, and every other
            cell was confirmed twice against the Second Draft. The tables&apos; notes give the columns for system voltages:{' '}
            {HP_THREE_SYSTEMS}.
          </p>
          <SourceFacts s={section('nec-430-flc')} />
          <Limits>
            <li>Only the induction motor columns of Table 430.250; the synchronous motor columns are not used.</li>
            <li>Table 430.250&apos;s footnote for synchronous motors at other power factors is not used.</li>
            <li>Two-phase motors (Table 430.249) are in the file but not offered: a 120/240 V supply is single-phase.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-2017-430-22">
          <p data-src="nec-2017-430-22">
            The 2017 edition asks that the conductors of a single motor in continuous duty carry at least{' '}
            <Val v={MOTOR_CONDUCTOR.pct} unit="%" src={MOTOR_CONDUCTOR.domain} /> of the full-load current of the tables above. The{' '}
            <Link href="/guides/three-phase-voltage-drop" className={LINK}>
              three-phase voltage drop guide
            </Link>{' '}
            sizes its motor feeders that way.
          </p>
          <SourceFacts s={section('nec-2017-430-22')} />
          <Limits>
            <li>
              NFPA&apos;s own text of the section was not read in a later edition, so the page names the 2017 one. What newer papers say is under{' '}
              <SectionLink domain="nec-430-circuits">Motor circuits, NEC 2023</SectionLink>.
            </li>
            <li>Its rules for other duty cycles, multispeed and wye-start motors are not used.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-430-circuits">
          <p data-src={MOTOR_DOMAIN}>
            The practice test sizes a motor circuit in three steps. The conductors carry at least <Val v={MOTOR_WIRE.percent} unit="%" src={MOTOR_DOMAIN} /> of the motor&apos;s current in the NEC tables (430.22). The overload
            device is set at up to <Val v={MOTOR_OVERLOAD.percent} unit="%" src={MOTOR_DOMAIN} /> of the current on the nameplate where the service factor is {MOTOR_OVERLOAD.serviceFactor} or more or the temperature rise{' '}
            <Val v={MOTOR_OVERLOAD.riseC} unit="°C" src={MOTOR_DOMAIN} /> or less, and at up to <Val v={MOTOR_OVERLOAD.otherPercent} unit="%" src={MOTOR_DOMAIN} /> for other motors (430.32(A)(1)). The breaker follows Table 430.52(C)(1), and
            where its value is not a standard rating the next higher one is allowed.
          </p>
          <p>
            The breaker rule is read from public inputs to the 2026 edition, which reprint the 2023 text. For 430.22 and 430.32(A)(1) we read the 2017 edition and two articles that EC&amp;M wrote on the 2023 code; none of NFPA&apos;s
            drafts of 2023 and none of its public inputs for 2026 touches the percentages.
          </p>
          <SourceFacts s={section('nec-430-circuits')} />
          <Limits>
            <li>Other duty cycles, multispeed motors and wye-start motors are not used.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-outlet-rules">
          <p data-src="nec-outlet-rules">
            In the living rooms, bedrooms and other rooms the section lists, no point along a wall is more than <Val v={WALL_RECEPTACLES.v.max_ft_from_receptacle} unit="ft" src="nec-outlet-rules" /> from a receptacle (210.52(A)(1)). Along a kitchen countertop the limit is{' '}
            <Val v={COUNTERTOP_RECEPTACLES.v.max_in_from_receptacle} unit="inches" src="nec-outlet-rules" /> (210.52(C)(1)). A home has at least two <Val v={SMALL_APPLIANCE_CIRCUITS.v.amps} unit="A" src="nec-outlet-rules" />{' '}
            small-appliance circuits (210.11(C)(1)), and a receptacle outside the small-appliance and laundry circuits counts for <Val v={RECEPTACLE_LOAD.v.va_per_yoke} unit="VA" src="nec-outlet-rules" /> per yoke (220.14(I)). Section
            210.8(A) names the places in a home where a receptacle needs ground-fault protection.
          </p>
          <SourceFacts s={section('nec-outlet-rules')} />
        </SourceSection>

        <SourceSection domain="nec-working-space">
          <p data-src="nec-working-space">
            Section 110.26(A) keeps a space clear in front of equipment that someone may work on while it is live. It is as wide as the equipment and at least <Val v={WORKING_WIDTH.v.min_in} unit="inches" src="nec-working-space" />, and as
            high as the equipment and at least <Val v={WORKING_HEIGHT.v.min_ft} unit="ft" src="nec-working-space" />. How deep it is depends on the voltage to ground and on what stands across from it: from 151 to 600 V it is{' '}
            <Val v={DEPTH_1} unit="ft" src="nec-working-space" /> with nothing live or grounded there, <Val v={DEPTH_2} unit="ft" src="nec-working-space" /> with grounded parts and <Val v={DEPTH_3} unit="ft" src="nec-working-space" /> with
            live ones.
          </p>
          <p data-src="nec-working-space">
            Article 100 gives two definitions the test asks about. Equipment is in sight when it can be seen and is not more than <Val v={IN_SIGHT.v.max_ft} unit="ft" src="nec-working-space" /> away. A load is continuous when its maximum
            current is expected to last {CONTINUOUS_LOAD.v.hours} hours or more.
          </p>
          <SourceFacts s={section('nec-working-space')} />
        </SourceSection>

        <SourceSection domain="nec-ground-rods">
          <p data-src="nec-ground-rods">
            A ground rod has at least <Val v={ROD_DEPTH.v.min_ft} unit="ft" src="nec-ground-rods" /> of its length in the soil (250.53(A)(4)). A single rod gets a second electrode unless it measures{' '}
            <Val v={ROD_RESISTANCE.v.max_ohms} unit="Ω" src="nec-ground-rods" /> or less (250.53(A)(2)), and two rods stand at least <Val v={ROD_SPACING.v.min_ft} unit="ft" src="nec-ground-rods" /> apart (250.53(A)(3)). The wire that
            goes only to rods need not be larger than <Size s={ROD_WIRE.v.max_cu} /> copper (250.66(A)), the one that goes only to a footing not larger than <Size s={FOOTING_WIRE.v.max_cu} /> copper (250.66(B)).
          </p>
          <SourceFacts s={section('nec-ground-rods')} />
          <Limits>
            <li>
              The ground wire calculator reads the size of the wire to the electrodes from Table 250.66 (see <SectionLink domain="nec-250-grounding">Ground wire sizes</SectionLink>) and leaves these two exceptions out for now.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-nm-support">
          <p data-src="nec-nm-support">
            Section 334.30 has NM cable fastened every <Val v={NM_SUPPORT.v.every_ft} unit="ft" src="nec-nm-support" /> or less and within <Val v={NM_SUPPORT.v.from_box_in} unit="inches" src="nec-nm-support" /> of each box or fitting.
          </p>
          <SourceFacts s={section('nec-nm-support')} />
        </SourceSection>

        <SourceSection domain="nec-emt-pull-box">
          <p data-src="nec-emt-pull-box">
            Section 358.30(A) has EMT fastened every <Val v={EMT_SUPPORT.v.every_ft} unit="ft" src="nec-emt-pull-box" /> or less and within <Val v={EMT_SUPPORT.v.from_box_ft} unit="ft" src="nec-emt-pull-box" /> of each box. In a box
            where conductors of <Size s={ANGLE_PULL.v.min_awg} /> or larger turn a corner, the distance from a conduit to the opposite wall is at least {ANGLE_PULL.v.times} times the trade size of the largest one in the row, plus the
            sizes of the others in that row (314.28(A)(2)).
          </p>
          <SourceFacts s={section('nec-emt-pull-box')} />
          <Limits>
            <li>The rule for straight pulls was not read in 2023 wording, so the test has no question on it.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-wiring-holes">
          <p data-src="nec-wiring-holes">
            A hole for a cable in a stud or joist keeps <Val v={BORED_HOLE.v.min_in} unit="inches" src="nec-wiring-holes" format={{ fixed: 2 }} /> to the edge of the wood, or a steel plate covers it (300.4(A)(1)). At a box at least{' '}
            <Val v={FREE_CONDUCTOR.v.min_in} unit="inches" src="nec-wiring-holes" /> of each wire stay free, measured from where it leaves its cable or conduit (300.14).
          </p>
          <SourceFacts s={section('nec-wiring-holes')} />
        </SourceSection>

        <SourceSection domain="nec-service-taps">
          <p data-src="nec-service-taps">
            Overhead service conductors hang at least <Val v={SERVICE_DROP.v.walk_ft} unit="ft" src="nec-service-taps" /> above a walk, <Val v={SERVICE_DROP.v.drive_ft} unit="ft" src="nec-service-taps" /> above a driveway or yard and{' '}
            <Val v={SERVICE_DROP.v.truck_ft} unit="ft" src="nec-service-taps" /> above a street, each up to a voltage to ground that 230.24(B) sets. A feeder tap of up to <Val v={TAP_10_FT.v.max_ft} unit="ft" src="nec-service-taps" />{' '}
            carries its load and the rating of the equipment it ends in and, where it leaves its enclosure, at least one-tenth of the rating of the breaker or fuse ahead of it (240.21(B)(1)).
          </p>
          <SourceFacts s={section('nec-service-taps')} />
          <Limits>
            <li>Longer feeder taps are not used: no clean 2023 wording was read.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nec-transformer-switch">
          <p data-src="nec-transformer-switch">
            Table 450.3(B) limits the breaker or fuse of a transformer. With protection on the primary side alone it is <Val v={TRANSFORMER_PRIMARY.v.primary_only.from_9A} unit="%" src="nec-transformer-switch" /> of a rated current of 9 A or
            more, with the next higher standard rating allowed, and <Val v={TRANSFORMER_PRIMARY.v.primary_only.under_9A} unit="%" src="nec-transformer-switch" /> below that. The handle of a switch, or of a breaker used as one, is at most{' '}
            <span className="whitespace-nowrap">
              <Val v={SWITCH_HEIGHT.v.max_ft} unit="ft" src="nec-transformer-switch" /> <Val v={SWITCH_HEIGHT.v.max_in} unit="in" src="nec-transformer-switch" />
            </span>{' '}
            above the floor in its highest position (404.8(A)).
          </p>
          <SourceFacts s={section('nec-transformer-switch')} />
        </SourceSection>

        <SourceSection domain="nec-appliance-circuits">
          <p data-src="nec-appliance-circuits">
            The circuit of a storage water heater of up to {WATER_HEATER.v.max_gal} gallons is sized at <Val v={WATER_HEATER.v.percent} unit="%" src="nec-appliance-circuits" /> of its rating (422.13), and that of fixed electric heating at{' '}
            <Val v={SPACE_HEAT.v.percent} unit="%" src="nec-appliance-circuits" /> of the heaters and their motors (424.4(B)).
          </p>
          <SourceFacts s={section('nec-appliance-circuits')} />
        </SourceSection>

        <SourceSection domain="state-exam-bulletins">
          <p>
            For {STATE_EXAMS.length} states we opened the exam bulletin or the licensing page and noted the questions, the time, the passing score and the edition of the NEC. Where an exam has two parts, the practice test page adds up their
            questions and minutes. Each state&apos;s name{' '}
            <Link href="/guides/electrician-practice-test" className={LINK}>
              in its table
            </Link>{' '}
            links the paper the row comes from.
          </p>
          <SourceFacts s={section('state-exam-bulletins')} />
          <Limits>
            <li>States and exam companies change these papers without notice. We read them again twice a year.</li>
            <li>For the other states we found no current paper of the state that gives the questions, the time and the passing score together, or two papers that disagree (Idaho).</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="tdlr-exam-results">
          <p data-src="tdlr-exam-results">
            Texas reports to its advisory board how many tries at each part of the journeyman exam pass, and the average score per topic of people who sit it for the first time. From September 2025 to March 2026 there were{' '}
            <Num v={TEXAS_PASS.calculations.attempts} src="tdlr-exam-results" /> tries at the calculations part. The percentage we show for a topic is its average score divided by its number of scored questions; the lowest is{' '}
            {HARDEST_TOPIC.topic}, <Num v={HARDEST_TOPIC.mean} src="tdlr-exam-results" /> of {HARDEST_TOPIC.max}.
          </p>
          <SourceFacts s={section('tdlr-exam-results')} />
        </SourceSection>

        <SourceSection domain="dir-exam-results">
          <p data-src="dir-exam-results">
            California published the results of its general electrician exam for {CALIFORNIA_PASS.year}, with first tries and repeats apart. We found no report for a later year.
          </p>
          <SourceFacts s={section('dir-exam-results')} />
        </SourceSection>

        <SourceSection domain="eia-power-glossary">
          <p>
            The U.S. Energy Information Administration&apos;s glossary defines the powers the calculators work with.
            Apparent power is volts times amperes, in volt-amperes. It splits into real power, the part that does work,
            in watts, and reactive power, which does none and which motors and other magnetic equipment need, in vars.
            Power factor is real power divided by apparent power, so it is at most 1.
          </p>
          <SourceFacts s={section('eia-power-glossary')} />
          <p>With P the real power, S the apparent power, V the voltage and PF the power factor:</p>
          <Formulas
            src="calc:power"
            rows={[
              ['Power factor', 'PF = P ÷ S'],
              ['Apparent power', 'S = P ÷ PF'],
              ['Current, single-phase AC', 'I = P ÷ (V × PF)'],
              ['Current from S, single-phase', 'I = S ÷ V'],
            ]}
          />
          <Limits>
            <li>The calculators use the power factor you enter; none measures or estimates it.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="doe-motor-load-efficiency">
          <p data-src="doe-motor-load-efficiency">
            The U.S. Department of Energy&apos;s Motor Challenge fact sheet on motor load and efficiency gives the power of
            a three-phase load as V × I × PF × √3 ÷ 1000 kilowatts, V being the voltage between two lines and I the
            current in one line, and works it on a measured motor: <Val v={DOE_MOTOR.volts} unit="V" src="doe-motor-load-efficiency" />,{' '}
            <Val v={DOE_MOTOR.amps} unit="A" src="doe-motor-load-efficiency" /> and a power factor of {DOE_MOTOR.pf} give{' '}
            <Val v={DOE_MOTOR.printedKw} unit="kW" src="doe-motor-load-efficiency" />.
          </p>
          <p data-src="doe-motor-load-efficiency">
            The{' '}
            <Link href="/calculators/horsepower-to-amps-calculator" className={LINK}>
              horsepower to amps calculator
            </Link>{' '}
            quotes the sheet on horsepower and efficiency: a motor of a given rated horsepower is expected to deliver that
            power in mechanical form, and its efficiency is the ratio of its useful power output to its total power input.
          </p>
          <SourceFacts s={section('doe-motor-load-efficiency')} />
          <Formulas
            src="calc:power"
            rows={[
              ['Three-phase real power', 'P = √3 × V × I × PF'],
              ['Current, three-phase AC', 'I = P ÷ (√3 × V × PF)'],
            ]}
          />
          <p>
            The{' '}
            <Link href="/calculators/three-phase-calculator" className={LINK}>
              three-phase calculator
            </Link>{' '}
            solves it for whichever value you leave out, and the{' '}
            <Link href="/calculators/voltage-drop-calculator" className={LINK}>
              voltage drop calculator
            </Link>{' '}
            uses it to turn a three-phase load in watts into a current.
          </p>
          <Limits>
            <li>A balanced load: the same current in all three lines, with sinusoidal voltage and current.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mit-polyphase-networks">
          <p data-src="mit-polyphase-networks">
            MIT&apos;s course notes on polyphase networks (6.061, J. L. Kirtley Jr.) show that in a balanced three-phase
            system the voltage between two lines is √3 times the voltage from a line to neutral, and that three-phase
            power, 3 × V(line to neutral) × I, is the same as √3 × V(line to line) × I. The nominal wye systems bear it
            out:{' '}
            {TP_WYE_SYSTEMS.map((w, k) => (
              <span key={w.lineVolts} data-src="us-nominal-voltages">
                {k > 0 && ' and '}
                {w.lineVolts}Y/{w.neutralVolts} V
              </span>
            ))}
            .
          </p>
          <SourceFacts s={section('mit-polyphase-networks')} />
          <Formulas
            src="calc:power"
            rows={[
              ['Apparent power, three-phase', 'S = √3 × V × I'],
              ['Line to neutral, wye', 'V(line to neutral) = V(line to line) ÷ √3'],
            ]}
          />
          <Limits>
            <li>
              The three-phase calculator names a line-to-neutral voltage only at{' '}
              {TP_WYE_SYSTEMS.map((w, k) => (
                <span key={w.lineVolts}>
                  {k > 0 && ' and '}
                  <Val v={w.lineVolts} unit="V" src="us-nominal-voltages" />
                </span>
              ))}
              , the wye systems among the nominal voltages.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain="doe-power-factor-cost">
          <p data-src="doe-power-factor-cost">
            The U.S. Department of Energy&apos;s Motor Challenge fact sheet on power factor cost draws real, reactive and
            apparent power as a right triangle, reactive power at 90° to real power, and shows a capacitor bank taking over
            reactive power so the apparent power and the current fall: <Val v={DOE_PF.kw} unit="kW" src="doe-power-factor-cost" /> at{' '}
            <Val v={DOE_PF.kva} unit="kVA" src="doe-power-factor-cost" />, raised to a power factor of {DOE_PF.to}.
          </p>
          <SourceFacts s={section('doe-power-factor-cost')} />
          <Formulas
            src="calc:power"
            rows={[
              ['Reactive power', 'Q = √(S² − P²)'],
              ['Capacitor bank', 'Qc = Q before − Q after, at the same P'],
              ['Current after', 'I′ = I × PF ÷ PF′'],
            ]}
          />
          <Limits>
            <li>
              The sheet gives its capacitor in kW; capacitors are rated in kVAR, and the sheet&apos;s own figures give{' '}
              <Val v={DOE_PF_KVAR} unit="kVAR" src="calc:power" format={{ sig: 4 }} />.
            </li>
            <li>The capacitor bank&apos;s own protection and switching are outside the calculator.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="doe-electrical-science">
          <p data-src="doe-electrical-science">
            The Department of Energy&apos;s Fundamentals Handbook on electrical science gives the laws the pages rest on: voltage is current times
            resistance, power is current times voltage, the current is the same at every point of a series circuit, and the voltage drops around a
            circuit add up to the voltage applied. In a parallel circuit every branch has the same voltage, the branch currents add up, and the resistors
            together have less resistance than the smallest of them.
          </p>
          <SourceFacts s={section('doe-electrical-science')} />
          <Formulas
            src="calc:resistor-circuits"
            rows={[
              ['Series', 'R = R1 + R2 + …, I = V ÷ R, drop = I × R1'],
              ['Parallel', '1 ÷ R = 1 ÷ R1 + 1 ÷ R2 + …, I1 = V ÷ R1'],
              ['Divider', 'output = V × R2 ÷ (R1 + R2)'],
              ['Dropping resistor', 'R = (supply − load voltage) ÷ load current'],
              ['Heat', 'P = V × I'],
            ]}
          />
          <p>
            The{' '}
            <Link href="/calculators/resistor-voltage-drop-calculator" className={LINK}>
              resistor calculator
            </Link>{' '}
            works these out for ideal wires and shows three significant figures, volts from <Val v={1} unit="V" src="calc:resistor-circuits" /> up with two
            decimals.
          </p>
        </SourceSection>

        <SourceSection domain="doe-test-instruments">
          <p data-src="doe-test-instruments">
            The fourth volume of the same handbook says how meters are connected, a voltmeter in parallel with what it measures and an ammeter in series
            with the circuit, and works out how much a voltmeter&apos;s own resistance lowers its reading.
          </p>
          <SourceFacts s={section('doe-test-instruments')} />
        </SourceSection>

        <SourceSection domain="e-series">
          <p data-src="e-series">
            Resistors are made in the values of a few standard series. Vishay&apos;s table lists the E24 series, the one for resistors of{' '}
            <Val v={E24_TOLERANCES_PCT[0]} unit="%" src="e-series" /> and <Val v={E24_TOLERANCES_PCT[1]} unit="%" src="e-series" /> tolerance, with{' '}
            <Num v={E24.length} src="e-series" /> values in each power of ten; the resistor calculator names the two next to its answer.
          </p>
          <SourceFacts s={section('e-series')} />
        </SourceSection>

        <SourceSection domain="doe-motor-voltage">
          <p data-src={MOTOR_VOLTAGE_DOMAIN}>
            The department&apos;s tip sheet on off-design voltages tabulates what a general-purpose motor does at{' '}
            <Val v={MOTOR_UNDERVOLTAGE.atPct} unit="%" src={MOTOR_VOLTAGE_DOMAIN} /> of its nameplate voltage: {MOTOR_UNDERVOLTAGE.currentFrom} to{' '}
            <Val v={MOTOR_UNDERVOLTAGE.currentTo} unit="%" src={MOTOR_VOLTAGE_DOMAIN} /> more full-load current and{' '}
            <Val v={MOTOR_UNDERVOLTAGE.torqueLoss} unit="%" src={MOTOR_VOLTAGE_DOMAIN} /> less torque.
          </p>
          <SourceFacts s={section('doe-motor-voltage')} />
        </SourceSection>

        <SourceSection domain="nist-sp330-si-units">
          <p>
            NIST Special Publication 330, the U.S. edition of the International System of Units, defines the volt as a watt
            per ampere and the ohm as a volt per ampere (Table 4). A watt is therefore a volt times an ampere, and on DC
            the current is the power divided by the voltage.
          </p>
          <SourceFacts s={section('nist-sp330-si-units')} />
          <Formulas src="calc:power" rows={[['Current, DC', 'I = P ÷ V']]} />
          <p>
            The{' '}
            <Link href="/calculators/ohms-law-calculator" className={LINK}>
              Ohm&apos;s law calculator
            </Link>{' '}
            works out the other two of voltage, current, resistance and power from any two you enter:
          </p>
          <Formulas
            src="calc:ohms-law"
            rows={[
              ["Ohm's law", 'V = I × R'],
              ['Power', 'P = V × I = I² × R = V² ÷ R'],
            ]}
          />
          <Limits>
            <li>Ohm&apos;s law here is for DC, or AC with a purely resistive load; the resistance is taken as constant.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="mfr-water-heaters">
          <p data-src="mfr-water-heaters">
            Rheem&apos;s and A.O. Smith&apos;s documents for their <Val v={240} unit="V" src="mfr-water-heaters" /> electric water heaters with
            two <Val v={4500} unit="W" src="mfr-water-heaters" /> elements wire the elements so only one heats at a time. The watts to amps
            calculator uses this to show why such a heater draws the current of one element; the current itself is calculated.
          </p>
          <SourceFacts s={section('mfr-water-heaters')} />
        </SourceSection>

        <SourceSection domain="us-nominal-voltages">
          <p data-src="us-nominal-voltages">
            North Carolina Utilities Commission Rule R8-17 has utilities use a nominal voltage from ANSI C84.1, the national
            standard for system voltages, and lists them. At the low voltages buildings use: {NOMINAL_SINGLE_PHASE.join(' and ')}{' '}
            V single-phase; {NOMINAL_THREE_PHASE.slice(0, -1).join(', ')} and {NOMINAL_THREE_PHASE[NOMINAL_THREE_PHASE.length - 1]} V
            three-phase. ANSI C84.1 itself is sold, not published openly, so the rule is the public record the calculators cite.
          </p>
          <SourceFacts s={section('us-nominal-voltages')} />
          <p data-src="us-nominal-voltages">
            The{' '}
            <Link href="/calculators/voltage-drop-calculator" className={LINK}>
              voltage drop calculator
            </Link>{' '}
            offers {NEC_QUICK_VOLTS.three.join(', ')} V line to line as quick choices on three-phase, and {NEC_QUICK_VOLTS.single.join(', ')} V as
            quick choices on single-phase: each is a voltage one of these systems names, line to line or line to neutral.
            The{' '}
            <Link href="/calculators/three-phase-calculator" className={LINK}>
              three-phase calculator
            </Link>{' '}
            offers the same three-phase voltages as buttons and takes any other you type. The{' '}
            <Link href="/calculators/wire-size-calculator" className={LINK}>
              wire size calculator
            </Link>{' '}
            offers {SINGLE_PHASE_VOLTS.join(', ')} V on single-phase and the same three-phase voltages.
          </p>
          <Limits>
            <li>A nominal voltage names the system; the voltage actually delivered varies within the limits the standard sets.</li>
            <li>Other voltages can be typed into the voltage drop and three-phase calculators.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="nist-sp811-conversions">
          <p>
            NIST Special Publication 811 (2008), the Guide for the Use of the International System of Units, lists
            the conversion factors in its Appendix B.8.
          </p>
          <SourceFacts s={section('nist-sp811-conversions')} />
          <p>The calculators use these:</p>
          <Formulas
            src="nist-sp811-conversions"
            rows={[
              ['Btu per hour', <>1 Btu/h = <Val v={W_PER_BTU_PER_H} unit="W" src="nist-sp811-conversions" /></>],
              ['Ton of refrigeration', <>1 ton = <Val v={BTU_PER_H_PER_TON} unit="Btu/h" src="nist-sp811-conversions" /></>],
              ['Horsepower (electric)', <>1 hp = <Val v={W_PER_ELECTRICAL_HP} unit="W" src="nist-sp811-conversions" /></>],
              ['Circular mil', <>1 cmil = <Val v={MM2_PER_CMIL} unit="mm²" src="nist-sp811-conversions" /></>],
              ['Foot', <>1 ft = <Val v={M_PER_FT} unit="m" src="nist-sp811-conversions" /></>],
              ['Pound', <>1 lb = <Num v={KG_PER_LB} src="nist-sp811-conversions" /> kg</>],
            ]}
          />
          <p>
            The{' '}
            <Link href="/calculators/btu-to-watts-calculator" className={LINK}>
              BTU to watts calculator
            </Link>{' '}
            converts both ways and gives the load in tons. The{' '}
            <Link href="/calculators/horsepower-to-amps-calculator" className={LINK}>
              horsepower to amps calculator
            </Link>{' '}
            gives a motor&apos;s rating in watts.
          </p>
          <Limits>
            <li>The Btu is the International Table Btu, the one SP 811 lists for Btu per hour.</li>
            <li>A ton is a ton of refrigeration, a rate of heat removal, not a weight.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain="iec-60228-metric-sizes">
          <p>
            IEC 60228 is the international standard for the nominal cross-sections of cable conductors, in square
            millimeters. The site uses only its list of nominal sizes, to show beside each AWG size the metric size
            nearest to it and the next one up.
          </p>
          <SourceFacts s={section('iec-60228-metric-sizes')} />
          <p>
            The nearest size compares the AWG area in mm² from NIST&apos;s table with the IEC series; the{' '}
            <Link href="/guides/awg-wire-size-chart#metric" className={LINK}>
              AWG wire size chart
            </Link>{' '}
            lists both for each size.
          </p>
          <Limits>
            <li>
              Only the sizes from {IEC_SMALLEST} to {IEC_LARGEST} were read, so AWG sizes with less area than {IEC_SMALLEST} get
              no IEC size.
            </li>
            <li>The comparison is by area alone; nothing else in the standard is used.</li>
            <li>Whether a metric cable may replace an AWG one is a question for the local code, not this list.</li>
          </Limits>
        </SourceSection>

        <SourceSection domain={NEC_ADOPTION_DOMAIN}>
          <p>
            Which NEC edition applies depends on what each state has adopted, or, where a state has no single statewide
            electrical code, what its cities and counties have adopted. The{' '}
            <Link href={ADOPTION_TABLE_HREF} className={LINK}>
              NEC edition by state
            </Link>{' '}
            table has one row per state code, each read from a state or District of Columbia government record: a statute, an
            administrative rule or a page of the agency that enforces the code. Each row links its record.
          </p>
          <SourceFacts s={section(NEC_ADOPTION_DOMAIN)} href={ADOPTION_TABLE_HREF} />
          <p>
            The pages under Cited on give, from these rows, the states on the newest edition and the number of states on
            each edition, counting each state and the District of Columbia once.
          </p>
          <Limits>
            <li>
              {joinNames(NOT_VERIFIED.map((n) => stateName(n.state)))} {NOT_VERIFIED.length === 1 ? 'has' : 'have'} no
              verified edition, and none is guessed.
            </li>
            <li>City and county codes and their amendments are not listed; the local inspection office says which apply.</li>
            <li>
              The rows were verified as of{' '}
              <time dateTime={ADOPTION_AS_OF} data-src={NEC_ADOPTION_DOMAIN}>
                {formatDate(ADOPTION_AS_OF)}
              </time>{' '}
              and are checked again by{' '}
              <time dateTime={nextCheck(NEC_ADOPTION_DOMAIN).slice(0, 7)} data-src={NEC_ADOPTION_DOMAIN}>
                {monthOf(nextCheck(NEC_ADOPTION_DOMAIN))}
              </time>
              .
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain={NEC_2026_ISSUANCE_DOMAIN}>
          <p>
            NFPA&apos;s Standards Council issues each edition of the NEC. The final minutes of the meeting that issued the
            2026 edition give its issue date,{' '}
            <time dateTime={NEC_2026_ISSUED}>{formatDate(NEC_2026_ISSUED)}</time>, and its effective date,{' '}
            <time dateTime={NEC_2026_EFFECTIVE}>{formatDate(NEC_2026_EFFECTIVE)}</time>. They also record the council&apos;s
            decisions on appeals against parts of the final text, one of which kept the 310.5 rule that allows{' '}
            <Size s={NEC_2026_MIN_SIZES.Cu} /> copper and <Size s={NEC_2026_MIN_SIZES.CCA} /> copper-clad aluminum
            branch-circuit conductors.
          </p>
          <SourceFacts s={section(NEC_2026_ISSUANCE_DOMAIN)} />
          <p>The pages under Cited on take the two dates from these minutes.</p>
          <Limits>
            <li>The minutes give dates and decisions, not the code text, so the changes themselves come from the state review in the next section.</li>
            <li>
              NFPA can amend an issued edition with Tentative Interim Amendments. None issued for the 2026 edition by{' '}
              {monthOf(attribution(NEC_2026_ISSUANCE_DOMAIN).verified_date)} changes a section this site states.
            </li>
          </Limits>
        </SourceSection>

        <SourceSection domain={NEC_2026_DOMAIN}>
          <p>
            Minnesota&apos;s Department of Labor and Industry reviewed the issued 2026 edition before the state adopted it.
            The minutes of its review committee include a table of the significant changes, section by section, and the
            site states only changes that table describes. The site&apos;s calculators and tables stay on the 2023 edition.
          </p>
          <SourceFacts s={section(NEC_2026_DOMAIN)} />
          <p>
            The{' '}
            <Link href="/guides/nec-table-310-16#nec-2026" className={LINK}>
              NEC Table 310.16 page
            </Link>{' '}
            uses it for the new minimum sizes, <Size s={NEC_2026_MIN_SIZES.Cu} /> copper,{' '}
            <Size s={NEC_2026_MIN_SIZES.CCA} /> copper-clad aluminum and <Size s={NEC_2026_MIN_SIZES.Al} /> aluminum, in a
            section renumbered to 310.5, and for the load-calculation article, renumbered from 220 to 120.{' '}
            <Link href="/guides/nec-code-compliance#changes" className={LINK}>
              NEC edition by state
            </Link>{' '}
            lists those changes and others from the summary, among them the threshold of outdoor GFCI protection at
            dwellings and the outdoor service disconnect of one- and two-family dwellings.
          </p>
          <Limits>
            <li>Changes seen only in NFPA&apos;s revision drafts are labeled as drafts and never shown as final.</li>
            <li>The final 2026 Table 310.16 has not been seen, so no 2026 ampacity is shown.</li>
            <li>One line of the summary, on electric vehicle charging, describes draft text that the issued edition left out; the site does not use it.</li>
          </Limits>
        </SourceSection>

        <section id={notCovered.id} aria-labelledby={`${notCovered.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${notCovered.id}-title`} className={H2}>
            {notCovered.title}
          </h2>
          <p>
            No calculator on the site covers the topics below. Their 2023 NEC text, or the maker&apos;s current
            tables, has not yet been checked in full against a document that can be cited:
          </p>
          <ul className={LIST}>
            <li>The ampacity rule for UF cable.</li>
            <li>
              Grounding electrode conductors to ground rods and concrete-encased electrodes, and how electrodes are
              installed.
            </li>
            <li>Working space around electrical equipment and clearances for service conductors.</li>
            <li>Motor circuits: conductor size, overload protection and the breaker or fuse.</li>
            <li>Three-phase air conditioners, and indoor units with electric heat.</li>
            <li>Pool pump circuits, and the NEC&apos;s own Article 680 rules for pools, spas and hot tubs.</li>
            <li>Welder supply conductors by the NEC&apos;s own rule, groups of welders and resistance welders.</li>
            <li>Three-phase and larger submersible well pump motors, and other pump makers&apos; tables.</li>
          </ul>
          <p>
            A few single rules on some of these topics were read for the practice test: see <SectionLink domain="nec-ground-rods">Ground rods</SectionLink>, <SectionLink domain="nec-working-space">Space to work in</SectionLink>,{' '}
            <SectionLink domain="nec-service-taps">Overhead service wires</SectionLink> and <SectionLink domain="nec-430-circuits">Motor circuits</SectionLink>.
          </p>
        </section>

        <section id={errors.id} aria-labelledby={`${errors.id}-title`} className="scroll-mt-24 space-y-4">
          <h2 id={`${errors.id}-title`} className={H2}>
            {errors.title}
          </h2>
          <p>
            If a number on this site disagrees with its source, email info@wiresizes.com. Fixes are dated in the
            corrections list on the{' '}
            <Link href="/about" className={LINK}>
              About page
            </Link>
            .
          </p>
          <p>
            NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the National Fire Protection
            Association. wiresizes.com is not affiliated with or endorsed by NFPA.
          </p>
        </section>
        <Byline route={METHODOLOGY_ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
      </article>
      <BasicPageSchema path={METHODOLOGY_ROUTE} name={TITLE} description={DESCRIPTION} authored />
    </div>
    </div>
  );
}
