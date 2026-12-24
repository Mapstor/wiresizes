import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { SerName } from '@/components/content/SerCables';
import { Trade, WireConduitTable } from '@/components/content/ServiceConduit';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { AmpOpening } from '@/components/look/AmpOpening';
import { Amp, BuyTable } from '@/components/look/AmpParts';
import { Service200Ladder, ServiceDropChart, ServiceGroundDiscs } from '@/components/look/Charts';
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
import { SERVICE_VOLTS } from '@/lib/calculations/service-lookup';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { SER_DOMAIN, serForFeeder, serForService, twoConductorName } from '@/lib/ser-cable';
import { CONDUIT_FILL_DOMAIN, serviceConduit, tradeFor } from '@/lib/service-conduit';
import { UTILITY_DOMAINS, utility, utilityRow } from '@/lib/verified/utility-service-conduit';
import { GUIDE_200, RATING_ROWS } from '@/lib/service-guides';
import type { RatingRow } from '@/lib/service-guides';
import { TERMINATION_RULES } from '@/lib/verified/nec-110-14c';
import { NEXT_SIZE_UP_MAX_A } from '@/lib/verified/nec-240-4-d';
import { TABLE_AMBIENT } from '@/lib/verified/nec-310-16';
import { SE_CABLE_DOMAIN, seRef } from '@/lib/verified/nec-338';
import { NEUTRAL_REF, SERVICE_AMPACITY_PERCENT } from '@/lib/verified/nec-310-12';
import { CONTINUOUS_LOAD_PERCENT, VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';

// /guides/wire-size-for-200-amp (WSZ-008c; spec: research/page-specs-held.md "WSZ-008"; data gate BUILD): the conductor
// size for a 200 A, 120/240 V dwelling service and why it is smaller than any other 200 A feeder's. Table 310.12
// (nec-310-12) against Table 310.16 at the column 110.14(C)(1)(b) sets above 100 A (nec-310-16, nec-110-14c); 240.4(B)
// for 4/0 AWG aluminum on a 200 A breaker (nec-240-ocpd) with the feeder load rule of 215.2(A) (nec-continuous-load);
// the electrode conductor (Table 250.66) and a feeder's equipment grounding conductor (Table 250.122), NFPA's 2020 fact
// sheet (nec-250-grounding); the voltage drop at 75 °C (nec-ch9-t8-t9) beside the 215.2(A) note. Every value
// comes from src/lib/service-guides.ts. Nothing from nec-misc-installation (candidate): no utility-side or burial
// claims. The 310.12 scope is worded as D-39 sets it. WSZ-059: the opening in the words people search with, and what to buy by use.
const ROUTE = '/guides/wire-size-for-200-amp';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = '200 Amp Service Wire Size: 2/0 Copper or 4/0 Aluminum';
const DESCRIPTION =
  'A 200 amp house service needs 2/0 copper or 4/0 aluminum wire. A 200 amp subpanel needs 3/0 copper or 250 kcmil aluminum. SER cable, ground wire, conduit.';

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

const SVC = 'nec-310-12';
const AMP = 'nec-310-16';
const TERM = 'nec-110-14c';
const OCPD = 'nec-240-ocpd';
const LOAD = 'nec-continuous-load';
const GND = 'nec-250-grounding';
const RES = 'nec-ch9-t8-t9';
const GEO = 'awg-geometry';
const SVC_CALC = 'calc:service-lookup';
const VD = 'calc:voltage-drop';

const G = GUIDE_200;
const { cu: CU, al: AL, egc: EGC, service: S } = G;
const GEC = S.gecForCuService;
const D100 = G.drop100;
const D175 = G.drop175;
if (!AL.protection.nextSizeUp || CU.protection.nextSizeUp) throw new Error('200 A guide: the 240.4(B) paragraph no longer fits the data');
// the conduit section (Annex C, three conductors of one size) and what three utilities ask for at this rating
const FILL = CONDUIT_FILL_DOMAIN;
const CONDUIT = serviceConduit(G.ratingA);
const LOOSE = tradeFor('emt', { material: 'al', size: S.alCca, concentric: true });
const ASKS = ['pge', 'idaho-power', 'pse'].map((id) => {
  const u = utility(id);
  const row = utilityRow(u, G.ratingA);
  if (!row) throw new Error(`200 A guide: ${id} gives no conduit for ${G.ratingA} A`);
  return { u, row };
});
const [PGE, IDAHO, PSE] = ASKS;
if (
  (['rmc', 'pvc-40', 'pvc-80'] as const).some((r) => CONDUIT.cu[r].trade !== CONDUIT.cu.emt.trade) ||
  (['emt', 'rmc', 'pvc-40'] as const).some((r) => CONDUIT.al[r].trade !== CONDUIT.cu.emt.trade) ||
  CONDUIT.al['pvc-80'].trade !== LOOSE.trade ||
  !IDAHO.row.exception_trade ||
  !PSE.row.minimum
) {
  throw new Error('200 A guide: the conduit sentences no longer fit the data');
}
// SER cable (WSZ-051): the service cable by its numbers, and what its feeder breaker asks of the load
const SER = SER_DOMAIN;
const SE = SE_CABLE_DOMAIN;
const SER_SERVICE = serForService(G.ratingA);
const SER_FEEDER = serForFeeder(G.ratingA, 75);
const SER_TWO = twoConductorName(SER_SERVICE.size);
if (SER_SERVICE.a75 !== AL.dwellingA || SER_SERVICE.breakerA !== G.ratingA || SER_FEEDER.size !== AL.feeder)
  throw new Error('200 A guide: the SER cable section no longer fits the data');
// the title and the description name the answers, so they must stay the data's
if ([S.cu, S.alCca, CU.feeder, AL.feeder].join() !== '2/0,4/0,3/0,250') throw new Error('200 A guide: the title and description no longer fit the data');
const FIRST = RATING_ROWS[0];
const LAST = RATING_ROWS[RATING_ROWS.length - 1];

const TOC: ([string, string] | [string, string, string])[] = [
  ['two-tables', 'Why a service takes smaller wire'],
  ['which-table', 'Which table applies'],
  ['subpanel', `${G.ratingA} amp subpanel wire size`, SVC],
  ['ser-cable', `SER cable for ${G.ratingA} amps`, SVC],
  ['ground-wires', `Ground wire for a ${G.ratingA} amp service`, SVC],
  ['conduit', `Conduit for a ${G.ratingA} amp service`, SVC],
  ['voltage-drop', `${G.ratingA} amp wire size by distance`, VD],
  ['ratings', `Service wire from ${FIRST.ratingA} to ${LAST.ratingA} amps`, SVC],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: TITLE, description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

function Pair({ cu, al }: { cu: string; al: string }) {
  return (
    <>
      <Size s={cu} /> copper or <Size s={al} /> aluminum
    </>
  );
}
function Drop({ volts, pct }: { volts: number; pct: number }) {
  return (
    <>
      <Val v={volts} unit="V" src={VD} format={{ fixed: 2 }} /> (<Val v={pct} unit="%" src={VD} format={{ fixed: 2 }} />)
    </>
  );
}

/** A ratings table: the Table 310.12 size beside the Table 310.16 size and its ampacity, for one material. */
function RatingsTable({ material }: { material: 'cu' | 'al' }) {
  const name = material === 'cu' ? 'Copper' : 'Aluminum';
  return (
    <DataTable
      id={`ratings-${material}`}
      variant="ruled"
      src={AMP}
      caption={`${name}: Table 310.12 for a dwelling service, Table 310.16 at ${G.column} °C for another feeder`}
    >
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Rating
          </th>
          <th scope="col" className={RTH}>
            Dwelling
          </th>
          <th scope="col" className={RTH}>
            Other feeder
          </th>
        </tr>
      </thead>
      <tbody>
        {RATING_ROWS.map((r: RatingRow) => (
          <tr key={r.ratingA}>
            <th scope="row" className={RSTICKY_TD}>
              <Val v={r.ratingA} unit="A" src={SVC} />
            </th>
            <td className={RTD} data-src={SVC}>
              <Size s={r.dwelling[material]} />
            </td>
            <td className={RTD}>
              <Size s={r.feeder[material].size} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

export default function WireSizeFor200AmpPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="200 Amp Service Wire Size" sub="2/0 Copper or 4/0 Aluminum" joiner=": " src={SVC} />
        </header>

        <AmpOpening
          id="lineup-200"
          lineup="200"
          label={`Wires for ${G.ratingA} amps with their jackets cut back: ${S.cu} copper in conduit and ${SER_SERVICE.name} aluminum SER cable for a house service, ${SER_FEEDER.name} SER for a subpanel.`}
          lead={
            <p className={LOOK_LEAD} data-src={SVC}>
              <strong>
                A <Amp v={G.ratingA} src={SVC} /> house service needs <Size s={S.cu} /> copper or <Size s={S.alCca} /> aluminum wire.
              </strong>{' '}
              <span data-src={AMP}>
                A <Amp v={G.ratingA} src={SVC} /> subpanel needs a size more, <Size s={CU.feeder} /> copper or <Size s={AL.feeder} /> aluminum, because
                the smaller sizes are only for the wire that carries the whole house.
              </span>
            </p>
          }
          caption={
            <span data-src={OCPD}>
              The service cable, <SerName cable={SER_SERVICE} />, may feed a subpanel only while the calculated load stays within its{' '}
              <Amp v={SER_SERVICE.a75} src={AMP} s />.
            </span>
          }
          table={
            <BuyTable
              id="two-tables-200"
              caption={
                <>
                  What to buy for <Amp v={G.ratingA} src={SVC} s />
                </>
              }
              rows={[
                {
                  id: 'service',
                  what: 'House service',
                  note: 'the whole load of one dwelling',
                  src: SVC,
                  cu: { size: CU.dwelling, amps: CU.dwellingA },
                  al: { size: AL.dwelling, amps: AL.dwellingA },
                },
                { id: 'service-ser', what: 'House service in SER cable', src: SER, al: { cable: SER_SERVICE.name, amps: SER_SERVICE.a75 } },
                {
                  id: 'subpanel',
                  what: 'Subpanel',
                  src: AMP,
                  cu: { size: CU.feeder, amps: CU.feederA },
                  al: { size: AL.feeder, amps: AL.feederA },
                },
                { id: 'subpanel-ser', what: 'Subpanel in SER cable', src: SER, al: { cable: SER_FEEDER.name, amps: SER_FEEDER.a75 } },
                { id: 'electrode', what: 'Ground wire of the service', note: 'to the grounding electrode', src: GND, cu: { size: GEC.cu }, al: { size: GEC.alCca } },
                { id: 'ground', what: 'Ground wire to a subpanel', src: GND, cu: { size: EGC.table.cu }, al: { size: EGC.table.alCca } },
              ]}
            />
          }
        />

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="two-tables" className="space-y-5">
            <h2 id="two-tables" className={H2}>
              Why a service takes smaller wire
            </h2>
            <p className={P} data-src={SVC}>
              Section 310.12 lets the conductors of a dwelling service have an ampacity of not less than{' '}
              <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src={SVC} /> of the service rating, and Table 310.12 lists the sizes that meet it.
              For <Val v={G.ratingA} unit="A" src={SVC} /> that is <Val v={G.minA} unit="A" src={SVC_CALC} />.{' '}
              <span data-src={AMP}>
                In Table 310.16, <Size s={CU.dwelling} /> copper carries <Val v={CU.dwellingA} unit="A" src={AMP} /> and <Size s={AL.dwelling} />{' '}
                aluminum <Val v={AL.dwellingA} unit="A" src={AMP} /> at <Val v={G.column} unit="°C" src={TERM} />: both reach{' '}
                <Val v={G.minA} unit="A" src={SVC_CALC} />, neither reaches <Val v={G.ratingA} unit="A" src={SVC} />.
              </span>
            </p>
            <p className={P} data-src={AMP}>
              Sized from Table 310.16, a feeder on a <Val v={G.ratingA} unit="A" src={SVC} /> breaker takes the smallest size whose ampacity
              reaches <Val v={G.ratingA} unit="A" src={SVC} />, one size up from each: <Size s={CU.feeder} /> copper at{' '}
              <Val v={CU.feederA} unit="A" src={AMP} /> or <Size s={AL.feeder} /> aluminum at <Val v={AL.feederA} unit="A" src={AMP} />. One
              allowance for aluminum is under{' '}
              <a href="#subpanel" className={LINK}>
                the subpanel feeder
              </a>
              .
            </p>
            <Figure
              caption={
                <>
                  <span data-src={AMP}>
                    What the sizes around a <Val v={G.ratingA} unit="A" src={SVC} /> service carry at <Val v={G.column} unit="°C" src={TERM} />. Table
                    310.12 lets a dwelling service use conductors with an ampacity of at least{' '}
                    <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src={SVC} /> of the rating, <Val v={G.minA} unit="A" src={SVC_CALC} />; sized from Table
                    310.16, any other feeder takes a size that reaches the full <Val v={G.ratingA} unit="A" src={SVC} />.
                  </span>
                  <SourceLine domains={[AMP, SVC, TERM]} />
                </>
              }
            >
              <Service200Ladder />
            </Figure>
            <ChartPicture id="200-amp-wire-size-chart" />
          </section>

          <section aria-labelledby="which-table" className="space-y-4">
            <h2 id="which-table" className={H2}>
              Which table applies
            </h2>
            <p className={P} data-src={SVC}>
              Table 310.12 is for a 120/240 V single-phase service, or a feeder, that carries the entire load of a one-family dwelling or of
              one dwelling unit in a two-family or multifamily building. A feeder that carries part of the
              load, and every other service or feeder, is sized from Table 310.16.
            </p>
            <p className={P} data-src={TERM}>
              Which column of Table 310.16 depends on the terminals. Under 110.14(C), the temperature rating used may not exceed that of any
              termination, conductor or device. The terminals of equipment for circuits rated over{' '}
              <Val v={TERMINATION_RULES.limitA} unit="A" src={TERM} /> are used with <Val v={G.column} unit="°C" src={TERM} /> conductors, or
              with higher-rated ones at no more than their <Val v={G.column} unit="°C" src={TERM} /> ampacity unless the equipment is listed
              and identified for more (110.14(C)(1)(b)). That is the column of the <Val v={CU.feederA} unit="A" src={AMP} /> and{' '}
              <Val v={AL.feederA} unit="A" src={AMP} /> above.
            </p>
            <p className={P} data-src={SVC}>
              Both tables assume no corrections. Where the ambient temperature is above{' '}
              <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} />, or more than three current-carrying conductors share a raceway or cable, the
              factors of Tables 310.15(B)(1)(1) and 310.15(C)(1) apply, and a dwelling service&apos;s corrected ampacity must still reach{' '}
              <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src={SVC} /> of the rating.
            </p>
          </section>

          <section aria-labelledby="subpanel" className="space-y-4">
            <h2 id="subpanel" className={H2} data-src={SVC}>
              <Amp v={G.ratingA} src={SVC} /> subpanel wire size
            </h2>
            <p className={P} data-src={AMP}>
              A feeder to a subpanel carries part of the load, so Table 310.16 sizes it: <Pair cu={CU.feeder} al={AL.feeder} /> on a{' '}
              <Val v={G.ratingA} unit="A" src={SVC} /> breaker.
            </p>
            <p className={P} data-src={OCPD}>
              One allowance applies to <Size s={AL.dwelling} /> aluminum. Its <Val v={AL.dwellingA} unit="A" src={AMP} /> is not a standard
              rating in Table 240.6(A), and 240.4(B) lets the next higher standard rating protect a conductor in that case, up to{' '}
              <Val v={NEXT_SIZE_UP_MAX_A} unit="A" src={OCPD} />, so a <Val v={AL.protection.ratingA} unit="A" src={OCPD} /> breaker may
              protect it.{' '}
              <span data-src={LOAD}>
                The feeder&apos;s calculated load must still fit its <Val v={AL.dwellingA} unit="A" src={AMP} />, under 215.2(A), with continuous
                loads counted at <Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src={LOAD} />.
              </span>{' '}
              <Size s={CU.dwelling} /> copper gets no such allowance: its <Val v={CU.dwellingA} unit="A" src={AMP} /> is a standard rating, so
              its largest breaker is <Val v={CU.protection.ratingA} unit="A" src={OCPD} />.
            </p>
          </section>

          <section aria-labelledby="ser-cable" className="space-y-4">
            <h2 id="ser-cable" className={H2} data-src={SVC}>
              SER cable for <Amp v={G.ratingA} src={SVC} s />
            </h2>
            <p className={P} data-src={SER}>
              <strong data-src={SVC}>
                <Size s={SER_SERVICE.size} /> aluminum is the Table 310.12 size for a <Val v={G.ratingA} unit="A" src={SVC} /> dwelling, and SER
                cable has it in two forms.
              </strong>{' '}
              <SerName name={SER_TWO} /> is two insulated hots and one bare conductor. <SerName cable={SER_SERVICE} /> adds an insulated neutral
              and keeps a bare <Size s={SER_SERVICE.ground} /> ground.{' '}
              <span data-src={SE}>
                In a feeder a bare conductor may only be the equipment ground ({seRef('bare-conductor')}), so past the service disconnect the
                run takes the cable with four numbers.
              </span>
            </p>
            <p className={P} data-src={OCPD}>
              On a <Val v={G.ratingA} unit="A" src={SVC} /> feeder that is not the dwelling&apos;s main one, the calculated load must stay within the
              cable&apos;s <Val v={SER_SERVICE.a75} unit="A" src={AMP} />; <SerName cable={SER_FEEDER} /> carries{' '}
              <Val v={SER_FEEDER.a75} unit="A" src={AMP} />.{' '}
              <span data-src={SE}>
                SE cable may not run underground, in a raceway or without one ({seRef('underground')}).
              </span>{' '}
              The service entrance page lists{' '}
              <Link href="/calculators/service-entrance-calculator#ser-cable" className={LINK}>
                every SER size with its amps
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="ground-wires" className="space-y-5">
            <h2 id="ground-wires" className={H2} data-src={SVC}>
              Ground wire for a <Amp v={G.ratingA} src={SVC} /> service
            </h2>
            <p className={P} data-src={GND}>
              A service has a grounding electrode conductor, which connects it to the ground rod or other electrode. Table 250.66 sizes it by
              the largest service conductor: <Pair cu={GEC.cu} al={GEC.alCca} /> for <Size s={S.cu} /> copper or <Size s={S.alCca} /> aluminum
              service conductors. The values are those of NFPA&apos;s 2020 grounding fact sheet.
            </p>
            <p className={P} data-src={GND}>
              A feeder carries an equipment grounding conductor instead, sized by its breaker in Table 250.122:{' '}
              <Pair cu={EGC.table.cu} al={EGC.table.alCca} /> for <Val v={EGC.ocpdA} unit="A" src={GND} />. The{' '}
              <Link href="/calculators/ground-wire-calculator" className={LINK}>
                ground wire calculator
              </Link>{' '}
              finds both for any rating.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={GND}>
                    A <Val v={G.ratingA} unit="A" src={SVC} /> dwelling service&apos;s <Size s={S.cu} /> copper conductor (Table 310.12), its{' '}
                    <Size s={GEC.cu} /> copper electrode conductor (Table 250.66), and the <Size s={EGC.table.cu} /> copper equipment grounding
                    conductor of a <Val v={EGC.ocpdA} unit="A" src={GND} /> feeder (Table 250.122), drawn to one scale as solid conductors.
                  </span>
                  <SourceLine domains={[SVC, GND, GEO]} />
                </>
              }
            >
              <ServiceGroundDiscs />
            </Figure>
          </section>

          <section aria-labelledby="conduit" className="space-y-5">
            <h2 id="conduit" className={H2} data-src={SVC}>
              Conduit for a <Amp v={G.ratingA} src={SVC} /> service
            </h2>
            <p className={P} data-src={FILL}>
              Three <Size s={S.cu} /> copper THWN-2 conductors, the two hots and the neutral, need <Trade t={CONDUIT.cu.emt} metric /> in EMT,
              rigid metal conduit or PVC of either schedule. Three <Size s={S.alCca} /> aluminum XHHW-2 conductors with compact stranding fit
              the same size, except in Schedule 80 PVC, which takes <Trade t={CONDUIT.al['pvc-80']} />. The counts are those of the NEC&apos;s
              Annex C for conductors of one size, so a smaller neutral fits as well.
            </p>
            <WireConduitTable
              id="conduit-200"
              wires={[
                { material: 'cu', size: S.cu },
                { material: 'al', size: S.alCca },
                { material: 'al', size: S.alCca, concentric: true },
              ]}
            />
            <p className={P} data-src={PGE.u.domain}>
              That is the code&apos;s minimum for wires your electrician pulls. An underground service whose cable the utility pulls follows the
              utility&apos;s own rules, and they ask for more: at <Val v={G.ratingA} unit="A" src={PGE.u.domain} /> {PGE.u.utility} lists a{' '}
              <span data-src={PGE.u.domain}>{PGE.row.trade} in</span> conduit,{' '}
              <span data-src={IDAHO.u.domain}>
                {IDAHO.u.utility} {IDAHO.row.trade} in, or {IDAHO.row.exception_trade} in where it says so,
              </span>{' '}
              and{' '}
              <span data-src={PSE.u.domain}>
                {PSE.u.utility} at least {PSE.row.trade} in
              </span>
              . Read your utility&apos;s service requirements before the trench is dug.
            </p>
            <p className={P} data-src={FILL}>
              The{' '}
              <Link href="/calculators/conduit-fill-calculator" className={LINK}>
                conduit fill calculator
              </Link>{' '}
              has the other raceways and insulation types, and the{' '}
              <Link href="/calculators/service-entrance-calculator#conduit" className={LINK}>
                service entrance page
              </Link>{' '}
              a conduit chart for every rating from <Val v={100} unit="A" src={SVC} /> to <Val v={LAST.ratingA} unit="A" src={SVC} />.
            </p>
          </section>

          <section aria-labelledby="voltage-drop" className="space-y-5">
            <h2 id="voltage-drop" className={H2} data-src={VD}>
              <Amp v={G.ratingA} src={SVC} /> wire size by distance
            </h2>
            <p className={P} data-src={VD}>
              The tables size a service for its current, not for its length. At the full <Val v={G.ratingA} unit="A" src={SVC} />,{' '}
              <Val v={D100.cu.lengthFt} unit="ft" src={VD} /> of <Size s={S.cu} /> copper drops{' '}
              <Drop volts={D100.cu.result.vdVolts} pct={D100.cu.result.vdPct} /> and <Size s={S.alCca} /> aluminum{' '}
              <Drop volts={D100.al.result.vdVolts} pct={D100.al.result.vdPct} /> on <Val v={SERVICE_VOLTS} unit="V" src={SVC} />, with the
              conductors at <Val v={RESISTANCE_TEMP_C} unit="°C" src={RES} /> in PVC conduit.
            </p>
            <p className={P} data-src={LOAD}>
              For feeders, an{' '}
              <Link href="/guides/nec-voltage-drop" className={LINK}>
                informational note to 215.2(A)
              </Link>{' '}
              says that conductors sized to keep the drop at the farthest outlet under{' '}
              <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />, with no more than{' '}
              <Val v={VOLTAGE_DROP_NOTE.totalPct} unit="%" src={LOAD} /> on feeder and branch circuits together, will provide reasonable
              efficiency. It is advice, not a limit.{' '}
              <span data-src={VD}>
                At the full rating, <Size s={S.cu} /> copper reaches <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at{' '}
                <Val v={G.noteFt.cu} unit="ft" src={VD} format={{ sig: 3 }} /> and <Size s={S.alCca} /> aluminum at{' '}
                <Val v={G.noteFt.al} unit="ft" src={VD} format={{ sig: 3 }} />.
              </span>
            </p>
            <Figure
              caption={
                <>
                  <span data-src={VD}>
                    Voltage drop of a <Val v={G.ratingA} unit="A" src={SVC} /> dwelling service at full load, single-phase at{' '}
                    <Val v={SERVICE_VOLTS} unit="V" src={SVC} />, against the one-way length of its Table 310.12 conductors, with the 215.2(A)
                    note&apos;s <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />.
                  </span>
                  <SourceLine domains={[SVC, RES, LOAD]} />
                </>
              }
            >
              <ServiceDropChart note />
            </Figure>
            <p className={P} data-src={VD}>
              The drop falls in proportion to the current, so a smaller load drops less. The{' '}
              <Link href="/calculators/service-entrance-calculator" className={LINK}>
                service entrance calculator
              </Link>{' '}
              takes your length and load, and the{' '}
              <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                voltage drop calculator
              </Link>{' '}
              any other wire size, conductors in parallel included.
            </p>
          </section>

          <section aria-labelledby="ratings" className="space-y-5">
            <h2 id="ratings" className={H2} data-src={SVC}>
              Service wire from {FIRST.ratingA} to <Amp v={LAST.ratingA} src={SVC} s />
            </h2>
            <p className={P} data-src={AMP}>
              The same comparison for each rating of Table 310.12 above <Val v={TERMINATION_RULES.limitA} unit="A" src={TERM} />, from{' '}
              <Val v={FIRST.ratingA} unit="A" src={SVC} /> to <Val v={LAST.ratingA} unit="A" src={SVC} />. The other-feeder column is the
              smallest size whose <Val v={G.column} unit="°C" src={TERM} /> ampacity reaches the rating, without the 240.4(B) allowance.
            </p>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6">
              <RatingsTable material="cu" />
              <RatingsTable material="al" />
            </div>
            <p className={P} data-src={TERM}>
              At <Val v={TERMINATION_RULES.limitA} unit="A" src={TERM} /> and below, 110.14(C)(1)(a) starts from the{' '}
              <Val v={TERMINATION_RULES.columnAtOrBelowLimit} unit="°C" src={TERM} /> column unless every termination is listed and identified
              for <Val v={G.column} unit="°C" src={TERM} /> conductors, so that rating is left out here.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SVC}>
                What size wire for a <Amp v={G.ratingA} src={SVC} /> service?
              </h3>
              <p className={P} data-src={SVC}>
                <Pair cu={S.cu} al={S.alCca} /> for a 120/240 V dwelling service, from Table 310.12.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SVC}>
                What size ground wire for a <Amp v={G.ratingA} src={SVC} /> service?
              </h3>
              <p className={P} data-src={GND}>
                The grounding electrode conductor is <Pair cu={GEC.cu} al={GEC.alCca} /> (Table 250.66). A{' '}
                <Val v={EGC.ocpdA} unit="A" src={GND} /> feeder&apos;s equipment grounding conductor is{' '}
                <Pair cu={EGC.table.cu} al={EGC.table.alCca} /> (Table 250.122).
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SVC}>
                What size conduit for a <Amp v={G.ratingA} src={SVC} /> service?
              </h3>
              <p className={P} data-src={FILL}>
                By the NEC, <Trade t={CONDUIT.cu.emt} /> for three <Size s={S.cu} /> copper or three compact <Size s={S.alCca} /> aluminum
                conductors, and <Trade t={CONDUIT.al['pvc-80']} /> for the aluminum in Schedule 80 PVC. For cable the utility pulls
                underground, its own rules decide:{' '}
                <span data-src={IDAHO.u.domain}>
                  {IDAHO.row.trade} in at {IDAHO.u.utility},
                </span>{' '}
                <span data-src={PGE.u.domain}>
                  {PGE.row.trade} in at {PGE.u.utility}.
                </span>
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SER}>
                Is <SerName name={SER_TWO} /> enough for a <Amp v={G.ratingA} src={SVC} /> service?
              </h3>
              <p className={P} data-src={SVC}>
                The hots are: <Size s={SER_SERVICE.size} /> aluminum is the Table 310.12 size for <Val v={G.ratingA} unit="A" src={SVC} />. The
                smaller third conductor may be the neutral where it carries the neutral load calculated under 220.61 ({NEUTRAL_REF}).{' '}
                <span data-src={SE}>
                  Past the service disconnect, SER cable of that name falls short: its third conductor is bare, so in a feeder it may only be the
                  ground. <SerName cable={SER_SERVICE} /> has a neutral as well.
                </span>
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SVC}>
                Copper or aluminum for <Amp v={G.ratingA} src={SVC} s />?
              </h3>
              <p className={P} data-src={SVC}>
                Table 310.12 allows either: <Size s={S.cu} /> copper or <Size s={S.alCca} /> aluminum, two sizes larger.{' '}
                <span data-src={VD}>
                  The two lose nearly the same voltage: over <Val v={D100.cu.lengthFt} unit="ft" src={VD} /> they drop{' '}
                  <Val v={D100.cu.result.vdPct} unit="%" src={VD} format={{ fixed: 2 }} /> and{' '}
                  <Val v={D100.al.result.vdPct} unit="%" src={VD} format={{ fixed: 2 }} />.
                </span>{' '}
                What the metal weighs and is worth is in{' '}
                <Link href="/guides/copper-vs-aluminum-wire" className={LINK}>
                  copper vs aluminum wire
                </Link>
                .
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SVC}>
                What size wire for a <Amp v={G.ratingA} src={SVC} /> subpanel?
              </h3>
              <p className={P} data-src={AMP}>
                <Pair cu={CU.feeder} al={AL.feeder} />, from the <Val v={G.column} unit="°C" src={TERM} /> column of Table 310.16, with a{' '}
                <Pair cu={EGC.table.cu} al={EGC.table.alCca} /> ground wire. <Size s={AL.dwelling} /> aluminum may sit on a{' '}
                <Val v={AL.protection.ratingA} unit="A" src={OCPD} /> breaker under 240.4(B) if the load is no more than{' '}
                <Val v={AL.dwellingA} unit="A" src={AMP} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                How much voltage drop on <Val v={D175.cu.lengthFt} unit="ft" src={VD} /> of{' '}
                <Amp v={G.ratingA} src={SVC} /> service wire?
              </h3>
              <p className={P} data-src={VD}>
                At the full <Val v={G.ratingA} unit="A" src={SVC} />: <Drop volts={D175.cu.result.vdVolts} pct={D175.cu.result.vdPct} /> on{' '}
                <Size s={S.cu} /> copper and <Drop volts={D175.al.result.vdVolts} pct={D175.al.result.vdPct} /> on <Size s={S.alCca} />{' '}
                aluminum.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[SVC, AMP, TERM, OCPD, LOAD, SER, SE, GND, FILL, RES, GEO, ...UTILITY_DOMAINS]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#service-conductors" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and how the values are found. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the
              National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
