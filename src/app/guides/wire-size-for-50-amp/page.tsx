import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Trade } from '@/components/content/ServiceConduit';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { AmpOpening } from '@/components/look/AmpOpening';
import { Amp, BuyTable, Gauge } from '@/components/look/AmpParts';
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
  LOOK_LIST,
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { AMP_VOLTS, DROP_50_LENGTHS, GUIDE_50, wireSizeLink } from '@/lib/amp-guide';
import type { AmpPick } from '@/lib/amp-guide';
import { LINEUPS } from '@/lib/amp-lineup';
import { RV_OUTLETS } from '@/lib/calculations/rv-hookup';
import { RESISTANCE_TEMP_C } from '@/lib/calculations/voltage-drop';
import type { DropRun } from '@/lib/calculations/voltage-drop';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { SER_DOMAIN, serForFeeder } from '@/lib/ser-cable';
import { CONDUIT_FILL_DOMAIN, circuitConduit } from '@/lib/service-conduit';
import type { SizeKey } from '@/lib/verified/awg';
import { TERMINATION_RULES } from '@/lib/verified/nec-110-14c';
import { SE_CABLE_DOMAIN, seRef } from '@/lib/verified/nec-338';
import { VOLTAGE_DROP_NOTE } from '@/lib/verified/nec-continuous-load-2023';
import { TABLE_AMBIENT } from '@/lib/verified/nec-310-16';
import { NM_CABLE } from '@/lib/verified/nec-separate-buildings';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';

// /guides/wire-size-for-50-amp (WSZ-041; research/kw: primary "wire size for 50 amp"): the 50 A answer from Table 310.16
// at the column 110.14(C)(1)(a) sets for circuits of 100 A or less (nec-310-16, nec-110-14c), NM cable held at 60 °C by
// 334.80 (nec-cable-rules), 8 AWG copper's 60 °C value a standard rating so 240.4(B) does not reach 50 A (nec-240-ocpd),
// the three 50 A receptacles (nema-receptacle-configs) and the loads other pages size (mfr-dryer-range, nec-625-ev,
// mfr-spas, mfr-welders), a feeder to a separate building (250.32(B)(1): nec-250-32; 225.31 and 225.39:
// nec-feeders-outbuildings), the Table 250.122 ground wire (nec-250-grounding), the voltage drop at 75 °C
// (nec-ch9-t8-t9; the 215.2(A) note, nec-continuous-load), 240.4(D) for 10 AWG (nec-240-4-d) and Table
// 240.4(G)'s air-conditioning row (nec-440-hvac). WSZ-059: the opening in the words people search with, what to buy by kind of
// cable (Southwire's Romex and SER lists: mfr-southwire-nm, mfr-southwire-ser) and the usual mistakes. Every value comes from src/lib/amp-guide.ts. Never 230.79, 250.140,
// 551.81 or 340.80.
const ROUTE = '/guides/wire-size-for-50-amp';
const URL = `https://wiresizes.com${ROUTE}`;

const G = GUIDE_50;
const { nm: NM, c75: C75, egc: EGC, run: RUN, noteFt: NOTE_FT, outlets: OUT_CFG } = G;
// "50 amp conduit size" (research/kw): Annex C settles it for the 60 °C size with a smaller ground wire
const FILL = CONDUIT_FILL_DOMAIN;
const PIPE = circuitConduit(NM.cu.size);
if (!/^\d+$/.test(NM.cu.size) || !/^\d+$/.test(C75.cu.size)) throw new Error('50 A guide: the title expects plain AWG sizes');
if (RV_OUTLETS['1450'].config !== OUT_CFG.f1450.config || RV_OUTLETS['1450'].breakerA !== G.ratingA) throw new Error("50 A guide: the RV outlet changed");

const TITLE = `${G.ratingA} Amp Wire Size: ${NM.cu.size} Gauge Romex or ${C75.cu.size} Gauge in Conduit`;
const DESCRIPTION =
  `A ${G.ratingA} amp breaker needs ${NM.cu.size} gauge copper in Romex, or ${C75.cu.size} gauge in conduit with ${G.high} °C terminals. ` +
  `Chart by cable type, aluminum sizes, ground wire and distance.`;
/** The aluminum SER cable of a feeder at 75 °C terminals, and the drawing's items. */
const SER = serForFeeder(G.ratingA, 75);
const LINEUP = LINEUPS['50'];
if (SER.name !== LINEUP.items[2].name || SER.a75 !== G.ratingA) throw new Error('50 A guide: the SER cable of the drawing is not the table’s');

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

const AMP = 'nec-310-16';
const TERM = 'nec-110-14c';
const CABLE = 'nec-cable-rules';
const OCPD = 'nec-240-ocpd';
const SMALL = 'nec-240-4-d';
const LOAD = 'nec-continuous-load';
const GND = 'nec-250-grounding';
const OUTB = 'nec-feeders-outbuildings';
const SEP = 'nec-250-32';
const SVC = 'nec-310-12';
const NEMA = 'nema-receptacle-configs';
const RANGE = 'mfr-dryer-range';
const EV = 'nec-625-ev';
const SPAS = 'mfr-spas';
const WELD = 'mfr-welders';
const HVAC = 'nec-440-hvac';
const RES = 'nec-ch9-t8-t9';
const NMC = NM_DOMAIN;
const SE = SE_CABLE_DOMAIN;
const VD = 'calc:voltage-drop';

/** A cell of words: the body face, wrapping, left-aligned. */
const WORDS_TD = '!whitespace-normal !font-display !text-left';

const TOC: ([string, string] | [string, string, string])[] = [
  ['column', `${NM.cu.size} gauge or ${C75.cu.size} gauge: look at the terminals`, TERM],
  ['nm-cable', `Can ${C75.cu.size} gauge Romex go on a ${G.ratingA} amp breaker?`, CABLE],
  ['outlet', `${G.ratingA} amp outlet: three wires or four`, NEMA],
  ['mistakes', `Mistakes with ${G.ratingA} amp wire`, OCPD],
  ['subpanel', `${G.ratingA} amp subpanel or service`, OCPD],
  ['ground', `Ground wire for ${G.ratingA} amps`, GND],
  ['distance', `${G.ratingA} amp wire size by distance`, VD],
  ['ampacities', `Amps by wire size, copper and aluminum`, AMP],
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
function Pair({ cu, al }: { cu: SizeKey; al: SizeKey }) {
  return (
    <>
      <Size s={cu} /> copper or <Size s={al} /> aluminum
    </>
  );
}
function Picks({ p }: { p: { cu: AmpPick; al: AmpPick } }) {
  return <Pair cu={p.cu.size} al={p.al.size} />;
}
function Drop({ run }: { run: DropRun }) {
  return (
    <>
      <Val v={run.vdVolts} unit="V" src={VD} format={{ fixed: 2 }} /> (<Val v={run.vdPct} unit="%" src={VD} format={{ fixed: 2 }} />)
    </>
  );
}
function Ft({ v }: { v: number }) {
  return <Val v={v} unit="ft" src={VD} format={{ fixed: 0 }} />;
}
function Cfg({ c }: { c: string }) {
  return <span className="whitespace-nowrap">{c}</span>;
}

/** One material's ladder: each size's ampacity in the 60 and 75 °C columns of Table 310.16. */
function AmpacityTable({ material }: { material: 'cu' | 'al' }) {
  const name = material === 'cu' ? 'Copper' : 'Aluminum';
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
        {G.ladder[material].map((r) => (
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

/** One material's lengths: how far the full rating runs on each size before the drop reaches the note's 3 %. */
function LengthTable({ material }: { material: 'cu' | 'al' }) {
  const name = material === 'cu' ? 'Copper' : 'Aluminum';
  return (
    <DataTable id={`lengths-${material}`} variant="ruled" src={VD} caption={`${name}: one-way length to a ${VOLTAGE_DROP_NOTE.feederPct} % drop, ft`}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
            Size
          </th>
          <th scope="col" className={RTH}>
            Length
          </th>
        </tr>
      </thead>
      <tbody>
        {G.lengths[material].map((r) => (
          <tr key={r.size}>
            <th scope="row" className={RSTICKY_TD}>
              <Size s={r.size} />
            </th>
            <td className={RTD}>
              <Ft v={r.ft} />
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

/** What lands on a receptacle, from its NEMA ratings: a 125/250 V device has a neutral pole, the rest are hots. */
const OUTLET_ROWS = [OUT_CFG.f1450, OUT_CFG.f650, OUT_CFG.f1050].map((o) => {
  const neutral = o.volts.includes('/');
  const hots = o.poles - (neutral ? 1 : 0);
  if (hots !== 2 || o.wires !== o.poles + (o.grounding ? 1 : 0)) throw new Error(`50 A guide: ${o.config} no longer reads as two hots`);
  return { ...o, neutral };
});

export default function WireSizeFor50AmpPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main={`${G.ratingA} Amp Wire Size`} sub={`${NM.cu.size} Gauge Romex or ${C75.cu.size} Gauge in Conduit`} joiner=": " src={AMP} />
        </header>

        <AmpOpening
          id="lineup-50"
          lineup="50"
          label={`Wires for a ${G.ratingA} amp breaker with their jackets cut back: ${NM.cu.size}/3 Romex, ${C75.cu.size} gauge copper wires in conduit and ${SER.name} aluminum SER cable fit; ${C75.cu.size}/3 Romex is too thin.`}
          lead={
            <p className={LOOK_LEAD} data-src={AMP}>
              <strong>
                A <Amp v={G.ratingA} src={OCPD} /> breaker needs <Gauge s={NM.cu.size} /> copper wire in Romex cable.
              </strong>{' '}
              <span data-src={TERM}>
                Single copper wires in conduit can be <Gauge s={C75.cu.size} />, but only if the breaker and everything else they connect to are
                marked for <C v={G.high} /> wire.
              </span>
            </p>
          }
          caption={
            <span data-src={CABLE}>
              <Gauge s={C75.cu.size} /> Romex is the usual mistake: it stops at <Amp v={G.shortAt60} src={AMP} s />, whatever the terminals say.
            </span>
          }
          table={
            <BuyTable
              id="by-wiring-50"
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
                { id: 'ground', what: 'Ground wire', note: 'a cable already has it', src: GND, cu: { size: EGC.cu }, al: { size: EGC.al } },
              ]}
            />
          }
        />

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="column" className="space-y-5">
            <h2 id="column" className={H2} data-src={TERM}>
              <Gauge s={NM.cu.size} /> or <Gauge s={C75.cu.size} />: look at the terminals
            </h2>
            <p className={P} data-src={TERM}>
              The same <Gauge s={C75.cu.size} /> copper wire is worth <Amp v={G.shortAt60} src={AMP} s /> or{' '}
              <Amp v={C75.cu.ampacity} src={AMP} s />, and the screws it lands on decide which. A wire may carry no more than the temperature rating of
              its terminals allows, so 110.14(C) sizes circuits of <Amp v={TERMINATION_RULES.limitA} src={TERM} s /> or less from the <C v={G.low} />{' '}
              column of NEC Table 310.16. The <C v={G.high} /> column opens only where the breaker, the panel and every device on the circuit are
              listed and identified for <C v={G.high} /> conductors.
            </p>
            <p className={P} data-src={AMP}>
              <Gauge s={NM.cu.size} /> copper carries <Amp v={NM.cu.ampacity} src={AMP} s /> in the <C v={G.low} /> column and needs no such check.
              In aluminum the pair is <Gauge s={C75.al.size} />, <Amp v={C75.al.ampacity} src={AMP} s /> at <C v={G.high} />, and{' '}
              <Gauge s={NM.al.size} />, <Amp v={NM.al.ampacity} src={AMP} s /> at <C v={G.low} />.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={AMP}>
                    What the sizes around <A v={G.ratingA} /> carry in the <C v={G.low} /> column (open dots) and the <C v={G.high} /> column (filled).{' '}
                    <Size s={C75.cu.size} /> copper reaches <A v={G.ratingA} /> only in the <C v={G.high} /> column; <Size s={NM.cu.size} /> copper
                    passes it in both.
                  </span>
                  <SourceLine domains={[AMP, TERM]} />
                </>
              }
            >
              <AmpLadder guide={G} />
            </Figure>
            <p className={P} data-src={AMP}>
              THHN printed on the wire doesn&apos;t change this. THHN is rated <Val v={G.thhn.c} unit="°C" src={AMP} />, and Table 310.16 gives{' '}
              <Gauge s={C75.cu.size} /> copper <Amp v={G.thhn.a} src={AMP} s /> in that column, but{' '}
              <span data-src={TERM}>the circuit still uses the column of its terminals.</span>
            </p>
            <p className={P}>
              For a run through a hot attic, or more than three current-carrying wires in one conduit, the{' '}
              <Link href={wireSizeLink(G.ratingA)} className={LINK}>
                wire size calculator
              </Link>{' '}
              opens on this breaker and applies the corrections.
            </p>
            <ChartPicture id="50-amp-wire-size-chart" />
          </section>

          <section aria-labelledby="nm-cable" className="space-y-4">
            <h2 id="nm-cable" className={H2} data-src={CABLE}>
              Can <Gauge s={C75.cu.size} /> Romex go on a <Amp v={G.ratingA} src={OCPD} /> breaker?
            </h2>
            <p className={P} data-src={CABLE}>
              <strong>No.</strong> 334.80 holds NM-B cable, sold as Romex, to the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> column
              whatever its terminals are marked, and there <Gauge s={C75.cu.size} /> copper carries <Amp v={G.shortAt60} src={AMP} s />.{' '}
              <span data-src={OCPD}>
                The next-size-up rule, 240.4(B), doesn&apos;t help either: it covers only ampacities that fall between two standard breaker ratings,
                and <Amp v={G.shortAt60} src={OCPD} s /> is one itself.
              </span>
            </p>
            <p className={P} data-src={AMP}>
              <Gauge s={NM.cu.size} /> Romex carries <Amp v={NM.cu.ampacity} src={AMP} s />.{' '}
              <span data-src={CABLE}>
                In a hot attic, or bundled with other cables, its <Val v={NM_CABLE.correctionsFromC} unit="°C" src={CABLE} /> rating is the starting
                point for the corrections, but the result may not pass the <Val v={NM_CABLE.maxColumnC} unit="°C" src={CABLE} /> value.
              </span>{' '}
              <span data-src={NMC}>Southwire&apos;s sheet lists the cable for dry places, so a run outdoors or underground takes another wiring method.</span>
            </p>
          </section>

          <section aria-labelledby="outlet" className="space-y-5">
            <h2 id="outlet" className={H2} data-src={NEMA}>
              <Amp v={G.ratingA} src={NEMA} /> outlet: three wires or four
            </h2>
            <p className={P} data-src={NEMA}>
              Three outlets are rated <Amp v={G.ratingA} src={NEMA} s />. They differ in voltage and in the wires that land on them, and the older{' '}
              <Cfg c={OUT_CFG.f1050.config} /> has no ground. Behind any of them the wire is the circuit&apos;s: <Gauge s={NM.cu.size} /> copper in
              Romex, <span data-size={NM.cu.size}>{NM.cu.size}/3</span> for the <Cfg c={OUT_CFG.f1450.config} /> and{' '}
              <span data-size={NM.cu.size}>{NM.cu.size}/2</span> for the <Cfg c={OUT_CFG.f650.config} />.
            </p>
            <DataTable id="outlets-50" variant="ruled" src={NEMA} caption={`The ${G.ratingA} A outlets (receptacles)`}>
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Receptacle
                  </th>
                  <th scope="col" className={RTH}>
                    Volts
                  </th>
                  <th scope="col" className={clsx(RTH, '!text-left')}>
                    Wires
                  </th>
                </tr>
              </thead>
              <tbody>
                {OUTLET_ROWS.map((o) => (
                  <tr key={o.config}>
                    <th scope="row" className={RSTICKY_TD}>
                      {o.config}
                    </th>
                    <td className={RTD}>{o.volts} V</td>
                    <td className={clsx(RTD, WORDS_TD)}>
                      {o.wires}: two hots{o.neutral ? ', a neutral' : ''}
                      {o.grounding ? ' and a ground' : ', no ground'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <ul className={clsx(P, 'list-disc space-y-2 pl-5')}>
              <li data-src={RANGE}>
                {G.range.brand}&apos;s freestanding electric ranges take a {OUT_CFG.f1450.wires}-wire cord on a <Cfg c={OUT_CFG.f1450.config} />,
                or a {OUT_CFG.f1050.wires}-wire cord on a <Cfg c={OUT_CFG.f1050.config} /> only where local codes permit. The{' '}
                <Link href="/calculators/range-calculator" className={LINK}>
                  range calculator
                </Link>{' '}
                works out a range&apos;s load from its rating.
              </li>
              <li data-src={NEMA}>
                An RV&apos;s <A v={G.ratingA} src={NEMA} /> outlet is a <Cfg c={OUT_CFG.f1450.config} />; the{' '}
                <Link href="/calculators/rv-hookup-calculator" className={LINK}>
                  RV hookup calculator
                </Link>{' '}
                sizes it for your run.
              </li>
              <li data-src={EV}>
                An EV charger set to a <A v={G.ev.outputA} src={EV} /> output goes on a <A v={G.ev.breakerA} src={EV} /> breaker, because 625.41
                calls for a breaker of at least <Val v={G.ev.percent} unit="%" src={EV} /> of the output. The{' '}
                <Link href="/guides/wire-size-for-ev-charger" className={LINK}>
                  EV charger wire guide
                </Link>{' '}
                covers plug-in and hardwired chargers.
              </li>
              <li data-src={SPAS}>
                {G.spaMakers.slice(0, -1).join(', ')} and {G.spaMakers[G.spaMakers.length - 1]} each list a <A v={G.ratingA} src={SPAS} /> circuit
                at <Val v={AMP_VOLTS} unit="V" src={SPAS} /> for their hot tubs, run with four wires. The{' '}
                <Link href="/calculators/hot-tub-calculator" className={LINK}>
                  hot tub calculator
                </Link>{' '}
                sizes it.
              </li>
              <li data-src={WELD}>
                {G.stick.brand}&apos;s {G.stick.model} welder plugs into a <Cfg c={OUT_CFG.f650.config} />. The{' '}
                <Link href="/calculators/welder-calculator" className={LINK}>
                  welder calculator
                </Link>{' '}
                sizes a welder&apos;s circuit from its own input current.
              </li>
            </ul>
          </section>

          <section aria-labelledby="mistakes" className="space-y-4">
            <h2 id="mistakes" className={H2} data-src={OCPD}>
              Mistakes with <Amp v={G.ratingA} src={OCPD} /> wire
            </h2>
            <ul className={LOOK_LIST}>
              <li data-src={NEMA}>
                <strong>
                  <span data-size={NM.cu.size}>{NM.cu.size}/2</span> cable to a <Cfg c={OUT_CFG.f1450.config} /> outlet.
                </strong>{' '}
                That outlet has a neutral, so it takes {OUT_CFG.f1450.wires} wires: <span data-size={NM.cu.size}>{NM.cu.size}/3</span> cable with its ground.
              </li>
              <li data-src={AMP}>
                <strong>
                  <Gauge s={C75.al.size} /> aluminum in place of <Gauge s={NM.cu.size} /> copper.
                </strong>{' '}
                Aluminum of that size carries <Amp v={G.ladder.al[1].a60} src={AMP} s /> at <C v={G.low} /> terminals and reaches{' '}
                <Amp v={C75.al.ampacity} src={AMP} s /> only at <C v={G.high} />. Otherwise take <Gauge s={NM.al.size} />.
              </li>
              <li data-src={TERM}>
                <strong>
                  <Gauge s={C75.cu.size} /> THHN on terminals nobody checked.
                </strong>{' '}
                Without the <C v={G.high} /> marking on the breaker, the panel and the device, <Gauge s={C75.cu.size} /> copper stops at{' '}
                <Amp v={G.shortAt60} src={AMP} s />.
              </li>
              <li data-src={VD}>
                <strong>Forgetting the distance.</strong> At <Val v={AMP_VOLTS} unit="V" src={VD} /> the full <Amp v={G.ratingA} src={OCPD} s /> lose{' '}
                <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> of the voltage in <Ft v={NOTE_FT.cu75} /> of <Gauge s={C75.cu.size} /> copper
                and in <Ft v={NOTE_FT.cuNm} /> of <Gauge s={NM.cu.size} />.
              </li>
            </ul>
          </section>

          <section aria-labelledby="subpanel" className="space-y-4">
            <h2 id="subpanel" className={H2} data-src={OCPD}>
              <Amp v={G.ratingA} src={OCPD} /> subpanel or service
            </h2>
            <p className={P} data-src={AMP}>
              A <Amp v={G.ratingA} src={OCPD} /> feeder to a subpanel takes the same sizes: <Picks p={NM} /> at <C v={G.low} />, <Picks p={C75} /> at{' '}
              <C v={G.high} />, or <span data-src={SER_DOMAIN} className="whitespace-nowrap">{SER.name}</span> aluminum SER cable at <C v={G.high} />.{' '}
              <span data-src={SE}>
                SER is for runs above ground: SE cable may not go underground, in a raceway or without one ({seRef('underground')}).
              </span>{' '}
              The service entrance page lists{' '}
              <Link href="/calculators/service-entrance-calculator#ser-cable" className={LINK}>
                every SER size with its amps
              </Link>
              .
            </p>
            <p className={P} data-src={SVC}>
              <span>
                Table 310.12, for a <span className="whitespace-nowrap">120/240 V</span> single-phase service, or a feeder, that carries the entire
                load of a one-family dwelling or of one dwelling unit, starts at <A v={G.serviceFromA} src={SVC} />, so it has no <A v={G.ratingA} /> row.
              </span>
            </p>
            <p className={P} data-src={SEP}>
              A feeder to a separate building, such as a detached garage or shop, runs four wires: two hots, the neutral and an equipment
              grounding conductor (250.32(B)(1)). At that building the neutral is not connected to the equipment grounding conductor or to the
              grounding electrode.
            </p>
            <p className={P} data-src={OUTB}>
              The building gets its own disconnecting means (225.31), and 225.39 sets its least rating: <A v={G.disconnect.others} src={OUTB} />{' '}
              for a garage or other building, more than the <A v={G.ratingA} /> feeder that supplies it, unless the building has no more than two
              2-wire circuits (<A v={G.disconnect.twoCircuits} src={OUTB} />) or a single circuit (<A v={G.disconnect.oneCircuit} src={OUTB} />). The{' '}
              <Link href="/calculators/garage-subpanel-calculator" className={LINK}>
                garage subpanel calculator
              </Link>{' '}
              sizes the feeder for other breakers and gives the{' '}
              <Link href="/guides/conduit-burial-depth" className={LINK}>
                burial depth
              </Link>{' '}
              of the run.
            </p>
          </section>

          <section aria-labelledby="ground" className="space-y-4">
            <h2 id="ground" className={H2} data-src={GND}>
              Ground wire for <Amp v={G.ratingA} src={GND} s />
            </h2>
            <p className={P} data-src={GND}>
              <strong>
                A <Amp v={G.ratingA} src={GND} /> circuit takes a <Pair cu={EGC.cu} al={EGC.al} /> ground wire,
              </strong>{' '}
              whichever column sized the other wires. Table 250.122 goes by the breaker, and this one falls in the row for breakers up to{' '}
              <A v={EGC.rowA} src={GND} />. Going up a
              size for a long run changes that: 250.122(B) increases the ground wire in proportion to the area of the larger circuit wires. The{' '}
              <Link href="/calculators/ground-wire-calculator" className={LINK}>
                ground wire calculator
              </Link>{' '}
              does that arithmetic.
            </p>
          </section>

          <section aria-labelledby="distance" className="space-y-5">
            <h2 id="distance" className={H2} data-src={VD}>
              <Amp v={G.ratingA} src={OCPD} /> wire size by distance
            </h2>
            <p className={P} data-src={VD}>
              Table 310.16 sizes a circuit for its current, not its length. At the full <A v={G.ratingA} /> over{' '}
              <Val v={RUN.lengthFt} unit="ft" src={VD} />, single-phase at <Val v={AMP_VOLTS} unit="V" src={VD} /> with the conductors at{' '}
              <Val v={RESISTANCE_TEMP_C} unit="°C" src={RES} /> in PVC conduit: <Size s={NM.cu.size} /> copper drops <Drop run={RUN.cuNm} />,{' '}
              <Size s={NM.al.size} /> aluminum <Drop run={RUN.alNm} />, <Size s={C75.cu.size} /> copper <Drop run={RUN.cu75} /> and{' '}
              <Size s={C75.al.size} /> aluminum <Drop run={RUN.al75} />.
            </p>
            <p className={P} data-src={LOAD}>
              For feeders, an{' '}
              <Link href="/guides/nec-voltage-drop" className={LINK}>
                informational note to 215.2(A)
              </Link>{' '}
              says that conductors sized to keep the drop at the farthest outlet under{' '}
              <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />, with no more than <Val v={VOLTAGE_DROP_NOTE.totalPct} unit="%" src={LOAD} />{' '}
              on feeder and branch circuits together, will provide reasonable efficiency. It is advice, not a limit.{' '}
              <span data-src={VD}>
                At the full rating, <Size s={C75.cu.size} /> copper reaches <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> at{' '}
                <Ft v={NOTE_FT.cu75} />, <Size s={NM.cu.size} /> copper at <Ft v={NOTE_FT.cuNm} />, <Size s={C75.al.size} /> aluminum at{' '}
                <Ft v={NOTE_FT.al75} /> and <Size s={NM.al.size} /> aluminum at <Ft v={NOTE_FT.alNm} />.
              </span>
            </p>
            <Figure
              caption={
                <>
                  <span data-src={VD}>
                    Voltage drop of a <A v={G.ratingA} /> circuit at full load, single-phase at <Val v={AMP_VOLTS} unit="V" src={VD} />, against
                    one-way length: the <C v={G.low} /> sizes as solid lines, the <C v={G.high} /> sizes dashed, with the 215.2(A) note&apos;s{' '}
                    <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />.
                  </span>
                  <SourceLine domains={[AMP, RES, LOAD]} />
                </>
              }
            >
              <AmpDropChart guide={G} lengths={DROP_50_LENGTHS} />
            </Figure>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6">
              <LengthTable material="cu" />
              <LengthTable material="al" />
            </div>
            <p className={P} data-src={VD}>
              The drop falls in proportion to the current, so a lighter load drops less. If you go up a size for distance, the ground wire grows
              with it (250.122(B)), and the{' '}
              <Link href={wireSizeLink(G.ratingA, { length: RUN.lengthFt })} className={LINK}>
                wire size calculator
              </Link>{' '}
              sizes both for your length and load. For a wire already in place, the{' '}
              <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                voltage drop calculator
              </Link>{' '}
              gives the volts it loses.
            </p>
          </section>

          <section aria-labelledby="ampacities" className="space-y-5">
            <h2 id="ampacities" className={H2} data-src={AMP}>
              Amps by wire size, copper and aluminum
            </h2>
            <p className={P} data-src={AMP}>
              The sizes from one below the <C v={G.high} /> answer to one past the <C v={G.low} /> answer, with their ampacity in both columns of{' '}
              <Link href="/guides/nec-table-310-16" className={LINK}>
                NEC Table 310.16
              </Link>
              , which assumes an ambient temperature of <Val v={TABLE_AMBIENT.c} unit="°C" src={AMP} /> and no more than three current-carrying
              conductors together. The{' '}
              <Link href="/guides/awg-wire-size-chart" className={LINK}>
                AWG wire size chart
              </Link>{' '}
              gives each gauge&apos;s diameter and resistance.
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
              <h3 className={H3} data-src={VD}>
                What size wire for <Amp v={G.ratingA} src={OCPD} s /> at {AMP_VOLTS} volts?
              </h3>
              <p className={P} data-src={AMP}>
                <Gauge s={NM.cu.size} /> copper in Romex, or <Gauge s={C75.cu.size} /> in conduit with <C v={G.high} /> terminals. The voltage changes
                how far the wire can run, not its size.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can I use <Gauge s={C75.cu.size} /> wire on a <Amp v={G.ratingA} src={OCPD} /> breaker?
              </h3>
              <p className={P} data-src={TERM}>
                Yes, as single wires such as THHN in conduit, where the breaker and every other terminal are listed and identified for{' '}
                <C v={G.high} /> conductors: there <Gauge s={C75.cu.size} /> copper carries <Amp v={C75.cu.ampacity} src={AMP} s />. Not as Romex, which
                stops at <Amp v={G.shortAt60} src={AMP} s />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                Can <Gauge s="10" /> wire go on a <Amp v={G.ratingA} src={OCPD} /> breaker?
              </h3>
              <p className={P} data-src={SMALL}>
                Not on an ordinary circuit: 240.4(D) allows a breaker of <Amp v={G.tenLimitA} src={SMALL} s /> at most on <Gauge s="10" /> copper.{' '}
                <span data-src={HVAC}>
                  Air conditioners are the usual exception. Table 240.4(G) sends their circuits to Article 440, where the wire is sized to the
                  nameplate&apos;s minimum circuit ampacity, so the breaker the nameplate allows can be larger than 240.4(D) would let the wire
                  have. The{' '}
                  <Link href="/calculators/air-conditioner-calculator" className={LINK}>
                    air conditioner calculator
                  </Link>{' '}
                  applies those rules.
                </span>
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                How far can <Gauge s={NM.cu.size} /> wire run at <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={VD}>
                <Ft v={NOTE_FT.cuNm} /> one way at <Val v={AMP_VOLTS} unit="V" src={VD} /> before the full load loses{' '}
                <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} />, in copper. A lighter load runs farther in proportion.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={VD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> subpanel <Val v={RUN.lengthFt} unit="ft" src={VD} /> away?
              </h3>
              <p className={P} data-src={VD}>
                <Gauge s={NM.cu.size} /> copper or <Gauge s={NM.al.size} /> aluminum: at the full load they drop{' '}
                <Val v={RUN.cuNm.vdPct} unit="%" src={VD} format={{ fixed: 2 }} /> and <Val v={RUN.alNm.vdPct} unit="%" src={VD} format={{ fixed: 2 }} />,
                inside the <Val v={VOLTAGE_DROP_NOTE.feederPct} unit="%" src={LOAD} /> of the 215.2(A) note. <Gauge s={C75.cu.size} /> copper, allowed
                with <C v={G.high} /> terminals, drops <Val v={RUN.cu75.vdPct} unit="%" src={VD} format={{ fixed: 2 }} />. To a detached building the
                feeder runs four wires.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size aluminum wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={AMP}>
                <Gauge s={NM.al.size} /> at <C v={G.low} /> terminals, <Gauge s={C75.al.size} /> where every terminal is listed and identified for{' '}
                <C v={G.high} /> conductors, with an <Gauge s={EGC.al} /> aluminum ground wire.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={GND}>
                What size ground wire for <Amp v={G.ratingA} src={OCPD} s />?
              </h3>
              <p className={P} data-src={GND}>
                <Gauge s={EGC.cu} /> copper or <Gauge s={EGC.al} /> aluminum, from Table 250.122, and larger in proportion when the circuit wires are
                upsized for distance (250.122(B)).
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={NEMA}>
                What wire does a <Amp v={G.ratingA} src={NEMA} /> outlet need?
              </h3>
              <p className={P} data-src={NEMA}>
                A <Cfg c={OUT_CFG.f1450.config} /> takes two hots, a neutral and a ground; a <Cfg c={OUT_CFG.f650.config} /> two hots and a ground.
                Size them like the circuit: <Gauge s={NM.cu.size} /> copper in Romex. Which color each wire has{' '}
                <Link href="/guides/wire-color-code#two-forty" className={LINK}>
                  depends on the cable
                </Link>.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size conduit for a <Amp v={G.ratingA} src={OCPD} /> circuit?
              </h3>
              <p className={P} data-src={FILL}>
                In EMT, rigid metal conduit or Schedule 40 PVC, <Trade t={PIPE.common} metric />. It holds four <Size s={NM.cu.size} /> copper
                THWN-2 conductors by the NEC&apos;s Annex C, so two hots, a neutral and a smaller ground wire fit, and the next size down does not
                hold three. In Schedule 80 PVC, four take <Trade t={PIPE.pvc80} />. The{' '}
                <Link href="/calculators/conduit-fill-calculator" className={LINK}>
                  conduit fill calculator
                </Link>{' '}
                counts other wires and raceways.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={OCPD}>
                What size wire for a <Amp v={G.ratingA} src={OCPD} /> service?
              </h3>
              <p className={P} data-src={SVC}>
                Table 310.12, which lets a house service use smaller wire, starts at <Amp v={G.serviceFromA} src={SVC} s />, so a{' '}
                <Amp v={G.ratingA} src={OCPD} /> service or feeder takes the sizes above: <span data-src={AMP}><Picks p={NM} /> at <C v={G.low} />{' '}
                terminals, <Picks p={C75} /> at <C v={G.high} />.</span>
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[AMP, TERM, CABLE, NMC, SER_DOMAIN, SE, OCPD, SMALL, GND, SVC, SEP, OUTB, NEMA, RANGE, EV, SPAS, WELD, HVAC, LOAD, FILL, RES]}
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
