import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { MetalSwap } from '@/components/calculators/MetalSwap';
import { Byline } from '@/components/content/Byline';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { MetalPriceChart } from '@/components/look/MetalPriceChart';
import { OnThisPage } from '@/components/look/OnThisPage';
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
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { ENGINE_ID as MATCH_ENGINE, shareOfCopper } from '@/lib/calculations/metal-match';
import { ENGINE_ID as DROP_ENGINE, NEC_SIG } from '@/lib/calculations/nec-voltage-drop';
import type { NecDrop } from '@/lib/calculations/nec-voltage-drop';
import {
  AC_PF,
  AC_RATIO,
  AC_SIZE,
  AWG_MORE,
  CENTS_PER_FT,
  FOUR_ZERO,
  PAIRS,
  RATIO,
  RUN,
  SERVICE,
  SIX,
  THREE_ZERO,
} from '@/lib/copper-aluminum-page';
import { articleDates } from '@/lib/page-dates';
import { AWG_CONSTANTS } from '@/lib/verified/awg';
import { ALUMINUM_PRICE_DOMAIN, COPPER_PRICE_DOMAIN, PRICE_YEAR, metalCentsPerLb } from '@/lib/verified/metal-prices';
import { ALLOY_2017, ALUMINUM_DOMAIN, DEVICES_2017 } from '@/lib/verified/nec-2017-rules';
import { NEC_2026_DOMAIN, NEC_2026_MIN_SIZES } from '@/lib/verified/nec-2026-edition';
import { max240_4D } from '@/lib/verified/nec-240-4-d';
import { NOTES } from '@/lib/verified/nec-voltage-drop-rules';

// /guides/copper-vs-aluminum-wire (WSZ-052, moved from voltagedropcalculator.org/blog/copper-vs-aluminum-wire-voltage-drop/
// and rebuilt): the aluminum that stands in for each copper size, by rating and by resistance, drawn to scale; what it loses
// in volts and saves in weight and metal; the NEC's rules for aluminum; the wiring of older homes. Numbers from
// src/lib/copper-aluminum-page.ts.
const ROUTE = '/guides/copper-vs-aluminum-wire';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Copper vs Aluminum Wire: Sizes, Voltage Drop and Weight';
const DESCRIPTION =
  'Aluminum wire two gauge numbers larger carries what copper does at half the weight, with a little more voltage drop. The matching size for every gauge.';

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
    images: ['/opengraph-image'],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const CALC = `calc:${MATCH_ENGINE}`;
const DCALC = `calc:${DROP_ENGINE}`;
const TABLES = 'nec-ch9-t8-t9';
const AMP = 'nec-310-16';
const SMALL = 'nec-240-4-d';
const TERM = 'nec-110-14c';
const SVC = 'nec-310-12';
const RES = 'conductor-resistance-20c';
const UNITS = 'nist-sp811-conversions';
const NOTE = 'nec-continuous-load';
const EXCERPTS = 'nec-2023-rule-excerpts';
const CPSC = 'cpsc-aluminum-wiring';
const SIG = { sig: NEC_SIG };

const TOC: [string, string][] = [
  ['size-chart', 'Copper to aluminum size chart'],
  ['resistance', 'Resistance in the same size'],
  ['voltage-drop', 'Voltage drop on the same run'],
  ['metal', 'Weight, and what the metal costs'],
  ['nec', 'What the NEC asks of aluminum'],
  ['older-homes', 'Aluminum wiring in older homes'],
  ['which', 'Which one to use'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Copper vs Aluminum Wire', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

const V = ({ r }: { r: NecDrop }) => <Val v={r.vdVolts} unit="V" src={DCALC} format={SIG} />;
const Pct = ({ r }: { r: NecDrop }) => <Val v={r.vdPct} unit="%" src={DCALC} format={SIG} />;
const limit = (size: string, material: 'Cu' | 'Al') => <Val v={max240_4D(size, material)?.max_ocpd_a as number} unit="A" src={SMALL} />;

const SERVICE_SHARE = shareOfCopper(SERVICE.byAmpacity, SERVICE.copper);

/** The seven columns of the size chart fit a 360 px phone and the text column at 1024 px. */
const PAIR_TH = clsx(RTH, '!min-w-0 max-sm:!px-[3px]');
const PAIR_TD = clsx(RTD, 'max-sm:!px-[3px]');

function Rule({ name, children }: { name: string; children: ReactNode }) {
  return (
    <li className="grid gap-x-6 gap-y-0.5 border-b border-cut-rule py-3 last:border-b-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <h3 className="font-display text-[15px] font-semibold leading-[1.6] text-ink">{name}</h3>
      <p className="text-[16.5px] leading-[1.55] text-ink">{children}</p>
    </li>
  );
}

export default function CopperVsAluminumPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Copper vs Aluminum Wire" sub="Sizes, voltage drop and weight" joiner=": " />
        </header>

        <section aria-label="Copper and aluminum side by side" className="mt-6">
          <MetalSwap
            lead={
              <p className={LOOK_LEAD} data-src={CALC}>
                <strong>To carry what copper carries, aluminum wire has to be about two gauge numbers larger</strong>, <Size s={SIX.byAmpacity.size} />{' '}
                aluminum for <Size s={SIX.copper.size} /> copper. It then weighs half as much and loses a few percent more voltage. In the same size,
                aluminum has <Num v={RATIO.min} src={CALC} format={{ fixed: 2 }} /> times copper&apos;s resistance.
              </p>
            }
          />
          <SourceLine domains={[TABLES, AMP, RES, COPPER_PRICE_DOMAIN, ALUMINUM_PRICE_DOMAIN]} />
        </section>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="size-chart" className="space-y-5">
            <h2 id="size-chart" className={H2}>
              Copper to aluminum size chart
            </h2>
            <p className={P} data-src={AMP}>
              Each row pairs a copper size with the smallest aluminum size rated for at least as much current in the <Val v={75} unit="°C" src={AMP} />{' '}
              column of NEC Table 310.16. The <Val v={60} unit="°C" src={AMP} /> and <Val v={90} unit="°C" src={AMP} /> columns pair them the same way.
            </p>
            <DataTable
              id="pairs"
              variant="ruled"
              dense
              src={CALC}
              caption="Copper wire sizes, the aluminum with the same rating or more, and the aluminum that loses no more voltage"
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(PAIR_TH, RSTICKY_TH)}>
                    Copper
                  </th>
                  <th scope="col" className={PAIR_TH}>
                    Rated
                  </th>
                  <th scope="col" className={PAIR_TH}>
                    Aluminum
                  </th>
                  <th scope="col" className={PAIR_TH}>
                    Rated
                  </th>
                  <th scope="col" className={PAIR_TH}>
                    Drop
                  </th>
                  <th scope="col" className={PAIR_TH}>
                    Weight
                  </th>
                  <th scope="col" className={PAIR_TH}>
                    Same drop
                  </th>
                </tr>
              </thead>
              <tbody>
                {PAIRS.map((p) => (
                  <tr key={p.copper.size}>
                    <th scope="row" className={RSTICKY_TD}>
                      <span data-size={p.copper.size}>{p.copper.size}</span>
                    </th>
                    <td className={PAIR_TD}>
                      <Val v={p.copper.ratedA} unit="A" src={AMP} unitFromSm />
                    </td>
                    <td className={clsx(PAIR_TD, 'font-semibold')}>
                      <span data-size={p.byAmpacity.size}>{p.byAmpacity.size}</span>
                    </td>
                    <td className={PAIR_TD}>
                      <Val v={p.byAmpacity.ratedA} unit="A" src={AMP} unitFromSm />
                    </td>
                    <td className={PAIR_TD}>
                      {p.moreDropPct >= 0 ? '+' : '−'}
                      <Val v={Math.abs(p.moreDropPct)} unit="%" src={CALC} format={{ fixed: 1 }} unitFromSm />
                    </td>
                    <td className={PAIR_TD}>
                      <Val v={shareOfCopper(p.byAmpacity, p.copper).weight} unit="%" src={CALC} format={{ fixed: 0 }} unitFromSm />
                    </td>
                    <td className={PAIR_TD}>
                      <span data-size={p.byResistance.size}>{p.byResistance.size}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <p className="text-[15px] leading-[1.55] text-cut-caption" data-src={CALC}>
              Sizes are AWG up to <Num v={4} src={CALC} />
              /0 and kcmil from <Num v={250} src={CALC} />. Ratings in amperes. Drop and weight compare the aluminum with the copper it replaces, in percent, on
              DC and for the bare metal. The last column is the first aluminum size that drops no more than the copper.
            </p>
            <SourceLine domains={[AMP, TABLES, RES]} />
            <p className={P} data-src={CALC}>
              <strong>
                Up to <Size s={SERVICE.copper.size} /> the answer is always two gauge numbers up
              </strong>
              , and the aluminum loses <Num v={AWG_MORE.min} src={CALC} format={{ fixed: 1 }} /> to{' '}
              <Val v={AWG_MORE.max} unit="%" src={CALC} format={{ fixed: 1 }} /> more. Above it the steps between sizes grow, and so does the difference:{' '}
              <Size s={THREE_ZERO.byAmpacity.size} /> loses <Val v={THREE_ZERO.moreDropPct} unit="%" src={CALC} format={{ fixed: 1 }} /> more than{' '}
              <Size s={THREE_ZERO.copper.size} /> copper, and <Size s={FOUR_ZERO.byAmpacity.size} />{' '}
              <Val v={FOUR_ZERO.moreDropPct} unit="%" src={CALC} format={{ fixed: 1 }} /> more than <Size s={FOUR_ZERO.copper.size} />.
            </p>
            <p className={P} data-src={SMALL}>
              Small wire has a breaker limit on top of its rating (240.4(D)): {limit('12', 'Al')} on <Size s="12" /> aluminum and {limit('10', 'Al')} on{' '}
              <Size s="10" />, where copper of those sizes may go on {limit('12', 'Cu')} and {limit('10', 'Cu')}. The{' '}
              <Link href="/calculators/wire-size-calculator" className={LINK}>
                wire size calculator
              </Link>{' '}
              applies it, with heat and bundling, in either metal.
            </p>
          </section>

          <section aria-labelledby="resistance" className="space-y-4">
            <h2 id="resistance" className={H2}>
              Resistance in the same size
            </h2>
            <p className={P} data-src={RES}>
              The aluminum in electrical wire has <Val v={AWG_CONSTANTS.aluminum_ECH19_pct_IACS} unit="%" src={RES} /> of the conductivity of annealed
              copper, the standard that other metals are measured against.{' '}
              <span data-src={CALC}>
                So at every size in NEC Chapter 9 Table 8, from <Size s="18" /> to <Size s="2000" />, it has <Num v={RATIO.min} src={CALC} format={{ fixed: 2 }} /> to{' '}
                <Num v={RATIO.max} src={CALC} format={{ fixed: 2 }} /> times copper&apos;s resistance, and loses that many times the voltage on DC.
              </span>
            </p>
            <p className={P} data-src={DCALC}>
              <strong>On AC motor loads the gap closes in large wire.</strong> Reactance is the same for both metals, and there it makes up much of the drop. In
              PVC conduit at a power factor of <Num v={AC_PF} src={DCALC} />, <Size s={AC_SIZE} /> aluminum loses{' '}
              <Num v={AC_RATIO.motor} src={DCALC} format={{ fixed: 1 }} /> times what copper of that size loses; at a power factor of{' '}
              <Num v={1} src={DCALC} /> it is <Num v={AC_RATIO.heater} src={DCALC} format={{ fixed: 1 }} /> times (Table 9).
            </p>
          </section>

          <section aria-labelledby="voltage-drop" className="space-y-5">
            <h2 id="voltage-drop" className={H2}>
              Voltage drop on the same run
            </h2>
            <p className={P} data-src={DCALC}>
              A feeder carries <Val v={RUN.copper.input.amps} unit="A" src={DCALC} /> at <Val v={RUN.copper.input.volts} unit="V" src={DCALC} />,{' '}
              <Val v={RUN.copper.input.lengthFt} unit="ft" src={DCALC} /> one way, in PVC conduit at a power factor of <Num v={1} src={DCALC} />. Sized for the
              current alone, neither metal keeps the drop within the <Val v={NOTES.onePct} unit="%" src={NOTE} /> the NEC&apos;s notes suggest. One size up, both do.
            </p>
            <DataTable
              id="same-run"
              variant="ruled"
              dense
              wrapLabels
              src={DCALC}
              caption="The same feeder in copper and in aluminum"
              className="max-w-[40rem]"
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Sized for
                  </th>
                  <th scope="col" className={RTH}>
                    Copper
                  </th>
                  <th scope="col" className={RTH}>
                    Drop
                  </th>
                  <th scope="col" className={RTH}>
                    Aluminum
                  </th>
                  <th scope="col" className={RTH}>
                    Drop
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  { key: 'amps', name: 'The current', cu: RUN.copper, al: RUN.aluminum },
                  { key: 'drop', name: 'The drop too', cu: RUN.copperFit, al: RUN.aluminumFit },
                ].map((row) => (
                  <tr key={row.key}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!font-display')}>
                      {row.name}
                    </th>
                    {[row.cu, row.al].flatMap((r) => [
                      <td key={`${r.input.material}-s`} className={RTD}>
                        <Size s={r.input.size} />
                      </td>,
                      <td key={`${r.input.material}-d`} className={RTD}>
                        <Pct r={r} />
                      </td>,
                    ])}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES, AMP]} />
            <p className={P} data-src={DCALC}>
              In volts, the last row is <V r={RUN.copperFit} /> in copper and <V r={RUN.aluminumFit} /> in aluminum. The{' '}
              <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                voltage drop calculator
              </Link>{' '}
              works out your run in either metal, and the{' '}
              <Link href="/guides/voltage-drop-chart" className={LINK}>
                voltage drop chart
              </Link>{' '}
              shows every size of both.
            </p>
          </section>

          <section aria-labelledby="metal" className="space-y-5">
            <h2 id="metal" className={H2}>
              Weight, and what the metal costs
            </h2>
            <p className={P} data-src={CALC}>
              Aluminum has less than a third of copper&apos;s density, <Num v={AWG_CONSTANTS.aluminum_ECH19_density_g_cm3} src={RES} format={{ fixed: 2 }} /> against{' '}
              <Num v={AWG_CONSTANTS.copper_density_g_cm3} src={RES} format={{ fixed: 2 }} /> grams per cubic centimeter. So the larger aluminum conductor still weighs
              about half as much: bare, <Val v={1000} unit="ft" src={CALC} /> of <Size s={SERVICE.byAmpacity.size} /> aluminum is{' '}
              <Val v={SERVICE.byAmpacity.lb} unit="lb" src={CALC} format={{ fixed: 0 }} /> and the <Size s={SERVICE.copper.size} /> copper it stands in for{' '}
              <Val v={SERVICE.copper.lb} unit="lb" src={CALC} format={{ fixed: 0 }} />.
            </p>
            <p className={P} data-src={CALC}>
              A pound of it is cheaper as well. The U.S. Geological Survey puts the average of {PRICE_YEAR} at{' '}
              <Num v={metalCentsPerLb('Al')} src={ALUMINUM_PRICE_DOMAIN} /> cents a pound for aluminum and <Num v={metalCentsPerLb('Cu')} src={COPPER_PRICE_DOMAIN} /> cents
              for copper.{' '}
              <strong>
                That puts <Num v={CENTS_PER_FT.copper} src={CALC} format={{ fixed: 0 }} /> cents of metal in a foot of <Size s={SERVICE.copper.size} /> copper and{' '}
                <Num v={CENTS_PER_FT.aluminum} src={CALC} format={{ fixed: 0 }} /> cents in a foot of <Size s={SERVICE.byAmpacity.size} /> aluminum
              </strong>
              , <Val v={SERVICE_SHARE.worth} unit="%" src={CALC} format={{ fixed: 0 }} /> as much. Drawing, stranding and insulating cost money for both, so
              the finished wires are closer in price than their metal.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={COPPER_PRICE_DOMAIN}>
                    Average United States prices in cents per pound: copper as cathode from U.S. producers, aluminum as ingot on the spot market. The
                    figures for {PRICE_YEAR} are the survey&apos;s estimates.
                  </span>
                  <SourceLine domains={[COPPER_PRICE_DOMAIN, ALUMINUM_PRICE_DOMAIN]} />
                </>
              }
            >
              <MetalPriceChart />
            </Figure>
          </section>

          <section aria-labelledby="nec" className="space-y-4">
            <h2 id="nec" className={H2}>
              What the NEC asks of aluminum
            </h2>
            <ul className="max-w-[42rem] border-y-2 border-ink">
              <Rule name="Smallest size">
                <span data-src={EXCERPTS}>
                  <Size s="12" />, against <Size s="14" /> for copper (310.3(A)).
                </span>{' '}
                <span data-src={NEC_2026_DOMAIN}>
                  The 2026 edition lets copper go down to <Size s={NEC_2026_MIN_SIZES.Cu} /> and keeps aluminum at <Size s={NEC_2026_MIN_SIZES.Al} />.
                </span>
              </Rule>
              <Rule name="Alloy">
                <span data-src={ALUMINUM_DOMAIN}>
                  An {ALLOY_2017.series} series alloy, for solid wire of <Size s={ALLOY_2017.solid[0]} /> to <Size s={ALLOY_2017.solid[2]} /> and stranded building
                  wire of <Size s={ALLOY_2017.strandedFrom} /> to <Size s={ALLOY_2017.strandedTo} /> (310.106(B), 2017 edition).
                </span>
              </Rule>
              <Rule name="Terminals">
                <span data-src={ALUMINUM_DOMAIN}>
                  Lugs and connectors must be identified for aluminum. Copper and aluminum may touch in one only if it is identified for that, too (110.14, 2017
                  edition).
                </span>
              </Rule>
              <Rule name="Switches and receptacles">
                <span data-src={ALUMINUM_DOMAIN}>
                  Rated <Val v={DEVICES_2017.ratedToA} unit="A" src={ALUMINUM_DOMAIN} /> or less and wired straight to aluminum, they carry the mark{' '}
                  {DEVICES_2017.marking} (404.14(C) and 406.3(C), 2017 edition).
                </span>
              </Rule>
            </ul>
            <SourceLine domains={[EXCERPTS, NEC_2026_DOMAIN, ALUMINUM_DOMAIN]} />
            <p className={P}>
              Your state may enforce an older or a newer edition:{' '}
              <Link href="/guides/nec-code-compliance" className={LINK}>
                NEC editions by state
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="older-homes" className="space-y-4">
            <h2 id="older-homes" className={H2}>
              Aluminum wiring in older homes
            </h2>
            <p className={P} data-src={CPSC}>
              From 1965 to the mid-1970s many houses got aluminum on their ordinary <Num v={15} src={CPSC} /> and <Val v={20} unit="A" src={CPSC} /> circuits. The
              U.S. Consumer Product Safety Commission had them surveyed:{' '}
              <strong>
                homes built before 1972 and wired with aluminum were <Num v={55} src={CPSC} /> times more likely than copper-wired ones to have a connection at an
                outlet reach fire hazard conditions
              </strong>
              . The connections deteriorate, their resistance rises, and they overheat.
            </p>
            <p className={P} data-src={CPSC}>
              Warm cover plates, flickering lights, dead circuits and a smell of burning plastic are signs, though connections also fail without any. The cable
              jacket says “Al” or “Aluminum”. CPSC accepts three permanent repairs: new copper cable, the COPALUM crimp and the AlumiConn connector, each a job
              for a qualified electrician. It does not extend this to the larger aluminum cable that feeds a service, a dryer or a range.
            </p>
            <SourceLine domains={[CPSC]} />
          </section>

          <section aria-labelledby="which" className="space-y-4">
            <h2 id="which" className={H2}>
              Which one to use
            </h2>
            <ul className="max-w-[35rem] list-disc space-y-3 pl-6 text-[17px] leading-[1.65] text-ink marker:text-cut-line">
              <li data-src={CALC}>
                <strong>
                  Branch circuits up to <Val v={30} unit="A" src={SMALL} />: copper.
                </strong>{' '}
                Aluminum needs larger wire, lower breakers and marked devices, and there is little metal to save: a <Val v={1000} unit="ft" src={CALC} /> length of{' '}
                <Size s="12" /> holds <Val v={PAIRS[0].copper.lb} unit="lb" src={CALC} format={{ fixed: 0 }} /> of copper.
              </li>
              <li data-src={CALC}>
                <strong>Services, feeders and long runs: compare both.</strong> There are few connections to make, and every foot of large wire saves weight and
                metal.
              </li>
              <li data-src={TABLES}>
                <strong>Crowded conduit: copper.</strong> Bare, <Size s={SERVICE.byAmpacity.size} /> aluminum measures{' '}
                <Val v={SERVICE.byAmpacity.diameterIn} unit="in" src={TABLES} format={{ fixed: 3 }} /> across and <Size s={SERVICE.copper.size} /> copper{' '}
                <Val v={SERVICE.copper.diameterIn} unit="in" src={TABLES} format={{ fixed: 3 }} />, so aluminum can need the next{' '}
                <Link href="/calculators/conduit-fill-calculator" className={LINK}>
                  size of conduit
                </Link>
                .
              </li>
            </ul>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>
                Is <span data-size={SERVICE.byAmpacity.size}>{SERVICE.byAmpacity.size}</span> aluminum the same as{' '}
                <span data-size={SERVICE.copper.size}>{SERVICE.copper.size}</span> copper?
              </h3>
              <p className={P} data-src={AMP}>
                In rating, nearly: <Val v={SERVICE.byAmpacity.ratedA} unit="A" src={AMP} /> against <Val v={SERVICE.copper.ratedA} unit="A" src={AMP} /> at{' '}
                <Val v={75} unit="°C" src={AMP} />. The aluminum loses <Val v={SERVICE.moreDropPct} unit="%" src={CALC} format={{ fixed: 1 }} /> more voltage.{' '}
                <span data-src={SVC}>
                  Either one serves a{' '}
                  <Link href="/guides/wire-size-for-200-amp" className={LINK}>
                    <Val v={200} unit="A" src={SVC} /> house service
                  </Link>{' '}
                  (Table 310.12).
                </span>
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                What size aluminum wire replaces <span data-size={SIX.copper.size}>{SIX.copper.size}</span> gauge copper?
              </h3>
              <p className={P} data-src={AMP}>
                <Size s={SIX.byAmpacity.size} />: both are rated <Val v={SIX.copper.ratedA} unit="A" src={AMP} /> at <Val v={75} unit="°C" src={AMP} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Can you connect copper to aluminum wire?</h3>
              <p className={P} data-src={ALUMINUM_DOMAIN}>
                Only with a connector identified for joining the two. An ordinary splice where the metals touch is not allowed (110.14, 2017 edition).
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Is aluminum wiring allowed in a house?</h3>
              <p className={P}>
                Yes, within the{' '}
                <a href="#nec" className={LINK}>
                  rules above
                </a>
                . The trouble is with the small branch circuits of{' '}
                <a href="#older-homes" className={LINK}>
                  older homes
                </a>
                .
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Does copper-clad aluminum count as aluminum?</h3>
              <p className={P} data-src={AMP}>
                For its rating, yes. Table 310.16 has one column for both.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[
                TABLES,
                AMP,
                RES,
                UNITS,
                COPPER_PRICE_DOMAIN,
                ALUMINUM_PRICE_DOMAIN,
                SMALL,
                TERM,
                SVC,
                NOTE,
                EXCERPTS,
                NEC_2026_DOMAIN,
                ALUMINUM_DOMAIN,
                CPSC,
              ]}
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
              describes each source and how the calculated values are derived. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the
              National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
