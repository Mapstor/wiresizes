import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { FormulaBoard } from '@/components/calculators/FormulaBoard';
import { Byline } from '@/components/content/Byline';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { PracticeLink } from '@/components/content/PracticeLink';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { ShortcutChart } from '@/components/look/FormulaCharts';
import { FormulaText } from '@/components/look/FormulaText';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import {
  LOOK_BYLINE,
  LOOK_BYLINE_LINK,
  LOOK_FORMULA,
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
import { ENGINE_ID, NEC_SIG, asShown } from '@/lib/calculations/nec-voltage-drop';
import type { NecDrop } from '@/lib/calculations/nec-voltage-drop';
import { ENGINE_ID as POWER_ENGINE } from '@/lib/calculations/power';
import { ENGINE_ID as RESISTANCE_ENGINE, REFERENCE_TEMP_C, atTemperature } from '@/lib/calculations/resistance';
import { articleDates } from '@/lib/page-dates';
import { NOTES } from '@/lib/verified/nec-voltage-drop-rules';
import { TABLE_8_TEMP_C } from '@/lib/verified/nec-ch9-table8';
import {
  DC,
  DC_FIT,
  HEATER,
  HEATER_FIT,
  HEATER_W,
  K,
  K_ROWS,
  K_WORST_PCT,
  MOTOR,
  MOTOR_ANY_PF,
  SHORTCUT_PF,
  SHORTCUT_ROWS,
  SOLVE,
  THREE,
  dropByK,
  shortcutLowPct,
} from '@/lib/voltage-formula-page';

// /guides/voltage-drop-formula (WSZ-052, moved from voltagedropcalculator.org/blog/voltage-drop-formula-explained/ and
// rebuilt): the formula with the reader's numbers in it, the steps by hand, the formula turned round for a size or a length,
// K worked out from Table 8, and where resistance × power factor falls short. Numbers from src/lib/voltage-formula-page.ts.
const ROUTE = '/guides/voltage-drop-formula';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Voltage Drop Formula: Single-Phase, Three-Phase and DC';
const DESCRIPTION =
  'VD = 2 × I × R × L ÷ 1,000, with √3 for three-phase. Put your own numbers in, follow the steps by hand, and solve it for the wire size or the length.';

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
const RCALC = `calc:${RESISTANCE_ENGINE}`;
const TABLES = 'nec-ch9-t8-t9';
const NOTE_BRANCH = 'nec-210-19-note';
const NOTE = 'nec-continuous-load';
const PHYSICS = 'doe-electrical-science';
const EIA = 'eia-power-glossary';
const RES = 'conductor-resistance-20c';
const AMP = 'nec-310-16';
const SMALL = 'nec-240-4-d';
const TERM = 'nec-110-14c';
const SIG = { sig: NEC_SIG };
/** How much less resistance copper has at 20 °C than at the tables' 75 °C, percent. */
const COOL_LESS = (1 - 1 / atTemperature(1, 'Cu', TABLE_8_TEMP_C)) * 100;

const TOC: ([string, string] | [string, string, string])[] = [
  ['letters', 'What the letters mean'],
  ['steps', 'How to calculate voltage drop'],
  ['dc', 'A 12 V example', CALC],
  ['ac', 'AC circuits: resistance and reactance'],
  ['solve', 'Solving for the wire size or the length'],
  ['k', 'The circular mil formula'],
  ['shortcut', 'Where resistance times power factor falls short'],
  ['measure', 'Checking the drop with a meter'],
  ['mistakes', 'Four ways to get it wrong'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Voltage Drop Formula', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

const V = ({ r }: { r: NecDrop }) => <Val v={r.vdVolts} unit="V" src={CALC} format={SIG} />;
const Pct = ({ r }: { r: NecDrop }) => <Val v={r.vdPct} unit="%" src={CALC} format={SIG} />;

/** One line of a worked sum: "2 × 20 × 2.00 × 100 ÷ 1,000 = 8.00 V", ≈ where the rounded factors give another figure. */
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

/** The formula in its versions, one to a line. */
function FormulaList({ rows }: { rows: { name: string; f: string }[] }) {
  return (
    <dl className="self-start border-t-2 border-ink" data-src={CALC}>
      {rows.map((row) => (
        <div key={row.name} className="grid grid-cols-[6.75rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-cut-rule py-2">
          <dt className="text-[15px] font-semibold text-ink">{row.name}</dt>
          <dd className="font-figures text-[14px] tracking-[-0.04em] text-ink sm:text-[16px] sm:tracking-normal">
            <FormulaText t={row.f} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-b border-cut-rule py-4 last:border-b-0">
      <span aria-hidden="true" className="font-display text-[30px] font-extrabold leading-none tracking-[-0.04em] text-ink" data-src={CALC}>
        {n}
      </span>
      <div className="space-y-1 text-[17px] leading-[1.6] text-ink">
        <h3 className="font-display text-[18px] font-bold leading-snug text-ink">{title}</h3>
        <div>{children}</div>
      </div>
    </li>
  );
}

export default function VoltageDropFormulaPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Voltage Drop Formula" sub="With your numbers in it" joiner=": " />
          <div className="mt-6 grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
            <p className={LOOK_LEAD} data-src={CALC}>
              <strong>
                The volts lost in a wire are <Num v={2} src={CALC} /> × current × resistance × length ÷ 1,000,
              </strong>{' '}
              with the resistance in ohms per 1,000 ft and the length one way. Three-phase circuits take √3 in place of{' '}
              <Num v={2} src={CALC} />.
            </p>
            <FormulaList
              rows={[
                { name: 'DC', f: 'VD = 2 × I × R × L ÷ 1,000' },
                { name: 'Single-phase', f: 'VD = 2 × I × Z × L ÷ 1,000' },
                { name: 'Three-phase', f: 'VD = √3 × I × Z × L ÷ 1,000' },
                { name: 'In percent', f: '100 × VD ÷ supply voltage' },
              ]}
            />
          </div>
        </header>

        <section aria-label="The formula with your numbers" className="mt-7 border-t-2 border-ink pt-6">
          <FormulaBoard />
          <SourceLine domains={[TABLES, AMP]} />
        </section>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="letters" className="space-y-4">
            <h2 id="letters" className={H2}>
              What the letters mean
            </h2>
            <dl className="max-w-[42rem] border-y-2 border-ink" data-src={CALC}>
              {[
                { name: 'VD', f: <>The drop, in volts.</> },
                { name: 'I', f: <>The current the load draws, in amperes.</> },
                { name: 'R', f: <>The resistance of one wire on DC, in ohms per 1,000 ft (NEC Chapter 9 Table 8).</> },
                { name: 'Z', f: <>Its impedance on AC, in ohms per 1,000 ft: R × PF + X × sin(arccos PF), with X the reactance and PF the load&apos;s power factor (Table 9).</> },
                { name: 'L', f: <>The length one way, in feet.</> },
                { name: '2 or √3', f: <>Two wires, out and back, or the three wires of a three-phase circuit.</> },
              ].map((row) => (
                <div key={row.name} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 border-b border-cut-rule py-2.5 last:border-b-0">
                  <dt className="font-display text-[18px] font-extrabold leading-snug text-ink">{row.name}</dt>
                  <dd className="text-[16.5px] leading-[1.5] text-ink">{row.f}</dd>
                </div>
              ))}
            </dl>
            <SourceLine domains={[TABLES]} />
            <p className={P} data-src={PHYSICS}>
              Behind it is Ohm&apos;s law, V = I × R. A wire is a resistance too, so the current through it uses up volts on the way, and what is
              left reaches the load.
            </p>
          </section>

          <section aria-labelledby="steps" className="space-y-4">
            <h2 id="steps" className={H2}>
              How to calculate voltage drop
            </h2>
            <p className={P} data-src={CALC}>
              The example is a <Val v={HEATER_W} unit="W" src={CALC} /> water heater on a <Val v={HEATER.input.volts} unit="V" src={CALC} /> circuit,{' '}
              <Val v={HEATER.input.lengthFt} unit="ft" src={CALC} /> from the panel, wired in <Size s={HEATER.input.size} /> copper in PVC conduit.
            </p>
            <ol className="max-w-[40rem] border-y-2 border-ink">
              <Step n={1} title="Measure the length one way">
                <p>
                  Follow the wire&apos;s route from the panel to the load, not the straight line: L ={' '}
                  <Val v={HEATER.input.lengthFt} unit="ft" src={CALC} />.
                </p>
              </Step>
              <Step n={2} title="Find the current">
                <p data-src={EIA}>
                  From the nameplate, or the watts divided by the volts: I = <Num v={HEATER_W} src={PCALC} /> ÷ <Num v={HEATER.input.volts} src={PCALC} /> ={' '}
                  <Val v={HEATER.input.amps} unit="A" src={PCALC} />.
                </p>
              </Step>
              <Step n={3} title="Look up the wire">
                <p data-src={TABLES}>
                  NEC Chapter 9 Table 9 gives <Size s={HEATER.input.size} /> copper in PVC conduit <Val v={HEATER.r} unit="Ω" src={TABLES} format={{ fixed: 1 }} /> per 1,000 ft. A
                  heater&apos;s power factor is <Num v={1} src={CALC} />, so its reactance drops out and Z = R.
                </p>
              </Step>
              <Step n={4} title="Multiply">
                <p data-src={CALC}>
                  VD = <Sum r={HEATER} />.
                </p>
              </Step>
              <Step n={5} title="Turn it into a percent">
                <p data-src={CALC}>
                  <Num v={100} src={CALC} /> × <Num v={HEATER.vdVolts} src={CALC} format={SIG} /> ÷ <Num v={HEATER.input.volts} src={CALC} /> ={' '}
                  <strong>
                    <Pct r={HEATER} />
                  </strong>
                  . Divide by the supply voltage, not by what is left at the load.
                </p>
              </Step>
              <Step n={6} title="Compare it with your target">
                <p data-src={NOTE_BRANCH}>
                  The NEC&apos;s informational notes suggest <Val v={NOTES.onePct} unit="%" src={NOTE_BRANCH} /> for a branch circuit and{' '}
                  <Val v={NOTES.totalPct} unit="%" src={NOTE_BRANCH} /> with its feeder.{' '}
                  <span data-src={CALC}>
                    This run is a little over, and the next size up, <Size s={HEATER_FIT.input.size} />, drops <V r={HEATER_FIT} />, <Pct r={HEATER_FIT} />.
                  </span>{' '}
                  Those notes are advice:{' '}
                  <Link href="/guides/nec-voltage-drop" className={LINK}>
                    where a limit does bind
                  </Link>
                  .
                </p>
              </Step>
            </ol>
            <p className={P}>
              To check that it sticks, do <PracticeLink topics={['drop']}>ten practice questions on voltage drop</PracticeLink>. Each one shows its working and what goes wrong in the other answers.
            </p>
          </section>

          <section aria-labelledby="dc" className="space-y-4">
            <h2 id="dc" className={H2}>
              A <Val v={12} unit="V" src={CALC} /> example
            </h2>
            <p className={P} data-src={TABLES}>
              DC has no reactance, so R comes straight from NEC Chapter 9 Table 8, for conductors at <Val v={TABLE_8_TEMP_C} unit="°C" src={TABLES} />.
            </p>
            <p className={P} data-src={CALC}>
              A load draws <Val v={DC.input.amps} unit="A" src={CALC} />, <Val v={DC.input.lengthFt} unit="ft" src={CALC} /> from a{' '}
              <Val v={DC.input.volts} unit="V" src={CALC} /> battery, on <Size s={DC.input.size} /> copper: <Sum r={DC} />, which is{' '}
              <strong>
                <Pct r={DC} />
              </strong>
              . At low voltage every volt is a large share of the supply. Staying within <Val v={NOTES.onePct} unit="%" src={NOTE} /> takes{' '}
              <Size s={DC_FIT.input.size} />, which drops <V r={DC_FIT} />.
            </p>
            <p className={P}>
              For battery, solar and lighting runs the{' '}
              <Link href="/calculators/low-voltage-calculator" className={LINK}>
                low voltage calculator
              </Link>{' '}
              picks the size from the drop you allow.
            </p>
          </section>

          <section aria-labelledby="ac" className="space-y-4">
            <h2 id="ac" className={H2}>
              AC circuits: resistance and reactance
            </h2>
            <p className={P} data-src={TABLES}>
              On AC a wire in conduit also has reactance, and how much it matters depends on the load&apos;s power factor. NEC Chapter 9 Table 9 lists both
              for each size and conduit, and its notes join them:
            </p>
            <p className={LOOK_FORMULA} data-src={TABLES}>
              Z = R × PF + X × sin(arccos PF)
            </p>
            <p className={P} data-src={CALC}>
              A <Val v={MOTOR.input.volts} unit="V" src={CALC} /> motor draws <Val v={MOTOR.input.amps} unit="A" src={CALC} /> at a power factor of{' '}
              <Num v={0.85} src={CALC} />, <Val v={MOTOR.input.lengthFt} unit="ft" src={CALC} /> from the panel, on <Size s={MOTOR.input.size} /> copper in
              steel conduit. Then Z = <Num v={MOTOR.r} src={TABLES} format={SIG} /> × <Num v={0.85} src={CALC} /> +{' '}
              <Num v={MOTOR.x} src={TABLES} format={{ fixed: 3 }} /> × <Num v={Math.sin(Math.acos(0.85))} src={CALC} format={{ fixed: 3 }} /> ={' '}
              <Val v={MOTOR.z} unit="Ω" src={CALC} format={SIG} />, and the drop is <Sum r={MOTOR} />, <Pct r={MOTOR} />.
            </p>
            <p className={P} data-src={CALC}>
              <strong>When you don&apos;t know the power factor,</strong> use Z = √(R² + X²), the largest value the formula can reach. The same motor then
              comes out at <V r={MOTOR_ANY_PF} />, <Pct r={MOTOR_ANY_PF} />.
            </p>
            <p className={P} data-src={TABLES}>
              Table 9 rounds to two figures, so for some sizes its AC resistance prints below Table 8&apos;s DC value, which can&apos;t be right. Take the
              larger of the two, as the examples here do.
            </p>
            <p className={P} data-src={CALC}>
              A balanced three-phase circuit works the same way with √3. A <Val v={THREE.input.volts} unit="V" src={CALC} /> feeder carrying{' '}
              <Val v={THREE.input.amps} unit="A" src={CALC} /> over <Val v={THREE.input.lengthFt} unit="ft" src={CALC} /> of <Size s={THREE.input.size} />{' '}
              copper in PVC, at the same power factor, drops <Sum r={THREE} />, <Pct r={THREE} />. The{' '}
              <Link href="/guides/three-phase-voltage-drop" className={LINK}>
                three-phase guide
              </Link>{' '}
              shows where √3 comes from and works motor circuits.
            </p>
          </section>

          <section aria-labelledby="solve" className="space-y-4">
            <h2 id="solve" className={H2}>
              Solving for the wire size or the length
            </h2>
            <p className={P} data-src={CALC}>
              Usually the drop is what you decide first. Take <Val v={SOLVE.amps} unit="A" src={CALC} /> over{' '}
              <Val v={SOLVE.lengthFt} unit="ft" src={CALC} /> on <Val v={SOLVE.volts} unit="V" src={CALC} />, with at most{' '}
              <Val v={NOTES.onePct} unit="%" src={NOTE} />, which is <Val v={SOLVE.allowed} unit="V" src={CALC} format={{ fixed: 1 }} />.
            </p>
            <div className="space-y-1.5">
              <h3 className={H3}>The wire size</h3>
              <p className={LOOK_FORMULA} data-src={CALC}>
                cmil = 2 × K × I × L ÷ VD
              </p>
              <p className={P} data-src={CALC}>
                K is <Num v={K.Cu.k} src={CALC} /> for copper and <Num v={K.Al.k} src={CALC} /> for aluminum (more on it below):{' '}
                <Num v={2} src={CALC} /> × <Num v={K.Cu.k} src={CALC} /> × <Num v={SOLVE.amps} src={CALC} /> × <Num v={SOLVE.lengthFt} src={CALC} /> ÷{' '}
                <Num v={SOLVE.allowed} src={CALC} format={{ fixed: 1 }} /> = <Val v={SOLVE.cmil} unit="cmil" src={CALC} format={{ fixed: 0 }} />. The first
                size with at least that area is{' '}
                <strong>
                  <Size s={SOLVE.size} />
                </strong>
                . Check it against the{' '}
                <Link href="/guides/nec-table-310-16" className={LINK}>
                  ampacity table
                </Link>{' '}
                too, since the drop says nothing about heat.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>The longest run</h3>
              <p className={LOOK_FORMULA} data-src={CALC}>
                L = 1,000 × VD ÷ (2 × I × Z)
              </p>
              <p className={P} data-src={CALC}>
                For <Size s="12" /> copper, 1,000 × <Num v={SOLVE.allowed} src={CALC} format={{ fixed: 1 }} /> ÷ (<Num v={2} src={CALC} /> ×{' '}
                <Num v={SOLVE.amps} src={CALC} /> × <Num v={SOLVE.rTwelve} src={TABLES} format={{ fixed: 1 }} />) ={' '}
                <Val v={SOLVE.reachTwelve} unit="ft" src={CALC} format={{ fixed: 0 }} /> one way. The{' '}
                <Link href="/guides/voltage-drop-chart" className={LINK}>
                  voltage drop chart
                </Link>{' '}
                has that length worked out for every size and current.
              </p>
            </div>
          </section>

          <section aria-labelledby="k" className="space-y-5">
            <h2 id="k" className={H2}>
              The circular mil formula
            </h2>
            <p className={LOOK_FORMULA} data-src={CALC}>
              VD = 2 × K × I × L ÷ cmil
            </p>
            <p className={P} data-src={CALC}>
              Many textbooks and exam guides use the wire&apos;s area instead of its resistance. K is the resistance of a conductor one circular mil in
              area and one foot long, so it is a table&apos;s resistance times the area, divided by 1,000. It is the same formula, written with the area.
            </p>
            <p className={P} data-src={CALC}>
              We worked K out for all <Num v={K.sizes} src={CALC} /> stranded sizes in NEC Chapter 9 Table 8. It stays between{' '}
              <Num v={K.Cu.min} src={CALC} format={{ fixed: 2 }} /> and <Num v={K.Cu.max} src={CALC} format={{ fixed: 2 }} /> for copper, and between{' '}
              <Num v={K.Al.min} src={CALC} format={{ fixed: 2 }} /> and <Num v={K.Al.max} src={CALC} format={{ fixed: 2 }} /> for aluminum. So{' '}
              <strong>
                <Num v={K.Cu.k} src={CALC} /> and <Num v={K.Al.k} src={CALC} />
              </strong>{' '}
              give the table&apos;s answer to within <Val v={K_WORST_PCT} unit="%" src={CALC} format={{ fixed: 1 }} /> at every size.
            </p>
            <DataTable
              id="k-table"
              variant="ruled"
              dense
              src={CALC}
              caption={`K worked out from Table 8, in ohms per circular mil-foot at ${TABLE_8_TEMP_C} °C`}
              className="max-w-[36rem]"
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Size
                  </th>
                  <th scope="col" className={RTH}>
                    Area, cmil
                  </th>
                  <th scope="col" className={RTH}>
                    K, copper
                  </th>
                  <th scope="col" className={RTH}>
                    K, aluminum
                  </th>
                </tr>
              </thead>
              <tbody>
                {K_ROWS.map((row) => (
                  <tr key={row.size}>
                    <th scope="row" className={RSTICKY_TD}>
                      <span data-size={row.size}>{row.size}</span>
                    </th>
                    <td className={RTD}>
                      <Num v={row.cmil} src={TABLES} />
                    </td>
                    <td className={RTD}>
                      <Num v={row.cu} src={CALC} format={{ fixed: 2 }} />
                    </td>
                    <td className={RTD}>
                      <Num v={row.al} src={CALC} format={{ fixed: 2 }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES]} />
            <p className={P} data-src={CALC}>
              The <Size s={HEATER.input.size} /> run of the example above comes to{' '}
              <Val v={dropByK(HEATER.input.size, 'Cu', HEATER.input.amps, HEATER.input.lengthFt)} unit="V" src={CALC} format={SIG} /> this way, against{' '}
              <V r={HEATER} />. K comes from DC resistance, so it leaves out reactance, and on large AC wire that is a real gap.
            </p>
          </section>

          <section aria-labelledby="shortcut" className="space-y-5">
            <h2 id="shortcut" className={H2}>
              Where resistance times power factor falls short
            </h2>
            <p className={P} data-src={CALC}>
              A common shortcut multiplies the DC resistance by the power factor and stops there. It drops the reactance term, and{' '}
              <strong>the error grows with the wire</strong>: at a power factor of <Num v={SHORTCUT_PF} src={CALC} /> in PVC conduit it is{' '}
              <Val v={shortcutLowPct('12', 'pvc')} unit="%" src={CALC} format={{ fixed: 1 }} /> low on <Size s="12" />,{' '}
              <Val v={shortcutLowPct('4', 'pvc')} unit="%" src={CALC} format={{ fixed: 1 }} /> on <Size s="4" /> and{' '}
              <Val v={shortcutLowPct('4/0', 'pvc')} unit="%" src={CALC} format={{ fixed: 0 }} /> on <Size s="4/0" />. Use it for branch circuits if you
              like, never for a feeder.
            </p>
            <Figure
              caption={
                <>
                  <span data-src={CALC}>
                    How far below Table 9&apos;s impedance the shortcut lands, in percent, for copper at a power factor of{' '}
                    <Num v={SHORTCUT_PF} src={CALC} />. Resistance shrinks with every size and reactance hardly does, so what the shortcut leaves out
                    becomes most of the answer.
                  </span>
                  <SourceLine domains={[TABLES]} />
                </>
              }
            >
              <ShortcutChart />
            </Figure>
            <DataTable
              id="shortcut-table"
              variant="ruled"
              dense
              src={CALC}
              caption={`Resistance × ${SHORTCUT_PF} beside Table 9's impedance, copper, in Ω per thousand feet`}
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Size
                  </th>
                  <th scope="col" className={RTH}>
                    R × PF
                  </th>
                  <th scope="col" className={RTH}>
                    Z, PVC
                  </th>
                  <th scope="col" className={RTH}>
                    Low by
                  </th>
                  <th scope="col" className={RTH}>
                    Z, steel
                  </th>
                  <th scope="col" className={RTH}>
                    Low by
                  </th>
                </tr>
              </thead>
              <tbody>
                {SHORTCUT_ROWS.map((row) => (
                  <tr key={row.size}>
                    <th scope="row" className={RSTICKY_TD}>
                      <span data-size={row.size}>{row.size}</span>
                    </th>
                    <td className={RTD}>
                      <Num v={row.rpf} src={CALC} format={SIG} />
                    </td>
                    <td className={RTD}>
                      <Num v={row.zPvc} src={CALC} format={SIG} />
                    </td>
                    <td className={RTD}>
                      <Val v={row.lowPvc} unit="%" src={CALC} format={{ fixed: 1 }} />
                    </td>
                    <td className={RTD}>
                      <Num v={row.zSteel} src={CALC} format={SIG} />
                    </td>
                    <td className={RTD}>
                      <Val v={row.lowSteel} unit="%" src={CALC} format={{ fixed: 1 }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES]} />
          </section>

          <section aria-labelledby="measure" className="space-y-4">
            <h2 id="measure" className={H2}>
              Checking the drop with a meter
            </h2>
            <p className={P} data-src={PHYSICS}>
              With the load running, read the voltage at the panel, then at the load. The difference is what the wires, switches and connections between
              them use up. The load has to be on: without current there is no drop to see.
            </p>
            <p className={P}>
              The formula counts only the wire. When the meter shows much more than the formula, look for a loose or corroded connection. Measuring at a
              panel means working near live parts, which is an electrician&apos;s job.
            </p>
          </section>

          <section aria-labelledby="mistakes" className="space-y-4">
            <h2 id="mistakes" className={H2}>
              Four ways to get it wrong
            </h2>
            <ul className="max-w-[35rem] list-disc space-y-3 pl-6 text-[17px] leading-[1.65] text-ink marker:text-cut-line">
              <li data-src={CALC}>
                <strong>Doubling the length first.</strong> The <Num v={2} src={CALC} /> already counts the return wire. A round-trip length doubles the
                answer.
              </li>
              <li>
                <strong>Using the breaker size as the current.</strong> The drop follows what the load draws. The breaker&apos;s rating gives the largest
                drop a steady load can cause.
              </li>
              <li data-src={RCALC}>
                <strong>Taking resistance at room temperature.</strong> Copper at <Val v={REFERENCE_TEMP_C} unit="°C" src={RES} /> has{' '}
                <Val v={COOL_LESS} unit="%" src={RCALC} format={{ fixed: 0 }} /> less resistance than at{' '}
                <Val v={TABLE_8_TEMP_C} unit="°C" src={TABLES} />, the temperature of the NEC&apos;s tables, so the drop comes out low by the same share.
              </li>
              <li data-src={TABLES}>
                <strong>Mixing up the units.</strong> Table values are ohms per 1,000 ft. With ohms per foot leave out the ÷ 1,000; with ohms per kilometer
                use the length in meters.
              </li>
            </ul>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>What is the formula for voltage drop?</h3>
              <p className={P} data-src={CALC}>
                VD = <Num v={2} src={CALC} /> × I × R × L ÷ 1,000 on DC and single-phase circuits, and √3 in place of <Num v={2} src={CALC} /> on
                three-phase, with I in amperes, R in ohms per 1,000 ft and L in feet one way.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>How do you find the percentage?</h3>
              <p className={P} data-src={CALC}>
                Divide the drop by the supply voltage and multiply by <Num v={100} src={CALC} />. A drop of <V r={HEATER} /> on{' '}
                <Val v={HEATER.input.volts} unit="V" src={CALC} /> is <Pct r={HEATER} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>What is K in the voltage drop formula?</h3>
              <p className={P} data-src={CALC}>
                The resistance of a wire one circular mil in area and one foot long: <Num v={K.Cu.k} src={CALC} /> for copper and{' '}
                <Num v={K.Al.k} src={CALC} /> for aluminum at <Val v={TABLE_8_TEMP_C} unit="°C" src={TABLES} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Does the formula work for aluminum?</h3>
              <p className={P}>
                Yes, with aluminum&apos;s own resistance or K. The guide to{' '}
                <Link href="/guides/copper-vs-aluminum-wire" className={LINK}>
                  copper and aluminum wire
                </Link>{' '}
                sets the two side by side.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Can I use it for the voltage drop across a resistor?</h3>
              <p className={P} data-src={PHYSICS}>
                Use V = I × R for that. The <Num v={2} src={CALC} />, the length and the ÷ 1,000 are only there because a wire&apos;s resistance is listed
                per 1,000 ft. The{' '}
                <Link href="/calculators/resistor-voltage-drop-calculator" className={LINK}>
                  resistor voltage drop calculator
                </Link>{' '}
                works out every drop in a series or parallel circuit.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[TABLES, NOTE_BRANCH, NOTE, AMP, SMALL, TERM, PHYSICS, EIA, RES]}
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
