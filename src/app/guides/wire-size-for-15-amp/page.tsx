import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { AmpOpening } from '@/components/look/AmpOpening';
import { Amp, BuyTable, Cfg, Ft, Gauge, LengthTable, Pair } from '@/components/look/AmpParts';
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
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { AMP_VOLTS, wireSizeLink } from '@/lib/amp-guide';
import { GUIDE_15, LIMIT_ROWS, LOW_VOLTS, smallestFor } from '@/lib/amp-guides';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { BOX_FILL_DOMAIN, VOLUME_PER_CONDUCTOR } from '@/lib/verified/nec-314-16';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { NM_CABLE } from '@/lib/verified/nec-separate-buildings';
import { AMPACITY_COLUMNS } from '@/lib/verified/nec-310-16';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';

// /guides/wire-size-for-15-amp (WSZ-042; research/kw: primary "wire size for 15 amp"): at 15 A the 240.4(D) limit, not
// Table 310.16, sets the answer (nec-240-4-d, nec-310-16, nec-110-14c; NM cable at 60 °C, nec-cable-rules); a larger
// size is always allowed; how far 15 A runs at 120 and 240 V before the 215.2(A) note's 3 % (nec-ch9-t8-t9,
// nec-continuous-load); aluminum and copper-clad aluminum; the 5-15R (nema-receptacle-configs) and the plug-in hot
// tubs on 15 A (mfr-spas); the Table 250.122 ground wire (nec-250-grounding). WSZ-059: the opening in the words people search
// with, and the Romex of each size by Southwire's jacket color (mfr-southwire-nm). Every value from src/lib/amp-guides.ts.
const ROUTE = '/guides/wire-size-for-15-amp';
const URL = `https://wiresizes.com${ROUTE}`;

const G = GUIDE_15;
/** Table 310.16's hottest column, °C. */
const C90 = Math.max(...AMPACITY_COLUMNS);
const CU14 = G.lengths.cu[0];
const CU12 = G.lengths.cu[1];
if (CU14.size !== G.cu || CU12.size !== G.up) throw new Error('15 A guide: the length rows no longer start at the answer');

const TITLE = `${G.ratingA} Amp Wire Size: ${G.cu} Gauge Copper for a ${G.ratingA} Amp Breaker`;
const DESCRIPTION =
  `A ${G.ratingA} amp breaker needs ${G.cu} gauge copper wire, or ${G.al} gauge aluminum. ${G.up} gauge copper is fine too and runs farther. ` +
  `Romex by jacket color, ground wire, distance.`;

/** The long run of the table, ft one way, and the sizes that keep it within the note's 3 %. */
const FAR_FT = 50;
const FAR = {
  cu: smallestFor('Cu', G.cu, G.ratingA, FAR_FT, LOW_VOLTS),
  al: smallestFor('Al', G.al, G.ratingA, FAR_FT, LOW_VOLTS),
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
const SPAS = 'mfr-spas';
const RES = 'nec-ch9-t8-t9';
const VD = 'calc:voltage-drop';
const BOX = BOX_FILL_DOMAIN;
const NMC = NM_DOMAIN;
const BOX_IN3 = VOLUME_PER_CONDUCTOR;

const TOC: ([string, string] | [string, string, string])[] = [
  ['limit', `Why ${G.cu} gauge wire stops at ${G.ratingA} amps`, SMALL],
  ['larger', `${G.up} gauge wire on a ${G.ratingA} amp breaker`, OCPD],
  ['distance', `${G.ratingA} amp wire size by distance`, VD],
  ['aluminum', 'Aluminum and copper-clad aluminum', SMALL],
  ['receptacle', `The wire behind a ${G.ratingA} amp outlet`, NEMA],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: TITLE, description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

function A({ v, src = OCPD }: { v: number; src?: string }) {
  return <Val v={v} unit="A" src={src} />;
}
function C({ v, src = AMP }: { v: number; src?: string }) {
  return <Val v={v} unit="°C" src={src} />;
}

/** The five small conductors: Table 310.16 at each column beside the largest breaker 240.4(D) allows. */
function LimitTable() {
  return (
    <DataTable id="limits-15" variant="ruled" src={AMP} caption="Table 310.16 ampacity and the largest breaker under 240.4(D), A">
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Size
          </th>
          <th scope="col" className={RTH}>
            <C v={G.low} />
          </th>
          <th scope="col" className={RTH}>
            <C v={G.high} />
          </th>
          <th scope="col" className={RTH}>
            <C v={C90} />
          </th>
          <th scope="col" className={RTH} data-src={SMALL}>
            Breaker
          </th>
        </tr>
      </thead>
      <tbody>
        {LIMIT_ROWS.map((r) => (
          <tr key={`${r.size}-${r.material}`}>
            <th scope="row" className={RSTICKY_TD}>
              <Size s={r.size} /> {r.material === 'Cu' ? 'Cu' : 'Al'}
            </th>
            <td className={RTD}>
              <A v={r.a60} src={AMP} />
            </td>
            <td className={RTD}>
              <A v={r.a75} src={AMP} />
            </td>
            <td className={RTD}>
              <A v={r.a90} src={AMP} />
            </td>
            <td className={RTD} data-src={SMALL}>
              <A v={r.maxA} src={SMALL} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

export default function WireSizeFor15AmpPage() {
  const R = G.receptacle;
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main={`${G.ratingA} Amp Wire Size`} sub={`${G.cu} Gauge Copper for a ${G.ratingA} Amp Breaker`} joiner=": " src={AMP} />
        </header>

        <AmpOpening
          id="lineup-15"
          lineup="15"
          label={`Wires for a ${G.ratingA} amp breaker with their jackets cut back: ${G.cu}/2 Romex in a white jacket, ${G.cu}/3 in a blue one and ${G.cu} gauge wires in conduit; ${G.up}/2 Romex, in a yellow jacket, fits too and runs farther.`}
          lead={
            <p className={LOOK_LEAD} data-src={SMALL}>
              <strong>
                A <Amp v={G.ratingA} src={OCPD} /> breaker needs <Gauge s={G.cu} /> copper wire, or <Gauge s={G.al} /> aluminum.
              </strong>{' '}
              <span data-src={VD}>
                <Gauge s={G.up} /> copper is allowed too, and it runs farther: <Ft v={CU12.ft120} /> at <Val v={LOW_VOLTS} unit="V" src={VD} />{' '}
                before <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> of the voltage is lost, against <Ft v={CU14.ft120} /> on{' '}
                <Gauge s={G.cu} />.
              </span>
            </p>
          }
          caption={
            <span data-src={NMC}>
              Romex of <Gauge s={G.cu} /> comes in a white jacket, or a blue one with a third wire. The yellow jacket is <Gauge s={G.up} />, the wire
              of a <Amp v={G.upRow.maxA} src={SMALL} /> circuit.
            </span>
          }
          table={
            <BuyTable
              id="buy-15"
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
                  al: { size: G.al, amps: G.alRow.maxA, src: SMALL },
                },
                {
                  id: 'far',
                  what: (
                    <>
                      <Ft v={FAR_FT} /> away at <Val v={LOW_VOLTS} unit="V" src={VD} />
                    </>
                  ),
                  note: (
                    <>
                      full load, <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> drop
                    </>
                  ),
                  src: VD,
                  cu: { size: FAR.cu.size },
                  al: { size: FAR.al.size },
                },
                { id: 'ground', what: 'Ground wire', note: 'a cable already has it', src: GND, cu: { size: G.egc.cu }, al: { size: G.egc.al } },
              ]}
            />
          }
        />

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="limit" className="space-y-5">
            <h2 id="limit" className={H2} data-src={SMALL}>
              Why <Gauge s={G.cu} /> wire stops at <Amp v={G.ratingA} src={SMALL} s />
            </h2>
            <p className={P} data-src={SMALL}>
              Table 310.16 gives a wire&apos;s ampacity; 240.4(D) then caps the breaker on the small sizes, whatever the table says. For{' '}
              <Gauge s={G.cu} /> copper the cap is <Amp v={G.cuRow.maxA} src={SMALL} s />, while the table lists <A v={G.cuRow.a60} src={AMP} /> at{' '}
              <C v={G.low} />, <A v={G.cuRow.a75} src={AMP} /> at <C v={G.high} /> and <A v={G.cuRow.a90} src={AMP} /> at <C v={C90} />.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={SMALL}>
                    The small wires 240.4(D) limits: each bar ends at the largest breaker it allows, the dots show its Table 310.16 ampacity at{' '}
                    <C v={G.low} /> (open) and <C v={G.high} /> (filled). <Size s={G.cu} /> copper and <Size s={G.al} /> aluminum stop at{' '}
                    <A v={G.ratingA} />.
                  </span>
                  <SourceLine domains={[AMP, SMALL]} />
                </>
              }
            >
              <LimitChart rows={LIMIT_ROWS} highlight={[`${G.cu}-Cu`, `${G.al}-Al`]} ratingA={G.ratingA} low={G.low} high={G.high} />
            </Figure>
            <p className={P} data-src={TERM}>
              That is why the terminal rating, which decides the answer at larger ratings under 110.14(C), changes nothing here: in every column
              the cap is the tighter limit.{' '}
              <span data-src={CABLE}>
                In Romex and other NM-B cable, 334.80 holds <Size s={G.cu} /> to its <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> value, which is the{' '}
                <A v={G.cuRow.a60} src={AMP} /> of the breaker anyway.
              </span>
            </p>
            <LimitTable />
            <ChartPicture id="15-amp-wire-size-chart" />
          </section>

          <section aria-labelledby="larger" className="space-y-4">
            <h2 id="larger" className={H2} data-src={OCPD}>
              <Gauge s={G.up} /> wire on a <Amp v={G.ratingA} src={OCPD} /> breaker
            </h2>
            <p className={P} data-src={SMALL}>
              <strong>Allowed, and often a good idea.</strong> 240.4(D) limits the breaker on each wire size, never the wire size on a breaker, so a
              larger wire on a <Amp v={G.ratingA} src={OCPD} /> breaker is always allowed. <Size s={G.up} /> copper may carry up to <A v={G.upRow.maxA} src={SMALL} /> under 240.4(D), and on a{' '}
              <A v={G.ratingA} /> breaker it simply runs farther:{' '}
              <span data-src={VD}>
                at <Val v={LOW_VOLTS} unit="V" src={VD} /> the full <A v={G.ratingA} /> reaches <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />{' '}
                at <Ft v={CU12.ft120} /> on <Size s={G.up} />, against <Ft v={CU14.ft120} /> on <Size s={G.cu} />.
              </span>
            </p>
          </section>

          <section aria-labelledby="distance" className="space-y-5">
            <h2 id="distance" className={H2} data-src={VD}>
              <Amp v={G.ratingA} src={OCPD} /> wire size by distance
            </h2>
            <p className={P} data-src={LOAD}>
              For feeders, an{' '}
              <Link href="/guides/nec-voltage-drop" className={LINK}>
                informational note to 215.2(A)
              </Link>{' '}
              says that conductors sized to keep the drop at the farthest outlet under{' '}
              <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />, with no more than <Val v={VOLTAGE_DROP_NOTE.totalPct} unit="%" src={LOAD} />{' '}
              on feeder and branch circuits together, will provide reasonable efficiency. It is advice, not a limit; the lengths below use the
              same percentage.
            </p>
            <p className={P} data-src={VD}>
              At the full <A v={G.ratingA} />, single-phase with the conductors at <Val v={RESISTANCE_TEMP_C} unit="°C" src={RES} /> in PVC conduit, the drop
              reaches <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at these one-way lengths. A <Val v={LOW_VOLTS} unit="V" src={VD} />{' '}
              circuit gets half the distance of a <Val v={AMP_VOLTS} unit="V" src={VD} /> one on the same wire, and a load below{' '}
              <A v={G.ratingA} /> drops less in proportion.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={VD}>
                    One-way length at which <A v={G.ratingA} /> drops <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> on copper, at{' '}
                    <Val v={LOW_VOLTS} unit="V" src={VD} /> (gray) and <Val v={AMP_VOLTS} unit="V" src={VD} /> (copper).
                  </span>
                  <SourceLine domains={[RES, LOAD]} />
                </>
              }
            >
              <LengthBars rows={G.lengths.cu} ratingA={G.ratingA} highlight={G.cu} />
            </Figure>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6">
              <LengthTable id="lengths-15-cu" rows={G.lengths.cu} metal="Copper" both lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
              <LengthTable id="lengths-15-al" rows={G.lengths.al} metal="Aluminum" both lowVolts={LOW_VOLTS} highVolts={AMP_VOLTS} />
            </div>
            <p className={P}>
              The{' '}
              <Link href={wireSizeLink(G.ratingA)} className={LINK}>
                wire size calculator
              </Link>{' '}
              takes your length and load and grows the ground wire with a larger circuit wire, as 250.122(B) requires.
            </p>
          </section>

          <section aria-labelledby="aluminum" className="space-y-4">
            <h2 id="aluminum" className={H2} data-src={SMALL}>
              Aluminum and copper-clad aluminum
            </h2>
            <p className={P} data-src={SMALL}>
              Under 240.4(D), <Size s={G.al} /> aluminum is held like <Size s={G.cu} /> copper: a <A v={G.alRow.maxA} src={SMALL} /> breaker at most, though
              Table 310.16 lists it at <A v={G.alRow.a75} src={AMP} /> at <C v={G.high} />. <Size s={G.cu} /> copper-clad aluminum is held to{' '}
              <A v={G.cca.maxA} src={SMALL} />, and only where continuous loads stay at <A v={G.cca.continuousMaxA} src={SMALL} /> or less, so it
              does not reach a <A v={G.ratingA} /> circuit.
            </p>
          </section>

          <section aria-labelledby="receptacle" className="space-y-4">
            <h2 id="receptacle" className={H2} data-src={NEMA}>
              The wire behind a <Amp v={G.ratingA} src={NEMA} /> outlet
            </h2>
            <p className={P} data-src={NEMA}>
              The <Cfg c={R.config} /> is rated <A v={R.amps} src={NEMA} /> at {R.volts} V, {R.poles}-pole {R.wires}-wire grounding: one hot, a
              neutral and a ground, each landing on the circuit&apos;s <Size s={G.cu} /> copper.
            </p>
            <p className={P} data-src={SPAS}>
              Some plug-in hot tubs run on such a circuit: the {G.plugIn.join(' and ')} list a <A v={G.ratingA} src={SPAS} /> circuit at{' '}
              <Val v={LOW_VOLTS} unit="V" src={SPAS} />. The{' '}
              <Link href="/calculators/hot-tub-calculator" className={LINK}>
                hot tub calculator
              </Link>{' '}
              covers their circuits and the larger <Val v={AMP_VOLTS} unit="V" src={SPAS} /> ones.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What gauge wire for a <Amp v={G.ratingA} src={OCPD} /> circuit?
              </h3>
              <p className={P} data-src={SMALL}>
                <Gauge s={G.cu} /> copper or <Gauge s={G.al} /> aluminum, the smallest sizes 240.4(D) allows on a{' '}
                <Amp v={G.ratingA} src={OCPD} /> breaker. Past <Ft v={CU14.ft120} /> at{' '}
                <Val v={LOW_VOLTS} unit="V" src={VD} /> the full load drops more than the <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />{' '}
                of the 215.2(A) note on <Size s={G.cu} />; <Size s={G.up} /> holds it to <Ft v={CU12.ft120} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can I use <Gauge s={G.up} /> wire on a <Amp v={G.ratingA} src={OCPD} /> breaker?
              </h3>
              <p className={P} data-src={SMALL}>
                Yes. A larger wire is always allowed; 240.4(D) only limits how large a breaker may protect each size.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size wire for <Amp v={G.ratingA} src={OCPD} s /> at {AMP_VOLTS} volts?
              </h3>
              <p className={P} data-src={VD}>
                The same <Size s={G.cu} /> copper. At <Val v={AMP_VOLTS} unit="V" src={VD} /> the full <A v={G.ratingA} /> reaches{' '}
                <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at <Ft v={CU14.ft240} />, twice the{' '}
                <Val v={LOW_VOLTS} unit="V" src={VD} /> distance.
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
              <h3 className={H3} data-src={CABLE}>
                What size Romex for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={CABLE}>
                <span data-size={G.cu}>{G.cu}/2</span>, or <span data-size={G.cu}>{G.cu}/3</span> where the circuit needs a second hot. 334.80 holds
                NM-B cable, sold as Romex, to the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> column: <A v={G.cuRow.a60} src={AMP} />, the
                breaker&apos;s rating. To tell it by the color of its jacket, see{' '}
                <Link href="/guides/wire-color-code#romex" className={LINK}>
                  Romex cable colors
                </Link>.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can <Gauge s={G.cu} /> wire go on a <Amp v={G.upRow.maxA} src={OCPD} /> breaker?
              </h3>
              <p className={P} data-src={SMALL}>
                Not on an ordinary circuit: 240.4(D) allows a breaker of <Amp v={G.cuRow.maxA} src={SMALL} s /> at most on <Gauge s={G.cu} /> copper,
                and one stretch of it holds the whole circuit to that. The{' '}
                <Link href="/guides/wire-size-for-20-amp" className={LINK}>
                  20 amp wire size
                </Link>{' '}
                guide covers the next breaker up.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={BOX}>
                How much box space does <Gauge s={G.cu} /> wire take?
              </h3>
              <p className={P} data-src={BOX}>
                <Val v={BOX_IN3[G.cu as '12'].in3} unit="in³" src={BOX} format={{ fixed: 2 }} /> for each <Size s={G.cu} /> wire that ends or is
                spliced in the box, against <Val v={BOX_IN3[G.up as '12'].in3} unit="in³" src={BOX} format={{ fixed: 2 }} /> for{' '}
                <Size s={G.up} /> (314.16(B)). Switches, receptacles, cable clamps and ground wires take volume too; the{' '}
                <Link href="/calculators/box-fill-calculator" className={LINK}>
                  box fill calculator
                </Link>{' '}
                adds them up.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[AMP, SMALL, TERM, CABLE, NMC, OCPD, GND, NEMA, SPAS, LOAD, RES, BOX]}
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
