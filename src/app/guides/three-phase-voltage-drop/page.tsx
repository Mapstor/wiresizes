import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { Byline } from '@/components/content/Byline';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { PhaseDropsDiagram } from '@/components/look/FormulaCharts';
import { FormulaText } from '@/components/look/FormulaText';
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
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { decimalsAtSig } from '@/lib/calculations/format';
import { ENGINE_ID, NEC_SIG, asShown } from '@/lib/calculations/nec-voltage-drop';
import type { NecDrop } from '@/lib/calculations/nec-voltage-drop';
import { ENGINE_ID as POWER_ENGINE } from '@/lib/calculations/power';
import { articleDates } from '@/lib/page-dates';
import {
  AT_208,
  AT_208_FIT,
  COMPARED,
  COMPARE_KW,
  FEEDER,
  FEEDER_FAR,
  FEEDER_HP,
  FEEDER_LINE_V,
  LIGHTING,
  MOTOR_PF,
  MOTOR_ROWS,
} from '@/lib/three-phase-page';
import { MOTOR_CONDUCTOR } from '@/lib/verified/nec-2017-rules';
import { table31016 } from '@/lib/verified/nec-310-16';
import { NOTES, rulePct } from '@/lib/verified/nec-voltage-drop-rules';

// /guides/three-phase-voltage-drop (WSZ-052, moved from voltagedropcalculator.org/blog/3-phase-voltage-drop-calculation/
// and rebuilt): the √3 formula, where √3 comes from, a motor feeder and a 208 V load worked through, and how far a motor's
// conductors run before the drop asks for more than 430.22 does. Numbers from src/lib/three-phase-page.ts.
const ROUTE = '/guides/three-phase-voltage-drop';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Three-Phase Voltage Drop: Formula and Worked Examples';
const DESCRIPTION =
  'Three-phase voltage drop is √3 × I × Z × L ÷ 1,000. Why √3, two circuits worked through, and how far motor wire runs before the drop decides its size.';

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
    images: ['/opengraph-image'],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const CALC = `calc:${ENGINE_ID}`;
const PCALC = `calc:${POWER_ENGINE}`;
const TABLES = 'nec-ch9-t8-t9';
const NOTE_BRANCH = 'nec-210-19-note';
const NOTE = 'nec-continuous-load';
const RULES_2017 = 'nec-2017-vd-rules';
const FLC = 'nec-430-flc';
const RULE_125 = MOTOR_CONDUCTOR.domain;
const AMP = 'nec-310-16';
const SMALL = 'nec-240-4-d';
const TERM = 'nec-110-14c';
const VOLTS = 'us-nominal-voltages';
const MIT = 'mit-polyphase-networks';
const EIA = 'eia-power-glossary';
const DOE = 'doe-motor-load-efficiency';
const SIG = { sig: NEC_SIG };

const TOC: ([string, string] | [string, string, string])[] = [
  ['formula', 'The formula'],
  ['root3', 'Why √3', CALC],
  ['motor', 'A 480 V motor feeder', VOLTS],
  ['load', 'A 208 V load, power factor unknown', VOLTS],
  ['distance', 'How far motor wire can run'],
  ['compare', 'Three-phase against single-phase'],
  ['voltage', 'Which voltage to divide by'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Three-Phase Voltage Drop', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

const V = ({ r }: { r: NecDrop }) => <Val v={r.vdVolts} unit="V" src={CALC} format={SIG} />;
const Pct = ({ r }: { r: NecDrop }) => <Val v={r.vdPct} unit="%" src={CALC} format={SIG} />;

/** "√3 × 34 × 0.697 × 300 ÷ 1,000 = 12.3 V", ≈ where the rounded factors give another figure. */
function Sum({ r }: { r: NecDrop }): ReactNode {
  const { circuit, amps, lengthFt } = r.input;
  const factor = circuit === 'three' ? Math.sqrt(3) : 2;
  const same = asShown((factor * amps * asShown(r.z) * lengthFt) / 1000) === asShown(r.vdVolts);
  return (
    <>
      {circuit === 'three' ? '√3' : <Num v={2} src={CALC} />} × <Num v={amps} src={CALC} /> × <Num v={r.z} src={CALC} format={SIG} /> × <Num v={lengthFt} src={CALC} /> ÷ 1,000{' '}
      {same ? '=' : '≈'} <V r={r} />
    </>
  );
}

const FEEDER_AMPACITY = table31016(FEEDER.input.size, 'cu_75') as number;
const NEEDED_A = (MOTOR_CONDUCTOR.pct / 100) * FEEDER.input.amps;
const FIRST = MOTOR_ROWS[0];
const reaches480 = MOTOR_ROWS.map((r) => r.at480.reachFt);
const reaches208 = MOTOR_ROWS.map((r) => r.at208.reachFt);

export default function ThreePhaseVoltageDropPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Three-Phase Voltage Drop" sub="The √3 formula, worked for motors and feeders" joiner=": " src={CALC} />
        </header>

        <div className="mt-7 grid gap-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-12">
          <div className="space-y-5">
            <p className={LOOK_LEAD} data-src={CALC}>
              <strong>Between two lines, a three-phase circuit loses √3 × current × impedance × length ÷ 1,000.</strong> That gives volts, with the
              impedance in ohms per 1,000 ft of one wire and the length one way.
            </p>
            <p className={P} data-src={CALC}>
              A <Num v={Number(FEEDER_HP)} src={FLC} /> hp motor on <Val v={FEEDER.input.volts} unit="V" src={VOLTS} />,{' '}
              <Val v={FEEDER.input.lengthFt} unit="ft" src={CALC} /> from its panel on <Size s={FEEDER.input.size} /> copper, loses <V r={FEEDER} />:{' '}
              <Pct r={FEEDER} /> of the supply.
            </p>
            <p className={P}>
              For your own run, the{' '}
              <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                voltage drop calculator
              </Link>{' '}
              takes three-phase circuits in copper and aluminum, any conduit and up to six sets in parallel.
            </p>
          </div>
          <Figure
            caption={
              <>
                <span data-src={CALC}>
                  That motor&apos;s feeder. Each line loses <Val v={FEEDER_LINE_V} unit="V" src={CALC} format={SIG} />. The two drops are a third of a
                  cycle apart, so as arrows they stand <Num v={120} src={CALC} />° apart, and the distance between their tips is √3 times as long.
                </span>
                <SourceLine domains={[TABLES, FLC]} />
              </>
            }
          >
            <PhaseDropsDiagram />
          </Figure>
        </div>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="formula" className="space-y-4">
            <h2 id="formula" className={H2}>
              The formula
            </h2>
            <dl className="max-w-[40rem] border-t-2 border-ink" data-src={CALC}>
              {[
                { name: 'Between two lines', f: 'VD = √3 × I × Z × L ÷ 1,000' },
                { name: 'From a line to neutral', f: 'VD = I × Z × L ÷ 1,000' },
                { name: 'Impedance', f: 'Z = R × PF + X × sin(arccos PF)' },
                { name: 'As a percent', f: 'VD % = 100 × VD ÷ line-to-line voltage' },
              ].map((row) => (
                <div key={row.name} className="grid gap-x-6 gap-y-0.5 border-b border-cut-rule py-2.5 sm:grid-cols-[13rem_minmax(0,1fr)]">
                  <dt className="text-[15px] font-semibold text-ink">{row.name}</dt>
                  <dd className="font-figures text-[15px] text-ink sm:text-[16px]">
                    <FormulaText t={row.f} />
                  </dd>
                </div>
              ))}
            </dl>
            <SourceLine domains={[TABLES]} />
            <p className={P} data-src={TABLES}>
              I is the current in each line, L the one-way length in feet. R and X, the resistance and reactance of one wire in ohms per 1,000 ft, are in
              NEC Chapter 9 Table 9, by size and conduit. PF is the load&apos;s power factor. When you don&apos;t know it, take Z = √(R² + X²), the most
              it can be.
            </p>
            <p className={P}>
              The{' '}
              <Link href="/guides/voltage-drop-formula" className={LINK}>
                voltage drop formula
              </Link>{' '}
              guide has the DC and single-phase versions and the steps by hand.
            </p>
          </section>

          <section aria-labelledby="root3" className="space-y-4">
            <h2 id="root3" className={H2} data-src={CALC}>
              Why √3
            </h2>
            <p className={P} data-src={MIT}>
              In a balanced three-phase circuit the three line currents are equal and a third of a cycle apart, and so are the drops they cause. The
              voltage between two lines falls by the difference of the two lines&apos; drops.
            </p>
            <p className={P} data-src={CALC}>
              Two equal quantities <Num v={120} src={CALC} />° apart differ by √3 times either one, about <Num v={Math.sqrt(3)} src={CALC} format={{ fixed: 3 }} />. On the
              motor feeder that turns <Val v={FEEDER_LINE_V} unit="V" src={CALC} format={SIG} /> per line into <V r={FEEDER} /> between lines.
            </p>
            <p className={P} data-src={CALC}>
              A single-phase circuit has two wires that carry the same current out and back, so their drops add up and the factor is{' '}
              <Num v={2} src={CALC} />.
            </p>
          </section>

          <section aria-labelledby="motor" className="space-y-4">
            <h2 id="motor" className={H2}>
              A <Val v={480} unit="V" src={VOLTS} /> motor feeder
            </h2>
            <p className={P} data-src={CALC}>
              A <Num v={Number(FEEDER_HP)} src={FLC} /> hp, <Val v={460} unit="V" src={FLC} /> motor stands <Val v={FEEDER.input.lengthFt} unit="ft" src={CALC} /> from its panel on a{' '}
              <Val v={480} unit="V" src={VOLTS} /> system, wired in steel conduit. Its power factor is taken as <Num v={MOTOR_PF} src={CALC} />.
            </p>
            <ul className="max-w-[40rem] border-y-2 border-ink">
              {[
                {
                  key: 'flc',
                  name: 'Current',
                  body: (
                    <span data-src={FLC}>
                      Table 430.250 gives <Val v={FEEDER.input.amps} unit="A" src={FLC} /> in its <Val v={460} unit="V" src={FLC} /> column, which covers systems of 440 to 480 V. The
                      code sizes motor circuits from this table, not from the nameplate (430.6(A)).
                    </span>
                  ),
                },
                {
                  key: 'size',
                  name: 'Wire for the current',
                  body: (
                    <span data-src={RULE_125}>
                      At least <Val v={MOTOR_CONDUCTOR.pct} unit="%" src={RULE_125} /> of that (430.22, 2017 edition): <Val v={NEEDED_A} unit="A" src={CALC} format={{ fixed: 1 }} />.{' '}
                      <Size s={FEEDER.input.size} /> copper carries <Val v={FEEDER_AMPACITY} unit="A" src={AMP} /> at <Val v={75} unit="°C" src={AMP} />.
                    </span>
                  ),
                },
                {
                  key: 'z',
                  name: 'Impedance',
                  body: (
                    <span data-src={CALC}>
                      <Num v={FEEDER.r} src={TABLES} /> × <Num v={MOTOR_PF} src={CALC} /> + <Num v={FEEDER.x} src={TABLES} format={{ fixed: 3 }} /> ×{' '}
                      <Num v={Math.sin(Math.acos(MOTOR_PF))} src={CALC} format={{ fixed: 3 }} /> = <Val v={FEEDER.z} unit="Ω" src={CALC} format={SIG} /> per 1,000 ft, in steel conduit.
                    </span>
                  ),
                },
                {
                  key: 'vd',
                  name: 'Drop',
                  body: (
                    <span data-src={CALC}>
                      <Sum r={FEEDER} />, or{' '}
                      <strong>
                        <Pct r={FEEDER} />
                      </strong>{' '}
                      of <Val v={FEEDER.input.volts} unit="V" src={VOLTS} />. The motor gets{' '}
                      <Val v={FEEDER.loadVolts} unit="V" src={CALC} format={{ fixed: decimalsAtSig(FEEDER.vdVolts, NEC_SIG) }} />.
                    </span>
                  ),
                },
              ].map((row) => (
                <li key={row.key} className="grid gap-x-6 gap-y-0.5 border-b border-cut-rule py-3 last:border-b-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <h3 className="font-display text-[15px] font-semibold leading-[1.6] text-ink">{row.name}</h3>
                  <p className="text-[16.5px] leading-[1.55] text-ink">{row.body}</p>
                </li>
              ))}
            </ul>
            <SourceLine domains={[FLC, RULE_125, AMP, TABLES]} />
            <p className={P} data-src={CALC}>
              So the wire the current asks for also keeps the drop within <Val v={NOTES.onePct} unit="%" src={NOTE} />. Move the motor out to{' '}
              <Val v={FEEDER_FAR.input.lengthFt} unit="ft" src={CALC} /> and it no longer does: that takes <Size s={FEEDER_FAR.input.size} />, which drops{' '}
              <Pct r={FEEDER_FAR} />.
            </p>
          </section>

          <section aria-labelledby="load" className="space-y-4">
            <h2 id="load" className={H2}>
              A <Val v={208} unit="V" src={VOLTS} /> load, power factor unknown
            </h2>
            <p className={P} data-src={CALC}>
              A load draws <Val v={AT_208.input.amps} unit="A" src={CALC} /> on <Val v={208} unit="V" src={VOLTS} />,{' '}
              <Val v={AT_208.input.lengthFt} unit="ft" src={CALC} /> from the panel in PVC conduit. Without its power factor, use the largest impedance:
              √(<Num v={AT_208.r} src={TABLES} />² + <Num v={AT_208.x} src={TABLES} format={{ fixed: 3 }} />²) = <Val v={AT_208.z} unit="Ω" src={CALC} format={SIG} /> per 1,000 ft for{' '}
              <Size s={AT_208.input.size} /> copper.
            </p>
            <p className={P} data-src={CALC}>
              The drop is <Sum r={AT_208} />, <strong><Pct r={AT_208} /></strong> of the supply. One size up, <Size s={AT_208_FIT.input.size} />, brings it to{' '}
              <V r={AT_208_FIT} />, <Pct r={AT_208_FIT} />. At <Val v={208} unit="V" src={VOLTS} /> the same volts are more than twice the share they are at{' '}
              <Val v={480} unit="V" src={VOLTS} />, so these runs reach <Val v={NOTES.onePct} unit="%" src={NOTE} /> sooner.
            </p>
          </section>

          <section aria-labelledby="distance" className="space-y-5">
            <h2 id="distance" className={H2}>
              How far motor wire can run
            </h2>
            <p className={P} data-src={CALC}>
              A motor&apos;s wire has two jobs: carry <Val v={MOTOR_CONDUCTOR.pct} unit="%" src={RULE_125} /> of the full-load current and keep the drop
              within your target. Up to some distance the first job sets the size. The table gives that distance for common motors:{' '}
              <strong>
                on <Val v={480} unit="V" src={VOLTS} /> the wire sized for the current runs{' '}
                <Val v={Math.min(...reaches480)} unit="ft" src={CALC} /> or more before the drop passes <Val v={NOTES.onePct} unit="%" src={NOTE} />
              </strong>
              ; on <Val v={208} unit="V" src={VOLTS} /> it can be as little as <Val v={Math.min(...reaches208)} unit="ft" src={CALC} />.
            </p>
            <DataTable
              id="motor-runs"
              variant="ruled"
              dense
              src={CALC}
              caption={`Copper for a three-phase motor by its full-load current, and the one-way run in feet at which that wire reaches a ${NOTES.onePct} % drop`}
            >
              <thead>
                <tr>
                  <th scope="col" rowSpan={2} className={clsx(RTH, RSTICKY_TH)}>
                    Motor, hp
                  </th>
                  <th scope="colgroup" colSpan={3} className={clsx(RTH, '!text-center')}>
                    <Val v={480} unit="V" src={VOLTS} /> system
                  </th>
                  <th scope="colgroup" colSpan={3} className={clsx(RTH, '!text-center')}>
                    <Val v={208} unit="V" src={VOLTS} /> system
                  </th>
                </tr>
                <tr>
                  {['a', 'b'].flatMap((k) => [
                    <th key={`${k}-a`} scope="col" className={clsx(RTH, '!min-w-0')}>
                      Amps
                    </th>,
                    <th key={`${k}-s`} scope="col" className={clsx(RTH, '!min-w-0')}>
                      Copper
                    </th>,
                    <th key={`${k}-f`} scope="col" className={clsx(RTH, '!min-w-0')}>
                      Feet
                    </th>,
                  ])}
                </tr>
              </thead>
              <tbody>
                {MOTOR_ROWS.map((row) => (
                  <tr key={row.hp}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Num v={Number(row.hp)} src={FLC} />
                    </th>
                    {[row.at480, row.at208].flatMap((m, i) => [
                      <td key={`${i}-a`} className={RTD}>
                        <Num v={m.amps} src={FLC} />
                      </td>,
                      <td key={`${i}-s`} className={RTD}>
                        <span data-size={m.size}>{m.size}</span>
                      </td>,
                      <td key={`${i}-f`} className={RTD}>
                        <Num v={m.reachFt} src={CALC} />
                      </td>,
                    ])}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[FLC, RULE_125, AMP, TABLES]} />
            <p className={P} data-src={CALC}>
              Amps are the full-load currents of Table 430.250. Copper is the smallest size whose <Val v={75} unit="°C" src={AMP} /> ampacity carries{' '}
              <Val v={MOTOR_CONDUCTOR.pct} unit="%" src={RULE_125} /> of them, before any correction for heat or bundling. Feet is for steel conduit at a power factor of{' '}
              <Num v={MOTOR_PF} src={CALC} />. Beyond it, go up a size: a <Num v={Number(FIRST.hp)} src={FLC} /> hp motor on{' '}
              <Val v={208} unit="V" src={VOLTS} /> outgrows its <Size s={FIRST.at208.size} /> after <Val v={FIRST.at208.reachFt} unit="ft" src={CALC} />.
            </p>
            <p className={P} data-src={RULES_2017}>
              A motor draws far more than this while it starts, and the drop grows with it. The NEC puts a limit on that only for fire pumps:{' '}
              <Val v={rulePct('fire-pump-start-2017', 'total_pct')} unit="%" src={RULES_2017} /> at the controller (695.7, 2017 edition). The{' '}
              <Link href="/calculators/horsepower-to-amps-calculator" className={LINK}>
                horsepower to amps calculator
              </Link>{' '}
              has the current of every motor in the tables.
            </p>
          </section>

          <section aria-labelledby="compare" className="space-y-5">
            <h2 id="compare" className={H2}>
              Three-phase against single-phase
            </h2>
            <p className={P} data-src={CALC}>
              With the same current on the same wire, three-phase drops <Num v={Math.sqrt(3) / 2} src={CALC} format={{ fixed: 3 }} /> times as much, because √3 takes the place of{' '}
              <Num v={2} src={CALC} />. With the same power it does better still: each line carries less, and{' '}
              <strong>the drop in volts is half</strong>.
            </p>
            <DataTable
              id="compare-table"
              variant="ruled"
              dense
              wrapLabels
              src={CALC}
              caption={
                <>
                  <span data-src={CALC}>
                    <Val v={COMPARED.single.input.lengthFt} unit="ft" src={CALC} /> of <Size s={COMPARED.single.input.size} /> copper on{' '}
                    <Val v={COMPARED.single.input.volts} unit="V" src={CALC} />, in PVC conduit at a power factor of <Num v={1} src={CALC} />
                  </span>
                </>
              }
              className="max-w-[40rem]"
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Circuit
                  </th>
                  <th scope="col" className={RTH}>
                    Current
                  </th>
                  <th scope="col" className={RTH}>
                    Drop
                  </th>
                  <th scope="col" className={RTH}>
                    Of the supply
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  { key: 'single', name: <>Single-phase, <Num v={COMPARE_KW} src={PCALC} /> kW</>, r: COMPARED.single },
                  { key: 'amps', name: 'Three-phase, same current', r: COMPARED.sameAmps },
                  { key: 'power', name: <>Three-phase, <Num v={COMPARE_KW} src={PCALC} /> kW</>, r: COMPARED.samePower },
                ].map((row) => (
                  <tr key={row.key}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!font-display')}>
                      {row.name}
                    </th>
                    <td className={RTD}>
                      <Val v={row.r.input.amps} unit="A" src={PCALC} format={{ fixed: 1 }} />
                    </td>
                    <td className={RTD}>
                      <V r={row.r} />
                    </td>
                    <td className={RTD}>
                      <Pct r={row.r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES, EIA, DOE]} />
            <p className={P}>
              What else sets the two apart, and where each is used, is in{' '}
              <Link href="/guides/single-vs-three-phase" className={LINK}>
                single-phase and three-phase power
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="voltage" className="space-y-4">
            <h2 id="voltage" className={H2}>
              Which voltage to divide by
            </h2>
            <p className={P} data-src={VOLTS}>
              Divide the drop between two lines by the line-to-line voltage: <Val v={480} unit="V" src={VOLTS} /> on a 480Y/277 V system,{' '}
              <Val v={208} unit="V" src={VOLTS} /> on 208Y/120 V. The drop from a line to neutral over the line-to-neutral voltage gives the same percent.
            </p>
            <p className={P} data-src={CALC}>
              <strong>Lighting on one line and the neutral is a single-phase circuit.</strong> On <Val v={277} unit="V" src={VOLTS} />,{' '}
              <Val v={LIGHTING.input.amps} unit="A" src={CALC} /> over <Val v={LIGHTING.input.lengthFt} unit="ft" src={CALC} /> of <Size s={LIGHTING.input.size} />{' '}
              copper drops <Sum r={LIGHTING} />, <Pct r={LIGHTING} /> of <Val v={277} unit="V" src={VOLTS} />, with <Num v={2} src={CALC} /> in place of √3.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>Do you double the length on three-phase?</h3>
              <p className={P} data-src={CALC}>
                No. L is the distance one way. The √3 already turns the drop along one wire into the drop between two lines.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Can I use the circular mil formula?</h3>
              <p className={P} data-src={CALC}>
                Yes, with √3 in place of <Num v={2} src={CALC} />: VD = √3 × K × I × L ÷ cmil. It leaves out reactance, so on the large wire of most three-phase
                feeders it{' '}
                <Link href="/guides/voltage-drop-formula#shortcut" className={LINK}>
                  comes out low
                </Link>
                .
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>What if the three phases don&apos;t carry the same current?</h3>
              <p className={P} data-src={CALC}>
                √3 holds for equal currents only. With unequal ones, take the highest line current and <Num v={2} src={CALC} /> in place of √3: that is the
                most two lines can lose.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>How much voltage drop is allowed on three-phase?</h3>
              <p className={P} data-src={NOTE_BRANCH}>
                The NEC suggests the same <Val v={NOTES.onePct} unit="%" src={NOTE_BRANCH} /> and <Val v={NOTES.totalPct} unit="%" src={NOTE_BRANCH} /> as for
                single-phase, as advice. The{' '}
                <Link href="/guides/nec-voltage-drop" className={LINK}>
                  NEC voltage drop
                </Link>{' '}
                guide lists the limits that bind.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[TABLES, FLC, RULE_125, AMP, SMALL, TERM, NOTE_BRANCH, NOTE, RULES_2017, VOLTS, MIT, EIA, DOE]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#ac-dc-impedance" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and how the calculated values are derived. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of
              the National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
