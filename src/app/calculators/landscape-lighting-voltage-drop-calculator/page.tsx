import type { Metadata } from 'next';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { LandscapeLightingTool } from '@/components/calculators/LandscapeLightingTool';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { LightWiringTable } from '@/components/look/LightWirings';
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
  LOOK_LIST_PAIR as UL,
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_PAIR as PAIR,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { CombinedSchema } from '@/components/seo/CombinedSchema';
import { ENGINE_ID, LIGHT_CHART_LIGHTS, LIGHT_DECIMALS, LIGHT_MARGIN_PCT, lightCableLimitA, lightChartSize } from '@/lib/calculations/lighting-run';
import { CHART_FT, CHART_WATTS, CROWDED, EXAMPLE, EXAMPLE_24, LOWEST_12, REACH, WIRED, raisedFirst } from '@/lib/landscape-lighting-page';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { LIGHTING_RULES } from '@/lib/verified/nec-411';
import { NOTES } from '@/lib/verified/nec-voltage-drop-rules';

// /calculators/landscape-lighting-voltage-drop-calculator (WSZ-053, moved from voltagedropcalculator.org and rebuilt): the run
// drawn at night beside its fields, then where the voltage goes, five ways to wire the same lights, a wire size chart by
// watts and length, 12 V against 24 V, the transformer and Article 411. Worked numbers: src/lib/landscape-lighting-page.ts.
const ROUTE = '/calculators/landscape-lighting-voltage-drop-calculator';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Landscape Lighting Voltage Drop Calculator: 12 V and 24 V';
const DESCRIPTION =
  'See the voltage at every light on a 12 V or 24 V cable, the wire size that keeps the last one above your limit, and five ways to wire the same lights.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'WireSizes.com',
    url: URL,
    title: TITLE,
    description: DESCRIPTION,
    images: shareImages(ROUTE),
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const CALC = `calc:${ENGINE_ID}`;
const TABLES = 'nec-ch9-t8-t9';
const CIRCUITS = 'doe-electrical-science';
const RULE = LIGHTING_RULES.domain;
const SMALL = 'nec-240-4-d';
const AMP = 'nec-310-16';
const NOTE_BRANCH = 'nec-210-19-note';
const NOTE_FEEDER = 'nec-continuous-load';
const PF = 'doe-power-factor-cost';
const V2 = { fixed: LIGHT_DECIMALS };
const A3 = { sig: 3 };

const TOC: ([string, string] | [string, string, string])[] = [
  ['wiring', 'Five ways to wire the same lights'],
  ['chart', 'Wire size chart'],
  ['system', '12 V or 24 V', CALC],
  ['transformer', 'The transformer'],
  ['formula', 'The formula'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Landscape Lighting Voltage Drop Calculator', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };
const webAppData = { name: 'Landscape Lighting Voltage Drop Calculator', url: URL, description: DESCRIPTION };

const stretch = EXAMPLE.stretches;
const one = WIRED.run;
const tee = WIRED.tee;
const hub = WIRED.each;

/** A voltage of the example, two decimals. */
function Volts({ v }: { v: number }) {
  return <Val v={v} unit="V" src={CALC} format={V2} />;
}

export default function LandscapeLightingPage() {
  const system = <Val v={EXAMPLE.input.system} unit="V" src={CALC} />;
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />
        <CombinedSchema webApp={webAppData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Landscape Lighting" sub="Voltage drop calculator for 12 V and 24 V wire" joiner=": " src={CALC} />
          <p className={clsx(LOOK_LEAD, 'mt-5 !max-w-[46rem]')}>
            Enter your lights, wire and distances to see the voltage at every light and the wire size that keeps the last one above your limit.
          </p>
        </header>

        <section aria-label="Calculator" className="mt-7 border-t-2 border-ink pt-7">
          <LandscapeLightingTool />
        </section>

        <div className="mt-14 grid gap-10 border-t border-cut-rule pt-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-14">
          <div className="space-y-4">
            <p className={LOOK_LEAD} data-src={CALC}>
              <strong>The last light gets the least, and most of the loss happens near the transformer</strong>, where the cable carries the current
              of every light.
            </p>
            <p className={P} data-src={CALC}>
              Take <Num v={EXAMPLE.input.lights} src={CALC} /> lights of <Val v={EXAMPLE.input.watts} unit="W" src={CALC} />,{' '}
              <Val v={EXAMPLE.input.gapFt} unit="ft" src={CALC} /> apart on <Size s={EXAMPLE.input.size} /> copper. The first stretch of cable loses{' '}
              <Volts v={stretch[0].dropV} />, the last one, just as long, <Volts v={stretch[stretch.length - 1].dropV} />. At the end{' '}
              <Volts v={EXAMPLE.last.volts} /> of the {system} are left.
            </p>
            <p className={P}>Thicker wire lifts every light. So can another route for the cable, as the next section shows.</p>
          </div>
          <div>
            <DataTable id="stretches" variant="ruled" src={CALC} caption="Where the voltage goes on that run">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Cable to light
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    Lights fed
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    Current
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    Loses
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    Light gets
                  </th>
                </tr>
              </thead>
              <tbody>
                {stretch.map((s, k) => (
                  <tr key={s.toFt}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Num v={k + 1} src={CALC} />
                    </th>
                    <td className={RTD}>
                      <Num v={s.feeds} src={CALC} />
                    </td>
                    <td className={RTD}>
                      <Val v={s.amps} unit="A" src={CALC} format={V2} />
                    </td>
                    <td className={RTD}>
                      <Volts v={s.dropV} />
                    </td>
                    <td className={RTD}>
                      <Volts v={EXAMPLE.lights[k].volts} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES, CIRCUITS]} />
          </div>
        </div>

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="wiring" className="space-y-5">
            <h2 id="wiring" className={H2}>
              Five ways to wire the same lights
            </h2>
            <p className={P} data-src={CALC}>
              The same lights, the same <Size s={EXAMPLE.input.size} /> cable and the same transformer, with the cable laid five ways. The lights
              stand in a straight row away from the transformer.
            </p>
            <LightWiringTable
              id="wirings"
              results={Object.values(WIRED)}
              caption={
                <>
                  <Num v={EXAMPLE.input.lights} src={CALC} /> lights of <Val v={EXAMPLE.input.watts} unit="W" src={CALC} />,{' '}
                  <Val v={EXAMPLE.input.gapFt} unit="ft" src={CALC} /> apart, on {system}
                </>
              }
            />
            <SourceLine domains={[TABLES, CIRCUITS]} />
            <ul className={UL} data-src={CALC}>
              <li>
                <strong>One run</strong> takes the least cable and treats the lights least evenly: the first gets <Volts v={one.spreadV} /> more than
                the last.
              </li>
              <li>
                <strong>Fed mid-row</strong>, the lights come within <Volts v={tee.spreadV} /> of each other. All of them sit lower, because every
                light&apos;s current first crosses the cable to the middle. A higher tap on the transformer makes up for that.
              </li>
              <li>
                <strong>A loop</strong> gives the current two paths. The light at the far end loses half of what one run costs it, for twice the
                cable. Bring each conductor back to the terminal it started from: crossed, the two ends short the transformer.
              </li>
              <li>
                <strong>A cable to each light</strong> loses the least, since no light&apos;s current adds to another&apos;s, and takes{' '}
                <Val v={hub.cableFt} unit="ft" src={CALC} /> of cable instead of <Val v={one.cableFt} unit="ft" src={CALC} />.
              </li>
            </ul>
          </section>

          <section aria-labelledby="chart" className="space-y-5">
            <h2 id="chart" className={H2}>
              Landscape lighting wire size chart
            </h2>
            <p className={P} data-src={CALC}>
              The thinnest copper wire, in AWG, that leaves the last of <Num v={LIGHT_CHART_LIGHTS} src={CALC} /> evenly spaced lights at least{' '}
              <Val v={LOWEST_12} unit="V" src={CALC} /> of {system}. Find the watts of all the lights together and the length of the cable to the last
              one. The same watts in more lights need no thicker wire.
            </p>
            <DataTable
              id="chart-table"
              variant="ruled"
              src={CALC}
              dense
              caption={
                <>
                  Wire size on {system}, at most <Val v={LIGHT_MARGIN_PCT} unit="%" src={CALC} /> lost, by watts and length
                </>
              }
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    All lights
                  </th>
                  {CHART_FT.map((ft) => (
                    <th key={ft} scope="col" className={clsx(RTH, '!min-w-0')}>
                      <Val v={ft} unit="ft" src={CALC} unitFromSm />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CHART_WATTS.map((watts) => (
                  <tr key={watts}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Val v={watts} unit="W" src={CALC} />
                    </th>
                    {CHART_FT.map((ft) => {
                      const size = lightChartSize(12, watts, ft, LOWEST_12);
                      return (
                        <td key={ft} className={RTD}>
                          {size ? (
                            <span data-size={size}>{size}</span>
                          ) : (
                            <>
                              <span aria-hidden="true">–</span>
                              <span className="sr-only">none</span>
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES, AMP, SMALL]} />
            <ul className={clsx(UL, 'md:!grid-cols-3 md:!gap-x-10')} data-src={CALC}>
              <li>
                <strong>All the lights at the far end?</strong> Read the row for twice your watts.
              </li>
              <li>
                <strong>
                  <Val v={24} unit="V" src={CALC} /> system?
                </strong>{' '}
                Read the column for a quarter of your length.
              </li>
              <li>
                <strong>A dash</strong> means that <Size s="8" /> is not enough either. Split the lights over two cables, or use{' '}
                <Val v={24} unit="V" src={CALC} />.
              </li>
            </ul>
            <p className={P} data-src={CALC}>
              Each size also carries the current: at most <Val v={lightCableLimitA('18')} unit="A" src={SMALL} /> on <Size s="18" /> and{' '}
              <Val v={lightCableLimitA('16')} unit="A" src={SMALL} /> on <Size s="16" />, the NEC&apos;s figures for a load that stays on (240.4(D)),
              and from <Size s="14" /> up the <Val v={60} unit="°C" src={AMP} /> ampacity of{' '}
              <Link href="/guides/nec-table-310-16" className={LINK}>
                Table 310.16
              </Link>
              . That is why <Val v={CROWDED.watts} unit="W" src={CALC} /> over <Val v={CROWDED.ft} unit="ft" src={CALC} /> takes{' '}
              <Size s={CROWDED.size} />: <Size s={CROWDED.thinner} /> would lose little enough voltage, but the lights draw{' '}
              <Val v={CROWDED.amps} unit="A" src={CALC} format={A3} />.
            </p>
            <ChartPicture id="landscape-lighting-wire-size-chart" />
          </section>

          <section aria-labelledby="system" className="space-y-4">
            <h2 id="system" className={H2} data-src={CALC}>
              12 V or 24 V landscape lighting
            </h2>
            <div className={PAIR}>
              <p className={P} data-src={CALC}>
                <strong>
                  <Val v={24} unit="V" src={CALC} /> carries the same watts with half the current.
                </strong>{' '}
                The cable loses half the volts, out of twice as many, so the share it takes falls to a quarter: the example&apos;s last light ends{' '}
                <Val v={EXAMPLE_24.dropPct} unit="%" src={CALC} format={{ fixed: 1 }} /> under its supply instead of{' '}
                <Val v={EXAMPLE.dropPct} unit="%" src={CALC} format={{ fixed: 1 }} />. The lights and the transformer have to be made for{' '}
                <Val v={24} unit="V" src={CALC} />.
              </p>
              <p className={P} data-src={RULE}>
                <strong>
                  Where wet contact is likely, <Val v={24} unit="V" src={CALC} /> has to be DC.
                </strong>{' '}
                NEC 411.3 (2023) lets low-voltage lighting run at up to <Val v={LIGHTING_RULES.acV} unit="V" src={RULE} /> AC or{' '}
                <Val v={LIGHTING_RULES.dcV} unit="V" src={RULE} /> DC, and there at no more than <Val v={LIGHTING_RULES.wetAcV} unit="V" src={RULE} />{' '}
                AC or <Val v={LIGHTING_RULES.wetDcV} unit="V" src={RULE} /> DC.
              </p>
            </div>
          </section>

          <section aria-labelledby="transformer" className="space-y-4">
            <h2 id="transformer" className={H2}>
              The transformer: its tap and its limits
            </h2>
            <div className={PAIR}>
              <p className={P} data-src={CALC}>
                <strong>A higher tap lifts every light by the same amount.</strong> In the example <Volts v={EXAMPLE.supplyNeededV} /> at the
                transformer would give the last light its full {system} and the first one <Volts v={raisedFirst} />. Check that the lights nearest the
                transformer accept that.
              </p>
              <p className={P} data-src={RULE}>
                <strong>
                  One output feeds <Val v={LIGHTING_RULES.outputA * 12} unit="W" src={CALC} /> at most on {system}.
                </strong>{' '}
                NEC 411.4 (2023) has the output circuits of the power supply rated for no more than{' '}
                <Val v={LIGHTING_RULES.outputA} unit="A" src={RULE} />. More lights than that go on a second output. The branch circuit that feeds the
                transformer is a <Val v={LIGHTING_RULES.branchA} unit="A" src={RULE} /> one at most (411.8).
              </p>
            </div>
          </section>

          <section aria-labelledby="formula" className="space-y-4">
            <h2 id="formula" className={H2}>
              The voltage drop formula for a row of lights
            </h2>
            <p className={LOOK_FORMULA} data-src={CALC}>
              VD = I × 2 × R ÷ 1,000 × (d1 + d2 + … + dn)
            </p>
            <div className={PAIR}>
              <p className={P} data-src={CALC}>
                VD is what the last light loses. I is the current of one light, its watts over the system&apos;s voltage, and R the ohms of{' '}
                <Val v={1000} unit="ft" src={TABLES} /> of the wire, from NEC Chapter 9 Table 8; the <Num v={2} src={CALC} /> counts the cable out and
                back. The bracket adds up every light&apos;s distance from the transformer, because each light&apos;s current crosses all the cable in
                between.
              </p>
              <div className="space-y-4">
                <p className={P} data-src={CALC}>
                  For the example: <Val v={EXAMPLE.ampsEach} unit="A" src={CALC} format={A3} /> × <Num v={2} src={CALC} /> ×{' '}
                  <Val v={EXAMPLE.ohmsPerKft} unit="Ω" src={TABLES} /> ÷ <Num v={1000} src={CALC} /> × <Num v={EXAMPLE.lightFeet} src={CALC} /> ≈{' '}
                  <Volts v={EXAMPLE.dropV} />. One load at the end of a cable is the{' '}
                  <Link href="/guides/voltage-drop-formula" className={LINK}>
                    ordinary voltage drop formula
                  </Link>
                  , and the{' '}
                  <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                    voltage drop calculator
                  </Link>{' '}
                  works it out for any wire size.
                </p>
                <p className={P} data-src={PF}>
                  <strong>Use the volt-amperes when a light&apos;s label gives them.</strong> They are never less than its watts, and the cable&apos;s
                  loss goes with the current they stand for. The{' '}
                  <Link href="/guides/power-factor-explained" className={LINK}>
                    power factor guide
                  </Link>{' '}
                  explains the difference.
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className={clsx(PAIR, '!gap-y-8')}>
              <div className="space-y-1.5">
                <h3 className={H3}>Why are the lights at the end of the run dimmer?</h3>
                <p className={P}>
                  They get the lowest voltage, because every stretch of cable before them takes a part of it. How low is too low depends on the
                  fixture: some LED lights hold their brightness over a range of voltages, and the data sheet gives that range.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className={H3}>
                  How far can you run <Val v={12} unit="V" src={CALC} /> landscape lighting wire?
                </h3>
                <p className={P} data-src={CALC}>
                  With <Val v={REACH.watts} unit="W" src={CALC} /> in <Num v={LIGHT_CHART_LIGHTS} src={CALC} /> evenly spaced lights, <Size s="12" />{' '}
                  reaches <Val v={REACH.awg12} unit="ft" src={CALC} /> and <Size s="10" /> <Val v={REACH.awg10} unit="ft" src={CALC} /> before the
                  last light falls under <Val v={LOWEST_12} unit="V" src={CALC} />. Half the watts reach twice as far, and{' '}
                  <Val v={24} unit="V" src={CALC} /> four times as far.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className={H3}>What size wire do I need for landscape lighting?</h3>
                <p className={P} data-src={CALC}>
                  For <Val v={100} unit="W" src={CALC} /> of evenly spaced lights on <Val v={100} unit="ft" src={CALC} /> of cable,{' '}
                  <Size s={REACH.size100} />; for <Val v={50} unit="W" src={CALC} /> on the same length, <Size s={REACH.size50} />. The{' '}
                  <a href="#chart" className={LINK}>
                    chart
                  </a>{' '}
                  has other loads and lengths, and the calculator takes your own distances.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className={H3}>Does the NEC limit voltage drop in landscape lighting?</h3>
                <p className={P} data-src={RULE}>
                  No. Its <Val v={NOTES.onePct} unit="%" src={NOTE_BRANCH} /> and <Val v={NOTES.totalPct} unit="%" src={NOTE_FEEDER} /> are{' '}
                  <Link href="/guides/nec-voltage-drop" className={LINK}>
                    informational notes
                  </Link>{' '}
                  for branch circuits and feeders. Article 411, on low-voltage lighting, limits the voltage and the rating of the supply, and says
                  nothing about drop. The <Val v={LIGHT_MARGIN_PCT} unit="%" src={CALC} /> this page starts from is a target you can change.
                </p>
              </div>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[TABLES, CIRCUITS, RULE, SMALL, AMP, NOTE_BRANCH, NOTE_FEEDER, PF]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#low-voltage-lighting" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and how the calculated values are derived. NFPA 70®, National Electrical Code® and NEC® are registered trademarks
              of the National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
