import type { Metadata } from 'next';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { WireColorFinder } from '@/components/calculators/WireColorFinder';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { Figure } from '@/components/content/Figure';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { TextTable } from '@/components/content/TextTable';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { CableColors, TapeOrColor } from '@/components/look/ColorDrawings';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import { WireChip } from '@/components/look/WireChip';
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
import { HIGH_LEG_CALC } from '@/lib/calculations/high-leg';
import type { Insulation } from '@/lib/insulation';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { HIGH_LEG_VOLTS, PLACE_VOLTS } from '@/lib/wire-colors';
import { CABLE_ROWS, COLOR_ROWS, FAN_DIMS, SYSTEM_ROWS } from '@/lib/wire-colors-page';
import {
  CERROWIRE_DOMAIN,
  CORD_COLORS_SINCE,
  CORD_COLOR_DOMAIN,
  HOT_VOLTS,
  JACKETS_SINCE,
  JACKET_DOMAIN,
  NEUTRAL_VOLTS,
  NIOSH_DOMAIN,
  NO_JACKET_CODE_FROM,
  OSHA_COLOR_DOMAIN,
  SWITCH_DOMAIN,
  TEST_DOMAIN,
} from '@/lib/verified/house-wire-colors';
import { COLORED_THROUGH, COLOR_RULE_DOMAIN, CORD_RULE_DOMAIN, DC_POLARITY, HIGH_LEG_DOMAIN, MARKED_AT_ENDS, NEUTRAL_2026, PHASE_RULE_DOMAIN } from '@/lib/verified/nec-wire-colors';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';
import { CUSTOM_208, CUSTOM_480, FOLLOW_208, FOLLOW_480, OWNERS_DOMAIN, PHASE_OWNERS, phaseOwner } from '@/lib/verified/phase-color-owners';
import type { NeutralColor, PhaseSet } from '@/lib/verified/phase-color-owners';

// /guides/wire-color-code (WSZ-057): what each wire color means in U.S. wiring, place by place, with a line between what the NEC fixes
// (neutral, ground, high leg, dc) and what is only custom. The three-phase calculator and the single-phase guide keep "how does the
// system work"; the amp guides keep "which size"; this page answers which wire is which.
const ROUTE = '/guides/wire-color-code';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Electrical Wire Color Code Chart: What Each Color Means';
const DESCRIPTION =
  'What black, red, blue, white, green, brown, orange and yellow wires mean in houses, light switches, cords and 3-phase panels, and which colors the NEC fixes.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: { type: 'article', locale: 'en_US', siteName: 'WireSizes.com', title: TITLE, description: DESCRIPTION, url: URL, images: shareImages(ROUTE) },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const CODE = COLOR_RULE_DOMAIN;
const PHASE = PHASE_RULE_DOMAIN;
const HIGH = HIGH_LEG_DOMAIN;
const CORD = CORD_RULE_DOMAIN;
const OWNERS = OWNERS_DOMAIN;
const VOLTS = 'us-nominal-voltages';
const AMPS = 'nec-310-16';
const CABLE_RULE = 'nec-cable-rules';
const NEC_2026 = 'nec-2026-edition';
const THHN = 'nec-ch9-fill';
const EMT = 'mfr-steel-conduit';

const TOC: ([string, string] | [string, string, string])[] = [
  ['chart', 'Wire color chart'],
  ['hot', 'Which wire is hot, black or white?'],
  ['romex', 'Romex cable colors'],
  ['switch', 'Light switch wire colors'],
  ['two-forty', 'Colors in a 240 V circuit', VOLTS],
  ['three-phase', '3-phase wire color code', PHASE],
  ['owners', 'Who decides the hot colors'],
  ['tape', 'When tape counts'],
  ['cords', 'Power cords and dc'],
  ['nec-2026', 'What the 2026 NEC changes'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Electrical Wire Color Code: What Each Color Means', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

const V = ({ v, src = VOLTS }: { v: number; src?: string }) => <Val v={v} unit="V" src={src} />;
const MICHIGAN = phaseOwner('umich');
if (MICHIGAN.y208.colors[2] !== CUSTOM_480.colors[0] || MICHIGAN.y480.colors[2] !== CUSTOM_208.colors[0]) throw new Error('wire color page: Michigan’s hospitals no longer turn the custom around');
const COUNT_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

/** Chips and names in one cell: "▬ black ▬ red ▬ blue". */
function Colors({ list, names }: { list: readonly Insulation[]; names?: readonly string[] }) {
  return (
    <span className="inline-flex flex-wrap gap-x-3.5 gap-y-1 align-top">
      {list.map((c, i) => (
        <Fragment key={c + i}>
          {i > 0 && ' '}
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <WireChip color={c} />
            {names?.[i] ?? c}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
const NEUTRAL_NAME: Record<NeutralColor, string> = { white: 'white', gray: 'gray', 'white-stripe': 'striped white' };
/** Three phases in one cell: the pieces of wire in a row, their colors in words under them. */
const phaseList = (s: PhaseSet) => (
  <span className="inline-flex flex-col gap-1 align-top">
    <span className="inline-flex gap-1 md:gap-1.5">
      {s.colors.map((c) => (
        <WireChip key={c} color={c} />
      ))}
    </span>
    <span className="max-sm:whitespace-nowrap md:whitespace-nowrap">{s.colors.join(', ')}</span>
  </span>
);
/** A system's voltages, "277/480 V", and a section of the code, "200.7(C)(1)": each stays on one line. */
const Sys = ({ s }: { s: '120/208' | '277/480' | '120/240' }) => (
  <span data-src={VOLTS} className="whitespace-nowrap">
    {s} V
  </span>
);
const Ref = ({ s }: { s: string }) => <span className="whitespace-nowrap">{s}</span>;

export default function WireColorCodePage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12 xl:flex xl:items-end xl:justify-between xl:gap-x-14">
          <PageTitle main="Wire Color Code" sub="what each electrical wire color means in the U.S." />
          <p className={clsx(LOOK_LEAD, 'mt-5 xl:mt-0 xl:max-w-[24.5rem] xl:shrink-0 xl:!text-[17.5px] xl:!leading-[1.5]')} data-src={CODE}>
            <strong>White or gray is the neutral. Green, green with yellow stripes, or bare copper is the ground. Every other color is a hot wire.</strong> Black, red, blue and the rest are custom, not
            code. Choose a color and the place you found it, or tap a wire.
          </p>
        </header>

        <section aria-label="What your wire's color means" className="mt-7 border-t-2 border-ink pt-6">
          <WireColorFinder dims={FAN_DIMS} source={<SourceLine domains={[CODE, OWNERS, NIOSH_DOMAIN, THHN, EMT]} className="mt-3 text-sm text-cut-muted" />} />
        </section>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="chart" className="space-y-5">
            <h2 id="chart" className={H2}>
              Electrical wire color chart
            </h2>
            <p className={P} data-src={PHASE}>
              The NEC fixes the look of two wires, the neutral and the ground. <strong>Of a hot wire it asks only that nobody can take it for one of those two</strong> (310.6(C)). The hot colors below are
              what electricians and building owners have settled on.{' '}
              <span data-src={CODE}>All of it is about power wiring: in a thermostat&apos;s or another low-voltage cable, green may stand for something else (250.119(A)).</span>
            </p>
            <TextTable
              id="color-chart"
              src={CODE}
              caption="Wire colors in the United States, what each one is and who fixes it"
              columns={['Wire', 'What it is', 'Fixed by']}
              rows={COLOR_ROWS.map((r) => ({
                key: r.id,
                src: r.src,
                cells: [
                  <span key="n" className="inline-flex items-center gap-2 sm:whitespace-nowrap">
                    <span className="inline-flex shrink-0 gap-1 sm:w-[84px]">
                      {r.chips.map((c) => (
                        <WireChip key={c} color={c} />
                      ))}
                    </span>
                    {r.name}
                  </span>,
                  r.what,
                  r.by,
                ],
              }))}
            />
            <SourceLine domains={[CODE, PHASE, HIGH, CORD, OWNERS]} />
            <ChartPicture id="wire-color-code-chart" />
          </section>

          <section aria-labelledby="hot" className="space-y-5">
            <h2 id="hot" className={H2}>
              Which wire is hot, black or white?
            </h2>
            <p className={P} data-src={NIOSH_DOMAIN}>
              <strong>Black.</strong> In most house wiring the black and the red wires are at <V v={HOT_VOLTS} src={NIOSH_DOMAIN} /> and the white one is at <V v={NEUTRAL_VOLTS} src={NIOSH_DOMAIN} />,
              because it is connected to ground. A white wire can be hot all the same, in three cases:
            </p>
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={CODE}>
                <strong>A 240 V circuit without a neutral.</strong> Its cable has one black and one white wire, and both are hot. The white one has to wear tape or paint in another color (<Ref s="200.7(C)(1)" />).
              </li>
              <li data-src={CODE}>
                <strong>A switch loop.</strong> Where the power comes to the light first, the white wire of a two-wire cable takes it on to the switch. It needs the same tape.
              </li>
              <li data-src={NIOSH_DOMAIN}>
                <strong>A mistake.</strong> NIOSH&apos;s student manual tells of a maintenance man who pulled the fuse of the black wire at a <V v={277} src={NIOSH_DOMAIN} /> light and began to strip
                the white one. Somebody had connected them the wrong way round, and it killed him.
              </li>
            </ul>
            <p className={P} data-src={TEST_DOMAIN}>
              So the color is a hint, tape may be missing, and the tester decides. The Electrical Safety Foundation&apos;s order: switch the breaker off, test from the black wires to the grounded box, from the black wires to the
              white ones, and from the white wires to the box. Test a red wire like a black one.
            </p>
            <SourceLine domains={[NIOSH_DOMAIN, CODE, TEST_DOMAIN]} />
          </section>

          <section aria-labelledby="romex" className="space-y-5">
            <h2 id="romex" className={H2}>
              Romex cable colors
            </h2>
            <p className={P} data-src={JACKET_DOMAIN}>
              <strong>The jacket&apos;s color tells the size of the wires, not their job.</strong> Since {JACKETS_SINCE}, makers have given <span className="whitespace-nowrap">NM-B</span> cable, often called Romex, a white jacket for{' '}
              <Size s="14" />, yellow for <Size s="12" /> and orange for <Size s="10" />. From <Size s={NO_JACKET_CODE_FROM} /> up there is no such code.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={NM_DOMAIN}>
                    NM-B cables with the jacket cut back, widths and wires to scale. In &ldquo;14/2&rdquo; the first number is the wire size and the second counts the insulated wires; the bare ground comes
                    on top.
                  </span>
                  <SourceLine domains={[NM_DOMAIN]} />
                </>
              }
            >
              <CableColors />
            </Figure>
            <p className={P} data-src={NM_DOMAIN}>
              Cable with three insulated wires has begun to get colors of its own, so that it can be told from two-wire cable at a glance. Southwire and Cerrowire both make 14/3 blue, 12/3 purple and
              10/3 pink. Three-wire cable in white, yellow or orange follows the older code, by size alone.
            </p>
            <TextTable
              id="romex-colors"
              src={NM_DOMAIN}
              caption="NM-B cable by jacket color"
              columns={['Wire size', 'Two wires and ground', 'Three wires and ground', 'Carries up to']}
              rows={CABLE_ROWS.map((r) => ({
                key: r.size,
                cells: [
                  <Size key="s" s={r.size} />,
                  ...[2, 3].map((n) => {
                    const c = r.cables.find((x) => x.conductors === n);
                    return c ? (
                      <span key={n} className="inline-flex items-center gap-2 whitespace-nowrap">
                        <WireChip color={c.jacket} jacket />
                        {c.name} {c.jacket}
                      </span>
                    ) : (
                      '–'
                    );
                  }),
                  <span key="a">
                    <Val v={r.amps} unit="A" src={AMPS} />,{' '}
                    <Link href={r.guide} className={LINK}>
                      see the breaker
                    </Link>
                  </span>,
                ],
              }))}
            />
            <SourceLine domains={[JACKET_DOMAIN, NM_DOMAIN, CERROWIRE_DOMAIN, AMPS, CABLE_RULE]} />
            <p className={P} data-src={JACKET_DOMAIN}>
              <strong>Read the print before you trust the color.</strong> Neither the NEC nor the cable standard, UL 719, asks for colored jackets, so cable without them is legal. The size printed along the
              jacket is what the code does require.
            </p>
            <ChartPicture id="romex-color-code-chart" />
          </section>

          <section aria-labelledby="switch" className="space-y-5">
            <h2 id="switch" className={H2}>
              Light switch wire colors
            </h2>
            <p className={P} data-src={SWITCH_DOMAIN}>
              A plain switch opens the hot wire and nothing else. <strong>So every insulated wire on its brass or black screws is a hot wire, white ones included.</strong> Only the green screw takes something
              else, the ground.
            </p>
            <TextTable
              id="switch-colors"
              src={SWITCH_DOMAIN}
              caption="What the wires in a switch box are"
              columns={['On the switch', 'What they are', 'What to look for']}
              rows={[
                {
                  key: 'two-black',
                  cells: [
                    <Colors key="c" list={['black', 'black']} />,
                    'One brings the power, the other takes it on to the light.',
                    'White wires joined to each other in the back of the box: the neutral, passing through.',
                  ],
                },
                {
                  key: 'loop',
                  cells: [
                    <Colors key="c" list={['black', 'white']} />,
                    'A switch loop. White brings the power, black takes it back to the light.',
                    <span key="t" data-src={CODE}>
                      Tape on the white wire. The code lets it be the supply to a switch, never the return (<Ref s="200.7(C)(1)" />).
                    </span>,
                  ],
                },
                {
                  key: 'three-way',
                  cells: [
                    <Colors key="c" list={['black', 'red', 'black']} />,
                    'One of two switches for the same light. Black and red on the brass screws are the travelers between them.',
                    'The black wire on the black screw: at one switch it brings the power, at the other it goes to the light.',
                  ],
                },
                {
                  key: 'three-way-light',
                  cells: [
                    <Colors key="c" list={['red', 'white', 'black']} />,
                    'The same, with the power coming to the light first. The travelers are red and white.',
                    'Tape on the white traveler at both switches.',
                  ],
                },
              ]}
            />
            <SourceLine domains={[SWITCH_DOMAIN, CODE]} />
            <p className={P} data-src={SWITCH_DOMAIN}>
              <strong>Two red wires in one box</strong> come from two three-wire cables. A third switch for the same light, a 4-way switch, sits between two such cables and has a pair of travelers from
              each on its screws.
            </p>
          </section>

          <section aria-labelledby="two-forty" className="space-y-5">
            <h2 id="two-forty" className={H2} data-src={VOLTS}>
              Colors in a 240 V circuit
            </h2>
            <p className={P} data-src={VOLTS}>
              Two hot wires, <V v={PLACE_VOLTS.v240.line} /> between them and <V v={PLACE_VOLTS.v240.ground} /> from each to ground. <strong>Which colors they have depends on the cable:</strong>
            </p>
            <TextTable
              id="two-forty-colors"
              src={NM_DOMAIN}
              caption="Wires of a 240 V circuit by cable"
              columns={['Cable', 'Hot', 'Neutral', 'Ground']}
              rows={[
                {
                  key: 'two',
                  cells: [
                    'Two wires and ground, such as 10/2',
                    <span key="h">
                      <Colors list={['black', 'white']} />{' '}
                      <span className="block" data-src={CODE}>
                        White re-marked (<Ref s="200.7(C)(1)" />)
                      </span>
                    </span>,
                    'None',
                    <Colors key="g" list={['bare']} />,
                  ],
                },
                {
                  key: 'three',
                  cells: ['Three wires and ground, such as 10/3', <Colors key="h" list={['black', 'red']} />, <Colors key="n" list={['white']} />, <Colors key="g" list={['bare']} />],
                },
              ]}
            />
            <SourceLine domains={[NM_DOMAIN, CODE, VOLTS]} />
            <p className={P}>
              An appliance that also needs <V v={PLACE_VOLTS.v240.ground} />, for a clock, a light or a motor, takes the cable with the neutral. The{' '}
              <Link href="/calculators/dryer-calculator" className={LINK}>
                dryer calculator
              </Link>{' '}
              and the{' '}
              <Link href="/calculators/range-calculator" className={LINK}>
                range calculator
              </Link>{' '}
              size it.
            </p>
          </section>

          <section aria-labelledby="three-phase" className="space-y-5">
            <h2 id="three-phase" className={H2} data-src={PHASE}>
              3-phase wire color code
            </h2>
            <p className={P} data-src={OWNERS}>
              <strong>Black, red and blue at <Sys s="120/208" />; brown, orange and yellow at <Sys s="277/480" />,</strong> read as phases A, B and C. The neutral is white at the lower voltage and gray at the higher one. The
              ground is green at both.
            </p>
            <TextTable
              id="phase-colors"
              src={OWNERS}
              caption="Hot and neutral colors by voltage, as custom has them"
              columns={['System', 'Phase A', 'Phase B', 'Phase C', 'Neutral']}
              rows={SYSTEM_ROWS.map((r) => ({
                key: r.id,
                src: VOLTS,
                cells: [
                  <span key="s">
                    {r.name}
                    {' '}
                    <span className="block text-[14px] font-normal text-cut-muted">{r.where}</span>
                  </span>,
                  ...r.phases.map((c, i) => (c ? <Colors key={i} list={[c]} /> : '–')),
                  <Colors key="n" list={[r.neutral]} />,
                ],
              }))}
            />
            <SourceLine domains={[OWNERS, VOLTS]} />
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={PHASE}>
                <strong>The NEC names no phase colors.</strong> Where a building has more than one voltage, it wants every hot wire marked by phase and system at each connection, by color, tape or tag
                (<Ref s="210.5(C)(1)" />; <Ref s="215.12(C)" /> for feeders).
              </li>
              <li data-src={PHASE}>
                <strong>The key is on the panel.</strong> The same rule has the meaning of the colors posted there or kept at hand, and a label may not be handwritten. Read it before you read the wires.
              </li>
              <li data-src={HIGH}>
                <strong>Orange has two meanings.</strong> At <Sys s="277/480" /> it is phase B by custom. On a <Sys s="120/240" /> delta system it is the high leg, the only hot wire of an ac system whose color the code names (110.15).
              </li>
              <li data-src={VOLTS}>
                <strong>The high leg is no place for <V v={PLACE_VOLTS.delta.ground} /> equipment.</strong> It has <Val v={HIGH_LEG_VOLTS} unit="V" src={HIGH_LEG_CALC} format={{ fixed: 0 }} /> to the neutral, where the other two hot wires
                have <V v={PLACE_VOLTS.delta.ground} />.
              </li>
            </ul>
            <ChartPicture id="3-phase-wire-color-code-chart" />
            <p className={P}>
              How the systems differ is in{' '}
              <Link href="/guides/single-vs-three-phase" className={LINK}>
                single-phase vs three-phase power
              </Link>
              ; the{' '}
              <Link href="/calculators/three-phase-calculator" className={LINK}>
                three-phase calculator
              </Link>{' '}
              works out their amps.
            </p>
          </section>

          <section aria-labelledby="owners" className="space-y-5">
            <h2 id="owners" className={H2}>
              Who decides the hot colors
            </h2>
            <p className={P} data-src={OWNERS}>
              The city or the building&apos;s owner, if they have put it in writing. We read seven such rules. <strong>{COUNT_WORDS[FOLLOW_208]} of the seven use black, red and blue at <Sys s="120/208" />, and{' '}
              {COUNT_WORDS[FOLLOW_480].toLowerCase()} use brown, orange and yellow at <Sys s="277/480" />.</strong>
            </p>
            <TextTable
              id="owner-colors"
              src={OWNERS}
              caption="Colors of phases A, B and C in seven sets of rules"
              columns={['Whose rule', '120/208 V', '277/480 V', 'Neutrals', 'High leg']}
              rows={PHASE_OWNERS.map((o) => ({
                key: o.id,
                cells: [
                  <span key="o">
                    <a href={o.url} className={LINK}>
                      {o.name}
                    </a>
                    {' '}
                    <span className="block text-[14px] font-normal text-cut-muted">{o.kind === 'city' ? 'law in the city' : 'its own buildings'}
                      {!o.y208.ordered && ', names no phase'}
                    </span>
                  </span>,
                  phaseList(o.y208),
                  phaseList(o.y480),
                  o.y208.neutral && o.y480.neutral ? `${NEUTRAL_NAME[o.y208.neutral]}, ${NEUTRAL_NAME[o.y480.neutral]}` : 'not named',
                  o.high ? <Colors key="h" list={[o.high]} /> : 'not named',
                ],
              }))}
            />
            <SourceLine domains={[OWNERS]} />
            <p className={P} data-src={OWNERS}>
              <strong>In the hospitals of the University of Michigan the custom is turned around.</strong> A brown wire there has <V v={PLACE_VOLTS.y208.ground} /> to ground and a black one{' '}
              <V v={PLACE_VOLTS.y480.ground} />. The rest of the same campus follows the custom.
            </p>
            <p className={P} data-src={OSHA_COLOR_DOMAIN}>
              OSHA doesn&apos;t settle it either. Its rule asks that the neutral and the ground can each be told from every other wire, and names no color (<Ref s="29 CFR 1910.304(a)(1)" />).
            </p>
          </section>

          <section aria-labelledby="tape" className="space-y-5">
            <h2 id="tape" className={H2}>
              When tape counts
            </h2>
            <p className={P} data-src={CODE}>
              Can you wrap white tape around a black wire and call it the neutral? <strong>From <Size s={MARKED_AT_ENDS} /> up, yes. Up to <Size s={COLORED_THROUGH} />, no:</strong> those wires have to wear
              the color along their whole length (200.6, 250.119).
            </p>
            <Figure
              caption={
                <>
                  <span data-src={CODE}>A neutral and a ground wire of each size, to scale. The larger ones may be black with white or green tape around them wherever they end.</span>
                  <SourceLine domains={[CODE, THHN]} />
                </>
              }
            >
              <TapeOrColor />
            </Figure>
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={CODE}>
                <strong>Inside a cable the size doesn&apos;t matter.</strong> A white wire may be taped to be hot, and an insulated one stripped or taped green to be the ground (<Ref s="200.7(C)(1)" />, <Ref s="250.119(C)" />).
              </li>
              <li data-src={CODE}>
                <strong>Green stays green.</strong> No tape turns a green wire into a hot or a neutral (<Ref s="250.119(A)" />).
              </li>
              <li data-src={CODE}>
                <strong>Three white stripes also make a neutral,</strong> on insulation of any color but green, if they run the whole length.
              </li>
              <li>
                <strong>How thick the ground has to be</strong> is a matter of the breaker, not of the color: the{' '}
                <Link href="/calculators/ground-wire-calculator" className={LINK}>
                  ground wire calculator
                </Link>{' '}
                looks it up.
              </li>
            </ul>
          </section>

          <section aria-labelledby="cords" className="space-y-5">
            <h2 id="cords" className={H2}>
              Power cords and dc
            </h2>
            <TextTable
              id="cord-colors"
              src={CORD}
              caption="Wire colors in a power cord"
              columns={['Wire', 'American cord', 'Imported appliance']}
              rows={[
                { key: 'hot', src: NIOSH_DOMAIN, cells: ['Hot', <Colors key="a" list={['black']} />, <Colors key="b" list={['brown']} />] },
                { key: 'neutral', cells: ['Neutral', <Colors key="a" list={['white']} />, <Colors key="b" list={['light-blue']} names={['blue']} />] },
                { key: 'ground', cells: ['Ground', <Colors key="a" list={['green']} />, <Colors key="b" list={['green-yellow']} names={['green with yellow']} />] },
              ]}
            />
            <SourceLine domains={[CORD, NIOSH_DOMAIN, CORD_COLOR_DOMAIN]} />
            <div className={LOOK_PAIR}>
              <p className={P} data-src={CORD_COLOR_DOMAIN}>
                <strong>Blue changes sides.</strong> In a cord it is the neutral: British appliances have come with brown, blue and green-and-yellow leads since {CORD_COLORS_SINCE}, and the NEC accepts a
                light blue neutral in cords sold with appliances (<Ref s="400.22(C)" />). In a panel, blue is a hot wire.
              </p>
              <p className={P} data-src={CORD}>
                <strong>Flat lamp cord often has one color for both wires,</strong> and that color may be green: such a cord has no ground (400.23). Feel the outside. The side with ridges, a groove or a
                white stripe is the neutral, the smooth one is hot (<Ref s="400.22(F)" />). Treat the green wires of a light string as hot too.
              </p>
              <p className={P} data-src={PHASE}>
                <strong>On dc, red is positive and black is negative.</strong> The NEC says so for branch circuits over <V v={DC_POLARITY.overVolts} src={PHASE} /> and wires up to{' '}
                <Size s={DC_POLARITY.maxAwg} />, unless the wire carries a red or black stripe or is printed + or − ({DC_POLARITY.ref}).
              </p>
              <p className={P} data-src={PHASE}>
                <strong>House current has no plus or minus.</strong> It changes direction all the time, so there black isn&apos;t negative. It is hot.
              </p>
            </div>
          </section>

          <section aria-labelledby="nec-2026" className="space-y-5">
            <h2 id="nec-2026" className={H2}>
              What the 2026 NEC changes
            </h2>
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={HIGH}>
                <strong>The high leg has to be orange.</strong> Through the 2023 edition another mark would do. Now orange must be visible at every splice and termination (110.15).
              </li>
              <li data-src={NEC_2026}>
                <strong>A neutral may carry one colored stripe,</strong> in any color but green, to show which circuit it belongs to ({NEUTRAL_2026.stripeRef}).
              </li>
              <li data-src={CODE}>
                <strong>Two sections move.</strong> {NEUTRAL_2026.from[0]} is now {NEUTRAL_2026.to[0]}, and {NEUTRAL_2026.from[1]} is {NEUTRAL_2026.to[1]}. This page uses the 2023 numbers.
              </li>
              <li>
                <strong>Which edition counts</strong> depends on where the building stands. See the{' '}
                <Link href="/guides/nec-code-compliance" className={LINK}>
                  NEC edition by state
                </Link>
                .
              </li>
            </ul>
            <SourceLine domains={[HIGH, NEC_2026]} />
          </section>

          <section aria-labelledby="faq" className="space-y-5">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className={clsx(LOOK_PAIR, '!gap-y-8')}>
              <Question q="What are the black, red, white and green wires?" src={NIOSH_DOMAIN}>
                Black and red are hot, white is the neutral, and green or bare is the ground. An ordinary 120 V circuit has the same wires without the red one.
              </Question>
              <Question q="What color is the hot wire?" src={NIOSH_DOMAIN}>
                Black as a rule, then red, and blue in conduit. Any color but white, gray and green may be hot, and a cable&apos;s white wire can be hot too.
              </Question>
              <Question q="What color is the neutral wire?" src={CODE}>
                White or gray. In the cord of an imported appliance, light blue.
              </Question>
              <Question q="What color is the ground wire?" src={CODE}>
                Green, green with yellow stripes, or bare copper. In house wiring the code keeps green for it alone. A two-wire cord, though, may be green all over and have no ground.
              </Question>
              <Question q="Which wire is hot when both are the same color?" src={CORD}>
                On a lamp cord, the smooth side. The side with ridges, a groove or a stripe is the neutral. On two black wires in a box, only a tester can tell.
              </Question>
              <Question q="What is the red wire in a light switch?" src={SWITCH_DOMAIN}>
                Usually one of the two travelers between two switches for the same light. It is a hot wire, like every insulated wire on a switch.
              </Question>
              <Question q="Is the black wire positive or negative?" src={PHASE}>
                Neither in house wiring, which is ac: it is the hot wire. On dc, black is the negative one and red the positive.
              </Question>
              <Question q="What is a black wire with a white stripe?" src={CODE}>
                On a flat cord, the neutral. In building wire a neutral needs three white stripes (200.6(A)), so treat a wire with one stripe as hot.
              </Question>
              <Question q="What is a white wire with a red or black stripe?" src={NM_DOMAIN}>
                A neutral that has to be told from another one. Cable 14/2/2, which holds two circuits, has a white neutral for the first and a white one with a red stripe for the second.
              </Question>
              <Question q="What is a yellow wire for?" src={OWNERS}>
                It is hot: phase C at <Sys s="277/480" />, or a wire someone pulled through conduit. A yellow cable is another thing, an <span className="whitespace-nowrap">NM-B</span> cable with 12 AWG wires in it.
              </Question>
              <Question q="Which color is L and which is N?" src={CORD_COLOR_DOMAIN}>
                L is the live or hot wire: black in American cords, brown in imported ones. N is the neutral: white or blue. The ground is green, or green and yellow.
              </Question>
              <Question q="What color wires does a 480 V panel have?" src={OWNERS}>
                By custom brown, orange and yellow, with a gray neutral and a green ground. The panel&apos;s own label decides.
              </Question>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[
                CODE,
                PHASE,
                HIGH,
                CORD,
                NEC_2026,
                OWNERS,
                OSHA_COLOR_DOMAIN,
                NIOSH_DOMAIN,
                TEST_DOMAIN,
                SWITCH_DOMAIN,
                JACKET_DOMAIN,
                NM_DOMAIN,
                CERROWIRE_DOMAIN,
                CORD_COLOR_DOMAIN,
                VOLTS,
                AMPS,
                CABLE_RULE,
                THHN,
                EMT,
              ]}
              hrefs={{ [OWNERS]: '#owner-colors' }}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              Colors tell what a wire should be. Work on fixed wiring is for a qualified person in many places; ask your building department. NFPA 70®, National Electrical Code® and NEC® are registered
              trademarks of the National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA. Romex® is a brand of Southwire.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}

function Question({ q, src, children }: { q: string; src: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className={H3} data-src={src}>
        {q}
      </h3>
      <p className={P} data-src={src}>
        {children}
      </p>
    </div>
  );
}
