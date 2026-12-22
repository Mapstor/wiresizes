import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { VoltageDropChart } from '@/components/calculators/VoltageDropChart';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { DropByDistanceChart } from '@/components/look/DropCharts';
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
  LOOK_LIST,
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { ENGINE_ID, NEC_SIG, asShown } from '@/lib/calculations/nec-voltage-drop';
import type { NecDrop } from '@/lib/calculations/nec-voltage-drop';
import { decimalsAtSig } from '@/lib/calculations/format';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { TABLE_8_TEMP_C } from '@/lib/verified/nec-ch9-table8';
import { TABLE_AMBIENT, table31016 } from '@/lib/verified/nec-310-16';
import { NOTES, rulePct } from '@/lib/verified/nec-voltage-drop-rules';
import {
  BY_DISTANCE,
  CHART_COLUMN,
  FIXES,
  LINES,
  PER_AMP_ROWS,
  REACH_TABLES,
  RUN_100,
  RUN_200_50,
  RUN_300,
  RUN_300_SIZE,
  THREE_PHASE_SHARE,
  chartReach,
  perAmpRow,
  sizeForRun,
  supplyOf,
} from '@/lib/vd-chart-page';
import type { ReachTable } from '@/lib/vd-chart-page';

// /guides/voltage-drop-chart (WSZ-050, moved from voltagedropcalculator.org/voltage-drop-chart/ and rebuilt): one chart for
// any supply, length and metal, then the longest runs within 3 %, the copper size each distance needs, and the drop of one
// ampere over 100 ft. Every value from src/lib/vd-chart-page.ts (NEC Chapter 9 Tables 8 and 9, Table 310.16, 240.4(D)).
const ROUTE = '/guides/voltage-drop-chart';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Voltage Drop Chart: Wire Size, Amps and Distance';
const DESCRIPTION =
  'Voltage drop by wire size and current for 12, 24, 120, 208, 240 and 480 V, how far each size runs within 3 %, and the copper size each distance needs.';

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

const TABLES = 'nec-ch9-t8-t9';
const AMP = 'nec-310-16';
const SMALL = 'nec-240-4-d';
const CABLE = 'nec-cable-rules';
const NOTE = 'nec-continuous-load';
const NOTE_BRANCH = 'nec-210-19-note';
const PHYSICS = 'doe-electrical-science';
const ABYC = 'abyc-e11';
const CALC = `calc:${ENGINE_ID}`;
const SIG = { sig: NEC_SIG };

const S120 = supplyOf('s120');
const S240 = supplyOf('s240');
const TWELVE = perAmpRow('12');
const TEN = perAmpRow('10');
const REACH_12_20 = chartReach(S120, 'Cu', '12', 20) as number;
const REACH_12_15 = chartReach(S120, 'Cu', '12', 15) as number;
const REACH_12_240 = chartReach(S240, 'Cu', '12', 20) as number;
const REACH_12_20_AT_5 = chartReach(S120, 'Cu', '12', 20, NOTES.totalPct) as number;
const REACH_DC = chartReach(supplyOf('dc12'), 'Cu', '12', 10) as number;
const NM_SIZES = ['8', '6', '4'];
const EXAMPLE_FT = 60;
const EXAMPLE_A = 15;
const EXAMPLE_V = asShown((asShown(TWELVE.cuPvc as number) * EXAMPLE_A * EXAMPLE_FT) / 100);
/** How much longer 10 AWG runs than 12 AWG for the same drop, percent. */
const STEP_GAIN = ((TWELVE.cuPvc as number) / (TEN.cuPvc as number) - 1) * 100;
const EACH_WIRE = RUN_100.vdVolts / 2;

const TOC: [string, string][] = [
  ['longest-run', 'How far each size can run'],
  ['by-distance', 'Wire size by distance'],
  ['per-amp', 'Volts lost per amp'],
  ['reading', 'What the chart assumes'],
  ['current', 'Does current drop over distance?'],
  ['reduce', 'Ways to cut the drop'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Voltage Drop Chart', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

/** Six columns of up to seven characters: closer together between 1024 and 1280 px, where the guides list takes room. */
const PER_AMP_TH = clsx(RTH, 'lg:max-xl:!min-w-0 lg:max-xl:!px-2');
const PER_AMP_TD = clsx(RTD, 'lg:max-xl:!px-2');

function Volts({ r }: { r: NecDrop }) {
  return <Val v={r.vdVolts} unit="V" src={CALC} format={SIG} />;
}
function Pct({ r }: { r: NecDrop }) {
  return <Val v={r.vdPct} unit="%" src={CALC} format={SIG} />;
}

function RunTable({ t }: { t: ReachTable }) {
  const dc = t.supply.circuit === 'dc';
  return (
    <div className="space-y-2">
      <h3 id={t.id} className={clsx(H3, 'scroll-mt-24')}>
        <Val v={t.supply.volts} unit="V" src={CALC} /> {dc ? 'DC' : 'circuits'}
      </h3>
      <DataTable
        id={`${t.id}-table`}
        variant="ruled"
        dense
        src={CALC}
        caption={`Longest copper run in feet, one way, within ${NOTES.onePct} %`}
      >
        <thead>
          <tr>
            <th scope="col" className={clsx(RTH, RSTICKY_TH, 'sm:!px-2')}>
              Size
            </th>
            {t.amps.map((a) => (
              <th key={a} scope="col" className={clsx(RTH, '!min-w-0 whitespace-nowrap sm:!px-2')}>
                <Val v={a} unit="A" src={CALC} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.sizes.map((size) => (
            <tr key={size}>
              <th scope="row" className={clsx(RSTICKY_TD, 'sm:!px-2')}>
                <span data-size={size}>{size}</span>
              </th>
              {t.amps.map((a) => {
                const ft = chartReach(t.supply, 'Cu', size, a);
                return (
                  <td key={a} className={clsx(RTD, 'sm:!px-2')}>
                    {ft === null ? (
                      <span className="relative text-cut-rule-dark">
                        <span aria-hidden="true">·</span>
                        <span className="sr-only">more than the wire may carry</span>
                      </span>
                    ) : (
                      <Num v={ft} src={CALC} />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}

export default function VoltageDropChartPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Voltage Drop Chart" sub="By wire size, amps and distance" joiner=": " />
          <p className={clsx(LOOK_LEAD, 'mt-5')}>
            Pick the supply, the length and the metal. Each cell is the share of the voltage the wire uses up, and the copper-shaded cells stay
            within <Val v={NOTES.onePct} unit="%" src={NOTE} />. Click or tap a cell to read its run.
          </p>
        </header>

        <section aria-label="Voltage drop chart" className="mt-7 border-t-2 border-ink pt-6">
          <VoltageDropChart />
          <SourceLine domains={[TABLES, AMP, SMALL]} />
        </section>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="longest-run" className="space-y-6">
            <h2 id="longest-run" className={H2}>
              How far each size can run
            </h2>
            <p className={P} data-src={CALC}>
              <strong>
                <Size s="12" /> copper carrying <Val v={20} unit="A" src={CALC} /> stays within a <Val v={NOTES.onePct} unit="%" src={NOTE} /> drop for{' '}
                <Val v={REACH_12_20} unit="ft" src={CALC} /> on <Val v={120} unit="V" src={CALC} />
              </strong>{' '}
              and for <Val v={REACH_12_240} unit="ft" src={CALC} /> on <Val v={240} unit="V" src={CALC} />. At{' '}
              <Val v={15} unit="A" src={CALC} /> it goes <Val v={REACH_12_15} unit="ft" src={CALC} />. Going from one size to the next in
              the chart, up to <Size s="4" />, adds about <Val v={STEP_GAIN} unit="%" src={CALC} format={{ sig: 1 }} /> to the run, and half the current
              doubles it.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={CALC}>
                    The drop of a <Val v={LINES.supply.volts} unit="V" src={CALC} />, <Val v={LINES.amps} unit="A" src={CALC} /> copper circuit as it
                    gets longer. Each line is one wire size; the dot marks where it reaches <Val v={NOTES.onePct} unit="%" src={NOTE} />, and the dashed
                    line is the <Val v={NOTES.totalPct} unit="%" src={NOTE} /> the NEC&apos;s notes give for feeder and branch circuit together.
                  </span>
                  <SourceLine domains={[TABLES, NOTE]} />
                </>
              }
            >
              <DropByDistanceChart />
            </Figure>
            <p className={P} data-src={CALC}>
              The tables below give the run for each size and current. For a <Val v={NOTES.totalPct} unit="%" src={NOTE} /> target multiply by{' '}
              <Num v={NOTES.totalPct} src={NOTE} /> ÷ <Num v={NOTES.onePct} src={NOTE} />: <Size s="12" /> at <Val v={20} unit="A" src={CALC} /> then
              reaches <Val v={REACH_12_20_AT_5} unit="ft" src={CALC} />. A dot means the NEC doesn&apos;t let the wire carry that current.
            </p>
            <div className="grid gap-x-8 gap-y-10 xl:grid-cols-2 [&>*]:min-w-0">
              {REACH_TABLES.map((t) => (
                <RunTable key={t.id} t={t} />
              ))}
            </div>
            <SourceLine domains={[TABLES, AMP, SMALL]} />
            <ChartPicture id="voltage-drop-chart" />
          </section>

          <section aria-labelledby="by-distance" className="space-y-5">
            <h2 id="by-distance" className={H2}>
              Wire size by distance
            </h2>
            <p className={P} data-src={CALC}>
              The same question from the other side: the smallest copper size that carries the load and stays within a{' '}
              <Val v={NOTES.onePct} unit="%" src={NOTE} /> drop. A <Val v={50} unit="A" src={CALC} /> load <Val v={200} unit="ft" src={CALC} /> away on{' '}
              <Val v={240} unit="V" src={CALC} /> needs <Size s={RUN_200_50.input.size} />, where{' '}
              <Size s={(sizeForRun(S240, 'Cu', 50, 25) as NecDrop).input.size} /> would carry it over a short run.
            </p>
            <DataTable
              id="size-by-distance"
              variant="ruled"
              dense
              src={CALC}
              caption={`Smallest copper size within a ${NOTES.onePct} % drop, by one-way distance and load in amperes`}
            >
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
                    Feet, one way
                  </th>
                  {BY_DISTANCE.groups.map((g) => (
                    <th key={g.supply.id} scope="colgroup" colSpan={g.amps.length} className={clsx(RTH, '!text-center')}>
                      <Val v={g.supply.volts} unit="V" src={CALC} /> single-phase
                    </th>
                  ))}
                </tr>
                <tr>
                  {BY_DISTANCE.groups.flatMap((g) =>
                    g.amps.map((a) => (
                      <th key={`${g.supply.id}-${a}`} scope="col" className={clsx(RTH, '!min-w-0 whitespace-nowrap')}>
                        <Val v={a} unit="A" src={CALC} unitFromSm />
                      </th>
                    )),
                  )}
                </tr>
              </thead>
              <tbody>
                {BY_DISTANCE.lengths.map((ft) => (
                  <tr key={ft}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Num v={ft} src={CALC} />
                    </th>
                    {BY_DISTANCE.groups.flatMap((g) =>
                      g.amps.map((a) => {
                        const size = sizeForRun(g.supply, 'Cu', a, ft)?.input.size;
                        return (
                          <td key={`${g.supply.id}-${a}`} className={RTD}>
                            {size ? <span data-size={size}>{size}</span> : 'sets'}
                          </td>
                        );
                      }),
                    )}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES, AMP, SMALL]} />
            <p className={P} data-src={AMP}>
              Sizes of <Num v={250} src={AMP} /> and up are in kcmil, the rest in AWG. &ldquo;Sets&rdquo; marks a run no single wire up to{' '}
              <Size s="1000" /> covers: it takes conductors in parallel. The first row is the size the current alone asks for, in the{' '}
              <Val v={60} unit="°C" src={AMP} /> column of Table 310.16 up to <Val v={100} unit="A" src="nec-110-14c" /> and the{' '}
              <Val v={75} unit="°C" src={AMP} /> column above.
            </p>
          </section>

          <section aria-labelledby="per-amp" className="space-y-5">
            <h2 id="per-amp" className={H2}>
              Volts lost per amp
            </h2>
            <p className={P} data-src={CALC}>
              For a run the charts don&apos;t cover, take the wire&apos;s value here, multiply by your amps and your one-way feet, and divide by{' '}
              <Num v={100} src={CALC} />. <Size s="12" /> copper on AC loses <Val v={TWELVE.cuPvc as number} unit="V" src={CALC} format={SIG} /> per
              amp over <Val v={100} unit="ft" src={CALC} />, so <Val v={EXAMPLE_A} unit="A" src={CALC} /> over{' '}
              <Val v={EXAMPLE_FT} unit="ft" src={CALC} /> loses:
            </p>
            <p className={LOOK_FORMULA} data-src={CALC}>
              <Num v={TWELVE.cuPvc as number} src={CALC} format={SIG} /> × <Num v={EXAMPLE_A} src={CALC} /> × <Num v={EXAMPLE_FT} src={CALC} /> ÷{' '}
              <Num v={100} src={CALC} /> = <Val v={EXAMPLE_V} unit="V" src={CALC} format={SIG} />, or{' '}
              <Val v={(EXAMPLE_V / 120) * 100} unit="%" src={CALC} format={SIG} /> of <Val v={120} unit="V" src={CALC} />
            </p>
            <DataTable
              id="per-amp-table"
              variant="ruled"
              dense
              src={CALC}
              caption="Volts lost by one ampere over a hundred feet of run, one way, on a two-wire circuit"
            >
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
                    Size
                  </th>
                  <th scope="colgroup" colSpan={3} className={clsx(RTH, '!text-center')}>
                    Copper
                  </th>
                  <th scope="colgroup" colSpan={3} className={clsx(RTH, '!text-center')}>
                    Aluminum
                  </th>
                </tr>
                <tr>
                  {['cu', 'al'].flatMap((m) => [
                    <th key={`${m}-dc`} scope="col" className={PER_AMP_TH}>
                      DC
                    </th>,
                    <th key={`${m}-pvc`} scope="col" className={PER_AMP_TH}>
                      AC, PVC conduit
                    </th>,
                    <th key={`${m}-steel`} scope="col" className={PER_AMP_TH}>
                      AC, steel conduit
                    </th>,
                  ])}
                </tr>
              </thead>
              <tbody>
                {PER_AMP_ROWS.map((r) => (
                  <tr key={r.size}>
                    <th scope="row" className={RSTICKY_TD}>
                      <span data-size={r.size}>{r.size}</span>
                    </th>
                    {[r.cuDc, r.cuPvc, r.cuSteel, r.alDc, r.alPvc, r.alSteel].map((v, i) => (
                      <td key={i} className={PER_AMP_TD}>
                        {v === null ? <span className="text-cut-rule-dark">–</span> : <Num v={v} src={CALC} format={SIG} />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES]} />
            <p className={P} data-src={CALC}>
              On a balanced three-phase circuit take <Num v={THREE_PHASE_SHARE} src={CALC} format={{ fixed: 3 }} /> of the AC value (√3 ÷{' '}
              <Num v={2} src={CALC} />
              ). A dash means the table behind the column has no row for the size.
            </p>
          </section>

          <section aria-labelledby="reading" className="space-y-4">
            <h2 id="reading" className={H2}>
              What the chart assumes
            </h2>
            <ul className={LOOK_LIST}>
              <li>
                <strong>Lengths are one way.</strong> The arithmetic adds the return wire, so don&apos;t double them.
              </li>
              <li data-src={TABLES}>
                <strong>
                  The wire is at <Val v={TABLE_8_TEMP_C} unit="°C" src={TABLES} />
                </strong>
                , the temperature of NEC Chapter 9 Tables 8 and 9. A lightly loaded wire runs cooler and loses less.
              </li>
              <li data-src={TABLES}>
                <strong>AC values hold for any power factor.</strong> They use the largest impedance the wire can have in PVC conduit, resistance and
                reactance together. A heater at power factor <Num v={1} src={CALC} /> drops a little less on large wire and the same on small.
              </li>
              <li data-src={AMP}>
                <strong>Hatched cells and dots</strong> mark currents above the <Val v={CHART_COLUMN} unit="°C" src={AMP} /> column of Table 310.16 or{' '}
                <span data-src={SMALL}>above the breaker limits of 240.4(D)</span>, for up to three current-carrying wires at{' '}
                <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} /> (<Val v={TABLE_AMBIENT.f} unit="°F" src={AMP} />
                ).
              </li>
              <li data-src={CABLE}>
                <strong>NM cable carries less.</strong> 334.80 holds it to the <Val v={60} unit="°C" src={CABLE} /> column:{' '}
                {NM_SIZES.map((s, i) => (
                  <span key={s}>
                    {i > 0 && ', '}
                    <Size s={s} /> to <Val v={table31016(s, 'cu_60') as number} unit="A" src={AMP} />
                  </span>
                ))}
                .
              </li>
            </ul>
            <p className={P}>
              For steel conduit, a known power factor, another temperature or parallel sets, the{' '}
              <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                voltage drop calculator
              </Link>{' '}
              works from the same tables with your own figures. To do it by hand, use the{' '}
              <Link href="/guides/voltage-drop-formula" className={LINK}>
                voltage drop formula
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="current" className="space-y-4">
            <h2 id="current" className={H2}>
              Does current drop over distance?
            </h2>
            <p className={P} data-src={PHYSICS}>
              No. A run of wire and its load form one loop, and the same current passes every point of it. What falls along the way is the voltage,
              and the wire turns it into heat.
            </p>
            <p className={P} data-src={CALC}>
              Take <Val v={RUN_100.input.lengthFt} unit="ft" src={CALC} /> of <Size s="12" /> copper carrying{' '}
              <Val v={RUN_100.input.amps} unit="A" src={CALC} /> from a <Val v={120} unit="V" src={CALC} /> panel. Each of the two wires loses{' '}
              <Val v={EACH_WIRE} unit="V" src={CALC} format={SIG} />, the load gets{' '}
              <Val v={RUN_100.loadVolts} unit="V" src={CALC} format={{ fixed: decimalsAtSig(RUN_100.vdVolts, NEC_SIG) }} />, and the wires give off{' '}
              <Val v={RUN_100.lossW} unit="W" src={CALC} format={SIG} />. A clamp meter reads <Val v={RUN_100.input.amps} unit="A" src={CALC} /> at both
              ends; a voltmeter reads less at the far one.
            </p>
          </section>

          <section aria-labelledby="reduce" className="space-y-4">
            <h2 id="reduce" className={H2}>
              Ways to cut the drop
            </h2>
            <p className={P} data-src={CALC}>
              The run above loses <Volts r={RUN_100} />, <Pct r={RUN_100} /> of the supply. What each change does to it:
            </p>
            <ul className={LOOK_LIST} data-src={CALC}>
              <li>
                <strong>Larger wire:</strong> <Size s="10" /> brings it to <Pct r={FIXES.larger} />.
              </li>
              <li>
                <strong>Higher voltage:</strong> the same power at <Val v={240} unit="V" src={CALC} /> draws half the current and drops{' '}
                <Pct r={FIXES.higherVoltage} />.
              </li>
              <li>
                <strong>Shorter run:</strong> half the distance, <Val v={FIXES.shorter.input.lengthFt} unit="ft" src={CALC} />, is half the drop,{' '}
                <Pct r={FIXES.shorter} />. A subpanel near the loads does that for the branch circuits, though its feeder adds a drop of its own.
              </li>
              <li>
                <strong>Copper in place of aluminum:</strong> on <Size s="12" /> aluminum the run would lose <Pct r={FIXES.aluminum} />.
              </li>
              <li>
                <strong>Parallel sets</strong>, on large feeders: at <Val v={FIXES.oneSet.input.amps} unit="A" src={CALC} /> and{' '}
                <Val v={240} unit="V" src={CALC} />, two sets of <Size s="4/0" /> halve the drop of one, from <Pct r={FIXES.oneSet} /> to{' '}
                <Pct r={FIXES.twoSets} /> over <Val v={FIXES.oneSet.input.lengthFt} unit="ft" src={CALC} />.
              </li>
            </ul>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>
                What is the voltage drop per <Val v={100} unit="ft" src={CALC} />?
              </h3>
              <p className={P} data-src={CALC}>
                It depends on the wire and the current. Per amp, <Val v={100} unit="ft" src={CALC} /> of <Size s="12" /> copper loses{' '}
                <Val v={TWELVE.cuDc} unit="V" src={CALC} format={SIG} /> on DC and <Val v={TWELVE.cuPvc as number} unit="V" src={CALC} format={SIG} /> on
                AC; <Size s="10" /> loses <Val v={TEN.cuDc} unit="V" src={CALC} format={SIG} /> on both.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                What wire do I need for <Val v={300} unit="ft" src={CALC} />?
              </h3>
              <p className={P} data-src={CALC}>
                At <Val v={20} unit="A" src={CALC} /> on <Val v={120} unit="V" src={CALC} />, <Size s={RUN_300_SIZE.input.size} /> copper, which drops{' '}
                <Pct r={RUN_300_SIZE} />. <Size s="10" /> would lose <Pct r={RUN_300} />. On <Val v={240} unit="V" src={CALC} /> the same power takes{' '}
                <Size s={(sizeForRun(S240, 'Cu', 10, 300) as NecDrop).input.size} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>At what distance does voltage drop start to matter?</h3>
              <p className={P} data-src={CALC}>
                Sooner the lower the voltage. <Size s="12" /> copper passes <Val v={NOTES.onePct} unit="%" src={NOTE} /> beyond{' '}
                <Val v={REACH_12_20} unit="ft" src={CALC} /> at <Val v={20} unit="A" src={CALC} /> on <Val v={120} unit="V" src={CALC} />, and beyond{' '}
                <Val v={REACH_DC} unit="ft" src={CALC} /> at <Val v={10} unit="A" src={CALC} /> on <Val v={12} unit="V" src={CALC} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                What drop is normal on <Val v={12} unit="V" src={ABYC} /> systems?
              </h3>
              <p className={P} data-src={ABYC}>
                For boats, ABYC E-11 sets <Val v={rulePct('abyc-critical', 'total_pct')} unit="%" src={ABYC} /> for critical circuits such as panel
                feeders, bilge blowers and navigation lights and <Val v={rulePct('abyc-other', 'total_pct')} unit="%" src={ABYC} /> for the rest:{' '}
                <Val v={(12 * rulePct('abyc-critical', 'total_pct')) / 100} unit="V" src={CALC} format={{ fixed: 2 }} /> and{' '}
                <Val v={(12 * rulePct('abyc-other', 'total_pct')) / 100} unit="V" src={CALC} format={{ fixed: 1 }} />. The{' '}
                <Link href="/calculators/low-voltage-calculator" className={LINK}>
                  low voltage calculator
                </Link>{' '}
                sizes such a run.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                Is <Val v={NOTES.onePct} unit="%" src={NOTE} /> a code rule?
              </h3>
              <p className={P} data-src={NOTE_BRANCH}>
                No. The NEC gives <Val v={NOTES.onePct} unit="%" src={NOTE_BRANCH} /> for a branch circuit or a feeder and{' '}
                <Val v={NOTES.totalPct} unit="%" src={NOTE_BRANCH} /> for both in informational notes, as advice.{' '}
                <Link href="/guides/nec-voltage-drop" className={LINK}>
                  What the NEC says about voltage drop
                </Link>{' '}
                lists the places where a limit does bind.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[TABLES, AMP, SMALL, 'nec-110-14c', CABLE, NOTE_BRANCH, NOTE, PHYSICS, ABYC]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#ac-dc-impedance" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and how the calculated values are derived. NFPA 70®, National Electrical Code® and NEC® are registered
              trademarks of the National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
