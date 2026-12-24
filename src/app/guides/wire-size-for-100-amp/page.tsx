import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { SerByUseTable, SerName } from '@/components/content/SerCables';
import { Trade, WireConduitTable } from '@/components/content/ServiceConduit';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { AmpOpening } from '@/components/look/AmpOpening';
import { Amp, BuyTable, Gauge } from '@/components/look/AmpParts';
import { DetachedFeederDiagram, ServiceGroundDiscs, Subpanel100Ladder, SubpanelDropChart } from '@/components/look/Charts';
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
import { RESISTANCE_TEMP_C, meetsDropTarget } from '@/lib/calculations/voltage-drop';
import type { DropRun } from '@/lib/calculations/voltage-drop';
import { circuitAmps } from '@/lib/amp-lineup';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { SER_DOMAIN, serForFeeder, serForService } from '@/lib/ser-cable';
import { CONDUIT_FILL_DOMAIN, PULL_CALC, PULL_DOMAINS, feederConduit, serviceConduit } from '@/lib/service-conduit';
import { utility, utilityRow } from '@/lib/verified/utility-service-conduit';
import { GUIDE_100 } from '@/lib/subpanel-guide';
import type { LadderRow } from '@/lib/subpanel-guide';
import { TERMINATION_RULES } from '@/lib/verified/nec-110-14c';
import { NEXT_SIZE_UP_MAX_A } from '@/lib/verified/nec-240-4-d';
import { SERVICE_AMPACITY_PERCENT } from '@/lib/verified/nec-310-12';
import { CONTINUOUS_LOAD_PERCENT, VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { TABLE_AMBIENT } from '@/lib/verified/nec-310-16';
import { SE_CABLE_DOMAIN, seRef } from '@/lib/verified/nec-338';
import { DISCONNECT_MIN_A, NM_CABLE } from '@/lib/verified/nec-separate-buildings';
import { NM_CABLES, NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';

// /guides/wire-size-for-100-amp (WSZ-008d; spec: research/page-specs-held.md "WSZ-008"; data gate BUILD since WSZ-029):
// a 100 A feeder to a subpanel from Table 310.16 at the column 110.14(C)(1)(a) sets for circuits of 100 A or less
// (nec-310-16, nec-110-14c), NM cable held at 60 °C by 334.80 (nec-cable-rules), 2 AWG copper under 240.4(B)
// (nec-240-ocpd) with the 215.2(A) load rule (nec-continuous-load), a 100 A dwelling service from Table 310.12
// (nec-310-12, scope worded as D-39 sets it), the ground wires (nec-250-grounding), a feeder to a separate building
// (225.30, 225.31, 225.39: nec-feeders-outbuildings; 250.32(A) and (B)(1): nec-250-32) and the voltage drop at 75 °C
// (nec-ch9-t8-t9). Every value comes from src/lib/subpanel-guide.ts. Never 225.32 (not in the 2023 code),
// 230.79, 340.80 or 310.15(F). WSZ-059: the opening in the words people search with, what to buy by use, and where Southwire's
// Romex list ends (mfr-southwire-nm). The conduit section (WSZ-049) is Annex C's count for wires of one size
// (nec-ch9-fill, src/lib/service-conduit.ts), a feeder with its smaller ground wire added up (WSZ-056: Chapter 9 Table 4 and the
// bare diameters of Table 8), and PG&E's rule for its own cable (utility-pge-063927).
const ROUTE = '/guides/wire-size-for-100-amp';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = '100 Amp Wire Size: Subpanel or Service, Copper or Aluminum';
const DESCRIPTION =
  'A 100 amp subpanel needs 3 gauge copper or 1 gauge aluminum wire at 75 °C terminals, else 1 gauge or 1/0. A 100 amp house service: 4 gauge copper or 2 aluminum.';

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
const CABLE = 'nec-cable-rules';
const NMC = NM_DOMAIN;
const OCPD = 'nec-240-ocpd';
const LOAD = 'nec-continuous-load';
const GND = 'nec-250-grounding';
const OUT = 'nec-feeders-outbuildings';
const SEP = 'nec-250-32';
const RES = 'nec-ch9-t8-t9';
const GEO = 'awg-geometry';
const SVC_CALC = 'calc:service-lookup';
const VD = 'calc:voltage-drop';

const G = GUIDE_100;
const { service: S, egc: EGC, at60: A60, at75: A75, nextSizeUp: NEXT, run: RUN, near: NEAR, noteFt: NOTE_FT } = G;
const GEC = S.gecForCuService;
if (!NEXT.protection.nextSizeUp || NEXT.protection.ratingA !== G.ratingA) throw new Error('100 A guide: the 240.4(B) paragraph no longer fits the data');
if (RUN.noteCu.size !== A60.cu.size) throw new Error('100 A guide: the voltage drop answer no longer fits the data');
if ([NEAR.cu60, NEAR.al60, NEAR.cu75, NEAR.al75].some((r) => !meetsDropTarget(r.vdPct, VOLTAGE_DROP_NOTE.feederPct)))
  throw new Error('100 A guide: the short-run answer no longer fits the data');
if (NM_CABLE.maxColumnC !== G.low) throw new Error('100 A guide: 334.80 no longer holds NM cable to the 110.14(C)(1)(a) column');

// the title and the description name the answers, so they must stay the data's
if ([A75.cu.size, A75.al.size, A60.cu.size, A60.al.size, S.cu, S.alCca].join() !== '3,1,1,1/0,4,2') throw new Error('100 A guide: the title and description no longer fit the data');
/** The largest Romex on Southwire's list, and what it carries. */
const NM_LAST = NM_CABLES[NM_CABLES.length - 1];
const NM_LAST_A = circuitAmps(NM_LAST.size, 'Cu', 60);
if (NM_LAST_A >= G.ratingA) throw new Error('100 A guide: the Romex sentence no longer fits the data');

const FILL = CONDUIT_FILL_DOMAIN;
const CONDUIT = serviceConduit(G.ratingA);
// the feeder at 75 °C and at 60 °C terminals, each with its ground wire from Table 250.122
const PULL_75 = feederConduit(A75.cu.size, EGC.table.cu);
const PULL_60 = feederConduit(A60.cu.size, EGC.table.cu);
const PGE = utility('pge');
const PGE_ROW = utilityRow(PGE, G.ratingA) ?? { trade: '', from_a: 0, to_a: 0 };
if (
  !PGE_ROW.trade ||
  (['rmc', 'pvc-40', 'pvc-80'] as const).some((r) => CONDUIT.cu[r].trade !== CONDUIT.cu.emt.trade) ||
  (['emt', 'rmc', 'pvc-40'] as const).some((r) => CONDUIT.al[r].trade !== CONDUIT.cu.emt.trade) ||
  CONDUIT.al['pvc-80'].trade === CONDUIT.cu.emt.trade ||
  PULL_75.pvc80.trade === PULL_75.common.trade ||
  PULL_60.pvc80.trade === PULL_60.common.trade
) {
  throw new Error('100 A guide: the conduit sentences no longer fit the data');
}

// SER cable (WSZ-051): the service size stops below a 100 A breaker on a feeder, so the subpanel takes the next cable
const SER = SER_DOMAIN;
const SE = SE_CABLE_DOMAIN;
const SER_SERVICE = serForService(G.ratingA);
const SER_75 = serForFeeder(G.ratingA, 75);
const SER_60 = serForFeeder(G.ratingA, 60);
if (
  G.high !== 75 ||
  G.low !== 60 ||
  SER_SERVICE.breakerA >= G.ratingA ||
  SER_SERVICE.nextSizeUp ||
  SER_75.size !== A75.al.size ||
  SER_60.size !== A60.al.size
)
  throw new Error('100 A guide: the SER cable section no longer fits the data');

const TOC: ([string, string] | [string, string, string])[] = [
  ['which-column', `${A75.cu.size} gauge or ${A60.cu.size} gauge: look at the terminals`, TERM],
  ['service', `${G.ratingA} amp service wire size`, OCPD],
  ['two-awg', `Can ${NEXT.size} gauge copper go on a ${G.ratingA} amp breaker?`, OCPD],
  ['ser-cable', `SER cable for ${G.ratingA} amps: ${SER_SERVICE.name} or ${SER_75.name}`, OCPD],
  ['detached', `${G.ratingA} amp subpanel in a detached garage`, OCPD],
  ['ground-wires', `Ground wire for ${G.ratingA} amps`, OCPD],
  ['conduit', `Conduit for ${G.ratingA} amp wire`, OCPD],
  ['voltage-drop', `${G.ratingA} amp wire size by distance`, VD],
  ['ampacities', 'The amps behind the answer'],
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
function Drop({ run }: { run: DropRun }) {
  return (
    <>
      <Val v={run.vdVolts} unit="V" src={VD} format={{ fixed: 2 }} /> (<Val v={run.vdPct} unit="%" src={VD} format={{ fixed: 2 }} />)
    </>
  );
}
function C({ v }: { v: number }) {
  return <Val v={v} unit="°C" src={TERM} />;
}

/** One material's ladder: each size's ampacity in the 60 and 75 °C columns of Table 310.16. */
function AmpacityTable({ material }: { material: 'cu' | 'al' }) {
  const name = material === 'cu' ? 'Copper' : 'Aluminum';
  const rows: LadderRow[] = G.ladder[material];
  return (
    <DataTable id={`ampacities-${material}`} variant="ruled" src={AMP} caption={`${name}: Table 310.16 ampacity, A`}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Size
          </th>
          <th scope="col" className={RTH}>
            <Val v={G.low} unit="°C" src={AMP} />
          </th>
          <th scope="col" className={RTH}>
            <Val v={G.high} unit="°C" src={AMP} />
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.size}>
            <th scope="row" className={RSTICKY_TD}>
              <Size s={r.size} />
            </th>
            <td className={RTD}>
              <Val v={r.a60} unit="A" src={AMP} />
            </td>
            <td className={RTD}>
              <Val v={r.a75} unit="A" src={AMP} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

export default function WireSizeFor100AmpPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="100 Amp Wire Size" sub="Subpanel or Service, Copper or Aluminum" joiner=": " src={AMP} />
        </header>

        <AmpOpening
          id="lineup-100"
          lineup="100"
          label={`Wires for ${G.ratingA} amps with their jackets cut back: ${A75.cu.size} gauge copper in conduit and ${SER_75.name} aluminum SER cable carry a ${G.ratingA} amp subpanel at ${G.high} °C terminals; ${S.cu} gauge copper and ${SER_SERVICE.name} SER are for a house service.`}
          lead={
            <p className={LOOK_LEAD} data-src={TERM}>
              <strong>
                A <Amp v={G.ratingA} src={OCPD} /> subpanel needs <Gauge s={A75.cu.size} /> copper or <Gauge s={A75.al.size} /> aluminum wire if the
                breaker and both panels are marked for <C v={G.high} /> wire.
              </strong>{' '}
              Without that marking it needs <Gauge s={A60.cu.size} /> copper or <Size s={A60.al.size} /> aluminum.{' '}
              <span data-src={SVC}>
                A <Amp v={G.ratingA} src={OCPD} /> house service may be smaller: <Gauge s={S.cu} /> copper or <Gauge s={S.alCca} /> aluminum.
              </span>
            </p>
          }
          caption={
            <span data-src={SER}>
              <SerName cable={SER_SERVICE} /> SER is the trap here. It may feed a <Amp v={G.ratingA} src={SVC} /> house service, but it carries{' '}
              <Amp v={SER_SERVICE.a75} src={AMP} s />, short of a <Amp v={G.ratingA} src={OCPD} /> breaker to a subpanel.
            </span>
          }
          table={
            <BuyTable
              id="by-use-100"
              caption={
                <>
                  What to buy for <Amp v={G.ratingA} src={OCPD} s />
                </>
              }
              rows={[
                {
                  id: 'sub-75',
                  what: 'Subpanel',
                  note: (
                    <>
                      all terminals marked <C v={G.high} />
                    </>
                  ),
                  src: TERM,
                  cu: { size: A75.cu.size, amps: A75.cu.amps },
                  al: { size: A75.al.size, amps: A75.al.amps },
                },
                {
                  id: 'sub-60',
                  what: 'Subpanel, any other terminals',
                  src: TERM,
                  cu: { size: A60.cu.size, amps: A60.cu.amps },
                  al: { size: A60.al.size, amps: A60.al.amps },
                },
                {
                  id: 'sub-ser',
                  what: 'Subpanel in SER cable',
                  note: (
                    <>
                      terminals marked <C v={G.high} />
                    </>
                  ),
                  src: SER,
                  al: { cable: SER_75.name, amps: SER_75.a75 },
                },
                {
                  id: 'service',
                  what: 'House service',
                  note: 'the whole load of one dwelling',
                  src: SVC,
                  cu: { size: S.cu, amps: G.ladder.cu[0].a75 },
                  al: { size: S.alCca, amps: G.ladder.al[0].a75 },
                },
                { id: 'ground', what: 'Ground wire to a subpanel', src: GND, cu: { size: EGC.table.cu }, al: { size: EGC.table.alCca } },
              ]}
            />
          }
        />

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="which-column" className="space-y-5">
            <h2 id="which-column" className={H2} data-src={TERM}>
              <Gauge s={A75.cu.size} /> or <Gauge s={A60.cu.size} />: look at the terminals
            </h2>
            <p className={P} data-src={TERM}>
              A wire may carry no more than the temperature rating of its terminals allows. For circuits of{' '}
              <Amp v={TERMINATION_RULES.limitA} src={TERM} s /> or less, 110.14(C)(1)(a) starts from the <C v={G.low} /> column of NEC Table 310.16,
              and the <C v={G.high} /> column opens only where the breaker, the subpanel and every other termination are listed and identified for{' '}
              <C v={G.high} /> conductors.
            </p>
            <p className={P} data-src={AMP}>
              In the <C v={G.high} /> column <Gauge s={A75.cu.size} /> copper and <Gauge s={A75.al.size} /> aluminum each carry{' '}
              <Amp v={A75.cu.amps} src={AMP} s />. At <C v={G.low} />, <Gauge s={NEXT.size} /> copper carries <Amp v={NEXT.amps} src={AMP} s />,
              short of the breaker, so the copper answer is <Gauge s={A60.cu.size} /> at <Amp v={A60.cu.amps} src={AMP} s />; in aluminum it is{' '}
              <Size s={A60.al.size} /> at <Amp v={A60.al.amps} src={AMP} s />.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={AMP}>
                    What the sizes around <Val v={G.ratingA} unit="A" src={OCPD} /> carry in the <C v={G.low} /> column (open dots) and the{' '}
                    <C v={G.high} /> column (filled). A <Val v={G.ratingA} unit="A" src={OCPD} /> feeder takes the smallest size that reaches{' '}
                    <Val v={G.ratingA} unit="A" src={OCPD} /> in the column its terminals allow.{' '}
                  </span>
                  <span data-src={SVC}>
                    A dwelling service may use a size that reaches <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src={SVC} /> of the rating,{' '}
                    <Val v={G.minA} unit="A" src={SVC_CALC} /> (Table 310.12).
                  </span>
                  <SourceLine domains={[AMP, TERM, SVC]} />
                </>
              }
            >
              <Subpanel100Ladder />
            </Figure>
            <p className={P} data-src={CABLE}>
              <strong>Romex doesn&apos;t reach.</strong> 334.80 holds NM-B cable to the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> column
              whatever its terminals are marked.{' '}
              <span data-src={NMC}>
                Southwire&apos;s list of it ends at <span data-size={NM_LAST.size}>{NM_LAST.name}</span>,
              </span>{' '}
              which carries <Amp v={NM_LAST_A} src={AMP} s />, so it serves a <Amp v={G.ratingA} src={OCPD} /> subpanel only in{' '}
              <a href="#two-awg" className={LINK}>
                the case below
              </a>
              .
            </p>
            <ChartPicture id="100-amp-wire-size-chart" />
          </section>

          <section aria-labelledby="service" className="space-y-4">
            <h2 id="service" className={H2} data-src={OCPD}>
              <Amp v={G.ratingA} src={OCPD} /> service wire size
            </h2>
            <p className={P} data-src={SVC}>
              Table 310.12 is for a 120/240 V single-phase service, or a feeder, that carries the entire load of a one-family dwelling or of
              one dwelling unit in a two-family or multifamily building. Section 310.12 lets those conductors have an ampacity of not less than{' '}
              <Val v={SERVICE_AMPACITY_PERCENT} unit="%" src={SVC} /> of the rating, <Val v={G.minA} unit="A" src={SVC_CALC} /> for{' '}
              <Val v={G.ratingA} unit="A" src={OCPD} />, and the table lists <Pair cu={S.cu} al={S.alCca} />.
            </p>
            <p className={P} data-src={AMP}>
              In Table 310.16, <Size s={G.ladder.cu[0].size} /> copper carries <Val v={G.ladder.cu[0].a75} unit="A" src={AMP} /> and{' '}
              <Size s={G.ladder.al[0].size} /> aluminum <Val v={G.ladder.al[0].a75} unit="A" src={AMP} /> at <C v={G.high} />: both reach{' '}
              <Val v={G.minA} unit="A" src={SVC_CALC} />, neither reaches <Val v={G.ratingA} unit="A" src={OCPD} />. A feeder that carries
              only part of the load, such as one to a subpanel, is sized from Table 310.16 instead, so these sizes do not carry a{' '}
              <Val v={G.ratingA} unit="A" src={OCPD} /> subpanel.
            </p>
          </section>

          <section aria-labelledby="two-awg" className="space-y-4">
            <h2 id="two-awg" className={H2} data-src={OCPD}>
              Can <Gauge s={NEXT.size} /> copper go on a <Amp v={G.ratingA} src={OCPD} /> breaker?
            </h2>
            <p className={P} data-src={OCPD}>
              <strong>Yes, when the load is small enough.</strong> At <C v={G.low} />, <Size s={NEXT.size} /> copper carries <Val v={NEXT.amps} unit="A" src={AMP} />. That is not a standard
              rating in Table 240.6(A), and 240.4(B) lets the next higher standard rating protect a conductor in that case, up to{' '}
              <Val v={NEXT_SIZE_UP_MAX_A} unit="A" src={OCPD} />, so a <Val v={NEXT.protection.ratingA} unit="A" src={OCPD} /> breaker may
              protect it.{' '}
              <span data-src={LOAD}>
                The feeder&apos;s calculated load must still fit the <Val v={NEXT.amps} unit="A" src={AMP} />, under 215.2(A), with continuous
                loads counted at <Val v={CONTINUOUS_LOAD_PERCENT} unit="%" src={LOAD} />.
              </span>{' '}
              On a subpanel whose calculated load is <Val v={NEXT.amps} unit="A" src={AMP} /> or less, <Size s={NEXT.size} /> copper may stand
              in for <Size s={A60.cu.size} />.
            </p>
          </section>

          <section aria-labelledby="ser-cable" className="space-y-5">
            <h2 id="ser-cable" className={H2} data-src={OCPD}>
              SER cable for <Amp v={G.ratingA} src={OCPD} s />: <SerName cable={SER_SERVICE} /> or <SerName cable={SER_75} />
            </h2>
            <p className={P} data-src={SER}>
              <strong>
                <SerName cable={SER_SERVICE} /> aluminum SER serves a <Val v={G.ratingA} unit="A" src={OCPD} /> dwelling, not a{' '}
                <Val v={G.ratingA} unit="A" src={OCPD} /> subpanel.
              </strong>{' '}
              It has three insulated <Size s={SER_SERVICE.size} /> conductors and a bare <Size s={SER_SERVICE.ground} /> ground.{' '}
              <span data-src={AMP}>
                At <C v={G.high} /> the <Size s={SER_SERVICE.size} /> conductors carry <Val v={SER_SERVICE.a75} unit="A" src={AMP} />, which Table 310.12
                accepts for a <Val v={G.ratingA} unit="A" src={SVC} /> service or a feeder that carries a dwelling&apos;s entire load.
              </span>{' '}
              <span data-src={OCPD}>
                On a subpanel&apos;s feeder, <Val v={SER_SERVICE.a75} unit="A" src={AMP} /> is itself a standard rating in Table 240.6(A), so the
                breaker stops there.
              </span>
            </p>
            <SerByUseTable
              id="ser-100"
              caption={`Aluminum SER cable for ${G.ratingA} A, by use`}
              rows={[
                { key: 'service', use: 'Whole dwelling, service or feeder', useSrc: SVC, cable: SER_SERVICE, amps: SER_SERVICE.a75, columnC: 75 },
                {
                  key: 'at75',
                  use: (
                    <>
                      Subpanel, every termination listed and identified for <C v={G.high} />
                    </>
                  ),
                  useSrc: TERM,
                  cable: SER_75,
                  amps: SER_75.a75,
                  columnC: 75,
                },
                {
                  key: 'at60',
                  use: (
                    <>
                      Subpanel, <C v={G.low} /> terminals
                    </>
                  ),
                  useSrc: TERM,
                  cable: SER_60,
                  amps: SER_60.a60,
                  columnC: 60,
                },
              ]}
            />
            <p className={P} data-src={SE}>
              The <C v={G.low} /> limit of Romex does not reach SE cable: 338.10(B)(4)(a) leaves out 334.80, so the terminals decide the column.
              SE cable may not run underground, in a raceway or without one ({seRef('underground')}), so the feeder to a detached garage takes
              other wire. The service entrance page lists{' '}
              <Link href="/calculators/service-entrance-calculator#ser-cable" className={LINK}>
                every SER size with its amps
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="detached" className="space-y-5">
            <h2 id="detached" className={H2} data-src={OCPD}>
              <Amp v={G.ratingA} src={OCPD} /> subpanel in a detached garage
            </h2>
            <p className={P} data-src={SEP}>
              A feeder to a separate building, such as a detached garage, runs four wires: the two ungrounded conductors, the neutral and an
              equipment grounding conductor. Under 250.32(B)(1), the equipment grounding conductor runs with the feeder, connects to the
              building&apos;s disconnecting means and to its grounding electrodes, and is sized from Table 250.122:{' '}
              <Pair cu={EGC.table.cu} al={EGC.table.alCca} /> for <Val v={EGC.ocpdA} unit="A" src={GND} />. The neutral is not connected to
              the equipment grounding conductor or to the grounding electrode at that building. The{' '}
              <Link href="/guides/wire-color-code#tape" className={LINK}>
                wire color code
              </Link>{' '}
              tells which of the four may be marked with tape.
            </p>
            <p className={P} data-src={SEP}>
              The building has its own grounding electrode system (250.32(A)), unless a single branch circuit with an equipment grounding
              conductor supplies it. A three-wire feeder installed under an earlier edition, with the neutral as the ground-fault return, may
              stay only under the three conditions of Exception No. 1 to 250.32(B)(1).
            </p>
            <Figure
              caption={
                <>
                  <span data-src={SEP}>
                    A <Val v={G.ratingA} unit="A" src={OCPD} /> feeder to a separate building: the two ungrounded conductors to its
                    disconnecting means, the neutral to a bar that is not joined to the equipment grounding conductor or the electrode, and
                    the equipment grounding conductor to the disconnecting means and the grounding electrode system.
                  </span>
                  <SourceLine domains={[SEP, OUT]} />
                </>
              }
            >
              <DetachedFeederDiagram />
            </Figure>
            <p className={P} data-src={OUT}>
              Under 225.31 the building gets its own disconnecting means, inside or outside, at a readily accessible place nearest the point
              where the feeder enters. Under 225.39 its rating covers the calculated load and is at least{' '}
              <Val v={DISCONNECT_MIN_A.allOthers} unit="A" src={OUT} /> for a garage or other building, or{' '}
              <Val v={DISCONNECT_MIN_A.oneFamilyDwelling} unit="A" src={OUT} />, {DISCONNECT_MIN_A.oneFamilyDwellingWires}-wire, where the
              building is a one-family dwelling; the floor drops to <Val v={DISCONNECT_MIN_A.twoCircuits} unit="A" src={OUT} /> where the
              building has no more than two 2-wire branch circuits. Section 225.30 allows one feeder or branch circuit to the building
              unless one of its listed conditions permits more.
            </p>
            <p className={P}>
              The{' '}
              <Link href="/calculators/garage-subpanel-calculator" className={LINK}>
                garage subpanel calculator
              </Link>{' '}
              sizes this feeder for other breakers. The depth of the run depends on the conduit and on what lies over it: see{' '}
              <Link href="/guides/conduit-burial-depth" className={LINK}>
                how deep to bury conduit
              </Link>.
            </p>
          </section>

          <section aria-labelledby="ground-wires" className="space-y-5">
            <h2 id="ground-wires" className={H2} data-src={OCPD}>
              Ground wire for <Amp v={G.ratingA} src={OCPD} s />
            </h2>
            <p className={P} data-src={GND}>
              A feeder carries an equipment grounding conductor, sized by its breaker in Table 250.122:{' '}
              <Pair cu={EGC.table.cu} al={EGC.table.alCca} /> for <Val v={EGC.ocpdA} unit="A" src={GND} />. A service has a grounding
              electrode conductor instead, which connects it to the ground rod or other electrode. Table 250.66 sizes it by the largest
              service conductor: <Pair cu={GEC.cu} al={GEC.alCca} /> for <Size s={S.cu} /> copper service conductors. The values are those of
              NFPA&apos;s 2020 grounding fact sheet. The{' '}
              <Link href="/calculators/ground-wire-calculator" className={LINK}>
                ground wire calculator
              </Link>{' '}
              finds both for any rating.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={GND}>
                    A <Val v={G.ratingA} unit="A" src={OCPD} /> dwelling service&apos;s <Size s={S.cu} /> copper conductor (Table 310.12), its{' '}
                    <Size s={GEC.cu} /> copper electrode conductor (Table 250.66), and the <Size s={EGC.table.cu} /> copper equipment grounding
                    conductor of a <Val v={EGC.ocpdA} unit="A" src={GND} /> feeder (Table 250.122), drawn to one scale as solid conductors.
                  </span>
                  <SourceLine domains={[SVC, GND, GEO]} />
                </>
              }
            >
              <ServiceGroundDiscs ratingA={G.ratingA} />
            </Figure>
          </section>

          <section aria-labelledby="conduit" className="space-y-5">
            <h2 id="conduit" className={H2} data-src={OCPD}>
              Conduit for <Amp v={G.ratingA} src={OCPD} /> wire
            </h2>
            <p className={P} data-src={FILL}>
              Three <Size s={S.cu} /> copper THWN-2 conductors, a <Val v={G.ratingA} unit="A" src={OCPD} /> dwelling service&apos;s two hots and
              its neutral, fit <Trade t={CONDUIT.cu.emt} metric /> in EMT, rigid metal conduit or PVC of either schedule. Three{' '}
              <Size s={S.alCca} /> aluminum XHHW-2 conductors with compact stranding fit it too, except in Schedule 80 PVC, which takes{' '}
              <Trade t={CONDUIT.al['pvc-80']} />.
            </p>
            <WireConduitTable
              id="conduit-100"
              wires={[
                { material: 'cu', size: S.cu },
                { material: 'cu', size: A75.cu.size },
                { material: 'cu', size: A60.cu.size },
                { material: 'al', size: S.alCca },
                { material: 'al', size: A75.al.size },
                { material: 'al', size: A60.al.size },
              ]}
            />
            <p className={P} data-src={PULL_CALC}>
              A subpanel feeder adds a ground wire. Three <Size s={A75.cu.size} /> copper THWN-2 conductors and their{' '}
              <Size s={EGC.table.cu} /> ground fit <Trade t={PULL_75.common} metric /> in EMT, rigid metal conduit or Schedule 40 PVC. They fill{' '}
              <Val v={PULL_75.emtPercent} unit="%" src={PULL_CALC} /> of the EMT, and the limit is <Val v={PULL_75.limit} unit="%" src={FILL} />.
              Schedule 80 PVC takes <Trade t={PULL_75.pvc80} />. At <C v={G.low} /> terminals, three <Size s={A60.cu.size} /> and the ground
              take <Trade t={PULL_60.common} />, or <Trade t={PULL_60.pvc80} /> in Schedule 80.
            </p>
            <p className={P} data-src={PULL_CALC}>
              The{' '}
              <Link href="/calculators/conduit-fill-calculator" className={LINK}>
                conduit fill calculator
              </Link>{' '}
              adds up any other set of wires, and{' '}
              <Link href="/calculators/conduit-fill-calculator#feeders" className={LINK}>
                its feeder table
              </Link>{' '}
              gives the conduit for other ratings.
            </p>
            <p className={P} data-src={PGE.domain}>
              For an underground service whose cable the utility pulls, the utility&apos;s rules decide: {PGE.utility}, for one, lists a{' '}
              {PGE_ROW.trade} in conduit from <Val v={PGE_ROW.from_a} unit="A" src={PGE.domain} /> to{' '}
              <Val v={PGE_ROW.to_a} unit="A" src={PGE.domain} />.
            </p>
          </section>

          <section aria-labelledby="voltage-drop" className="space-y-5">
            <h2 id="voltage-drop" className={H2} data-src={VD}>
              <Amp v={G.ratingA} src={OCPD} /> wire size by distance
            </h2>
            <p className={P} data-src={VD}>
              Table 310.16 sizes a feeder for its current, not its length. At the full <Val v={G.ratingA} unit="A" src={OCPD} /> over{' '}
              <Val v={RUN.lengthFt} unit="ft" src={VD} />, single-phase at <Val v={SERVICE_VOLTS} unit="V" src={SVC} /> with the conductors at{' '}
              <Val v={RESISTANCE_TEMP_C} unit="°C" src={RES} /> in PVC conduit: <Size s={A60.cu.size} /> copper drops <Drop run={RUN.cu60} />,{' '}
              <Size s={A60.al.size} /> aluminum <Drop run={RUN.al60} />, <Size s={A75.cu.size} /> copper <Drop run={RUN.cu75} /> and{' '}
              <Size s={A75.al.size} /> aluminum <Drop run={RUN.al75} />.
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
                At the full rating, <Size s={A60.cu.size} /> copper reaches <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at{' '}
                <Val v={NOTE_FT.cu60} unit="ft" src={VD} format={{ sig: 3 }} />, <Size s={A60.al.size} /> aluminum at{' '}
                <Val v={NOTE_FT.al60} unit="ft" src={VD} format={{ sig: 3 }} />, <Size s={A75.cu.size} /> copper at{' '}
                <Val v={NOTE_FT.cu75} unit="ft" src={VD} format={{ sig: 3 }} /> and <Size s={A75.al.size} /> aluminum at{' '}
                <Val v={NOTE_FT.al75} unit="ft" src={VD} format={{ sig: 3 }} />.
              </span>
            </p>
            <Figure
              caption={
                <>
                  <span data-src={VD}>
                    Voltage drop of a <Val v={G.ratingA} unit="A" src={OCPD} /> feeder at full load, single-phase at{' '}
                    <Val v={SERVICE_VOLTS} unit="V" src={SVC} />, against one-way length: the <C v={G.low} /> sizes as solid lines, the{' '}
                    <C v={G.high} /> sizes dashed, with the 215.2(A) note&apos;s <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />.
                  </span>
                  <SourceLine domains={[AMP, RES, LOAD]} />
                </>
              }
            >
              <SubpanelDropChart />
            </Figure>
            <p className={P} data-src={VD}>
              The drop falls in proportion to the current, so a lighter load drops less. The{' '}
              <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                voltage drop calculator
              </Link>{' '}
              takes your length, load and size. The feeder in both metals, over one run, is in{' '}
              <Link href="/guides/copper-vs-aluminum-wire#voltage-drop" className={LINK}>
                copper vs aluminum wire
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="ampacities" className="space-y-5">
            <h2 id="ampacities" className={H2}>
              The amps behind the answer
            </h2>
            <p className={P} data-src={AMP}>
              The sizes from the Table 310.12 service size up to one past the <C v={G.low} /> answer, with their ampacity in both columns
              of Table 310.16, which assumes an ambient temperature of <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} /> and no more than
              three current-carrying conductors together.
            </p>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6">
              <AmpacityTable material="cu" />
              <AmpacityTable material="al" />
            </div>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> subpanel?
              </h3>
              <p className={P} data-src={AMP}>
                <Pair cu={A60.cu.size} al={A60.al.size} /> at <C v={G.low} /> terminals; <Pair cu={A75.cu.size} al={A75.al.size} /> where every
                termination is listed and identified for <C v={G.high} /> conductors. The ground wire is{' '}
                <Pair cu={EGC.table.cu} al={EGC.table.alCca} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> service?
              </h3>
              <p className={P} data-src={SVC}>
                <Pair cu={S.cu} al={S.alCca} /> for a 120/240 V dwelling service, from Table 310.12, with a <Pair cu={GEC.cu} al={GEC.alCca} />{' '}
                grounding electrode conductor (Table 250.66).
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can I use <Gauge s={NEXT.size} /> copper for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={OCPD}>
                On a feeder whose calculated load is <Val v={NEXT.amps} unit="A" src={AMP} /> or less, yes: it carries{' '}
                <Val v={NEXT.amps} unit="A" src={AMP} /> at <C v={G.low} />, and 240.4(B) allows the next standard rating,{' '}
                <Val v={NEXT.protection.ratingA} unit="A" src={OCPD} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SER}>
                Can <SerName cable={SER_SERVICE} /> SER feed a <Amp v={G.ratingA} src={OCPD} /> subpanel?
              </h3>
              <p className={P} data-src={OCPD}>
                Only where that feeder carries the dwelling&apos;s entire load (Table 310.12). Otherwise its{' '}
                <Val v={SER_SERVICE.a75} unit="A" src={AMP} /> holds the breaker to <Val v={SER_SERVICE.breakerA} unit="A" src={OCPD} />;{' '}
                <SerName cable={SER_75} /> carries <Val v={SER_75.a75} unit="A" src={AMP} /> at <C v={G.high} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> subpanel <Val v={NEAR.lengthFt} unit="ft" src={VD} /> away?
              </h3>
              <p className={P} data-src={VD}>
                The same size as next to the panel: at the full <Val v={G.ratingA} unit="A" src={OCPD} />, <Size s={A60.cu.size} /> copper drops{' '}
                <Drop run={NEAR.cu60} /> over <Val v={NEAR.lengthFt} unit="ft" src={VD} /> and <Size s={A75.cu.size} /> copper, for terminations
                listed for <C v={G.high} />, <Drop run={NEAR.cu75} />. In aluminum, <Size s={A60.al.size} /> drops <Drop run={NEAR.al60} /> and{' '}
                <Size s={A75.al.size} /> <Drop run={NEAR.al75} />. All four stay inside the{' '}
                <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> of the 215.2(A) note, which <Size s={A60.cu.size} /> copper reaches at{' '}
                <Val v={NOTE_FT.cu60} unit="ft" src={VD} format={{ sig: 3 }} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> subpanel <Val v={RUN.lengthFt} unit="ft" src={VD} /> away?
              </h3>
              <p className={P} data-src={VD}>
                At the full <Val v={G.ratingA} unit="A" src={OCPD} />, <Size s={RUN.noteCu.size} /> copper drops <Drop run={RUN.noteCu} />,
                inside the <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> of the 215.2(A) note. In aluminum,{' '}
                <Size s={A60.al.size} /> drops <Drop run={RUN.al60} />; <Size s={RUN.noteAl.size} /> stays inside it at{' '}
                <Drop run={RUN.noteAl} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SEP}>
                Does a detached garage subpanel need four wires?
              </h3>
              <p className={P} data-src={SEP}>
                Yes. Under 250.32(B)(1) an equipment grounding conductor runs with the feeder, and the neutral is not connected to it or to
                the electrode at the garage. A three-wire feeder installed under an earlier edition may stay only under the conditions of
                Exception No. 1.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size aluminum wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={AMP}>
                <Size s={A60.al.size} /> for a feeder at <C v={G.low} /> terminals, <Size s={A75.al.size} /> at <C v={G.high} />, and{' '}
                <Size s={S.alCca} /> for a dwelling service (Table 310.12). The ground wire of the feeder is <Size s={EGC.table.alCca} />{' '}
                aluminum.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[SVC, AMP, TERM, CABLE, NMC, OCPD, LOAD, GND, SER, SE, OUT, SEP, FILL, ...PULL_DOMAINS, GEO, PGE.domain]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#separate-buildings" className={LINK}>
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
