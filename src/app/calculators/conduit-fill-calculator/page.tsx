import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { CombinedSchema } from '@/components/seo/CombinedSchema';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { ConduitFillTool } from '@/components/calculators/ConduitFillTool';
import { Figure } from '@/components/content/Figure';
import { CablesInPipes } from '@/components/look/ConduitDrawings';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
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
import { FILL_AREA_CALC } from '@/lib/calculations/fill-areas';
import { PULL_CALC } from '@/lib/calculations/pull-size';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import {
  BARE_GROUND,
  CABLES,
  COMPACT_EXAMPLE,
  COMPACT_FIRST,
  COMPACT_THHN_FIRST,
  FEEDERS,
  FEEDER_RACEWAYS,
  FOUR_COSTS,
  JAM,
  MIX,
  SIX,
  SIZE_CELLS,
  SIZE_CHART,
  SIZE_COUNTS,
  SIZE_SAME,
  TWO_AWG,
  TWO_CABLES,
  WIRE_AREAS,
} from '@/lib/conduit-fill-page';
import { CONDUIT_FILL_DOMAIN, FILL_NOTES, FILL_PERCENT, RACEWAYS, TABLE_1 } from '@/lib/verified/nec-annex-c';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';

// /calculators/conduit-fill-calculator (WSZ-039; wires of different sizes since WSZ-056): the smallest conduit for a list of
// wires, or how many of one size a conduit takes, on NEC 2023 Chapter 9 Tables 1, 4 and 8 with their Notes and Informative
// Annex C. The page answers "what size conduit": the counts by trade size are the chart guide's (/guides/conduit-fill-chart).
// Every value comes through src/lib/conduit-fill-page.ts from the engines (conduit-fill, fill-areas, pull-size).
const ROUTE = '/calculators/conduit-fill-calculator';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Conduit Fill Calculator: Same or Mixed Wire Sizes, NEC 2023';
const DESCRIPTION =
  'What size conduit for your wires: list them, the ground and any cable included, and see the smallest EMT, PVC, rigid or flexible conduit that holds them.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: { type: 'website', locale: 'en_US', siteName: 'WireSizes.com', url: URL, title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const SRC = CONDUIT_FILL_DOMAIN;
const AREA = FILL_AREA_CALC;
const PULL = PULL_CALC;
const TABLE_4 = 'nec-ch9-table4';
const TABLE_8 = 'nec-ch9-t8-t9';
const DOMAINS = [SRC, TABLE_4, TABLE_8, 'nec-310-16', 'nec-250-grounding', NM_DOMAIN];
const [EMT_CHART, PVC_CHART] = SIZE_CHART;
if (EMT_CHART.raceway.id !== 'emt' || PVC_CHART.raceway.id !== 'pvc-40') throw new Error('conduit fill page: the size charts moved');
const AREA_IN = { fixed: 4 } as const;
const amps = (rows: { amps: number }[]) => rows.map((r) => r.amps);

const TOC: ([string, string] | [string, string, string])[] = [
  ['conduit-size', 'Conduit size chart'],
  ['feeders', 'Feeders with a smaller ground'],
  ['mixed', 'Adding up a mix of sizes'],
  ['cables', 'Cables in conduit'],
  ['compact', 'Compact wire'],
  ['limits', 'Fill limits and notes'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Conduit Fill Calculator', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };
const webAppData = { name: 'Conduit Fill Calculator', url: URL, description: DESCRIPTION };

function Pct({ v }: { v: number }) {
  return <Val v={v} unit="%" src={SRC} />;
}
/** An area in square inches. */
function Area({ v, src = AREA }: { v: number; src?: string }) {
  return (
    <span className="whitespace-nowrap">
      <Num v={v} src={src} format={AREA_IN} /> in²
    </span>
  );
}

const NARROW = 'sm:!min-w-[3.4em] sm:!px-2';
const NAMES = 'sm:!pl-1 sm:!pr-2';

function SizeTable({ chart, title, beside }: { chart: (typeof SIZE_CHART)[number]; title: string; beside?: (typeof SIZE_CHART)[number] }) {
  return (
    <DataTable id={`size-${chart.raceway.id}`} variant="ruled" src={SRC} caption={`${title}: the smallest trade size, by wire size and number of THHN wires`}>
      <thead>
        <tr>
          <th scope="col" className={clsx(RTH, RSTICKY_TH, NAMES)}>
            AWG
          </th>
          {SIZE_COUNTS.map((n) => (
            <th key={n} scope="col" className={clsx(RTH, NARROW)}>
              {n}
              <span className="sr-only"> wires</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {chart.rows.map((r, i) => (
          <tr key={r.size}>
            <th scope="row" className={clsx(RSTICKY_TD, NAMES)} data-size={r.size}>
              {r.size}
            </th>
            {r.trades.map((t, k) => (
              <td key={k} className={clsx(RTD, NARROW, beside && beside.rows[i].trades[k] !== t && '!font-bold')}>
                {t}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

export default function ConduitFillCalculatorPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />
        <CombinedSchema webApp={webAppData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Conduit Fill Calculator" sub="Conduit Size for Any Mix of Wires" joiner=": " />
          <p className={clsx(LOOK_LEAD, 'mt-5')} data-src={SRC}>
            List the wires you want to pull, the ground included, and see the smallest conduit that holds them, drawn to scale. It covers
            all {RACEWAYS.length} kinds of conduit and tubing in the 2023 NEC&apos;s Annex C.
          </p>
        </header>

        <section aria-label="Calculator" className="mt-8 border-t-2 border-ink pt-7">
          <ConduitFillTool />
        </section>

        <div className="mt-14 max-w-[44rem] space-y-4">
          <p className={LOOK_LEAD} data-src={PULL}>
            <strong>
              Three <Size s="6" /> THHN wires with a <Size s="10" /> ground fit in a trade size {SIX.withGround[0]} conduit, EMT or Schedule
              40 PVC. Three <Size s={MIX.wireSize} /> with an <Size s={MIX.groundSize} /> ground, a <Val v={100} unit="A" src="input" />{' '}
              feeder, fit in trade size {MIX.trade}.
            </strong>
          </p>
          <p className={P} data-src={SRC}>
            More than two wires may fill <Pct v={FILL_PERCENT.overTwo} /> of a conduit&apos;s inside, insulation included, and two only{' '}
            <Pct v={FILL_PERCENT.two} /> (NEC Chapter 9, Table 1). For how many wires of one size a conduit takes, choose &ldquo;How many
            fit&rdquo; above or read the{' '}
            <Link href="/guides/conduit-fill-chart" className={LINK}>
              conduit fill chart
            </Link>
            .
          </p>
        </div>

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="conduit-size" className="space-y-5">
            <h2 id="conduit-size" className={H2}>
              Conduit size chart
            </h2>
            <p className={P} data-src={SRC}>
              The smallest trade size for two to eight THHN, THWN or THWN-2 wires of one size. A ground wire of the same size is one of them.
              Schedule 40 PVC takes the same size as EMT in <Num v={SIZE_SAME} src={PULL} /> of these <Num v={SIZE_CELLS} src={PULL} /> cells;
              where it needs the next one, the number is bold.
            </p>
            <div className="grid gap-8 md:grid-cols-2 md:gap-6 [&>*]:min-w-0">
              <SizeTable chart={EMT_CHART} title="EMT" />
              <SizeTable chart={PVC_CHART} title="PVC, Schedule 40" beside={EMT_CHART} />
            </div>
            <SourceLine domains={[SRC]} />
            <ChartPicture id="conduit-size-chart" />
          </section>

          <section aria-labelledby="feeders" className="space-y-5">
            <h2 id="feeders" className={H2}>
              Feeders with a smaller ground
            </h2>
            <p className={P} data-src={PULL}>
              A feeder&apos;s ground wire is usually smaller than its other wires, so no count table fits the pull. Here the areas are added up:
              three copper THHN wires sized for <Val v={75} unit="°C" src="nec-310-16" /> terminals and the copper ground of Table 250.122.
            </p>
            <DataTable id="feeder-conduit" variant="ruled" src={PULL} caption="Trade size for two hots, a neutral and a ground, copper THHN, by breaker">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Breaker
                  </th>
                  <th scope="col" className={RTH}>
                    Three wires
                  </th>
                  <th scope="col" className={RTH}>
                    Ground
                  </th>
                  {FEEDER_RACEWAYS.map((r) => (
                    <th key={r.id} scope="col" className={RTH}>
                      {r.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEEDERS.map((f) => (
                  <tr key={f.amps}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!whitespace-nowrap')}>
                      <Val v={f.amps} unit="A" src="input" />
                    </th>
                    <td className={RTD}>
                      <Size s={f.size} />
                    </td>
                    <td className={RTD}>
                      <Size s={f.ground} />
                    </td>
                    {f.trades.map((t, k) => (
                      <td key={k} className={RTD}>
                        {t}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[SRC, TABLE_4, TABLE_8, 'nec-310-16', 'nec-250-grounding']} />
            <p className={P} data-src={PULL}>
              <strong>Adding up can save a size.</strong> At {amps(FOUR_COSTS).join(' and ')} A, counting the ground as a fourth{' '}
              <Size s={FOUR_COSTS[0].size} /> would call for trade size {FOUR_COSTS[0].asFour[0]}; at its own size the pull fits in{' '}
              {FOUR_COSTS[0].trades[0]}. Schedule 80 has a thicker wall and less room inside: where a buried run comes up out of the ground in
              it, that part may need the next size.
            </p>
            <p className={P} data-src="nec-310-16">
              For aluminum, or terminals marked only for <Val v={60} unit="°C" src="nec-310-16" />, enter your own sizes in the calculator. The{' '}
              <Link href="/calculators/wire-size-calculator" className={LINK}>
                wire size calculator
              </Link>{' '}
              finds them.
            </p>
          </section>

          <section aria-labelledby="mixed" className="space-y-5">
            <h2 id="mixed" className={H2}>
              Adding up a mix of sizes
            </h2>
            <p className={P} data-src={PULL}>
              Add the areas of the wires, insulation included, and divide by the area inside the conduit (Chapter 9, Note 6). For three{' '}
              <Size s={MIX.wireSize} /> THHN and an <Size s={MIX.groundSize} /> ground in EMT:
            </p>
            <ol className="max-w-[38rem] list-decimal space-y-2 pl-6 text-[17px] leading-[1.65] text-ink marker:font-semibold">
              <li data-src={PULL}>
                Three wires of <Area v={MIX.wire.each} /> and one of <Area v={MIX.ground.each} /> make <Area v={MIX.r.area} src={PULL} />.
              </li>
              <li data-src={TABLE_4}>
                Trade size {MIX.trade} EMT may be filled with{' '}
                <span className="whitespace-nowrap">
                  <Num v={MIX.fill} src={TABLE_4} format={{ fixed: 3 }} /> in²
                </span>
                , <Pct v={FILL_PERCENT.overTwo} /> of its inside (Table 4). The wires stay within it.
              </li>
              <li data-src={PULL}>
                They take <Val v={MIX.percent} unit="%" src={PULL} /> of the inside. In trade size {MIX.belowTrade} they would take{' '}
                <Val v={MIX.belowPercent} unit="%" src={PULL} />, too much.
              </li>
            </ol>
            <p className={P} data-src={TABLE_8}>
              A bare ground takes less room than an insulated one: bare, the <Size s={MIX.groundSize} /> is{' '}
              <Area v={BARE_GROUND} src={PULL} /> (Note 8). For other wires, use these areas.
            </p>
            <DataTable id="wire-areas" variant="ruled" src={AREA} caption="Diameter and area of building wire with its insulation">
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
                    Wire
                  </th>
                  <th scope="colgroup" colSpan={2} className={clsx(RTH, '!text-center')}>
                    THHN, THWN, THWN-2
                  </th>
                  <th scope="colgroup" colSpan={2} className={clsx(RTH, '!text-center')}>
                    XHHW, XHHW-2
                  </th>
                </tr>
                <tr>
                  {WIRE_AREAS[0].cells.flatMap((c) => [
                    <th key={`${c.type}-d`} scope="col" className={RTH}>
                      Diameter, in
                    </th>,
                    <th key={`${c.type}-a`} scope="col" className={RTH}>
                      Area, in²
                    </th>,
                  ])}
                </tr>
              </thead>
              <tbody>
                {WIRE_AREAS.map((w) => (
                  <tr key={w.size}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!whitespace-nowrap')}>
                      <Size s={w.size} />
                    </th>
                    {w.cells.flatMap((c) => [
                      <td key={`${c.type}-d`} className={RTD}>
                        <Num v={c.d} src={AREA} format={{ fixed: 3 }} />
                      </td>,
                      <td key={`${c.type}-a`} className={RTD}>
                        <Num v={c.a} src={AREA} format={AREA_IN} />
                      </td>,
                    ])}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[SRC, TABLE_4, TABLE_8]} />
            <p className={P} data-src={AREA}>
              The NEC prints these areas in Table 5. We have not found that table in NFPA&apos;s public records, so we worked the areas back from
              Annex C&apos;s counts. The{' '}
              <Link href="/methodology#fill-areas-method" className={LINK}>
                methodology page
              </Link>{' '}
              shows how.
            </p>
          </section>

          <section aria-labelledby="cables" className="space-y-5">
            <h2 id="cables" className={H2}>
              Cables in conduit
            </h2>
            <p className={P} data-src={SRC}>
              A cable counts as one wire, and a flat one as a circle as wide as the cable (Note 9). That fills a conduit fast. Two 12/2 NM-B
              cables, <Val v={TWO_CABLES.widthIn} unit="in" src={NM_DOMAIN} /> wide each, would take{' '}
              <Val v={TWO_CABLES.percent} unit="%" src={PULL} /> of a trade size 1 EMT. The limit for two is <Pct v={TWO_CABLES.limit} />, so they
              need trade size {TWO_CABLES.trade}.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={PULL}>
                    Two 12/2 cables in EMT, both conduits to one scale. The limit for two is <Pct v={TWO_CABLES.limit} />.
                  </span>
                  <SourceLine domains={[NM_DOMAIN, SRC, TABLE_4]} />
                </>
              }
            >
              <CablesInPipes />
            </Figure>
            <DataTable id="cable-conduit" variant="ruled" src={PULL} caption="Trade size of EMT for one, two or three NM-B cables with ground">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Cable
                  </th>
                  <th scope="col" className={RTH}>
                    Width
                  </th>
                  <th scope="col" className={RTH}>
                    One
                  </th>
                  <th scope="col" className={RTH}>
                    Two
                  </th>
                  <th scope="col" className={RTH}>
                    Three
                  </th>
                </tr>
              </thead>
              <tbody>
                {CABLES.map((c) => (
                  <tr key={c.name}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!whitespace-nowrap')}>
                      {c.name}
                    </th>
                    <td className={RTD}>
                      <Val v={c.widthIn} unit="in" src={NM_DOMAIN} format={{ fixed: 3 }} />
                    </td>
                    {c.trades.map((t, k) => (
                      <td key={k} className={RTD}>
                        {t}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[NM_DOMAIN, SRC, TABLE_4]} />
            <p className={P} data-src={NM_DOMAIN}>
              The widths are Southwire&apos;s nominal ones; other makers&apos; cable can differ, so measure yours and enter it as &ldquo;Other
              cable&rdquo;. NM-B is made for dry places. A short sleeve that only protects a cable from damage has no fill limit (Note 2).
            </p>
          </section>

          <section aria-labelledby="compact" className="space-y-5">
            <h2 id="compact" className={H2}>
              Compact wire
            </h2>
            <p className={P} data-src={SRC}>
              Compact strands are pressed together until the gaps between them are nearly gone, so the wire is thinner than a concentric one of
              the same size. Trade size {COMPACT_EXAMPLE.trade} EMT holds <Num v={COMPACT_EXAMPLE.regular} src={SRC} /> concentric{' '}
              <Size s={COMPACT_EXAMPLE.size} /> XHHW or <Num v={COMPACT_EXAMPLE.compact} src={SRC} /> compact. Choose the compact type
              when the wire is marked so. Annex C lists it from <Size s={COMPACT_FIRST} /> up, THHN from{' '}
              <Size s={COMPACT_THHN_FIRST} />.
            </p>
          </section>

          <section aria-labelledby="limits" className="space-y-5">
            <h2 id="limits" className={H2}>
              Fill limits and notes
            </h2>
            <div className="max-w-[26rem]">
              <DataTable id="table-1" variant="ruled" src={SRC} caption="NEC Chapter 9, Table 1: how much of a conduit's inside may be filled">
                <thead>
                  <tr>
                    <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                      Wires or cables
                    </th>
                    <th scope="col" className={RTH}>
                      Fill
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {TABLE_1.map((r) => (
                    <tr key={r.conductors}>
                      <th scope="row" className={RSTICKY_TD}>
                        {r.conductors === 'over 2' ? 'More than two' : r.conductors === '1' ? 'One' : 'Two'}
                      </th>
                      <td className={RTD}>
                        <Pct v={r.percent} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </div>
            <SourceLine domains={[SRC]} />
            <ul className="max-w-[38rem] list-disc space-y-2.5 pl-6 text-[17px] leading-[1.65] text-ink">
              <li data-src={SRC}>
                <strong>Nipples.</strong> A conduit of up to <Val v={FILL_NOTES.nippleMaxIn} unit="in" src={SRC} /> between boxes or panels may
                be filled to <Pct v={FILL_NOTES.nipplePercent} /> (Note 4).
              </li>
              <li data-src={SRC}>
                <strong>Rounding.</strong> For wires all of one size, Annex C counts <Num v={FILL_NOTES.roundUpDecimal} src={SRC} /> of a wire as
                a whole one (Note 7). The calculator follows its counts there; a mix gets no such rounding.
              </li>
              <li data-src={SRC}>
                <strong>Jamming.</strong> Three wires can lock side by side on the pull when the inside is <Num v={FILL_NOTES.jamLow} src={SRC} /> to{' '}
                <Num v={FILL_NOTES.jamHigh} src={SRC} /> times as wide as one of them. Three <Size s={JAM.size} /> THHN in a trade size{' '}
                {JAM.trade} EMT sit at <Num v={JAM.ratio} src={AREA} format={{ fixed: 2 }} />. A larger conduit avoids it.
              </li>
            </ul>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SRC}>
                What size conduit for three 6 AWG wires?
              </h3>
              <p className={P} data-src={SRC}>
                Trade size {SIX.three[0]}, in EMT or Schedule 40 PVC. It also holds a fourth <Size s="6" />, or a <Size s="10" /> ground. All
                THHN or THWN-2.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SRC}>
                How many 2 AWG wires fit in a 1 in conduit?
              </h3>
              <p className={P} data-src={SRC}>
                Three, with THHN in EMT or Schedule 40 PVC. That fills it: with a ground wire the pull needs trade size {TWO_AWG.withGround}.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SRC}>
                How many 12/2 cables fit in a 1 in conduit?
              </h3>
              <p className={P} data-src={PULL}>
                One. Two would take <Val v={TWO_CABLES.percent} unit="%" src={PULL} /> of a trade size 1 EMT, and two may take only{' '}
                <Pct v={TWO_CABLES.limit} />. Trade size {TWO_CABLES.trade} holds <Num v={TWO_CABLES.most} src={PULL} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Does the ground wire count in conduit fill?</h3>
              <p className={P} data-src={SRC}>
                Yes. Note 3 to the Chapter 9 tables counts equipment grounding and bonding conductors in the fill, bare or insulated, at their
                actual size.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={SRC}>
                What is the 40 percent rule?
              </h3>
              <p className={P} data-src={SRC}>
                Chapter 9, Table 1: more than two conductors may fill no more than <Pct v={FILL_PERCENT.overTwo} /> of a conduit&apos;s cross
                section. One conductor may fill <Pct v={FILL_PERCENT.one} />, two <Pct v={FILL_PERCENT.two} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Can a short nipple hold more wires?</h3>
              <p className={P} data-src={SRC}>
                Yes. A nipple of up to <Val v={FILL_NOTES.nippleMaxIn} unit="in" src={SRC} /> between boxes, cabinets or similar enclosures may
                be filled to <Pct v={FILL_NOTES.nipplePercent} /> of its cross section (Note 4).
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Do more wires in one conduit lower their ampacity?</h3>
              <p className={P} data-src={SRC}>
                Yes: more than three current-carrying conductors in a raceway take the adjustment factors of Table 310.15(C)(1). The{' '}
                <Link href="/calculators/ampacity-calculator" className={LINK}>
                  ampacity calculator
                </Link>{' '}
                applies them; a nipple filled under Note 4 is exempt.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={DOMAINS}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The counts are the 2023 NEC&apos;s; the{' '}
              <Link href="/guides/nec-code-compliance" className={LINK}>
                NEC edition by state
              </Link>{' '}
              shows which edition applies where you live. The{' '}
              <Link href="/methodology#conduit-fill-method" className={LINK}>
                methodology page
              </Link>{' '}
              describes how the calculator works and its sources. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the
              National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
