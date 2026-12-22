import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { BurialDepthFinder } from '@/components/calculators/BurialDepthFinder';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import { RunComesUp, SameCover } from '@/components/look/TrenchDrawings';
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
import { COVER_TABLE, TRENCH_ROWS } from '@/lib/burial-page';
import { BURIAL_DEPTH_CALC, runCover, tapeInches } from '@/lib/calculations/burial-depth';
import type { RunCircuit, RunMethod, RunPlace } from '@/lib/calculations/burial-depth';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { CONCRETE, EDITION_2026, NEC_300_5_DOMAIN, PROTECT_FROM_IN, RIBBON } from '@/lib/verified/nec-300-5';
import type { BuryWhat, BuryWhere } from '@/lib/verified/nec-300-5';
import { NEC_680_11_DOMAIN, POOL_UNDERGROUND } from '@/lib/verified/nec-680-11';

// /guides/conduit-burial-depth (WSZ-056): NEC 2023 Table 300.5(A) as a run drawn to scale through every place it tells apart, the
// table itself, the trench each conduit size needs, and the rules around it, 300.5(D)(3), (G) and (J). Depths from
// src/lib/verified/nec-300-5.ts, trenches from src/lib/calculations/burial-depth.ts. The garage subpanel calculator keeps
// "what wire for the run"; this page answers how deep it goes.
const ROUTE = '/guides/conduit-burial-depth';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'How Deep to Bury Electrical Conduit and Wire (NEC 300.5)';
const DESCRIPTION =
  'Burial depth for PVC, rigid metal and EMT conduit, UF cable and low-voltage wire under a lawn, driveway, slab or street: NEC Table 300.5(A), drawn to scale.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: { type: 'article', locale: 'en_US', siteName: 'WireSizes.com', title: TITLE, description: DESCRIPTION, url: URL, images: shareImages(ROUTE) },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const BURY = NEC_300_5_DOMAIN;
const DIG = BURIAL_DEPTH_CALC;
const STEEL = 'mfr-steel-conduit';
const PVC = 'mfr-pvc-conduit';
const MN = 'mn-underground-checklist';
const DIG_811 = 'phmsa-811';
const POOL = NEC_680_11_DOMAIN;

const cover = (method: RunMethod, place: RunPlace, circuit: RunCircuit = 'any') => runCover(method, circuit, place).cover.inches;
const In = ({ v }: { v: number }) => <Val v={v} unit="in" src={BURY} />;
const row = (trade: string) => {
  const r = TRENCH_ROWS.find((x) => x.trade === trade);
  if (!r) throw new Error(`burial page: no trench for ${trade}`);
  return r;
};
/** A trench in quarter inches: "19-1/4 in". */
const Tape = ({ v }: { v: number }) => (
  <span data-src={DIG} className="whitespace-nowrap">
    {tapeInches(v)} in
  </span>
);
const SMALL = row('3/4');
const LARGE = row('4');
if (cover('direct', 'street') !== cover('rmc', 'street') || cover('nonmetallic', 'street') !== cover('rmc', 'street')) throw new Error('burial page: a street no longer asks the same of everything');

const TOC: [string, string][] = [
  ['table', 'NEC Table 300.5(A)'],
  ['dig', 'How deep to dig'],
  ['places', 'Driveways, slabs, streets and pools'],
  ['shallower', 'When it may lie shallower'],
  ['riser', 'Where the run comes up'],
  ['call-811', 'Before you dig'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'How Deep to Bury Electrical Conduit and Wire', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

/** Table 300.5(A)'s columns and rows in the reader's words. */
const COLUMN: Record<BuryWhat, ReactNode> = {
  direct: 'Cable or wire, no conduit',
  rmc: 'Rigid metal conduit, IMC',
  nonmetallic: 'PVC, EMT, other conduit',
  emt: null,
  gfci: (
    <>
      Home circuit, GFCI, <Val v={120} unit="V" src={BURY} />, <Val v={20} unit="A" src={BURY} /> or less
    </>
  ),
  'low-voltage': (
    <>
      Lights, irrigation, <Val v={30} unit="V" src={BURY} /> or less
    </>
  ),
};
const ROW: Record<BuryWhere, ReactNode> = {
  general: 'Lawn, garden, any place not below',
  'trench-concrete': (
    <>
      In a trench, under <In v={CONCRETE.trench} /> of concrete
    </>
  ),
  building: 'Under a building',
  slab: (
    <>
      Under a <In v={CONCRETE.slab} /> outdoor slab, no vehicles
    </>
  ),
  street: 'Street, road, alley, driveway, parking lot',
  'dwelling-driveway': 'Driveway or parking of a one- or two-family home',
  runway: 'Airport runway',
};

export default function ConduitBurialDepthPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="How Deep to Bury Conduit" sub="and electrical wire, by NEC 300.5" />
          <p className={clsx(LOOK_LEAD, 'mt-5')} data-src={BURY}>
            <strong>
              Under a lawn, PVC conduit goes at least <In v={cover('nonmetallic', 'general')} /> deep, rigid metal conduit <In v={cover('rmc', 'general')} />, and cable without conduit{' '}
              <In v={cover('direct', 'general')} />.
            </strong>{' '}
            Under a street everything goes <In v={cover('rmc', 'street')} /> deep. Choose your own run, or tap a place in the drawing.
          </p>
        </header>

        <section aria-label="Burial depth of your run" className="mt-7 border-t-2 border-ink pt-6">
          <BurialDepthFinder source={<SourceLine domains={[BURY, STEEL, PVC]} className="mt-3 text-sm text-cut-muted" />} />
        </section>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="table" className="space-y-5">
            <h2 id="table" className={H2}>
              NEC Table 300.5(A), the burial depth chart
            </h2>
            <p className={P} data-src={BURY}>
              The least cover over wiring of up to <Val v={1000} unit="V" src={BURY} />, for each way of running it and each place. <strong>Two columns can fit one run, and the lesser depth counts</strong>{' '}
              (Note 4): PVC conduit around a GFCI-protected <Val v={20} unit="A" src={BURY} /> home circuit needs <In v={cover('nonmetallic', 'general', 'gfci')} /> under a lawn, not{' '}
              <In v={cover('nonmetallic', 'general')} />.
            </p>
            <DataTable id="cover-table" variant="ruled" dense src={BURY} caption="Minimum cover in inches, with millimeters below, NEC 2023 Table 300.5(A)">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH, 'align-bottom')}>
                    Where it runs
                  </th>
                  {COVER_TABLE[0].cells.map((c) => (
                    <th key={c.what} scope="col" className={clsx(RTH, 'min-w-[6.4rem] align-bottom')}>
                      {COLUMN[c.what]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COVER_TABLE.map((r) => (
                  <tr key={r.where}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!whitespace-normal !font-display min-w-[8.5rem] text-[15px] leading-snug sm:min-w-[13rem]')} data-src={BURY}>
                      {ROW[r.where]}
                    </th>
                    {r.cells.map(({ what, c }) => (
                      <td key={what} className={clsx(RTD, 'align-top')} data-src={BURY}>
                        <span className="text-[17px] font-semibold">{c.cover.inches}</span>
                        <span className="block text-[13px] text-cut-muted">
                          <Val v={c.cover.mm} unit="mm" src={BURY} />
                        </span>
                        {c.inRaceway && (
                          <span className="mt-1 block font-display text-[13px] leading-snug text-cut-caption">
                            <In v={c.inRaceway.inches} /> inside conduit
                          </span>
                        )}
                        {c.onlyInRaceway && <span className="mt-1 block font-display text-[13px] leading-snug text-cut-caption">inside conduit*</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <p className="max-w-[44rem] text-[14.5px] leading-[1.55] text-cut-caption" data-src={BURY}>
              * Or as Type MC or MI cable identified for direct burial. Through the 2020 edition the table was plain Table 300.5; the 2023 edition put EMT in the column of PVC. The drafts of the 2026 edition
              renumber the section {EDITION_2026.section} and the table {EDITION_2026.table.replace('Table ', '')}, with the same depths.
            </p>
            <SourceLine domains={[BURY]} />
            <ChartPicture id="burial-depth-chart" />
          </section>

          <section aria-labelledby="dig" className="space-y-5">
            <h2 id="dig" className={H2}>
              How deep to dig
            </h2>
            <p className={P} data-src={BURY}>
              <strong>Deeper than the table says.</strong> The table sets the cover, from the top of the conduit or cable to the top of the finished ground, concrete or other surface (Note 1). The conduit
              lies below that, so the trench grows with its size: <Tape v={SMALL.pvcLawn} /> for a trade size 3/4 PVC under a lawn, <Tape v={LARGE.pvcLawn} /> for a 4.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={DIG}>
                    PVC conduit of three sizes under a lawn, to scale: the same <In v={cover('nonmetallic', 'general')} /> of cover, three trenches.
                  </span>
                  <SourceLine domains={[BURY, PVC]} />
                </>
              }
            >
              <SameCover />
            </Figure>
            <DataTable id="trench-table" variant="ruled" dense src={DIG} caption="Trench depth in inches by conduit trade size, rounded up to the next quarter inch">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Trade size
                  </th>
                  <th scope="col" className={RTH}>
                    Rigid metal under a lawn
                  </th>
                  <th scope="col" className={RTH}>
                    PVC under a lawn
                  </th>
                  <th scope="col" className={RTH}>
                    Any conduit, home driveway
                  </th>
                  <th scope="col" className={RTH}>
                    Any conduit, street
                  </th>
                  <th scope="col" className={clsx(RTH, 'text-cut-muted')}>
                    Conduit outside
                  </th>
                </tr>
              </thead>
              <tbody>
                {TRENCH_ROWS.map((r) => (
                  <tr key={r.trade}>
                    <th scope="row" className={RSTICKY_TD}>
                      {r.trade}
                    </th>
                    {[r.rmcLawn, r.pvcLawn, r.driveway, r.street].map((v, i) => (
                      <td key={i} className={RTD} data-src={DIG}>
                        {tapeInches(v)}
                      </td>
                    ))}
                    <td className={clsx(RTD, '!text-cut-muted')} data-src={PVC}>
                      {r.od.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[BURY, STEEL, PVC]} />
            <p className={P} data-src={BURY}>
              PVC and rigid metal conduit are equally thick outside. Measure to the surface as it will be when the job is done: soil you add or take away later changes the cover. Wire sizes for the run itself
              come from the{' '}
              <Link href="/calculators/garage-subpanel-calculator" className={LINK}>
                garage subpanel calculator
              </Link>{' '}
              or, for one circuit, the{' '}
              <Link href="/calculators/wire-size-calculator" className={LINK}>
                wire size calculator
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="places" className="space-y-5">
            <h2 id="places" className={H2}>
              Driveways, slabs, streets and pools
            </h2>
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={BURY}>
                <strong>A driveway takes the metal conduit&apos;s advantage away.</strong> Rigid conduit goes from <In v={cover('rmc', 'general')} /> under a lawn to <In v={cover('rmc', 'dwelling-driveway')} /> under a
                home driveway, the same as PVC and cable.
              </li>
              <li data-src={BURY}>
                <strong>Whose driveway it is matters.</strong> <In v={cover('nonmetallic', 'dwelling-driveway')} /> is for a one- or two-family home. The driveway of an apartment house or a shop counts as a
                street: <In v={cover('nonmetallic', 'street')} />.
              </li>
              <li data-src={BURY}>
                <strong>A patio slab saves the most digging.</strong> PVC goes from <In v={cover('nonmetallic', 'general')} /> to <In v={cover('nonmetallic', 'slab')} />, right under a slab at least{' '}
                <In v={CONCRETE.slab} /> thick that carries no vehicles and reaches <In v={CONCRETE.slabPast} /> past the conduit. Cable still needs <In v={cover('direct', 'slab')} />.
              </li>
              <li data-src={BURY}>
                <strong>Concrete in the trench helps too.</strong> With <In v={CONCRETE.trench} /> of it over the run, PVC may lie <In v={cover('nonmetallic', 'trench-concrete')} /> deep and cable{' '}
                <In v={cover('direct', 'trench-concrete')} />.
              </li>
              <li data-src={POOL}>
                <strong>Beside a pool, UF cable is out.</strong> Within <Val v={POOL_UNDERGROUND.withinFt} unit="ft" src={POOL} /> of its inside wall, 680.11(A) lists what may be
                buried: rigid metal conduit, IMC, PVC and other conduit, and jacketed Type MC cable listed for burial. UF cable is not on the list.
              </li>
            </ul>
            <p className={P} data-src={BURY}>
              A run that crosses several places follows each one&apos;s depth in turn, as in the drawing at the top, or lies at the deepest of them all the way.
            </p>
          </section>

          <section aria-labelledby="shallower" className="space-y-5">
            <h2 id="shallower" className={H2}>
              When it may lie shallower
            </h2>
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={BURY}>
                <strong>A small home circuit with GFCI protection:</strong> <In v={cover('direct', 'general', 'gfci')} /> under a lawn or a home driveway, even for cable without conduit, at{' '}
                <Val v={120} unit="V" src={BURY} /> and <Val v={20} unit="A" src={BURY} /> or less.
              </li>
              <li data-src={BURY}>
                <strong>Landscape lights and irrigation controls at <Val v={30} unit="V" src={BURY} /> or less:</strong> <In v={cover('direct', 'general', 'low-voltage')} />, and less where a listed lighting system&apos;s
                instructions say so. The{' '}
                <Link href="/calculators/landscape-lighting-voltage-drop-calculator" className={LINK}>
                  landscape lighting calculator
                </Link>{' '}
                sizes its cable.
              </li>
              <li data-src={BURY}>
                <strong>Where the wire has to come up:</strong> to end, to be spliced or to be reached (Note 3).
              </li>
              <li data-src={BURY}>
                <strong>Over solid rock:</strong> in metal conduit, or plastic conduit made for burial, under at least <In v={CONCRETE.overRock} /> of concrete that reaches down to the rock (Note 5).
              </li>
            </ul>
            <p className={P}>
              States and towns can change the code when they adopt it. The{' '}
              <Link href="/guides/nec-code-compliance" className={LINK}>
                NEC edition by state
              </Link>{' '}
              shows which one yours enforces; the office that issues the permit knows the local depths.
            </p>
          </section>

          <section aria-labelledby="riser" className="space-y-5">
            <h2 id="riser" className={H2}>
              Where the run comes up
            </h2>
            <p className={P}>Where buried wire leaves the ground, the code asks for protection, a seal and slack, and for a ribbon over the wires that feed a house.</p>
            <Figure
              caption={
                <>
                  <span data-src={BURY}>
                    Cable at <In v={cover('direct', 'general')} /> coming up at a house wall. Depths to scale.
                  </span>
                  <SourceLine domains={[MN, BURY]} />
                </>
              }
            >
              <RunComesUp />
            </Figure>
            <ol className="list-decimal space-y-2 pl-6 text-[17px] leading-[1.65] text-ink marker:font-extrabold md:grid md:grid-cols-2 md:gap-x-16 md:gap-y-4 md:space-y-0">
              <li data-src={MN}>
                <strong>Conduit around it.</strong> Rigid metal, IMC or Schedule 80 PVC, from <Val v={PROTECT_FROM_IN} unit="in" src={MN} /> below the ground, or from the run&apos;s own cover where that is less, up to
                where the wires end.
              </li>
              <li data-src={BURY}>
                <strong>A seal.</strong> Where moisture could reach live parts through the conduit, one end or both are plugged, and spare conduits too (300.5(G)).
              </li>
              <li data-src={BURY}>
                <strong>Slack.</strong> Ground settles and frost lifts it. An S loop in the cable, or an expansion fitting in the conduit, keeps the movement away from the box (300.5(J)).
              </li>
              <li data-src={BURY}>
                <strong>A ribbon over service conductors,</strong> the wires that feed your main panel: a warning ribbon at least <In v={RIBBON.above.inches} /> above them where they lie{' '}
                <In v={RIBBON.from.inches} /> deep or more without concrete (300.5(D)(3)).
              </li>
            </ol>
          </section>

          <section aria-labelledby="call-811" className="space-y-4">
            <h2 id="call-811" className={H2}>
              Before you dig
            </h2>
            <p className={P} data-src={DIG_811}>
              <strong>Contact 811, however small the job.</strong> It is free. The call center tells the utilities near you, and they mark their buried lines on the ground.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-5">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className={clsx(LOOK_PAIR, '!gap-y-8')}>
              <Question q="How deep does PVC conduit need to be buried?">
                <In v={cover('nonmetallic', 'general')} /> under a lawn or a home driveway, <In v={cover('nonmetallic', 'street')} /> under a street or parking lot, <In v={cover('nonmetallic', 'slab')} /> under a patio
                slab. Schedule 40 and Schedule 80 share these depths.
              </Question>
              <Question q="How deep does UF cable need to be buried?">
                <In v={cover('direct', 'general')} />. On a GFCI-protected <Val v={120} unit="V" src={BURY} /> circuit of up to <Val v={20} unit="A" src={BURY} /> at home, <In v={cover('direct', 'general', 'gfci')} />.
              </Question>
              <Question q="Can conduit be buried 6 inches deep?">
                Rigid metal conduit and IMC can, under a lawn or other open ground. PVC can there only with lighting or irrigation wiring of <Val v={30} unit="V" src={BURY} /> or less in it.
              </Question>
              <Question q="How deep is electrical conduit under a driveway?">
                <In v={cover('nonmetallic', 'dwelling-driveway')} /> at a one- or two-family home, whatever the conduit. Any other driveway, <In v={cover('nonmetallic', 'street')} />.
              </Question>
              <Question q="How deep do you bury EMT?">
                As deep as PVC: <In v={cover('emt', 'general')} /> under a lawn. The 2023 edition is the first to list it, and sends you to 358.10 for the extra protection it may need (Note 6).
              </Question>
              <Question q="How deep to bury wire to a garage or shed?">
                The same table applies: <In v={cover('nonmetallic', 'general')} /> for PVC conduit and <In v={cover('direct', 'general')} /> for cable under the lawn between them.
              </Question>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[BURY, POOL, MN, STEEL, PVC, DIG_811]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The depths are the 2023 NEC&apos;s; the{' '}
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

function Question({ q, children }: { q: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className={H3} data-src={BURY}>
        {q}
      </h3>
      <p className={P} data-src={BURY}>
        {children}
      </p>
    </div>
  );
}
