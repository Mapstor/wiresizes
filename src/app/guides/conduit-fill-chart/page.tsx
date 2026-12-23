import type { Metadata } from 'next';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { ConduitFillChart } from '@/components/calculators/ConduitFillChart';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { PracticeLink } from '@/components/content/PracticeLink';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { ConduitRacewayChart } from '@/components/look/Charts';
import { TradeSizeRings, WorkingPipes } from '@/components/look/ConduitDrawings';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import {
  LOOK_BYLINE,
  LOOK_BYLINE_LINK,
  LOOK_H2 as H2,
  LOOK_H3 as H3,
  LOOK_LEAD,
  LOOK_LINK as LINK,
  LOOK_LIST_PAIR,
  LOOK_P as P,
  LOOK_PAGE,
  LOOK_PAIR,
  LOOK_SOURCES_HEADING,
  LOOK_SOURCES_LIST,
  LOOK_SOURCES_NOTE,
  LOOK_SOURCES_SECTION,
} from '@/components/look/styles';
import { annexCCount } from '@/lib/calculations/conduit-fill';
import { FILL_AREA_CALC, countsBehind, fillPercent, insideDiameter } from '@/lib/calculations/fill-areas';
import { COMPARE_SIZE, COMPARE_TRADE, DIAMETERS, NO_TRADE_ONE, RACEWAY_NAMES, STATIC_TABLES, STATIC_TRADES, WORKING, WORKING_BANDS, WORKING_TRADE, carrying } from '@/lib/conduit-chart-page';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import type { SizeKey } from '@/lib/verified/awg';
import { conduitDiameters } from '@/lib/verified/conduit-dimensions';
import { COUNTING_DOMAIN, COUNTING_ROWS, SHORT_RACEWAY } from '@/lib/verified/nec-310-15-counting';
import { CONDUIT_FILL_DOMAIN, FILL_NOTES, FILL_PERCENT, RACEWAYS, raceway } from '@/lib/verified/nec-annex-c';

// /guides/conduit-fill-chart (WSZ-056): the counts of NEC 2023 Annex C for every raceway and insulation in one chart, the chosen
// conduit drawn cut open with its wires to scale, how many of them may carry current, and the inches behind the trade sizes.
// Counts from src/lib/verified/nec-annex-c.ts, areas worked back from them (src/lib/calculations/fill-areas.ts), diameters from two
// makers (src/lib/verified/conduit-dimensions.ts). The calculator keeps "what size conduit do I need" and wires of different sizes.
const ROUTE = '/guides/conduit-fill-chart';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Conduit Fill Chart: EMT, PVC, Rigid and Flex, NEC 2023';
const DESCRIPTION =
  'How many wires fit in EMT, PVC, rigid and flexible conduit by wire size and trade size, from NEC 2023 Annex C, with each conduit drawn cut open to scale.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: { type: 'article', locale: 'en_US', siteName: 'WireSizes.com', title: TITLE, description: DESCRIPTION, url: URL, images: shareImages(ROUTE) },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const FILL = CONDUIT_FILL_DOMAIN;
const AREA = FILL_AREA_CALC;
const TABLE_4 = 'nec-ch9-table4';
const AMP = 'nec-310-16';
const ADJUST = 'nec-310-15-corrections';
const LIMIT = 'nec-240-4-d';
const STEEL = 'mfr-steel-conduit';
const PVC = 'mfr-pvc-conduit';
const AMPS = 'calc:ampacity';

function must<T>(v: T | null | undefined, what: string): T {
  if (v === null || v === undefined) throw new Error(`conduit fill chart page: ${what}`);
  return v;
}
const count = (id: string, size: SizeKey, trade: string) => annexCCount(id, 'thhn', size, trade);
const w12 = must(
  WORKING.find((w) => w.size === '12'),
  'no 12 AWG among the working pipes',
);
const w10 = must(
  WORKING.find((w) => w.size === '10'),
  'no 10 AWG among the working pipes',
);
/** Wire that starts from the 75 °C column: THW and THWN. */
const THW_12 = must(carrying('12', 'thw'), 'no 75 °C value for 12 AWG');
/** Two-wire circuits (a hot and a neutral each) that stay within the count for 12 AWG. */
const CIRCUITS = Math.floor(w12.most / 2);
const BIG_WIRE = { size: '4/0' as SizeKey, trade: '3/4', percent: must(fillPercent('emt', '3/4', 'thhn', '4/0', 1), 'no fill for 4/0 in 3/4 EMT') };
if (count('emt', BIG_WIRE.size, BIG_WIRE.trade) !== 1 || BIG_WIRE.percent <= FILL_PERCENT.one) throw new Error('conduit fill chart page: the rounding example no longer holds');
const COUNTS_BEHIND = countsBehind();
const EMT_34 = must(conduitDiameters('emt', '3/4'), 'no diameters for 3/4 EMT');
const EMT_12 = must(conduitDiameters('emt', '1/2'), 'no diameters for 1/2 EMT');
const EMT_1 = must(conduitDiameters('emt', '1'), 'no diameters for 1 EMT');
const EMT_2 = must(conduitDiameters('emt', '2'), 'no diameters for 2 EMT');
const PVC_34 = { maker: must(conduitDiameters('pvc-40', '3/4'), 'no diameters for 3/4 PVC').id, nec: must(insideDiameter('pvc-40', '3/4'), 'no inside for 3/4 PVC') };
/** The first trade size where EMT is as thick outside as rigid conduit. */
const SAME_FROM = must(
  DIAMETERS.find((r) => r.cells.find((c) => c.id === 'emt')?.d?.od === r.cells.find((c) => c.id === 'rmc')?.d?.od),
  'EMT never reaches the outside diameter of rigid conduit',
).trade;
const GROUND = must(
  COUNTING_ROWS.find((r) => r.id === 'ground'),
  'no ground row',
);
if (GROUND.counts) throw new Error('conduit fill chart page: a ground now counts as current-carrying');
/** Wires of each size in a 1/2 EMT, for the question about half-inch conduit. */
const HALF = (['14', '12', '10', '8', '6'] as const).map((size) => ({ size, n: count('emt', size, '1/2') }));

const TOC: [string, string][] = [
  ['other-conduits', 'PVC, rigid and flexible conduit'],
  ['current', 'How many may carry current'],
  ['inches', 'Conduit sizes in inches'],
  ['counts', 'What the counts include'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Conduit Fill Chart', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

function StaticTable({ t }: { t: (typeof STATIC_TABLES)[number] }) {
  return (
    <div className="space-y-2">
      <h3 id={`thhn-${t.id}`} className={clsx(H3, 'scroll-mt-24')} data-src={FILL}>
        {t.name}
      </h3>
      <DataTable id={`thhn-${t.id}-table`} variant="ruled" dense src={FILL} caption={`Most THHN, THWN or THWN-2 wires by trade size, Table ${t.table}`}>
        <thead>
          <tr>
            <th scope="col" className={clsx(RTH, RSTICKY_TH, 'sm:!px-2')}>
              Wire
            </th>
            {STATIC_TRADES.map((trade) => (
              <th key={trade} scope="col" className={clsx(RTH, '!min-w-0 whitespace-nowrap sm:!px-2')}>
                {trade}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((r) => (
            <tr key={r.size}>
              <th scope="row" className={clsx(RSTICKY_TD, 'sm:!px-2')}>
                <span data-size={r.size}>{r.size}</span>
              </th>
              {r.counts.map((n, k) => (
                <td key={STATIC_TRADES[k]} className={clsx(RTD, 'sm:!px-2')}>
                  <Num v={n} src={FILL} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}

export default function ConduitFillChartPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Conduit Fill Chart" sub="EMT, PVC, rigid and flex, NEC 2023" joiner=": " />
          <p className={clsx(LOOK_LEAD, 'mt-5')} data-src={FILL}>
            How many wires of one size fit in each trade size, for all {RACEWAYS.length} kinds of conduit and tubing in the 2023 NEC&apos;s Annex C. Pick the
            conduit and the insulation, then tap a number to see that conduit cut open.
          </p>
        </header>

        <section aria-label="Conduit fill chart" className="mt-7 border-t-2 border-ink pt-6">
          <ConduitFillChart />
          <SourceLine domains={[FILL, TABLE_4]} />
        </section>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="other-conduits" className="space-y-6">
            <h2 id="other-conduits" className={H2}>
              PVC, rigid and flexible conduit
            </h2>
            <p className={P} data-src={FILL}>
              The room inside decides. Trade size {WORKING_TRADE} holds <Num v={count('emt', '12', '3/4')} src={FILL} /> wires of <Size s="12" /> THHN in EMT,{' '}
              <Num v={count('pvc-40', '12', '3/4')} src={FILL} /> in Schedule 40 PVC and <Num v={count('pvc-80', '12', '3/4')} src={FILL} /> in Schedule 80, which has the thicker wall.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={FILL}>
                    The most <Size s={COMPARE_SIZE as SizeKey} /> THHN wires in trade size {COMPARE_TRADE} of each kind; EMT and Schedule 40 PVC in copper. {NO_TRADE_ONE.map((r) => RACEWAY_NAMES[r.id].prose).join(', ')} has no
                    trade size {COMPARE_TRADE}.
                  </span>
                  <SourceLine domains={[FILL]} />
                </>
              }
            >
              <ConduitRacewayChart />
            </Figure>
            <p className={P} data-src={FILL}>
              EMT stands in the chart above. Here are the other common ones, all for THHN, THWN and THWN-2.
            </p>
            <div className="grid gap-x-8 gap-y-10 xl:grid-cols-2 [&>*]:min-w-0">
              {STATIC_TABLES.map((t) => (
                <StaticTable key={t.id} t={t} />
              ))}
            </div>
            <SourceLine domains={[FILL]} />
            <ChartPicture id="conduit-fill-chart" />
          </section>

          <section aria-labelledby="current" className="space-y-5">
            <h2 id="current" className={H2}>
              How many may carry current
            </h2>
            <p className={P} data-src={ADJUST}>
              A conduit can hold more wires than you may load. Above three current-carrying wires they warm each other, and Table 310.15(C)(1) cuts what each may carry: to{' '}
              <Val v={WORKING_BANDS[1].percent} unit="%" src={ADJUST} /> at {WORKING_BANDS[1].key} wires, <Val v={WORKING_BANDS[2].percent} unit="%" src={ADJUST} /> at {WORKING_BANDS[2].key} and{' '}
              <Val v={WORKING_BANDS[3].percent} unit="%" src={ADJUST} /> at {WORKING_BANDS[3].key}.
            </p>
            <p className={P} data-src={ADJUST}>
              <strong>
                So a {WORKING_TRADE} EMT holds <Num v={w12.fit} src={FILL} /> wires of <Size s="12" /> THHN, but only <Num v={w12.most} src={ADJUST} /> of them may carry a full{' '}
                <Val v={w12.breaker} unit="A" src={LIMIT} /> at once.
              </strong>{' '}
              With one more, each is down to <Val v={WORKING_BANDS[3].cells[1].amps} unit="A" src={AMPS} />.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={FILL}>
                    The same trade size {WORKING_TRADE} EMT three times, to scale. Copper wires may carry the current of their breaker all at once; the outlined ones fit, but not as current-carrying wires.
                  </span>
                  <SourceLine domains={[FILL, TABLE_4, ADJUST, AMP, LIMIT]} />
                </>
              }
            >
              <WorkingPipes />
            </Figure>
            <DataTable
              id="working-ampacity"
              variant="ruled"
              src={AMPS}
              caption="Amperes each THHN wire may carry, by how many carry current in the conduit; shaded where it still covers the breaker"
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Carrying current
                  </th>
                  {WORKING.map((w) => (
                    <th key={w.size} scope="col" className={RTH}>
                      <Size s={w.size} />
                      <span className="block font-normal text-cut-muted">
                        <Val v={w.breaker} unit="A" src={LIMIT} /> breaker
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WORKING_BANDS.map((b) => (
                  <tr key={b.key}>
                    <th scope="row" className={RSTICKY_TD} data-src={ADJUST}>
                      {b.key}
                    </th>
                    {b.cells.map((c) => (
                      <td key={c.size} className={clsx(RTD, c.keeps ? 'bg-[#efd8c5] font-medium' : '!text-[#5a5a5a]')}>
                        <Num v={c.amps} src={AMPS} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[AMP, ADJUST, LIMIT]} />
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={COUNTING_DOMAIN}>
                <strong>Count the hot wire and the neutral of every two-wire circuit.</strong> On <Size s="12" />, <Num v={CIRCUITS} src={AMPS} /> circuits with a neutral each make{' '}
                <Num v={CIRCUITS * 2} src={AMPS} />.
              </li>
              <li data-src={COUNTING_DOMAIN}>
                <strong>Leave the ground wires out.</strong> They take room, so the chart counts them, but not toward this cut ({GROUND.ref}).
              </li>
              <li data-src={COUNTING_DOMAIN}>
                <strong>
                  Skip it for a conduit of <Val v={SHORT_RACEWAY.in} unit="in" src={COUNTING_DOMAIN} /> or less
                </strong>{' '}
                ({SHORT_RACEWAY.ref}).
              </li>
              <li data-src={AMP}>
                <strong>Read the insulation.</strong> The table starts from the <Val v={90} unit="°C" src={AMP} /> column, for THHN and XHHW in a dry place. Wire marked only THWN or THW starts from the{' '}
                <Val v={75} unit="°C" src={AMP} /> column, and <Size s="12" /> stops at <Num v={THW_12.most} src={ADJUST} />.
              </li>
            </ul>
            <p className={P}>
              For other sizes, a warm attic or a wet place, the{' '}
              <Link href="/calculators/ampacity-calculator" className={LINK}>
                ampacity calculator
              </Link>{' '}
              applies the same tables to your own wires.
            </p>
          </section>

          <section aria-labelledby="inches" className="space-y-5">
            <h2 id="inches" className={H2}>
              Conduit sizes in inches
            </h2>
            <p className={P} data-src={STEEL}>
              A trade size is only a name: trade size 1 EMT is <Val v={EMT_1.od} unit="in" src={STEEL} format={{ fixed: 3 }} /> across outside and{' '}
              <Val v={EMT_1.id} unit="in" src={STEEL} format={{ fixed: 3 }} /> inside. The bar in each conduit below is exactly <Val v={1} unit="in" src={STEEL} /> long.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={STEEL}>Trade size 1 in five kinds of conduit, all at one scale.</span>
                  <SourceLine domains={[STEEL, PVC]} />
                </>
              }
            >
              <TradeSizeRings trade="1" />
            </Figure>
            <DataTable id="conduit-diameters" variant="ruled" dense src={STEEL} caption="Outside and inside diameter in inches, by trade size">
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
                    Trade size
                  </th>
                  {DIAMETERS[0].cells.map((c) => (
                    <th key={c.id} scope="colgroup" colSpan={2} className={clsx(RTH, '!min-w-0 !text-center')}>
                      {RACEWAY_NAMES[c.id].short}
                    </th>
                  ))}
                </tr>
                <tr>
                  {DIAMETERS[0].cells.flatMap((c) =>
                    ['Out', 'In'].map((h) => (
                      <th key={`${c.id}-${h}`} scope="col" className={clsx(RTH, '!min-w-0 sm:!px-2')}>
                        {h}
                      </th>
                    )),
                  )}
                </tr>
              </thead>
              <tbody>
                {DIAMETERS.map((r) => (
                  <tr key={r.trade}>
                    <th scope="row" className={RSTICKY_TD}>
                      {r.trade}
                    </th>
                    {r.cells.flatMap((c) =>
                      (['od', 'id'] as const).map((k) => (
                        <td key={`${c.id}-${k}`} className={clsx(RTD, 'sm:!px-2')}>
                          {c.d ? <Num v={c.d[k]} src={c.id.startsWith('pvc') ? PVC : STEEL} format={{ fixed: 3 }} /> : <span className="text-cut-rule-dark">–</span>}
                        </td>
                      )),
                    )}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[STEEL, PVC]} />
            <p className={P} data-src={STEEL}>
              Rigid metal and PVC conduit measure the same outside at every trade size. EMT is slimmer until trade size {SAME_FROM}, where all three meet. For PVC the NEC counts with a little less room than the
              maker&apos;s nominal inside: <Val v={PVC_34.nec} unit="in" src={AREA} format={{ fixed: 2 }} /> against <Val v={PVC_34.maker} unit="in" src={PVC} format={{ fixed: 2 }} /> for a{' '}
              {WORKING_TRADE} in Schedule 40.
            </p>
          </section>

          <section aria-labelledby="counts" className="space-y-4">
            <h2 id="counts" className={H2}>
              What the counts include
            </h2>
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={FILL}>
                <strong>Wires of one size and one insulation.</strong> For a mix, a smaller ground wire among them, use the{' '}
                <Link href="/calculators/conduit-fill-calculator" className={LINK}>
                  conduit fill calculator
                </Link>
                .
              </li>
              <li data-src={FILL}>
                <strong>Ground wires too.</strong> Bare or insulated, they count at their own size (Chapter 9, Note 3).
              </li>
              <li data-src={FILL}>
                <strong>
                  <Val v={FILL_PERCENT.overTwo} unit="%" src={FILL} /> of the inside for three wires and more
                </strong>
                , <Val v={FILL_PERCENT.two} unit="%" src={FILL} /> for two and <Val v={FILL_PERCENT.one} unit="%" src={FILL} /> for one (Chapter 9, Table 1).
              </li>
              <li data-src={FILL}>
                <strong>
                  Rounding up from <Num v={FILL_NOTES.roundUpDecimal} src={FILL} /> of a wire
                </strong>{' '}
                (Note 7). That is how one <Size s={BIG_WIRE.size} /> gets into the {BIG_WIRE.trade} EMT column, where it takes{' '}
                <Val v={BIG_WIRE.percent} unit="%" src={AREA} format={{ fixed: 0 }} /> of the inside. Take the next trade size for a pull like that.
              </li>
            </ul>
            <p className={P} data-src={AREA}>
              Annex C gives counts, not percents. We worked the percents back from them: one area per wire size reproduces all <Num v={COUNTS_BEHIND} src={AREA} /> counts of the five conduits whose inside areas
              NFPA&apos;s records print. The{' '}
              <Link href="/methodology#fill-areas-method" className={LINK}>
                methodology page
              </Link>{' '}
              shows the arithmetic.
            </p>
            <p className={P}>
              To practice reading the tables for an exam, take <PracticeLink topics={['conduit']}>ten questions on conduit</PracticeLink>.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className={clsx(LOOK_PAIR, '!gap-y-8')}>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={FILL}>
                How many 12 AWG wires fit in 3/4 conduit?
              </h3>
              <p className={P} data-src={FILL}>
                With THHN, <Num v={count('emt', '12', '3/4')} src={FILL} /> in EMT, <Num v={count('rmc', '12', '3/4')} src={FILL} /> in rigid metal, <Num v={count('pvc-40', '12', '3/4')} src={FILL} /> in Schedule 40
                PVC and <Num v={count('pvc-80', '12', '3/4')} src={FILL} /> in Schedule 80. Up to <Num v={w12.most} src={ADJUST} /> of them may carry a full{' '}
                <Val v={w12.breaker} unit="A" src={LIMIT} /> at once.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={FILL}>
                How many 10 THHN fit in 3/4 EMT?
              </h3>
              <p className={P} data-src={FILL}>
                <Num v={count('emt', '10', '3/4')} src={FILL} />, and <Num v={count('emt', '10', '1/2')} src={FILL} /> in 1/2 EMT. Up to <Num v={w10.most} src={ADJUST} /> may carry a full{' '}
                <Val v={w10.breaker} unit="A" src={LIMIT} /> at once.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={FILL}>
                How many 8 or 6 AWG wires fit in 3/4 EMT?
              </h3>
              <p className={P} data-src={FILL}>
                In <Size s="8" /> THHN, <Num v={count('emt', '8', '3/4')} src={FILL} />; in <Size s="6" />, <Num v={count('emt', '6', '3/4')} src={FILL} />. Trade size 1 takes{' '}
                <Num v={count('emt', '8', '1')} src={FILL} /> and <Num v={count('emt', '6', '1')} src={FILL} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={FILL}>
                How many wires can go in 1/2 conduit?
              </h3>
              <p className={P} data-src={FILL}>
                In 1/2 EMT,{' '}
                {HALF.map((h, i) => (
                  <span key={h.size}>
                    {i > 0 && (i === HALF.length - 1 ? ' or ' : ', ')}
                    <Num v={h.n} src={FILL} /> {i === 0 && 'THHN wires '}of <Size s={h.size} />
                  </span>
                ))}
                .
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3} data-src={STEEL}>
                What is the outside diameter of 3/4 EMT?
              </h3>
              <p className={P} data-src={STEEL}>
                <Val v={EMT_34.od} unit="in" src={STEEL} format={{ fixed: 3 }} />. A 1/2 EMT is <Val v={EMT_12.od} unit="in" src={STEEL} format={{ fixed: 3 }} />, a 1 is{' '}
                <Val v={EMT_1.od} unit="in" src={STEEL} format={{ fixed: 3 }} /> and a 2 is <Val v={EMT_2.od} unit="in" src={STEEL} format={{ fixed: 3 }} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Which NEC table is the conduit fill chart?</h3>
              <p className={P} data-src={FILL}>
                Informative Annex C, from Table {raceway('emt').table} for EMT to Table {raceway('pvc-eb').table} for Type EB PVC, each with a second table for compact wire. The rule itself is Chapter 9: Table 1 for the
                percents, Table 4 for the conduits and Table 5 for the wires.
              </p>
            </div>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[FILL, TABLE_4, ADJUST, COUNTING_DOMAIN, AMP, LIMIT, STEEL, PVC]}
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
              shows which edition applies where you live. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the National Fire Protection Association; wiresizes.com is not affiliated with
              or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
