import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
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
import { GUIDE_20, LIMIT_ROWS, LOW_VOLTS, smallestFor } from '@/lib/amp-guides';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import { circuitAmps } from '@/lib/amp-lineup';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { BOX_FILL_DOMAIN, VOLUME_PER_CONDUCTOR } from '@/lib/verified/nec-314-16';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { EV_OCPD_PERCENT } from '@/lib/verified/nec-625';
import { JACKETS_SINCE, JACKET_DOMAIN } from '@/lib/verified/house-wire-colors';
import { NM_CABLE } from '@/lib/verified/nec-separate-buildings';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';

// /guides/wire-size-for-20-amp (WSZ-042; research/kw: primary "wire size for 20 amp"): 12 AWG copper or 10 AWG aluminum
// in every column; why 14 AWG, which Table 310.16 lists at 20 A at 75 °C, may not go on a 20 A breaker (nec-240-4-d,
// nec-310-16, nec-110-14c); 120 V against 240 V over a run, with the 100 ft answer (nec-ch9-t8-t9, the
// 215.2(A) note: nec-continuous-load); the 5-20R and 6-20R (nema-receptacle-configs); a 16 A EV charger (nec-625-ev)
// and a plug-in hot tub (mfr-spas) on 20 A; NM cable (nec-cable-rules); the ground wire (nec-250-grounding). WSZ-059:
// the opening in the words people search with, the usual mistakes, and Romex by its jacket (mfr-southwire-nm, nema-nm-jackets).
// Every value from src/lib/amp-guides.ts.
const ROUTE = '/guides/wire-size-for-20-amp';
const URL = `https://wiresizes.com${ROUTE}`;

const G = GUIDE_20;
const { run: RUN } = G;
const CU12 = G.lengths.cu[0];
const CU10 = G.lengths.cu[1];
if (CU12.size !== G.cu) throw new Error('20 A guide: the length rows no longer start at the answer');

const TITLE = `${G.ratingA} Amp Wire Size: ${G.cu} Gauge Copper, Not ${G.small.size} Gauge`;
const DESCRIPTION =
  `A ${G.ratingA} amp breaker needs ${G.cu} gauge copper wire, or ${G.al} gauge aluminum. ${G.small.size} gauge stops at ${G.small.maxA} amps. ` +
  `Romex by jacket color, ${LOW_VOLTS} and ${AMP_VOLTS} volts, and how far it runs.`;
/** The aluminum sizes of the long run, beside the copper ones of GUIDE_20. */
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
const OCPD = 'nec-240-ocpd';
const SMALL = 'nec-240-4-d';
const LOAD = 'nec-continuous-load';
const GND = 'nec-250-grounding';
const NEMA = 'nema-receptacle-configs';
const EV = 'nec-625-ev';
const SPAS = 'mfr-spas';
const RES = 'nec-ch9-t8-t9';
const VD = 'calc:voltage-drop';
const BOX = BOX_FILL_DOMAIN;
const NMC = NM_DOMAIN;
const JACKET = JACKET_DOMAIN;
const BOX_IN3 = VOLUME_PER_CONDUCTOR;

const TOC: ([string, string] | [string, string, string])[] = [
  ['fourteen', `Can ${G.small.size} gauge wire go on a ${G.ratingA} amp breaker?`, SMALL],
  ['volts', `${G.ratingA} amp wire size at ${LOW_VOLTS} and ${AMP_VOLTS} volts`, VD],
  ['mistakes', `Mistakes with ${G.ratingA} amp wire`, SMALL],
  ['receptacles', `${G.ratingA} amp outlets`, NEMA],
  ['loads', `What else runs on ${G.ratingA} amps`, EV],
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

export default function WireSizeFor20AmpPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main={`${G.ratingA} Amp Wire Size`} sub={`${G.cu} Gauge Copper, Not ${G.small.size} Gauge`} joiner=": " src={AMP} />
        </header>

        <AmpOpening
          id="lineup-20"
          lineup="20"
          label={`Wires for a ${G.ratingA} amp breaker with their jackets cut back: ${G.cu}/2 Romex in a yellow jacket, ${G.cu}/3 in a purple one and ${G.cu} gauge wires in conduit fit; ${G.small.size}/2 Romex, in a white jacket, is too thin.`}
          lead={
            <p className={LOOK_LEAD} data-src={SMALL}>
              <strong>
                A <Amp v={G.ratingA} src={OCPD} /> breaker needs <Gauge s={G.cu} /> copper wire, or <Gauge s={G.al} /> aluminum.
              </strong>{' '}
              <Gauge s={G.small.size} /> is too thin: the code stops it at a <Amp v={G.small.maxA} src={SMALL} /> breaker, whatever the cable or its
              terminals.
            </p>
          }
          caption={
            <span data-src={NMC}>
              <Gauge s={G.cu} /> Romex has a yellow jacket, or a purple one with a third wire. The white jacket is <Gauge s={G.small.size} />: right on a{' '}
              <Amp v={G.small.maxA} src={SMALL} /> circuit, too thin on this one.
            </span>
          }
          table={
            <BuyTable
              id="buy-20"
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
                      <span data-size={G.cu}>{G.cu}/2</span>, or <span data-size={G.cu}>{G.cu}/3</span> with a second hot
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
                  al: { size: G.al, amps: circuitAmps(G.al, 'Al', 60), src: SMALL },
                },
                {
                  id: 'far-120',
                  what: (
                    <>
                      <Ft v={RUN.lengthFt} /> away at <V v={LOW_VOLTS} />
                    </>
                  ),
                  note: (
                    <>
                      full load, <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> drop
                    </>
                  ),
                  src: VD,
                  cu: { size: RUN.need120.size },
                  al: { size: AL_RUN.need120.size },
                },
                {
                  id: 'far-240',
                  what: (
                    <>
                      <Ft v={RUN.lengthFt} /> away at <V v={AMP_VOLTS} />
                    </>
                  ),
                  src: VD,
                  cu: { size: RUN.need240.size },
                  al: { size: AL_RUN.need240.size },
                },
                { id: 'ground', what: 'Ground wire', note: 'a cable already has it', src: GND, cu: { size: G.egc.cu }, al: { size: G.egc.al } },
              ]}
            />
          }
        />

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="fourteen" className="space-y-4">
            <h2 id="fourteen" className={H2} data-src={SMALL}>
              Can <Gauge s={G.small.size} /> wire go on a <Amp v={G.ratingA} src={OCPD} /> breaker?
            </h2>
            <p className={P} data-src={AMP}>
              <strong>No.</strong> NEC Table 310.16 alone would suggest it: <Gauge s={G.small.size} /> copper carries <A v={G.small.a60} src={AMP} /> at{' '}
              <C v={G.low} /> and <A v={G.small.a75} src={AMP} /> at <C v={G.high} />.{' '}
              <span data-src={SMALL}>
                240.4(D) overrides the table for the small sizes. It holds <Gauge s={G.small.size} /> copper to a <Amp v={G.small.maxA} src={SMALL} />{' '}
                breaker and <Gauge s={G.cu} /> to <Amp v={G.cuRow.maxA} src={SMALL} s />, so <Gauge s={G.cu} /> is the smallest copper a{' '}
                <Amp v={G.ratingA} src={OCPD} /> breaker may protect.
              </span>
            </p>
            <Figure
              caption={
                <>
                  <span data-src={SMALL}>
                    Each bar ends at the largest breaker 240.4(D) allows on the size; the dots show its Table 310.16 ampacity at <C v={G.low} /> (open)
                    and <C v={G.high} /> (filled). <Size s={G.small.size} /> copper&apos;s <C v={G.high} /> dot reaches <A v={G.ratingA} />, its bar
                    stops at <A v={G.small.maxA} src={SMALL} />.
                  </span>
                  <SourceLine domains={[AMP, SMALL]} />
                </>
              }
            >
              <LimitChart rows={LIMIT_ROWS} highlight={[`${G.cu}-Cu`, `${G.al}-Al`]} ratingA={G.ratingA} low={G.low} high={G.high} />
            </Figure>
            <p className={P} data-src={SMALL}>
              Aluminum moves the same way: <Size s={G.smallAl.size} /> aluminum carries <A v={G.smallAl.a75} src={AMP} /> at <C v={G.high} />, but
              240.4(D) holds it to <A v={G.smallAl.maxA} src={SMALL} />, so a <A v={G.ratingA} /> breaker takes <Size s={G.al} /> aluminum.{' '}
              <span data-src={TERM}>
                The terminal rating of 110.14(C), which splits the answer at larger ratings, makes no difference here.
              </span>
            </p>
            <p className={P} data-src={CABLE}>
              In Romex and other NM-B cable, 334.80 holds <Size s={G.cu} /> copper to the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> column, where it carries{' '}
              <A v={G.cuRow.a60} src={AMP} />: the same size, at exactly the breaker&apos;s rating.
            </p>
            <ChartPicture id="20-amp-wire-size-chart" />
          </section>

          <section aria-labelledby="volts" className="space-y-5">
            <h2 id="volts" className={H2} data-src={VD}>
              <Amp v={G.ratingA} src={OCPD} /> wire size at {LOW_VOLTS} and {AMP_VOLTS} volts
            </h2>
            <p className={P} data-src={VD}>
              The wire size is the same at either voltage; the distance is not. The same current drops the same number of volts, which is twice
              the percentage of <V v={LOW_VOLTS} /> as of <V v={AMP_VOLTS} />. At the full <A v={G.ratingA} />, single-phase with the conductors
              at <Val v={RESISTANCE_TEMP_C} unit="°C" src={RES} /> in PVC conduit, <Size s={G.cu} /> copper reaches{' '}
              <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at <Ft v={CU12.ft120} /> on <V v={LOW_VOLTS} /> and at{' '}
              <Ft v={CU12.ft240} /> on <V v={AMP_VOLTS} />.
            </p>
            <p className={P} data-src={LOAD}>
              That <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> comes from an{' '}
              <Link href="/guides/nec-voltage-drop" className={LINK}>
                informational note to 215.2(A)
              </Link>, which says feeders
              sized to keep the drop under it, with no more than <Val v={VOLTAGE_DROP_NOTE.totalPct} unit="%" src={LOAD} /> on feeder and branch
              circuits together, will provide reasonable efficiency. It is advice, not a limit.{' '}
              <span data-src={VD}>
                Over <Val v={RUN.lengthFt} unit="ft" src={VD} />, staying within it at full load takes <Size s={RUN.need120.size} /> copper at{' '}
                <V v={LOW_VOLTS} /> (<Pct run={RUN.need120} />) and <Size s={RUN.need240.size} /> at <V v={AMP_VOLTS} /> (<Pct run={RUN.need240} />).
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
              <LengthTable id="lengths-20-cu" rows={G.lengths.cu} metal="Copper" both lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
              <LengthTable id="lengths-20-al" rows={G.lengths.al} metal="Aluminum" both lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
            </div>
            <p className={P}>
              A larger wire for distance takes a larger ground wire too (250.122(B)); the{' '}
              <Link href={wireSizeLink(G.ratingA, { length: RUN.lengthFt })} className={LINK}>
                wire size calculator
              </Link>{' '}
              sizes both for your length and load.
            </p>
          </section>

          <section aria-labelledby="mistakes" className="space-y-4">
            <h2 id="mistakes" className={H2} data-src={SMALL}>
              Mistakes with <Amp v={G.ratingA} src={OCPD} /> wire
            </h2>
            <ul className={LOOK_LIST}>
              <li data-src={SMALL}>
                <strong>
                  Adding an outlet with <Gauge s={G.small.size} />.
                </strong>{' '}
                The breaker has to fit the thinnest wire behind it, so what you add to a <Amp v={G.ratingA} src={OCPD} /> circuit has to be{' '}
                <Gauge s={G.cu} /> too.
              </li>
              <li data-src={JACKET}>
                <strong>Trusting the jacket&apos;s color.</strong> Makers have colored Romex by size only since {JACKETS_SINCE}, and no code asks for
                it. The size printed on the jacket is the one that counts.
              </li>
              <li data-src={SMALL}>
                <strong>
                  <Gauge s={G.smallAl.size} /> aluminum in place of copper.
                </strong>{' '}
                240.4(D) holds it to <Amp v={G.smallAl.maxA} src={SMALL} s />; a <Amp v={G.ratingA} src={OCPD} /> breaker takes <Gauge s={G.al} />{' '}
                aluminum.
              </li>
              <li data-src={VD}>
                <strong>
                  <Gauge s={G.cu} /> to a far shed at {LOW_VOLTS} volts.
                </strong>{' '}
                The full load loses <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> of the voltage in <Ft v={CU12.ft120} />.{' '}
                <Ft v={RUN.lengthFt} /> away it takes <Gauge s={RUN.need120.size} />.
              </li>
            </ul>
          </section>

          <section aria-labelledby="receptacles" className="space-y-5">
            <h2 id="receptacles" className={H2} data-src={NEMA}>
              <Amp v={G.ratingA} src={NEMA} /> outlets
            </h2>
            <p className={P} data-src={NEMA}>
              Two outlets are rated <Amp v={G.ratingA} src={NEMA} s />: the <Cfg c={G.receptacles[0].config} /> at{' '}
              {G.receptacles[0].volts} V, with a hot and a neutral, and the <Cfg c={G.receptacles[1].config} /> at {G.receptacles[1].volts} V, with
              two hots. Both take the circuit&apos;s <Size s={G.cu} /> copper.
            </p>
            <ReceptacleTable id="receptacles-20" configs={G.receptacles} caption={`The ${G.ratingA} A outlets (receptacles)`} />
          </section>

          <section aria-labelledby="loads" className="space-y-4">
            <h2 id="loads" className={H2} data-src={EV}>
              What else runs on <Amp v={G.ratingA} src={OCPD} s />
            </h2>
            <p className={P} data-src={EV}>
              An EV charger set to a <A v={G.ev.outputA} src={EV} /> output goes on a <A v={G.ev.breakerA} src={EV} /> breaker: 625.41 calls for
              a breaker of at least <Val v={EV_OCPD_PERCENT} unit="%" src={EV} /> of the output. The{' '}
              <Link href="/guides/wire-size-for-ev-charger" className={LINK}>
                EV charger wire guide
              </Link>{' '}
              has the makers&apos; tables.
            </p>
            <p className={P} data-src={SPAS}>
              The {G.plugIn.join(' and ')} plug-in hot tub lists a <A v={G.ratingA} src={SPAS} /> circuit at <Val v={LOW_VOLTS} unit="V" src={SPAS} />;
              the{' '}
              <Link href="/calculators/hot-tub-calculator" className={LINK}>
                hot tub calculator
              </Link>{' '}
              sizes it with the drop over your run.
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
                Yes: <Size s={G.cu} /> copper carries <A v={G.cuRow.a60} src={AMP} /> at <C v={G.low} />, and 240.4(D) allows up to a{' '}
                <A v={G.cuRow.maxA} src={SMALL} /> breaker on it.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can I use <Gauge s={CU10.size} /> wire on a <Amp v={G.ratingA} src={OCPD} /> breaker?
              </h3>
              <p className={P} data-src={VD}>
                Yes. A larger wire is always allowed, and it runs farther: <Size s={CU10.size} /> copper reaches{' '}
                <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at <Ft v={CU10.ft120} /> on <V v={LOW_VOLTS} />, against{' '}
                <Ft v={CU12.ft120} /> for <Size s={G.cu} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                What size wire for <Amp v={G.ratingA} src={OCPD} s /> at {AMP_VOLTS} volts?
              </h3>
              <p className={P} data-src={VD}>
                <Gauge s={G.cu} /> copper, the same as at {LOW_VOLTS} volts. It runs twice as far: <Ft v={CU12.ft240} /> at the full load before{' '}
                <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> of the voltage is lost.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> circuit <Val v={RUN.lengthFt} unit="ft" src={VD} /> away?
              </h3>
              <p className={P} data-src={VD}>
                For the full load within <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />: <Size s={RUN.need120.size} /> copper at{' '}
                <V v={LOW_VOLTS} />, <Size s={RUN.need240.size} /> at <V v={AMP_VOLTS} />. A lighter load can stay on a smaller size.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={CABLE}>
                What size Romex for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={CABLE}>
                <span data-size={G.cu}>{G.cu}/2</span>, or <span data-size={G.cu}>{G.cu}/3</span> where the circuit needs a second hot. It carries{' '}
                <A v={G.cuRow.a60} src={AMP} /> in the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> column 334.80 holds NM-B cable to. To tell it by the color of its jacket, see{' '}
                <Link href="/guides/wire-color-code#romex" className={LINK}>
                  Romex cable colors
                </Link>.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size aluminum wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={SMALL}>
                <Size s={G.al} /> aluminum, with a <Size s={G.egc.al} /> aluminum ground wire. <Size s={G.smallAl.size} /> aluminum is held to{' '}
                <A v={G.smallAl.maxA} src={SMALL} /> by 240.4(D).
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={GND}>
                What size ground wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={GND}>
                <Pair cu={G.egc.cu} al={G.egc.al} />, from the <A v={G.egc.rowA} src={GND} /> row of Table 250.122.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={BOX}>
                How much box space does <Gauge s={G.cu} /> wire take?
              </h3>
              <p className={P} data-src={BOX}>
                <Val v={BOX_IN3[G.cu as '12'].in3} unit="in³" src={BOX} format={{ fixed: 2 }} /> for each <Size s={G.cu} /> wire that ends or is
                spliced in the box, against <Val v={BOX_IN3[G.small.size as '12'].in3} unit="in³" src={BOX} format={{ fixed: 2 }} /> for{' '}
                <Size s={G.small.size} /> (314.16(B)). Switches, receptacles, cable clamps and ground wires take volume too; the{' '}
                <Link href="/calculators/box-fill-calculator" className={LINK}>
                  box fill calculator
                </Link>{' '}
                adds them up.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[AMP, SMALL, TERM, CABLE, NMC, JACKET, OCPD, GND, NEMA, EV, SPAS, LOAD, RES, BOX]}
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
