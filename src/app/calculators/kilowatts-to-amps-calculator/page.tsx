import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { CombinedSchema } from '@/components/seo/CombinedSchema';
import { AmpGuideLink } from '@/components/content/AmpGuideLink';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { PowerConverterTool } from '@/components/calculators/PowerConverterTool';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import {
  LOOK_BYLINE,
  LOOK_BYLINE_LINK,
  LOOK_FORMULA,
  LOOK_H2 as H2,
  LOOK_H3 as H3,
  LOOK_LEAD,
  LOOK_LINK as LINK,
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { WIRE_SIZE_RATINGS, minimumConductor, ratingForContinuous } from '@/lib/calculations/conductor-sizing';
import { SINGLE_PHASE_VOLTS, THREE_PHASE_VOLTS } from '@/lib/calculations/inputs';
import { ENGINE_ID, SQRT3, TP_SIG, convertToAmps, isConvError } from '@/lib/calculations/power';
import type { ConvInput, ConvResult } from '@/lib/calculations/power';
import { KW_COLUMNS, KW_ROWS } from '@/lib/chart-pictures';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { CONTINUOUS_LOAD_PERCENT } from '@/lib/verified/nec-continuous-load-2023';
import { assertNominal } from '@/lib/verified/us-nominal-voltages';

// /calculators/kilowatts-to-amps-calculator (WSZ-007b; spec: research/page-specs.md "WSZ-007"): the converter in the look
// (D-33, D-35), every number from the power engine's converter path (convertToAmps) or the registry, with its source in
// data-src. I = P ÷ (V × PF) single-phase (EIA Glossary: apparent power is volts times amperes, power factor is real over
// apparent power), I = P ÷ (√3 × V × PF) three-phase (DOE/GO-10097-517 Equation 1; MIT 6.061). Worked examples = golden
// "power" cases 7.2 kW at 240 V and 50 kW at 480 V three-phase, PF 0.9. WSZ-049 adds the chart by kilowatts and the table
// from a 240 V load to its breaker and copper wire (210.20(A) and 240.6(A) through ratingForContinuous, Table 310.16
// through minimumConductor), after 105 searches for a conversion led here at an average position of 24.
const ROUTE = '/calculators/kilowatts-to-amps-calculator';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'kW to Amps Calculator and Chart: Single and Three Phase';
const DESCRIPTION =
  'Kilowatts to amps: I = kW × 1,000 ÷ (V × PF), and ÷ √3 on three-phase. 7.2 kW at 240 V is 30 A. Chart from 1 to 100 kW, with the breaker and wire size.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: { type: 'website', locale: 'en_US', siteName: 'WireSizes.com', url: URL, title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const EIA = 'eia-power-glossary';
const DOE = 'doe-motor-load-efficiency';
const MIT = 'mit-polyphase-networks';
const PFC = 'doe-power-factor-cost';
const LOAD = 'nec-continuous-load';
const OCPD = 'nec-240-ocpd';
const AMP = 'nec-310-16';
const CABLE = 'nec-cable-rules';
const SIZING = 'calc:conductor-sizing';
const VOLTS = 'us-nominal-voltages';
const CALC = `calc:${ENGINE_ID}`;
const SIG = { sig: TP_SIG };

assertNominal([...SINGLE_PHASE_VOLTS, ...THREE_PHASE_VOLTS], 'kilowatts to amps quick voltages');

function solved(input: ConvInput): ConvResult {
  const r = convertToAmps(input);
  if (isConvError(r)) throw new Error('kilowatts to amps page: a worked example failed');
  return r;
}
// the golden worked examples (research/golden-cases.json, group power)
const EX_1 = solved({ phases: 1, volts: 240, known: 'kw-pf', kw: 7.2, pf: 1 });
const EX_3 = solved({ phases: 3, volts: 480, known: 'kw-pf', kw: 50, pf: 0.9 });
const EX_3_PF1 = solved({ phases: 3, volts: 480, known: 'kw-pf', kw: 50, pf: 1 });
const ONE_KW_120 = solved({ phases: 1, volts: 120, known: 'kw-pf', kw: 1, pf: 1 });
const ONE_KW_240 = solved({ phases: 1, volts: 240, known: 'kw-pf', kw: 1, pf: 1 });

/** Amps per kW: one kW at each voltage and power factor. */
const TABLE_PFS = [1, 0.95, 0.9, 0.85, 0.8];
const perKw = (phases: 1 | 3, volts: number, pf: number) => solved({ phases, volts, known: 'kw-pf', kw: 1, pf }).amps;
const TABLE_ROWS = [
  ...SINGLE_PHASE_VOLTS.map((volts) => ({ phases: 1 as const, volts })),
  ...THREE_PHASE_VOLTS.map((volts) => ({ phases: 3 as const, volts })),
];

/** The chart: kilowatts from a small heater to a building's load, at power factor 1; the rows and columns are the picture's too. */
const CHART_KW = KW_ROWS;
const CHART_COLUMNS = KW_COLUMNS;
assertNominal(CHART_COLUMNS.map((c) => c.volts), 'kilowatts to amps chart voltages');
const chartAmps = (kw: number, c: { phases: 1 | 3; volts: number }, pf = 1) => solved({ ...c, known: 'kw-pf', kw, pf }).amps;
/** One decimal down the columns; the calculator gives four figures. */
const CHART_FORMAT = { fixed: 1 };
const TEN = { kw: 10, low: CHART_COLUMNS[2], high: CHART_COLUMNS[4], pf: 0.8 };

/** From a 240 V load to its breaker and wire: every load taken as continuous, copper. 3.84, 7.68 and 19.2 kW are 16, 32 and 80 A. */
const WIRE_VOLTS = 240;
const WIRE_ROWS = [1.5, 3, 3.84, 4.5, 5, 6, 7.2, 7.68, 9.6, 10, 11.5, 12, 14.4, 15, 18, 19.2].map((kw) => {
  const amps = chartAmps(kw, { phases: 1, volts: WIRE_VOLTS });
  const breakerA = ratingForContinuous(amps);
  const nm = breakerA === null ? null : minimumConductor({ ocpdA: breakerA, material: 'Cu' });
  const c75 = breakerA === null ? null : minimumConductor({ ocpdA: breakerA, material: 'Cu', termination: '75', wiringMethod: 'conductors' });
  if (breakerA === null || !nm || !c75) throw new Error(`kilowatts to amps page: no breaker or wire for ${kw} kW`);
  return { kw, amps, breakerA, nm: nm.size, c75: c75.size, columnC: [nm.columnC, c75.columnC] };
});
const COLUMNS_C = WIRE_ROWS[0].columnC;
const HEATER = WIRE_ROWS.find((r) => r.kw === 4.5) ?? WIRE_ROWS[0];
/** The same heater as a load that is not continuous: the next standard rating at or above its own current. */
const HEATER_SHORT_A = WIRE_SIZE_RATINGS.find((a) => a >= HEATER.amps) ?? 0;
if (HEATER_SHORT_A >= HEATER.breakerA) throw new Error('kilowatts to amps page: the heater example no longer shows a smaller breaker');

const TOC: ([string, string] | [string, string, string])[] = [
  ['chart', 'kW to amps chart', CALC],
  ['breaker-wire', 'From kilowatts to the breaker and the wire', OCPD],
  ['examples', 'Worked examples', CALC],
  ['formula', 'The formula'],
  ['power-factor', 'Why the power factor matters'],
  ['per-kw', 'Amps per kW', CALC],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Kilowatts to Amps Calculator', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };
const webAppData = { name: 'Kilowatts to Amps Calculator', url: URL, description: DESCRIPTION };

export default function KilowattsToAmpsPage() {
  const amps = (r: ConvResult) => <Val v={r.amps} unit="A" src={CALC} format={SIG} />;
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />
        <CombinedSchema webApp={webAppData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Kilowatts to Amps Calculator" sub="kW to A, Single and Three Phase" joiner=": " />
          <p className={clsx(LOOK_LEAD, 'mt-5')}>
            Enter the power in kilowatts, the voltage and the power factor to get the current, on a single-phase or a three-phase circuit.
          </p>
        </header>

        <section aria-label="Calculator" className="mt-8 border-t-2 border-ink pt-7">
          <PowerConverterTool mode="kw" />
        </section>

        <div className="mt-14 max-w-[44rem] space-y-4">
          <p className={LOOK_LEAD} data-src={EIA}>
            <strong>Amps equal kilowatts times 1,000, divided by the voltage times the power factor; on three-phase, divide by √3 as well.</strong>{' '}
            <span data-src={CALC}>
              <Val v={EX_1.kw ?? 0} unit="kW" src={CALC} /> at <Val v={EX_1.volts} unit="V" src={VOLTS} /> single-phase is {amps(EX_1)}; one
              kilowatt draws <Val v={ONE_KW_120.amps} unit="A" src={CALC} format={SIG} /> at <Val v={ONE_KW_120.volts} unit="V" src={VOLTS} />{' '}
              and <Val v={ONE_KW_240.amps} unit="A" src={CALC} format={SIG} /> at <Val v={ONE_KW_240.volts} unit="V" src={VOLTS} /> at power
              factor <Num v={1} src={CALC} />.
            </span>
          </p>
        </div>

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="chart" className="space-y-5">
            <h2 id="chart" className={H2} data-src={CALC}>
              kW to amps chart
            </h2>
            <p className={P} data-src={CALC}>
              These are the amps at power factor <Num v={1} src={CALC} />, the least a load of that size can draw. At a lower power factor,
              divide by it:{' '}
              <Val v={TEN.kw} unit="kW" src={CALC} /> at <Val v={TEN.high.volts} unit="V" src={VOLTS} /> three-phase is{' '}
              <Val v={chartAmps(TEN.kw, TEN.high)} unit="A" src={CALC} format={SIG} /> at <Num v={1} src={CALC} /> and{' '}
              <Val v={chartAmps(TEN.kw, TEN.high, TEN.pf)} unit="A" src={CALC} format={SIG} /> at <Num v={TEN.pf} src={CALC} />.
            </p>
            <DataTable id="kw-chart" variant="ruled" dense src={CALC} caption="Kilowatts to amps at power factor 1">
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
                    kW
                  </th>
                  <th scope="colgroup" colSpan={3} className={clsx(RTH, '!text-center')}>
                    Single-phase
                  </th>
                  <th scope="colgroup" colSpan={2} className={clsx(RTH, '!text-center')}>
                    Three-phase
                  </th>
                </tr>
                <tr>
                  {CHART_COLUMNS.map((c) => (
                    <th key={`${c.phases}-${c.volts}`} scope="col" className={clsx(RTH, 'sm:!min-w-0')}>
                      <Val v={c.volts} unit="V" src={VOLTS} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CHART_KW.map((kw) => (
                  <tr key={kw}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Val v={kw} unit="kW" src={CALC} />
                    </th>
                    {CHART_COLUMNS.map((c) => (
                      <td key={`${c.phases}-${c.volts}`} className={RTD}>
                        <Val v={chartAmps(kw, c)} unit="A" src={CALC} format={CHART_FORMAT} unitFromSm />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <ChartPicture id="kw-to-amps-chart" />
          </section>

          <section aria-labelledby="breaker-wire" className="space-y-5">
            <h2 id="breaker-wire" className={H2}>
              From kilowatts to the breaker and the wire
            </h2>
            <p className={P} data-src={LOAD}>
              A load that can run for three hours or more is continuous, and NEC 210.20(A) rates its breaker for at least{' '}
              <Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src={LOAD} /> of the current. The table takes every load as continuous, single-phase at{' '}
              <Val v={WIRE_VOLTS} unit="V" src={VOLTS} /> and power factor <Num v={1} src={CALC} />.{' '}
              <span data-src={OCPD}>
                It picks the next standard breaker of Table 240.6(A), then the copper size Table 310.16 gives for that breaker.
              </span>
            </p>
            <DataTable
              id="kw-wire"
              variant="ruled"
              dense
              src={SIZING}
              caption={`Breaker and copper wire for a continuous ${WIRE_VOLTS} V load`}
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Load
                  </th>
                  <th scope="col" className={RTH}>
                    Current
                  </th>
                  <th scope="col" className={RTH}>
                    Breaker
                  </th>
                  <th scope="col" className={RTH} data-src={CABLE}>
                    NM cable, <Val v={COLUMNS_C[0]} unit="°C" src={AMP} />
                  </th>
                  <th scope="col" className={RTH} data-src={AMP}>
                    Wire at <Val v={COLUMNS_C[1]} unit="°C" src={AMP} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {WIRE_ROWS.map((r) => (
                  <tr key={r.kw}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Val v={r.kw} unit="kW" src={CALC} />
                    </th>
                    <td className={RTD}>
                      <Val v={r.amps} unit="A" src={CALC} format={CHART_FORMAT} />
                    </td>
                    <td className={RTD} data-src={OCPD}>
                      <AmpGuideLink a={r.breakerA} className={LINK}>
                        <Val v={r.breakerA} unit="A" src={OCPD} />
                      </AmpGuideLink>
                    </td>
                    <td className={RTD}>
                      <Size s={r.nm} />
                    </td>
                    <td className={RTD}>
                      <Size s={r.c75} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <p className={P} data-src={LOAD}>
              A load that is not continuous can sit on the next standard breaker at or above its own current: <Val v={HEATER.kw} unit="kW" src={CALC} />,{' '}
              <Val v={HEATER.amps} unit="A" src={CALC} format={SIG} />, on <Val v={HEATER_SHORT_A} unit="A" src={OCPD} /> instead of{' '}
              <Val v={HEATER.breakerA} unit="A" src={OCPD} />. The{' '}
              <Link href="/calculators/circuit-breaker-calculator" className={LINK}>
                circuit breaker calculator
              </Link>{' '}
              adds continuous and other loads together, and the{' '}
              <Link href="/calculators/wire-size-calculator" className={LINK}>
                wire size calculator
              </Link>{' '}
              adjusts the wire for heat, bundling and a long run.
            </p>
            <p className={P}>
              Some loads have rules of their own: see the pages for{' '}
              <Link href="/guides/wire-size-for-ev-charger" className={LINK}>
                EV chargers
              </Link>
              ,{' '}
              <Link href="/calculators/range-calculator" className={LINK}>
                electric ranges
              </Link>
              ,{' '}
              <Link href="/calculators/dryer-calculator" className={LINK}>
                dryers
              </Link>
              ,{' '}
              <Link href="/calculators/hot-tub-calculator" className={LINK}>
                hot tubs
              </Link>{' '}
              and{' '}
              <Link href="/calculators/air-conditioner-calculator" className={LINK}>
                air conditioners
              </Link>
              , whose tons give the cooling and not the power they draw. For an electric heater rated in Btu per hour, the{' '}
              <Link href="/calculators/btu-to-watts-calculator" className={LINK}>
                BTU to watts calculator
              </Link>{' '}
              gives the kilowatts.
            </p>
          </section>

          <section aria-labelledby="examples" className="space-y-4">
            <h2 id="examples" className={H2} data-src={CALC}>
              Worked examples
            </h2>
            <h3 className={H3} data-src={CALC}>
              <Val v={EX_1.kw ?? 0} unit="kW" src={CALC} /> at <Val v={EX_1.volts} unit="V" src={VOLTS} />, single-phase
            </h3>
            <p className={P} data-src={CALC}>
              At power factor <Num v={1} src={CALC} />: I = <Val v={(EX_1.kw ?? 0) * 1000} unit="W" src={CALC} /> ÷ (
              <Val v={EX_1.volts} unit="V" src={VOLTS} /> × <Num v={1} src={CALC} />) = {amps(EX_1)}.
            </p>
            <h3 className={H3} data-src={CALC}>
              <Val v={EX_3.kw ?? 0} unit="kW" src={CALC} /> at <Val v={EX_3.volts} unit="V" src={VOLTS} />, three-phase
            </h3>
            <p className={P} data-src={CALC}>
              At power factor <Num v={EX_3.pf ?? 0} src={CALC} />: I = <Val v={(EX_3.kw ?? 0) * 1000} unit="W" src={CALC} /> ÷ (√3 ×{' '}
              <Val v={EX_3.volts} unit="V" src={VOLTS} /> × <Num v={EX_3.pf ?? 0} src={CALC} />) = {amps(EX_3)} in each line. At power
              factor <Num v={1} src={CALC} /> the same load would draw {amps(EX_3_PF1)}. The{' '}
              <Link href="/calculators/three-phase-calculator" className={LINK}>
                three-phase calculator
              </Link>{' '}
              also gives the reactive power and the capacitor that raises the power factor.
            </p>
          </section>

          <section aria-labelledby="formula" className="space-y-4">
            <h2 id="formula" className={H2}>
              The formula
            </h2>
            <p className={LOOK_FORMULA} data-src={EIA}>
              Single-phase: I = kW × 1,000 ÷ (V × PF)
            </p>
            <p className={LOOK_FORMULA} data-src={DOE}>
              Three-phase: I = kW × 1,000 ÷ (√3 × V × PF)
            </p>
            <p className={P} data-src={EIA}>
              The U.S. Energy Information Administration&apos;s glossary defines apparent power as volts times amperes and the power factor as
              real power divided by apparent power, so the current is the real power divided by the voltage and the power factor. The kW
              is multiplied by <Num v={1000} src={CALC} /> to put it in watts.
            </p>
            <p className={P} data-src={MIT}>
              <span data-src={DOE}>
                On three-phase, V is the voltage between two lines and I the current in one line; the U.S. Department of Energy&apos;s
                motor fact sheet uses the same formula.
              </span>{' '}
              √3, about <Num v={SQRT3} src={CALC} format={SIG} />, is the ratio of the line-to-line to the line-to-neutral voltage, as
              MIT&apos;s notes on three-phase power show. The{' '}
              <Link href="/guides/single-vs-three-phase" className={LINK}>
                single vs three phase guide
              </Link>{' '}
              compares the two.
            </p>
          </section>

          <section aria-labelledby="power-factor" className="space-y-4">
            <h2 id="power-factor" className={H2}>
              Why the power factor matters
            </h2>
            <p className={P} data-src={PFC}>
              The current follows the apparent power, the real power divided by the power factor. A motor or another inductive load with a
              low power factor draws more current for the same kilowatts, which the U.S. Department of Energy&apos;s fact sheet on power
              factor says reduces a system&apos;s capacity and causes voltage drops.
            </p>
            <p className={P} data-src={CALC}>
              <Val v={EX_3.kw ?? 0} unit="kW" src={CALC} /> at <Val v={EX_3.volts} unit="V" src={VOLTS} /> draws {amps(EX_3_PF1)} at power
              factor <Num v={1} src={CALC} /> and {amps(EX_3)} at <Num v={EX_3.pf ?? 0} src={CALC} />. Use the power factor from the
              nameplate or a meter; the{' '}
              <Link href="/guides/power-factor-explained" className={LINK}>
                power factor guide
              </Link>{' '}
              explains it.
            </p>
          </section>

          <section aria-labelledby="per-kw" className="space-y-5">
            <h2 id="per-kw" className={H2} data-src={CALC}>
              Amps per kW
            </h2>
            <p className={P} data-src={CALC}>
              The current one kilowatt draws at each voltage. Multiply by the load&apos;s kilowatts:{' '}
              <Val v={EX_3.kw ?? 0} unit="kW" src={CALC} /> × <Num v={perKw(3, EX_3.volts, EX_3.pf ?? 1)} src={CALC} format={SIG} /> ={' '}
              {amps(EX_3)} at <Val v={EX_3.volts} unit="V" src={VOLTS} /> three-phase, power factor <Num v={EX_3.pf ?? 0} src={CALC} />.
            </p>
            <DataTable id="per-kw-table" variant="ruled" dense wrapLabels src={CALC} caption="Amps per kW, by voltage and power factor">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Voltage
                  </th>
                  {TABLE_PFS.map((pf) => (
                    <th key={pf} scope="col" className={RTH}>
                      PF <Num v={pf} src={CALC} format={{ fixed: 2 }} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TABLE_ROWS.map((row) => (
                  <tr key={`${row.phases}-${row.volts}`}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Val v={row.volts} unit="V" src={VOLTS} /> {row.phases === 1 ? 'single' : 'three'}
                    </th>
                    {TABLE_PFS.map((pf) => (
                      <td key={pf} className={RTD}>
                        <Num v={perKw(row.phases, row.volts, pf)} src={CALC} format={SIG} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>
                How many amps is <Val v={1} unit="kW" src={CALC} />?
              </h3>
              <p className={P} data-src={CALC}>
                At power factor <Num v={1} src={CALC} />, single-phase: <Val v={ONE_KW_120.amps} unit="A" src={CALC} format={SIG} /> at{' '}
                <Val v={ONE_KW_120.volts} unit="V" src={VOLTS} /> and <Val v={ONE_KW_240.amps} unit="A" src={CALC} format={SIG} /> at{' '}
                <Val v={ONE_KW_240.volts} unit="V" src={VOLTS} />. The table above gives the other voltages and power factors.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                How many amps is <Val v={TEN.kw} unit="kW" src={CALC} />?
              </h3>
              <p className={P} data-src={CALC}>
                <Val v={chartAmps(TEN.kw, TEN.low)} unit="A" src={CALC} format={SIG} /> at <Val v={TEN.low.volts} unit="V" src={VOLTS} />{' '}
                single-phase and <Val v={chartAmps(TEN.kw, CHART_COLUMNS[3])} unit="A" src={CALC} format={SIG} /> at{' '}
                <Val v={CHART_COLUMNS[3].volts} unit="V" src={VOLTS} /> three-phase, at power factor <Num v={1} src={CALC} />. On{' '}
                <Val v={TEN.high.volts} unit="V" src={VOLTS} /> three-phase it is only{' '}
                <Val v={chartAmps(TEN.kw, TEN.high)} unit="A" src={CALC} format={SIG} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>How do you convert kW to amps on three-phase?</h3>
              <p className={P} data-src={DOE}>
                Divide the watts by √3 times the line-to-line voltage times the power factor:{' '}
                <span data-src={CALC}>
                  <Val v={(EX_3.kw ?? 0) * 1000} unit="W" src={CALC} /> ÷ (√3 × <Val v={EX_3.volts} unit="V" src={VOLTS} /> ×{' '}
                  <Num v={EX_3.pf ?? 0} src={CALC} />) = {amps(EX_3)}
                </span>
                , the current in each line.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Is kW the same as kVA?</h3>
              <p className={P} data-src={EIA}>
                No. kW is real power, the part that does work; kVA is apparent power, volts times amps. kVA = kW ÷ PF, so they are equal only
                at power factor <Num v={1} src={CALC} />. The{' '}
                <Link href="/calculators/kva-to-amps-calculator" className={LINK}>
                  kVA to amps calculator
                </Link>{' '}
                starts from kVA.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>What power factor should I enter?</h3>
              <p className={P} data-src={DOE}>
                The load&apos;s own: a motor&apos;s nameplate data can list its full-load power factor, and a meter can measure it. With{' '}
                <Num v={1} src={CALC} /> the calculator gives the least current the load could draw. For a motor rated in horsepower, the{' '}
                <Link href="/calculators/horsepower-to-amps-calculator" className={LINK}>
                  horsepower to amps calculator
                </Link>{' '}
                reads its full-load current from the NEC tables.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[EIA, DOE, MIT, PFC, VOLTS, LOAD, OCPD, AMP, CABLE]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#power-terms" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and how the calculated values are derived.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
