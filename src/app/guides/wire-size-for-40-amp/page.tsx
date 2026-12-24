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
import { Amp, BuyTable, Cfg, DropText, Ft, Gauge, LadderTable, LengthTable, Pair, Pct } from '@/components/look/AmpParts';
import { AmpDropChart, AmpLadder } from '@/components/look/Charts';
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
import { AMP_VOLTS, DROP_50_LENGTHS, wireSizeLink } from '@/lib/amp-guide';
import { GUIDE_40, LOW_VOLTS } from '@/lib/amp-guides';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { SER_DOMAIN, serForFeeder } from '@/lib/ser-cable';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { SE_CABLE_DOMAIN, seRef } from '@/lib/verified/nec-338';
import { EV_OCPD_PERCENT } from '@/lib/verified/nec-625';
import { TABLE_AMBIENT } from '@/lib/verified/nec-310-16';
import { DISCONNECT_MIN_A, NM_CABLE } from '@/lib/verified/nec-separate-buildings';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';

// /guides/wire-size-for-40-amp (WSZ-042; research/kw: primary "wire size for 40 amp"): 8 AWG copper in every column and
// aluminum split by the terminals (nec-310-16, nec-110-14c, nec-cable-rules); 8 AWG NM cable at exactly 40 A; ranges
// (Frigidaire's and Whirlpool's instructions: mfr-dryer-range) and 32 A EV chargers (nec-625-ev) on 40 A; the voltage
// drop at 240 V (nec-ch9-t8-t9, the 215.2(A) note: nec-continuous-load); 10 AWG held to 30 A (nec-240-4-d)
// with Table 240.4(G)'s air conditioners (nec-440-hvac); a 40 A subpanel (nec-250-32, nec-feeders-outbuildings); the
// ground wire (nec-250-grounding). WSZ-059: the opening in the words people search with, and what to buy by kind of cable
// (mfr-southwire-nm, mfr-southwire-ser). Every value from src/lib/amp-guides.ts.
const ROUTE = '/guides/wire-size-for-40-amp';
const URL = `https://wiresizes.com${ROUTE}`;

const G = GUIDE_40;
const { nm: NM, c75: C75, run: RUN, frigidaire: F, whirlpool: W } = G;
const CU8 = G.lengths.cu[0];
if (CU8.size !== NM.cu.size) throw new Error('40 A guide: the length rows no longer start at the answer');

const TITLE = `${G.ratingA} Amp Wire Size: ${NM.cu.size} Gauge Copper for a ${G.ratingA} Amp Breaker`;
const DESCRIPTION =
  `A ${G.ratingA} amp breaker needs ${NM.cu.size} gauge copper wire, in Romex or in conduit. ${G.ladder.cu[0].size} gauge stops at ${G.tenLimitA} amps. ` +
  `Aluminum sizes, range and EV circuits, ground wire, distance.`;
/** The aluminum SER cable of a feeder at 75 °C terminals. */
const SER = serForFeeder(G.ratingA, 75);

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
const SE = SE_CABLE_DOMAIN;
const OCPD = 'nec-240-ocpd';
const SMALL = 'nec-240-4-d';
const LOAD = 'nec-continuous-load';
const GND = 'nec-250-grounding';
const SEP = 'nec-250-32';
const OUTB = 'nec-feeders-outbuildings';
const RANGE = 'mfr-dryer-range';
const EV = 'nec-625-ev';
const HVAC = 'nec-440-hvac';
const RES = 'nec-ch9-t8-t9';
const VD = 'calc:voltage-drop';

const TOC: ([string, string] | [string, string, string])[] = [
  ['column', `Copper takes ${NM.cu.size} gauge; aluminum depends on the terminals`, TERM],
  ['nm-cable', `${NM.cu.size} gauge Romex at exactly ${G.ratingA} amps`, CABLE],
  ['ranges', `Ranges and EV chargers on ${G.ratingA} amps`, RANGE],
  ['subpanel', `${G.ratingA} amp subpanel wire size`, SEP],
  ['distance', `${G.ratingA} amp wire size by distance`, VD],
  ['ampacities', 'How many amps each size carries', AMP],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: TITLE, description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

function A({ v, src = OCPD }: { v: number; src?: string }) {
  return <Val v={v} unit="A" src={src} />;
}
function C({ v }: { v: number }) {
  return <Val v={v} unit="°C" src={TERM} />;
}

export default function WireSizeFor40AmpPage() {
  const ten = G.ladder.cu[0];
  if (ten.size !== '10') throw new Error('40 A guide: the copper ladder no longer starts at 10 AWG');
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main={`${G.ratingA} Amp Wire Size`} sub={`${NM.cu.size} Gauge Copper for a ${G.ratingA} Amp Breaker`} joiner=": " src={AMP} />
        </header>

        <AmpOpening
          id="lineup-40"
          lineup="40"
          label={`Wires for a ${G.ratingA} amp breaker with their jackets cut back: ${NM.cu.size}/3 and ${NM.cu.size}/2 Romex in black jackets and ${NM.cu.size} gauge wires in conduit fit; ${ten.size}/3 Romex, in a pink jacket, is too thin.`}
          lead={
            <p className={LOOK_LEAD} data-src={AMP}>
              <strong>
                A <Amp v={G.ratingA} src={OCPD} /> breaker needs <Gauge s={NM.cu.size} /> copper wire, in Romex or in conduit.
              </strong>{' '}
              <span data-src={TERM}>
                Aluminum takes <Gauge s={NM.al.size} />, or <Gauge s={C75.al.size} /> where the breaker and everything else it connects to are marked
                for <C v={G.high} /> wire.
              </span>
            </p>
          }
          caption={
            <span data-src={NMC}>
              <Gauge s={ten.size} /> stops at a <Amp v={G.tenLimitA} src={SMALL} /> breaker. From <Gauge s={NM.cu.size} /> up Romex is black, so only
              the print on the jacket tells the size.
            </span>
          }
          table={
            <BuyTable
              id="buy-40"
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
                      <span data-size={NM.cu.size}>{NM.cu.size}/3</span> with a neutral, <span data-size={NM.cu.size}>{NM.cu.size}/2</span> without
                    </>
                  ),
                  src: CABLE,
                  cu: { size: NM.cu.size, amps: NM.cu.ampacity },
                },
                {
                  id: 'c75',
                  what: (
                    <>
                      Wires in conduit, all terminals marked <C v={G.high} />
                    </>
                  ),
                  src: TERM,
                  cu: { size: C75.cu.size, amps: C75.cu.ampacity },
                  al: { size: C75.al.size, amps: C75.al.ampacity },
                },
                {
                  id: 'c60',
                  what: 'Wires in conduit, any other terminals',
                  src: TERM,
                  cu: { size: NM.cu.size, amps: NM.cu.ampacity },
                  al: { size: NM.al.size, amps: NM.al.ampacity },
                },
                {
                  id: 'ser',
                  what: 'SER cable to a subpanel',
                  note: (
                    <>
                      terminals marked <C v={G.high} />
                    </>
                  ),
                  src: SER_DOMAIN,
                  al: { cable: SER.name, amps: SER.a75 },
                },
                { id: 'ground', what: 'Ground wire', note: 'a cable already has it', src: GND, cu: { size: G.egc.cu }, al: { size: G.egc.al } },
              ]}
            />
          }
        />

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="column" className="space-y-4">
            <h2 id="column" className={H2} data-src={TERM}>
              Copper takes <Gauge s={NM.cu.size} />; aluminum depends on the terminals
            </h2>
            <p className={P} data-src={TERM}>
              110.14(C)(1)(a) sizes circuits this large from the <C v={G.low} /> column of NEC Table 310.16, and opens the <C v={G.high} /> column only
              where the equipment is listed and identified for <C v={G.high} /> conductors. At <Amp v={G.ratingA} src={OCPD} s /> that choice moves
              aluminum, not copper.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={AMP}>
                    What the sizes around <A v={G.ratingA} /> carry in the <C v={G.low} /> column (open dots) and the <C v={G.high} /> column (filled).{' '}
                    <Size s={NM.cu.size} /> copper reaches <A v={G.ratingA} /> in both; <Size s={C75.al.size} /> aluminum only in the{' '}
                    <C v={G.high} /> column.
                  </span>
                  <SourceLine domains={[AMP, TERM]} />
                </>
              }
            >
              <AmpLadder guide={G} />
            </Figure>
            <p className={P} data-src={AMP}>
              <Size s={NM.cu.size} /> copper carries <A v={NM.cu.ampacity} src={AMP} /> at <C v={G.low} /> and <A v={C75.cu.ampacity} src={AMP} /> at{' '}
              <C v={G.high} />. The next size down, <Size s={ten.size} />, carries only <A v={ten.a75} src={AMP} /> even at <C v={G.high} />,{' '}
              <span data-src={SMALL}>and 240.4(D) holds it to a <A v={G.tenLimitA} src={SMALL} /> breaker anyway.</span> In aluminum,{' '}
              <Size s={NM.al.size} /> carries <A v={NM.al.ampacity} src={AMP} /> at <C v={G.low} />, while <Size s={C75.al.size} /> reaches{' '}
              <A v={C75.al.ampacity} src={AMP} /> only at <C v={G.high} />.
            </p>
            <ChartPicture id="40-amp-wire-size-chart" />
          </section>

          <section aria-labelledby="nm-cable" className="space-y-4">
            <h2 id="nm-cable" className={H2} data-src={CABLE}>
              <Gauge s={NM.cu.size} /> Romex at exactly <Amp v={G.ratingA} src={OCPD} s />
            </h2>
            <p className={P} data-src={CABLE}>
              334.80 holds NM-B cable, sold as Romex, to the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> column, where <Size s={NM.cu.size} /> copper
              carries <A v={NM.cu.ampacity} src={AMP} />, the breaker&apos;s rating with nothing to spare. Its{' '}
              <Val v={NM_CABLE.correctionsFromC} unit="°C" src={CABLE} /> rating is the starting point for heat and bundling corrections, and the
              result may not exceed the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> value. The{' '}
              <Link href={wireSizeLink(G.ratingA)} className={LINK}>
                wire size calculator
              </Link>{' '}
              applies both for cable in a hot attic or bundled with others.
            </p>
          </section>

          <section aria-labelledby="ranges" className="space-y-4">
            <h2 id="ranges" className={H2} data-src={RANGE}>
              Ranges and EV chargers on <Amp v={G.ratingA} src={OCPD} s />
            </h2>
            <p className={P} data-src={RANGE}>
              {F.brand}&apos;s electric range instructions call for a <Cfg c={F.receptacle} /> with a matching{' '}
              <A v={F.cordA} src={RANGE} /> range cord, and on a 4-wire <A v={G.ratingA} /> circuit at least <Size s={F.hot} /> copper for the hots,{' '}
              <Size s={F.neutral} /> for the neutral and <Size s={F.ground} /> for the ground, a size larger than the <Size s={G.egc.cu} /> of{' '}
              <span data-src={GND}>Table 250.122</span>. {W.brand}&apos;s freestanding
              ranges rated <Val v={W.kwFrom} unit="kW" src={RANGE} /> to <Val v={W.kwTo} unit="kW" src={RANGE} /> at{' '}
              <Val v={AMP_VOLTS} unit="V" src={RANGE} /> take a <A v={W.circuitsA[0]} src={RANGE} /> or <A v={W.circuitsA[1]} src={RANGE} /> circuit.
              The{' '}
              <Link href="/calculators/range-calculator" className={LINK}>
                range calculator
              </Link>{' '}
              works out a range&apos;s load from its rating.
            </p>
            <p className={P} data-src={EV}>
              An EV charger set to a <A v={G.ev.outputA} src={EV} /> output goes on a <A v={G.ev.breakerA} src={EV} /> breaker, because 625.41
              calls for at least <Val v={EV_OCPD_PERCENT} unit="%" src={EV} /> of the output. The{' '}
              <Link href="/guides/wire-size-for-ev-charger" className={LINK}>
                EV charger wire guide
              </Link>{' '}
              has the makers&apos; tables.
            </p>
          </section>

          <section aria-labelledby="subpanel" className="space-y-4">
            <h2 id="subpanel" className={H2} data-src={SEP}>
              <Amp v={G.ratingA} src={OCPD} /> subpanel wire size
            </h2>
            <p className={P} data-src={AMP}>
              A <Amp v={G.ratingA} src={OCPD} /> feeder to a subpanel takes the same sizes: <Gauge s={NM.cu.size} /> copper, or{' '}
              <Gauge s={NM.al.size} /> aluminum (<Gauge s={C75.al.size} /> with <C v={G.high} /> terminations).{' '}
              <span data-src={SER_DOMAIN}>
                In aluminum SER cable that is <span className="whitespace-nowrap">{SER.name}</span> with <C v={G.high} /> terminations.
              </span>{' '}
              <span data-src={SE}>
                SER is for runs above ground: SE cable may not go underground, in a raceway or without one ({seRef('underground')}).
              </span>{' '}
              The service entrance page lists{' '}
              <Link href="/calculators/service-entrance-calculator#ser-cable" className={LINK}>
                every SER size with its amps
              </Link>
              .
            </p>
            <p className={P} data-src={SEP}>
              A feeder to a separate building, such as a shed, runs four wires: two hots, the neutral and a ground wire, which stays apart from the
              neutral at that building (250.32(B)(1)).{' '}
              <span data-src={OUTB}>
                The building&apos;s disconnect is rated at least <A v={DISCONNECT_MIN_A.allOthers} src={OUTB} />, more than the feeder, unless it has
                no more than two 2-wire circuits (225.39).
              </span>{' '}
              The{' '}
              <Link href="/calculators/garage-subpanel-calculator" className={LINK}>
                garage subpanel calculator
              </Link>{' '}
              sizes it for your distance.
            </p>
          </section>

          <section aria-labelledby="distance" className="space-y-5">
            <h2 id="distance" className={H2} data-src={VD}>
              <Amp v={G.ratingA} src={OCPD} /> wire size by distance
            </h2>
            <p className={P} data-src={VD}>
              At the full <A v={G.ratingA} /> over <Val v={RUN.lengthFt} unit="ft" src={VD} />, single-phase at <Val v={AMP_VOLTS} unit="V" src={VD} />{' '}
              with the conductors at <Val v={RESISTANCE_TEMP_C} unit="°C" src={RES} /> in PVC conduit: <Size s={NM.cu.size} /> copper drops <DropText run={RUN.cu} />,{' '}
              <Size s={NM.al.size} /> aluminum <DropText run={RUN.alNm} /> and <Size s={C75.al.size} /> aluminum <DropText run={RUN.al75} />.
            </p>
            <p className={P} data-src={LOAD}>
              An{' '}
              <Link href="/guides/nec-voltage-drop" className={LINK}>
                informational note to 215.2(A)
              </Link>{' '}
              says feeders sized to keep the drop under <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />,
              with no more than <Val v={VOLTAGE_DROP_NOTE.totalPct} unit="%" src={LOAD} /> on feeder and branch circuits together, will provide
              reasonable efficiency. It is advice, not a limit; the lengths below are where each size reaches it at the full rating.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={VD}>
                    Voltage drop of a <A v={G.ratingA} /> circuit at full load, single-phase at <Val v={AMP_VOLTS} unit="V" src={VD} />, against one-way
                    length, with the 215.2(A) note&apos;s <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />.
                  </span>
                  <SourceLine domains={[AMP, RES, LOAD]} />
                </>
              }
            >
              <AmpDropChart guide={G} lengths={DROP_50_LENGTHS} />
            </Figure>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6">
              <LengthTable id="lengths-40-cu" rows={G.lengths.cu} metal="Copper" both={false} lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
              <LengthTable id="lengths-40-al" rows={G.lengths.al} metal="Aluminum" both={false} lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
            </div>
            <p className={P} data-src={GND}>
              A larger wire for distance takes a larger ground wire too, in proportion (250.122(B)); the wire size calculator sizes both.
            </p>
          </section>

          <section aria-labelledby="ampacities" className="space-y-5">
            <h2 id="ampacities" className={H2} data-src={AMP}>
              How many amps each size carries
            </h2>
            <p className={P} data-src={AMP}>
              Both columns of{' '}
              <Link href="/guides/nec-table-310-16" className={LINK}>
                NEC Table 310.16
              </Link>{' '}
              for the sizes on either side of the answer. The table assumes an ambient temperature of{' '}
              <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} /> and no more than three current-carrying conductors together.
            </p>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6">
              <LadderTable id="ampacities-40-cu" rows={G.ladder.cu} metal="Copper" low={G.low} high={G.high} />
              <LadderTable id="ampacities-40-al" rows={G.ladder.al} metal="Aluminum" low={G.low} high={G.high} />
            </div>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Is <Gauge s={NM.cu.size} /> wire good for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={AMP}>
                Yes, as Romex or as single wires in conduit: it carries <A v={NM.cu.ampacity} src={AMP} /> at <C v={G.low} /> and{' '}
                <A v={C75.cu.ampacity} src={AMP} /> at <C v={G.high} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can <Gauge s={ten.size} /> wire go on a <Amp v={G.ratingA} src={OCPD} /> breaker?
              </h3>
              <p className={P} data-src={SMALL}>
                Not on an ordinary circuit: 240.4(D) protects <Size s={ten.size} /> copper at <A v={G.tenLimitA} src={SMALL} /> at most.{' '}
                <span data-src={HVAC}>
                  Air conditioners are the exception, since Table 240.4(G) sends them to Article 440; the{' '}
                  <Link href="/calculators/air-conditioner-calculator" className={LINK}>
                    air conditioner calculator
                  </Link>{' '}
                  applies it.
                </span>
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size wire for <Amp v={G.ratingA} src={OCPD} s /> at {AMP_VOLTS} volts?
              </h3>
              <p className={P} data-src={VD}>
                <Size s={NM.cu.size} /> copper; at the full <A v={G.ratingA} /> it drops <Pct run={RUN.cu} /> over{' '}
                <Val v={RUN.lengthFt} unit="ft" src={VD} /> and reaches <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at{' '}
                <Ft v={CU8.ft240} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size aluminum wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={TERM}>
                <Size s={NM.al.size} /> at <C v={G.low} /> terminals, <Size s={C75.al.size} /> where every termination is listed and identified for{' '}
                <C v={G.high} /> conductors, with an <Size s={G.egc.al} /> aluminum ground wire.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={GND}>
                What size ground wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={GND}>
                <Pair cu={G.egc.cu} al={G.egc.al} />, from the <A v={G.egc.rowA} src={GND} /> row of Table 250.122.{' '}
                <span data-src={RANGE}>
                  {F.brand}&apos;s range instructions ask for <Size s={F.ground} /> copper on their <A v={G.ratingA} src={RANGE} /> circuit.
                </span>
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[AMP, TERM, CABLE, NMC, SER_DOMAIN, SE, OCPD, SMALL, GND, SEP, OUTB, RANGE, EV, HVAC, LOAD, RES]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#terminals" className={LINK}>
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
