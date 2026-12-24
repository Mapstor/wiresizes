import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { Figure } from '@/components/content/Figure';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { AmpOpening } from '@/components/look/AmpOpening';
import { Amp, BuyTable, Cfg, Ft, Gauge, LengthTable, Pair, Pct, ReceptacleTable } from '@/components/look/AmpParts';
import { LengthBars, LimitChart } from '@/components/look/Charts';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import {
  LOOK_BYLINE,
  LOOK_BYLINE_LINK,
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
import { AMP_VOLTS, wireSizeLink } from '@/lib/amp-guide';
import { GUIDE_30, LIMIT_ROWS, LOW_VOLTS, smallestFor } from '@/lib/amp-guides';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import { circuitAmps } from '@/lib/amp-lineup';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { EV_OCPD_PERCENT } from '@/lib/verified/nec-625';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';

// /guides/wire-size-for-30-amp (WSZ-042; research/kw: primary "wire size for 30 amp"): 10 AWG copper at exactly its
// 240.4(D) limit and 8 AWG aluminum, since 240.4(D) holds 10 AWG aluminum below 30 A (nec-240-4-d, nec-310-16,
// nec-110-14c); 240 V against 120 V, the RV case, with the 100 ft answer (nec-ch9-t8-t9, the 215.2(A) note:
// nec-continuous-load); the four 30 A receptacles (nema-receptacle-configs) and the dryers (mfr-dryer-range), RV outlet
// and 24 A EV chargers (nec-625-ev) that use them; 10 AWG on a larger breaker only through Table 240.4(G)
// (nec-440-hvac); a 30 A feeder to an outbuilding (225.39: nec-feeders-outbuildings); the ground wire
// (nec-250-grounding). WSZ-059: the opening in the words people search with, the usual mistakes, and Romex by its jacket
// (mfr-southwire-nm, held to 60 °C by nec-cable-rules). Every value from src/lib/amp-guides.ts.
const ROUTE = '/guides/wire-size-for-30-amp';
const URL = `https://wiresizes.com${ROUTE}`;

const G = GUIDE_30;
const { run: RUN } = G;
const CU10 = G.lengths.cu[0];
if (CU10.size !== G.cu) throw new Error('30 A guide: the length rows no longer start at the answer');

const TITLE = `${G.ratingA} Amp Wire Size: ${G.cu} Gauge Copper for a ${G.ratingA} Amp Breaker`;
const DESCRIPTION =
  `A ${G.ratingA} amp breaker needs ${G.cu} gauge copper wire, or ${G.al} gauge aluminum, at ${LOW_VOLTS} and ${AMP_VOLTS} volts. ` +
  `12 gauge is too thin. Dryer and RV outlets, Romex colors, distance.`;
/** The aluminum sizes of the long run, beside the copper ones of GUIDE_30. */
const AL_RUN = {
  need120: smallestFor('Al', G.al, G.ratingA, RUN.lengthFt, LOW_VOLTS),
  need240: smallestFor('Al', G.al, G.ratingA, RUN.lengthFt, AMP_VOLTS),
};

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: { type: 'article', locale: 'en_US', siteName: 'WireSizes.com', title: TITLE, description: DESCRIPTION, url: URL, images: shareImages(ROUTE) },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const AMP = 'nec-310-16';
const TERM = 'nec-110-14c';
const CABLE = 'nec-cable-rules';
const NMC = NM_DOMAIN;
const OCPD = 'nec-240-ocpd';
const SMALL = 'nec-240-4-d';
const LOAD = 'nec-continuous-load';
const GND = 'nec-250-grounding';
const OUTB = 'nec-feeders-outbuildings';
const NEMA = 'nema-receptacle-configs';
const DRYER = 'mfr-dryer-range';
const EV = 'nec-625-ev';
const HVAC = 'nec-440-hvac';
const RES = 'nec-ch9-t8-t9';
const VD = 'calc:voltage-drop';

const TOC: ([string, string] | [string, string, string])[] = [
  ['limit', `${G.cu} gauge copper, but ${G.al} gauge aluminum`, SMALL],
  ['volts', `${G.ratingA} amp wire size at ${AMP_VOLTS} and ${LOW_VOLTS} volts`, VD],
  ['receptacles', `${G.ratingA} amp outlets: dryer, RV and EV charger`, NEMA],
  ['mistakes', `Mistakes with ${G.ratingA} amp wire`, NEMA],
  ['bigger', `${G.cu} gauge wire on a bigger breaker`, SMALL],
  ['outbuilding', `${G.ratingA} amp feeder to a shed or garage`, OUTB],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: TITLE, description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

function A({ v, src = OCPD }: { v: number; src?: string }) {
  return <Val v={v} unit="A" src={src} />;
}
function C({ v }: { v: number }) {
  return <Val v={v} unit="°C" src={AMP} />;
}
function V({ v }: { v: number }) {
  return <Val v={v} unit="V" src={VD} />;
}

export default function WireSizeFor30AmpPage() {
  const [tt30, f630, f1030, f1430] = G.receptacles;
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main={`${G.ratingA} Amp Wire Size`} sub={`${G.cu} Gauge Copper for a ${G.ratingA} Amp Breaker`} joiner=": " src={AMP} />
        </header>

        <AmpOpening
          id="lineup-30"
          lineup="30"
          label={`Wires for a ${G.ratingA} amp breaker with their jackets cut back: ${G.cu}/2 Romex in an orange jacket, ${G.cu}/3 in a pink one and ${G.cu} gauge wires in conduit fit; 12/2 Romex, in a yellow jacket, is too thin.`}
          lead={
            <p className={LOOK_LEAD} data-src={SMALL}>
              <strong>
                A <Amp v={G.ratingA} src={OCPD} /> breaker needs <Gauge s={G.cu} /> copper wire, or <Gauge s={G.al} /> aluminum.
              </strong>{' '}
              That holds at {LOW_VOLTS} and {AMP_VOLTS} volts, in Romex and in conduit. <Gauge s="12" /> is too thin: the code stops it at{' '}
              <Amp v={G.twelveLimitA} src={SMALL} s />.
            </p>
          }
          caption={
            <span data-src={NMC}>
              <Gauge s={G.cu} /> Romex has an orange jacket. The pink one holds a third wire, the neutral a dryer&apos;s 4-wire outlet needs.
            </span>
          }
          table={
            <BuyTable
              id="buy-30"
              caption={
                <>
                  What to buy for a <Amp v={G.ratingA} src={OCPD} /> breaker
                </>
              }
              rows={[
                {
                  id: 'romex',
                  what: 'Romex (NM-B cable)',
                  note: (
                    <>
                      <span data-size={G.cu}>{G.cu}/3</span> for a 4-wire outlet, else <span data-size={G.cu}>{G.cu}/2</span>
                    </>
                  ),
                  src: CABLE,
                  cu: { size: G.cu, amps: G.cuRow.maxA, src: SMALL },
                },
                {
                  id: 'conduit',
                  what: 'Wires in conduit',
                  src: SMALL,
                  cu: { size: G.cu, amps: G.cuRow.maxA, src: SMALL },
                  al: { size: G.al, amps: circuitAmps(G.al, 'Al', 60) },
                },
                {
                  id: 'far-240',
                  what: (
                    <>
                      <Ft v={RUN.lengthFt} /> away at <V v={AMP_VOLTS} />
                    </>
                  ),
                  note: (
                    <>
                      full load, <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> drop
                    </>
                  ),
                  src: VD,
                  cu: { size: RUN.need240.size },
                  al: { size: AL_RUN.need240.size },
                },
                {
                  id: 'far-120',
                  what: (
                    <>
                      <Ft v={RUN.lengthFt} /> away at <V v={LOW_VOLTS} />
                    </>
                  ),
                  note: 'an RV outlet',
                  src: VD,
                  cu: { size: RUN.need120.size },
                  al: { size: AL_RUN.need120.size },
                },
                { id: 'ground', what: 'Ground wire', note: 'a cable already has it', src: GND, cu: { size: G.egc.cu }, al: { size: G.egc.al } },
              ]}
            />
          }
        />

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="limit" className="space-y-4">
            <h2 id="limit" className={H2} data-src={SMALL}>
              <Gauge s={G.cu} /> copper, but <Gauge s={G.al} /> aluminum
            </h2>
            <p className={P} data-src={AMP}>
              NEC Table 310.16 gives <Gauge s={G.cu} /> copper <A v={G.cuRow.a60} src={AMP} /> at <C v={G.low} /> and{' '}
              <A v={G.cuRow.a75} src={AMP} /> at <C v={G.high} />.{' '}
              <span data-src={SMALL}>
                240.4(D) then caps its breaker at <Amp v={G.cuRow.maxA} src={SMALL} s />, exactly this rating, so <Gauge s={G.cu} /> is both the
                smallest copper a <Amp v={G.ratingA} src={OCPD} /> breaker may protect and a wire already at its limit.
              </span>{' '}
              <span data-src={TERM}>The rating of the terminals, which 110.14(C) looks at on larger circuits, changes nothing here.</span>
            </p>
            <Figure
              caption={
                <>
                  <span data-src={SMALL}>
                    Each bar ends at the largest breaker 240.4(D) allows on the size; the dots show its Table 310.16 ampacity at <C v={G.low} /> (open)
                    and <C v={G.high} /> (filled). <Size s={G.cu} /> copper&apos;s bar ends at <A v={G.ratingA} />; <Size s={G.smallAl.size} />{' '}
                    aluminum&apos;s stops short of it.
                  </span>
                  <SourceLine domains={[AMP, SMALL]} />
                </>
              }
            >
              <LimitChart rows={LIMIT_ROWS} highlight={[`${G.cu}-Cu`, `${G.smallAl.size}-Al`]} ratingA={G.ratingA} low={G.low} high={G.high} />
            </Figure>
            <p className={P} data-src={SMALL}>
              Aluminum is where the limit bites: <Size s={G.smallAl.size} /> aluminum would reach <A v={G.ratingA} /> in the <C v={G.high} /> column,
              but 240.4(D) holds it to <A v={G.smallAl.maxA} src={SMALL} />. A <A v={G.ratingA} /> breaker takes <Size s={G.al} /> aluminum, with
              an <Size s={G.egc.al} /> aluminum ground wire.
            </p>
            <ChartPicture id="30-amp-wire-size-chart" />
          </section>

          <section aria-labelledby="volts" className="space-y-5">
            <h2 id="volts" className={H2} data-src={VD}>
              <Amp v={G.ratingA} src={OCPD} /> wire size at {AMP_VOLTS} and {LOW_VOLTS} volts
            </h2>
            <p className={P} data-src={VD}>
              The wire size is the same at <V v={AMP_VOLTS} /> and at <V v={LOW_VOLTS} />, the voltage of an RV&apos;s <Cfg c={G.rv.config} />; the
              distance is not, since the same drop in volts is twice the percentage at <V v={LOW_VOLTS} />. At the full <A v={G.ratingA} />, single-phase with the
              conductors at <Val v={RESISTANCE_TEMP_C} unit="°C" src={RES} /> in PVC conduit, <Size s={G.cu} /> copper reaches{' '}
              <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at <Ft v={CU10.ft240} /> on <V v={AMP_VOLTS} /> and at{' '}
              <Ft v={CU10.ft120} /> on <V v={LOW_VOLTS} />.
            </p>
            <p className={P} data-src={LOAD}>
              The <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> is from an{' '}
              <Link href="/guides/nec-voltage-drop" className={LINK}>
                informational note to 215.2(A)
              </Link>: feeders sized to keep the
              drop under it, with no more than <Val v={VOLTAGE_DROP_NOTE.totalPct} unit="%" src={LOAD} /> on feeder and branch circuits together,
              will provide reasonable efficiency. It is advice, not a limit.{' '}
              <span data-src={VD}>
                Over <Val v={RUN.lengthFt} unit="ft" src={VD} />, <Size s={G.cu} /> drops <Pct run={RUN.cu240} /> at <V v={AMP_VOLTS} /> and{' '}
                <Pct run={RUN.cu120} /> at <V v={LOW_VOLTS} />; staying within it takes <Size s={RUN.need240.size} /> copper (<Pct run={RUN.need240} />)
                and <Size s={RUN.need120.size} /> (<Pct run={RUN.need120} />).
              </span>
            </p>
            <Figure
              caption={
                <>
                  <span data-src={VD}>
                    One-way length at which <A v={G.ratingA} /> drops <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> on copper, at{' '}
                    <V v={LOW_VOLTS} /> (gray) and <V v={AMP_VOLTS} /> (copper).
                  </span>
                  <SourceLine domains={[RES, LOAD]} />
                </>
              }
            >
              <LengthBars rows={G.lengths.cu} ratingA={G.ratingA} highlight={G.cu} />
            </Figure>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6">
              <LengthTable id="lengths-30-cu" rows={G.lengths.cu} metal="Copper" both lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
              <LengthTable id="lengths-30-al" rows={G.lengths.al} metal="Aluminum" both lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
            </div>
            <p className={P}>
              Going up a size for distance means a larger ground wire too (250.122(B)); the{' '}
              <Link href={wireSizeLink(G.ratingA, { length: RUN.lengthFt })} className={LINK}>
                wire size calculator
              </Link>{' '}
              sizes both.
            </p>
          </section>

          <section aria-labelledby="receptacles" className="space-y-5">
            <h2 id="receptacles" className={H2} data-src={NEMA}>
              <Amp v={G.ratingA} src={NEMA} /> outlets: dryer, RV and EV charger
            </h2>
            <p className={P} data-src={NEMA}>
              Four outlets are rated <Amp v={G.ratingA} src={NEMA} s />, and they differ in voltage and in the wires that land on them.
              All four take the circuit&apos;s <Size s={G.cu} /> copper.
            </p>
            <ReceptacleTable id="receptacles-30" configs={G.receptacles} caption={`The ${G.ratingA} A outlets (receptacles)`} />
            <ul className={clsx(P, 'list-disc space-y-2 pl-5')}>
              <li data-src={DRYER}>
                {G.dryer.whirlpool} and {G.dryer.ge} both ask for a <A v={G.ratingA} src={DRYER} /> circuit for their electric dryers, with{' '}
                <Size s={G.cu} /> copper. {G.dryer.whirlpool}&apos;s instructions show a 4-wire cord on a <Cfg c={f1430.config} /> and a 3-wire cord on a{' '}
                <Cfg c={f1030.config} />, and say a 4-wire connection is required in homes built after {G.dryer.fourAfterYear}. The{' '}
                <Link href="/calculators/dryer-calculator" className={LINK}>
                  dryer calculator
                </Link>{' '}
                keeps the circuit apart from the dryer&apos;s load on a service.
              </li>
              <li data-src={NEMA}>
                An RV&apos;s <A v={G.ratingA} src={NEMA} /> outlet is a <Cfg c={tt30.config} /> at {tt30.volts} V; the{' '}
                <Link href="/calculators/rv-hookup-calculator" className={LINK}>
                  RV hookup calculator
                </Link>{' '}
                sizes it for your run.
              </li>
              <li data-src={EV}>
                An EV charger set to a <A v={G.ev.outputA} src={EV} /> output goes on a <A v={G.ev.breakerA} src={EV} /> breaker, because 625.41
                calls for at least <Val v={EV_OCPD_PERCENT} unit="%" src={EV} /> of the output; the{' '}
                <Link href="/guides/wire-size-for-ev-charger" className={LINK}>
                  EV charger wire guide
                </Link>{' '}
                has the makers&apos; tables.
              </li>
              <li data-src={NEMA}>
                The <Cfg c={f630.config} /> is the {f630.volts} V receptacle with two hots and a ground, for equipment with no neutral.
                The{' '}
                <Link href="/guides/wire-color-code#two-forty" className={LINK}>
                  wire color code
                </Link>{' '}
                shows what that means for a cable&apos;s white wire.
              </li>
            </ul>
          </section>

          <section aria-labelledby="mistakes" className="space-y-4">
            <h2 id="mistakes" className={H2} data-src={NEMA}>
              Mistakes with <Amp v={G.ratingA} src={OCPD} /> wire
            </h2>
            <ul className={LOOK_LIST}>
              <li data-src={NEMA}>
                <strong>
                  <span data-size={G.cu}>{G.cu}/2</span> cable to a 4-wire dryer outlet.
                </strong>{' '}
                A <Cfg c={f1430.config} /> takes two hots, a neutral and a ground, so it needs <span data-size={G.cu}>{G.cu}/3</span>.
              </li>
              <li data-src={NEMA}>
                <strong>Wiring an RV&apos;s outlet like a dryer&apos;s.</strong> The <Cfg c={tt30.config} /> is a {tt30.volts} V outlet with one hot, a
                neutral and a ground. Two hots on it would send {AMP_VOLTS} volts into a trailer built for {LOW_VOLTS}.
              </li>
              <li data-src={SMALL}>
                <strong>
                  <Gauge s={G.smallAl.size} /> aluminum in place of copper.
                </strong>{' '}
                240.4(D) holds it to <Amp v={G.smallAl.maxA} src={SMALL} s />. A <Amp v={G.ratingA} src={OCPD} /> breaker takes <Gauge s={G.al} />{' '}
                aluminum.
              </li>
              <li data-src={NMC}>
                <strong>Romex outdoors or in the ground.</strong> Southwire&apos;s sheet lists it for dry places, so the run to a shed or an RV
                pedestal takes another wiring method.
              </li>
            </ul>
          </section>

          <section aria-labelledby="bigger" className="space-y-4">
            <h2 id="bigger" className={H2} data-src={SMALL}>
              <Gauge s={G.cu} /> wire on a bigger breaker
            </h2>
            <p className={P} data-src={SMALL}>
              On an ordinary circuit, no: 240.4(D) protects <Size s={G.cu} /> copper at <A v={G.cuRow.maxA} src={SMALL} /> at most, so the next
              standard rating, <A v={G.over} />, needs <Size s={G.lengths.cu[1].size} />.{' '}
              <span data-src={HVAC}>
                Air conditioners are an exception: Table 240.4(G) sends their circuits to Article 440, where the wire follows
                the nameplate&apos;s minimum circuit ampacity and the breaker may be larger than 240.4(D) would allow. The{' '}
                <Link href="/calculators/air-conditioner-calculator" className={LINK}>
                  air conditioner calculator
                </Link>{' '}
                applies those rules.
              </span>
            </p>
          </section>

          <section aria-labelledby="outbuilding" className="space-y-4">
            <h2 id="outbuilding" className={H2} data-src={OUTB}>
              <Amp v={G.ratingA} src={OCPD} /> feeder to a shed or garage
            </h2>
            <p className={P} data-src={OUTB}>
              A <A v={G.ratingA} /> feeder takes the same <Pair cu={G.cu} al={G.al} />. At the building, 225.39 sets the least rating of its
              disconnecting means: <A v={G.disconnect.twoCircuits} src={OUTB} /> where the building has no more than two 2-wire circuits, and{' '}
              <A v={G.disconnect.others} src={OUTB} /> for a garage or other building with more, whatever the feeder behind it. The{' '}
              <Link href="/calculators/garage-subpanel-calculator" className={LINK}>
                garage subpanel calculator
              </Link>{' '}
              sizes the feeder for larger breakers. The{' '}
              <Link href="/guides/conduit-burial-depth" className={LINK}>
                conduit burial depth guide
              </Link>{' '}
              has the depth under a lawn, a driveway or a slab.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Is <Gauge s={G.cu} /> wire good for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={SMALL}>
                Yes, exactly: <Size s={G.cu} /> copper carries <A v={G.cuRow.a60} src={AMP} /> at <C v={G.low} />, and 240.4(D) allows a breaker up to{' '}
                <A v={G.cuRow.maxA} src={SMALL} /> on it.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can I use <Gauge s="12" /> wire on a <Amp v={G.ratingA} src={OCPD} /> breaker?
              </h3>
              <p className={P} data-src={SMALL}>
                No. 240.4(D) protects <Size s="12" /> copper at <A v={G.twelveLimitA} src={SMALL} /> at most.{' '}
                <span data-src={HVAC}>Air conditioners sized under Article 440 are the exception; their nameplate sets the wire.</span>
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> circuit at {AMP_VOLTS} volts?
              </h3>
              <p className={P} data-src={VD}>
                <Size s={G.cu} /> copper, which takes the full <A v={G.ratingA} /> <Ft v={CU10.ft240} /> before the drop reaches{' '}
                <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                What size wire for <Amp v={G.ratingA} src={OCPD} s /> at <Val v={RUN.lengthFt} unit="ft" src={VD} />?
              </h3>
              <p className={P} data-src={VD}>
                For the full load within <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />: <Size s={RUN.need240.size} /> copper at{' '}
                <V v={AMP_VOLTS} />, <Size s={RUN.need120.size} /> at <V v={LOW_VOLTS} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size aluminum wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={SMALL}>
                <Size s={G.al} /> aluminum. <Size s={G.smallAl.size} /> aluminum is held to <A v={G.smallAl.maxA} src={SMALL} /> by 240.4(D).
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={GND}>
                What size ground wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={GND}>
                <Pair cu={G.egc.cu} al={G.egc.al} />: a <A v={G.ratingA} /> breaker falls in the row for breakers up to{' '}
                <A v={G.egc.rowA} src={GND} /> in Table 250.122.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[AMP, SMALL, TERM, CABLE, NMC, OCPD, GND, NEMA, DRYER, EV, HVAC, OUTB, LOAD, RES]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#small-conductors" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and how the values are found. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the
              National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA. Romex® is a brand of Southwire.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
