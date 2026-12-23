import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { AmpGuideLink } from '@/components/content/AmpGuideLink';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { CombinedSchema } from '@/components/seo/CombinedSchema';
import { Byline } from '@/components/content/Byline';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Num } from '@/components/content/Num';
import { PracticeLink } from '@/components/content/PracticeLink';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { Val } from '@/components/content/Val';
import { VoltageDropTool } from '@/components/calculators/VoltageDropTool';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { DROP_CHART, DropDistanceChart, DropSplitDiagram, dropDistanceFt } from '@/components/look/Charts';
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
import { decimalsAtSig } from '@/lib/calculations/format';
import { ENGINE_ID, NEC_PARALLEL_MIN, NEC_PF_DEFAULT, NEC_SIG, asShown, necDrop, necDropSizes, necFactor, necImpedance, necMinSize } from '@/lib/calculations/nec-voltage-drop';
import type { NecDrop, NecDropInput } from '@/lib/calculations/nec-voltage-drop';
import { parallelEquivalent } from '@/lib/calculations/voltage-drop';
import { articleDates } from '@/lib/page-dates';
import { areaCmil } from '@/lib/verified/awg';
import type { SizeKey } from '@/lib/verified/awg';
import { TABLE_8_ALPHA, TABLE_8_TEMP_C, table8R } from '@/lib/verified/nec-ch9-table8';
import { table9R, table9X } from '@/lib/verified/nec-ch9-table9';
import { table31016 } from '@/lib/verified/nec-310-16';
import { MOTOR_UNDERVOLTAGE, MOTOR_VOLTAGE_DOMAIN } from '@/lib/verified/motor-voltage';
import { NOTES } from '@/lib/verified/nec-voltage-drop-rules';

// /calculators/voltage-drop-calculator (WSZ-006b; rebuilt in WSZ-050 on NEC Chapter 9 Tables 8 and 9, when
// voltagedropcalculator.org moved here): every number from the nec-voltage-drop engine or the data modules, with its
// source in data-src. VD = k × I × Z × L ÷ 1000; on AC an unknown power factor takes the largest Z. The voltage-drop
// notes are 2023 NEC 210.19 and 215.2(A), always as advice.
const ROUTE = '/calculators/voltage-drop-calculator';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Voltage Drop Calculator: AC, DC and Three-Phase';
const DESCRIPTION =
  'Voltage drop in volts and percent for copper or aluminum wire on single-phase, three-phase or DC circuits, and the wire size that stays within your target.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'WireSizes.com',
    url: URL,
    title: TITLE,
    description: DESCRIPTION,
    images: ['/opengraph-image'],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const TABLES = 'nec-ch9-t8-t9';
const GEO = 'awg-geometry';
const AMP = 'nec-310-16';
const SMALL = 'nec-240-4-d';
const TERM = 'nec-110-14c';
const NOTE = 'nec-continuous-load';
const NOTE_BRANCH = 'nec-210-19-note';
const VOLTS = 'us-nominal-voltages';
const EIA = 'eia-power-glossary';
const DOE = 'doe-motor-load-efficiency';
const SI = 'nist-sp330-si-units';
const MOTOR = MOTOR_VOLTAGE_DOMAIN;
const PHYSICS = 'doe-electrical-science';
const RULES_2017 = 'nec-2017-vd-rules';
const CALC = `calc:${ENGINE_ID}`;
const SIG = { sig: NEC_SIG };

function run(input: NecDropInput): NecDrop {
  const r = necDrop(input);
  if (!r) throw new Error(`voltage drop page: no result for ${input.size}`);
  return r;
}

// the worked examples: a resistive branch circuit, the same with the size that stays within 3 %, a motor feeder, a battery run
const EX_BRANCH = run({ circuit: 'single', size: '12', material: 'Cu', volts: 120, amps: 20, lengthFt: 75, raceway: 'pvc', pf: 1 });
const EX_BRANCH_FIX = necMinSize({ circuit: 'single', material: 'Cu', volts: 120, amps: 20, lengthFt: 75, raceway: 'pvc', pf: 1 }, NOTES.onePct, 60)?.found as NecDrop;
const EX_THREE = run({ circuit: 'three', size: '4', material: 'Cu', volts: 480, amps: 60, lengthFt: 300, raceway: 'steel', pf: NEC_PF_DEFAULT });
const EX_DC = run({ circuit: 'dc', size: '10', material: 'Cu', volts: 12, amps: 10, lengthFt: 20 });
const PARALLEL = parallelEquivalent('1/0', 2);
const TWELVE_120 = dropDistanceFt('12', 120, 'single');
const TWELVE_240 = dropDistanceFt('12', 240, 'single');
const FOUR_ZERO_120 = dropDistanceFt('4/0', 120, 'single');
/** °F from °C, for a temperature's first mention. */
const cToF = (c: number) => (c * 9) / 5 + 32;
/** How much more the wire can drop on AC than its resistance alone gives, percent. */
const reactanceAdds = (size: SizeKey, raceway: 'pvc' | 'steel') => {
  const z = necImpedance({ circuit: 'single', size, material: 'Cu', raceway });
  if (!z) throw new Error(`voltage drop page: no impedance for ${size}`);
  return (z.z / z.r - 1) * 100;
};
const AL_TO_CU = (table8R('4/0', 'Al') as number) / (table8R('4/0', 'Cu') as number);
/** The smallest aluminum size with no more DC resistance than 4 AWG copper. */
const AL_FOR_4 = necDropSizes('dc', 'Al').find((s) => (table8R(s, 'Al') as number) <= (table8R('4', 'Cu') as number)) as SizeKey;
/** Copper at 30 °C against 75 °C, percent less resistance. */
const COOL_C = 30;
const COOL_LESS = TABLE_8_ALPHA.Cu * (TABLE_8_TEMP_C - COOL_C) * 100;

/** The distance table's sizes: Table 310.16's copper sizes from 14 AWG to 500 kcmil. */
const DISTANCE_SIZES: SizeKey[] = ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '300', '350', '400', '500'];
const DISTANCE_COLUMNS: { key: string; volts: number; circuit: 'single' | 'three'; label: string }[] = [
  { key: 's120', volts: 120, circuit: 'single', label: 'single-phase' },
  { key: 's240', volts: 240, circuit: 'single', label: 'single-phase' },
  { key: 't208', volts: 208, circuit: 'three', label: 'three-phase' },
  { key: 't480', volts: 480, circuit: 'three', label: 'three-phase' },
];
const Z_SIZES: SizeKey[] = ['12', '8', '4', '1/0', '4/0', '500'];

const TOC: [string, string][] = [
  ['read', 'Reading the result'],
  ['examples', 'Worked examples'],
  ['distance', 'How far a wire size can run'],
  ['acceptable', 'How much voltage drop is acceptable'],
  ['formula', 'The formula'],
  ['impedance', 'Power factor and conduit'],
  ['three-phase', 'Three-phase circuits'],
  ['parallel', 'Conductors in parallel'],
  ['aluminum', 'Copper or aluminum'],
  ['limits', 'What the calculator leaves out'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Voltage Drop Calculator', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };
const webAppData = { name: 'Voltage Drop Calculator', url: URL, description: DESCRIPTION };

/** A stat callout: one figure in Azeret Mono at the headline size, what it is, and its source, under a 2 px ink rule. */
function Stat({ figure, text, domains }: { figure: ReactNode; text: ReactNode; domains: string[] }) {
  return (
    <aside className="max-w-[35rem] border-t-2 border-ink pt-3" aria-label="Key figure">
      <p className="font-mono text-[34px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[46px]">{figure}</p>
      <p className="mt-2 text-[15px] leading-[1.55] text-cut-caption">{text}</p>
      <SourceLine domains={domains} />
    </aside>
  );
}

/** One worked example's arithmetic in a sentence: k × I × Z × L ÷ 1,000 = VD, the percent and the load voltage. */
function Arithmetic({ r }: { r: NecDrop }) {
  const { circuit, amps, lengthFt, volts } = r.input;
  // = only when the factors as shown give the result as shown
  const shown = (necFactor(circuit) * amps * asShown(r.z) * lengthFt) / 1000;
  return (
    <>
      {circuit === 'three' ? '√3' : <Num v={2} src={CALC} />} × <Val v={amps} unit="A" src={CALC} /> × <Val v={r.z} unit="Ω" src={CALC} format={SIG} /> ×{' '}
      <Val v={lengthFt} unit="ft" src={CALC} /> ÷ 1,000 {asShown(shown) === asShown(r.vdVolts) ? '=' : '≈'}{' '}
      <strong>
        <Val v={r.vdVolts} unit="V" src={CALC} format={SIG} />
      </strong>
      , which is{' '}
      <strong>
        <Val v={r.vdPct} unit="%" src={CALC} format={SIG} />
      </strong>{' '}
      of <Val v={volts} unit="V" src={CALC} />. The load gets{' '}
      <Val v={r.loadVolts} unit="V" src={CALC} format={{ fixed: decimalsAtSig(r.vdVolts, NEC_SIG) }} />.
    </>
  );
}

export default function VoltageDropCalculatorPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />
        <CombinedSchema webApp={webAppData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="Voltage Drop Calculator" sub="Single-Phase, Three-Phase and DC" joiner=": " />
          <p className={clsx(LOOK_LEAD, 'mt-5')}>
            Enter the circuit, the load, the wire and the length. You get the volts lost in the wire, the voltage left at the load and the size
            that stays within your target.
          </p>
        </header>

        <section aria-label="Calculator" className="mt-7 border-t-2 border-ink pt-6">
          <VoltageDropTool />
        </section>

        <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-12">
          <p className={LOOK_LEAD} data-src={CALC}>
            <strong>Voltage drop is the current times the impedance of the wire, out and back on a single-phase circuit.</strong> On a{' '}
            <Val v={120} unit="V" src={VOLTS} /> circuit, <Size s="12" /> copper carrying{' '}
            <AmpGuideLink a={TWELVE_120.amps} className={LINK}>
              <Val v={TWELVE_120.amps} unit="A" src={AMP} />
            </AmpGuideLink>{' '}
            stays within a <Val v={DROP_CHART.targetPct} unit="%" src={NOTE} /> drop,{' '}
            <Val v={(DROP_CHART.targetPct / 100) * 120} unit="V" src={CALC} format={{ upTo: 2 }} />, for{' '}
            <Val v={TWELVE_120.ft} unit="ft" src={CALC} /> one way; on <Val v={240} unit="V" src={VOLTS} /> it goes{' '}
            <Val v={TWELVE_240.ft} unit="ft" src={CALC} />. Thicker wire goes further, but not without end: at the current its{' '}
            <Val v={60} unit="°C" src={AMP} /> rating allows, <Size s="4/0" /> reaches the same drop at{' '}
            <Val v={FOUR_ZERO_120.ft} unit="ft" src={CALC} />.
          </p>
          <Figure
            caption={
              <>
                <span data-src={CALC}>
                  The longest run of each copper size on a <Val v={120} unit="V" src={VOLTS} /> circuit within a{' '}
                  <Val v={DROP_CHART.targetPct} unit="%" src={NOTE} /> drop, carrying the current in the <Val v={60} unit="°C" src={AMP} /> column of
                  Table 310.16, in PVC conduit at any power factor. On <Val v={240} unit="V" src={VOLTS} /> each distance doubles. Point at a bar to
                  read it.
                </span>
                <SourceLine domains={[TABLES, AMP]} />
              </>
            }
          >
            <DropDistanceChart />
          </Figure>
        </div>

        <LookGuideBody className="mt-14 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="read" className="space-y-4">
            <h2 id="read" className={H2}>
              Reading the result
            </h2>
            <p className={P}>
              <strong>The large number</strong> is the drop as a percent of the supply voltage. Beside it stand the voltage left at the load and
              either the smallest size that would stay within <Val v={NOTES.onePct} unit="%" src={NOTE} /> or, when yours already does, how far it
              can run. In the second mode the large figure is the wire size itself, and the text says whether the drop or the current decided it.
            </p>
            <p className={P}>
              <strong>The drawing</strong> follows the voltage along the wire. It falls evenly from the supply to the load, so you can read where
              along the run it passes <Val v={NOTES.onePct} unit="%" src={NOTE} /> and <Val v={NOTES.totalPct} unit="%" src={NOTE} />, or your own
              target.
            </p>
            <p className={P}>
              <strong>The table</strong> lists the resistance, reactance and impedance behind the result, the heat the wire gives off and the
              ampacity of the size. A size that passes on voltage drop can still be too small for the current, and the text under the table says
              when it is. The bars below the table show the same run in the sizes around yours.
            </p>
          </section>

          <section aria-labelledby="examples" className="space-y-5">
            <h2 id="examples" className={H2}>
              Worked examples
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>
                A heater on a branch circuit: <Size s="12" /> copper, <Val v={EX_BRANCH.input.amps} unit="A" src={CALC} />,{' '}
                <Val v={EX_BRANCH.input.lengthFt} unit="ft" src={CALC} />, <Val v={120} unit="V" src={VOLTS} />
              </h3>
              <p className={P} data-src={CALC}>
                A heater is a resistive load, so its power factor is <Num v={1} src={CALC} /> and only the wire&apos;s resistance counts:{' '}
                <Val v={EX_BRANCH.r} unit="Ω" src={TABLES} format={{ fixed: 1 }} /> per 1,000 ft in Table 9. <Arithmetic r={EX_BRANCH} /> With{' '}
                <Size s={EX_BRANCH_FIX.input.size} /> the same circuit drops <Val v={EX_BRANCH_FIX.vdPct} unit="%" src={CALC} format={SIG} />, the
                first size within <Val v={NOTES.onePct} unit="%" src={NOTE} />.
              </p>
            </div>
            <Figure
              caption={
                <>
                  <span data-src={CALC}>
                    The same run drawn: the current goes out on one wire and back on the other, and each drops half of the{' '}
                    <Val v={EX_BRANCH.vdVolts} unit="V" src={CALC} format={SIG} />.
                  </span>
                  <SourceLine domains={[TABLES]} />
                </>
              }
            >
              <DropSplitDiagram />
            </Figure>
            <div className="space-y-1.5">
              <h3 className={H3}>
                A three-phase motor feeder: <Size s="4" /> copper in steel, <Val v={EX_THREE.input.amps} unit="A" src={CALC} />,{' '}
                <Val v={EX_THREE.input.lengthFt} unit="ft" src={CALC} />, <Val v={480} unit="V" src={VOLTS} />
              </h3>
              <p className={P} data-src={CALC}>
                At a power factor of <Num v={NEC_PF_DEFAULT} src={CALC} /> the impedance is <Val v={EX_THREE.r} unit="Ω" src={TABLES} /> ×{' '}
                <Num v={NEC_PF_DEFAULT} src={CALC} /> + <Val v={EX_THREE.x} unit="Ω" src={TABLES} format={{ fixed: 3 }} /> ×{' '}
                <Num v={Math.sin(Math.acos(NEC_PF_DEFAULT))} src={CALC} format={{ fixed: 3 }} /> ={' '}
                <Val v={EX_THREE.z} unit="Ω" src={CALC} format={SIG} />. The factor is √3 instead of <Num v={2} src={CALC} />:{' '}
                <Arithmetic r={EX_THREE} />
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                A battery run: <Size s="10" /> copper, <Val v={EX_DC.input.amps} unit="A" src={CALC} />,{' '}
                <Val v={EX_DC.input.lengthFt} unit="ft" src={CALC} />, <Val v={EX_DC.input.volts} unit="V" src={CALC} />
              </h3>
              <p className={P} data-src={CALC}>
                DC has no reactance, so Table 8&apos;s resistance does the whole job: <Arithmetic r={EX_DC} /> Half a volt is nothing on a house
                circuit and a real loss at this voltage. The{' '}
                <Link href="/calculators/low-voltage-calculator" className={LINK}>
                  low voltage calculator
                </Link>{' '}
                sizes battery, solar and lighting runs from the drop you allow.
              </p>
            </div>
            <p className={P}>
              For an exam you work it out by hand. Here are <PracticeLink topics={['drop']}>ten practice questions on voltage drop</PracticeLink>, with every answer worked out.
            </p>
          </section>

          <section aria-labelledby="distance" className="space-y-5">
            <h2 id="distance" className={H2}>
              How far a wire size can run
            </h2>
            <p className={P} data-src={CALC}>
              The table turns the formula around. For each copper size carrying the current that the <Val v={60} unit="°C" src={AMP} /> column of
              NEC Table 310.16 allows, it gives the longest one-way run within a <Val v={DROP_CHART.targetPct} unit="%" src={NOTE} /> drop, in PVC
              conduit at any power factor.
            </p>
            <DataTable
              id="distance-table"
              variant="ruled"
              src={CALC}
              caption={`Longest one-way run in feet within a ${DROP_CHART.targetPct} % drop, copper in PVC conduit carrying its 60 °C ampacity`}
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Size
                  </th>
                  <th scope="col" className={RTH}>
                    Current, <Val v={60} unit="°C" src={AMP} />
                  </th>
                  {DISTANCE_COLUMNS.map((c) => (
                    <th key={c.key} scope="col" className={RTH}>
                      <Val v={c.volts} unit="V" src={VOLTS} /> {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DISTANCE_SIZES.map((size) => (
                  <tr key={size}>
                    <th scope="row" className={RSTICKY_TD}>
                      <span data-size={size}>{size}</span>
                    </th>
                    <td className={RTD}>
                      <Num v={table31016(size, DROP_CHART.column) as number} src={AMP} />
                    </td>
                    {DISTANCE_COLUMNS.map((c) => (
                      <td key={c.key} className={RTD}>
                        <Num v={dropDistanceFt(size, c.volts, c.circuit).ft} src={CALC} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES, AMP, VOLTS]} />
            <p className={P} data-src={CALC}>
              From about <Size s="3/0" /> up the distance stops growing. A larger wire carries more current, and its reactance hardly shrinks, so at
              full load a bigger size no longer buys a longer run. Half the current goes twice as far at any size. The{' '}
              <Link href="/guides/voltage-drop-chart" className={LINK}>
                voltage drop chart
              </Link>{' '}
              has the run for each current, size and voltage.
            </p>
          </section>

          <section aria-labelledby="acceptable" className="space-y-4">
            <h2 id="acceptable" className={H2}>
              How much voltage drop is acceptable
            </h2>
            <p className={P} data-src={NOTE}>
              The <Val v={NOTES.onePct} unit="%" src={NOTE} /> and <Val v={NOTES.totalPct} unit="%" src={NOTE} /> figures come from two
              informational notes in the NEC, one for branch circuits (210.19 in the 2023 edition) and one for feeders (215.2(A)). Wire sized for no
              more than <Val v={NOTES.onePct} unit="%" src={NOTE} /> at the farthest outlet, and no more than{' '}
              <Val v={NOTES.totalPct} unit="%" src={NOTE} /> on feeder and branch circuit together, &ldquo;will provide reasonable efficiency of
              operation.&rdquo;
            </p>
            <Stat
              figure={<Val v={NOTES.onePct} unit="%" src={NOTE} />}
              text={
                <>
                  The drop the 2023 NEC&apos;s informational notes tie to reasonable efficiency, for a branch circuit or a feeder;{' '}
                  <Val v={NOTES.totalPct} unit="%" src={NOTE} /> for the two together.
                </>
              }
              domains={[NOTE_BRANCH, NOTE]}
            />
            <p className={P}>
              The notes give advice about efficiency and set no limit. The code does set limits for fire pumps and for some electronic equipment, and
              a few cities and energy codes have their own:{' '}
              <Link href="/guides/nec-voltage-drop" className={LINK}>
                what the NEC says about voltage drop
              </Link>{' '}
              lists them. What a given load can stand is on its nameplate or in its manual.
            </p>
          </section>

          <section aria-labelledby="formula" className="space-y-4">
            <h2 id="formula" className={H2}>
              The formula
            </h2>
            <p className={LOOK_FORMULA} data-src={CALC}>
              VD = k × I × Z × L ÷ 1,000
            </p>
            <p className={P} data-src={CALC}>
              I is the current in amperes, L the one-way length in feet and Z the impedance of one wire in ohms per 1,000 ft. k is{' '}
              <Num v={2} src={CALC} /> on DC and single-phase circuits, where the current flows out and back, and √3 on a balanced three-phase
              circuit. The percent is <Num v={100} src={CALC} /> × VD ÷ V, with V the supply voltage, line to line on three-phase.
            </p>
            <p className={P} data-src={TABLES}>
              On DC, Z is the resistance in NEC Chapter 9 Table 8. On AC it joins the resistance R and the reactance X of Table 9 with the
              load&apos;s power factor PF, as the notes to that table set out:
            </p>
            <p className={LOOK_FORMULA} data-src={TABLES}>
              Z = R × PF + X × sin(arccos PF)
            </p>
            <p className={P} data-src={CALC}>
              When the power factor is unknown the calculator takes √(R² + X²), the largest value that formula can reach. Table 9 rounds small sizes
              to two figures, so R is the larger of its resistance and Table 8&apos;s.
            </p>
            <p className={P} data-src={TABLES}>
              Both tables are for conductors at <Val v={TABLE_8_TEMP_C} unit="°C" src={TABLES} /> (<Val v={cToF(TABLE_8_TEMP_C)} unit="°F" src={CALC} />
              ). At another temperature T the resistance becomes R × (1 + α × (T − <Num v={TABLE_8_TEMP_C} src={TABLES} />)), with α{' '}
              <Num v={TABLE_8_ALPHA.Cu} src={TABLES} /> for copper and <Num v={TABLE_8_ALPHA.Al} src={TABLES} format={{ fixed: 4 }} /> for aluminum:
              copper at <Val v={COOL_C} unit="°C" src={CALC} /> has <Val v={COOL_LESS} unit="%" src={CALC} format={{ fixed: 1 }} /> less resistance.
            </p>
            <p className={P} data-src={EIA}>
              A load given in watts becomes a current through I = P ÷ (V × PF) on a single-phase circuit,{' '}
              <span data-src={DOE}>P ÷ (√3 × V × PF) on three-phase</span> and <span data-src={SI}>P ÷ V on DC</span>.{' '}
              <span data-src={CALC}>
                The heat in the wire is <Num v={2} src={CALC} /> × I² × R × L ÷ 1,000 watts on a two-wire circuit and <Num v={3} src={CALC} /> × I² ×
                R × L ÷ 1,000 on three-phase.
              </span>
            </p>
            <p className={P} data-src={CALC}>
              The guide to the{' '}
              <Link href="/guides/voltage-drop-formula" className={LINK}>
                voltage drop formula
              </Link>{' '}
              works it by hand, step by step, and solves it for the wire size and the length. Where √3 comes from is in{' '}
              <Link href="/guides/three-phase-voltage-drop" className={LINK}>
                three-phase voltage drop
              </Link>
              , and what changes with aluminum in{' '}
              <Link href="/guides/copper-vs-aluminum-wire" className={LINK}>
                copper vs aluminum wire
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="impedance" className="space-y-5">
            <h2 id="impedance" className={H2}>
              Power factor and conduit
            </h2>
            <p className={P} data-src={CALC}>
              <strong>On small wire neither matters much; on large wire both do.</strong> Resistance falls with every size up, while reactance
              hardly changes, so its share grows. In PVC conduit it can add <Val v={reactanceAdds('12', 'pvc')} unit="%" src={CALC} format={{ fixed: 2 }} />{' '}
              to the drop of <Size s="12" /> copper, <Val v={reactanceAdds('4/0', 'pvc')} unit="%" src={CALC} format={{ fixed: 0 }} /> on{' '}
              <Size s="4/0" /> and <Val v={reactanceAdds('500', 'pvc')} unit="%" src={CALC} format={{ fixed: 0 }} /> on <Size s="500" />. Steel conduit
              is magnetic and raises the reactance further.
            </p>
            <DataTable
              id="impedance-table"
              variant="ruled"
              src={CALC}
              caption="Copper in conduit: resistance, reactance and the largest impedance, in Ω per thousand feet at 75 °C"
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Size
                  </th>
                  <th scope="col" className={RTH}>
                    R, PVC
                  </th>
                  <th scope="col" className={RTH}>
                    X, PVC
                  </th>
                  <th scope="col" className={RTH}>
                    X, steel
                  </th>
                  <th scope="col" className={RTH}>
                    Largest Z, PVC
                  </th>
                  <th scope="col" className={RTH}>
                    Largest Z, steel
                  </th>
                </tr>
              </thead>
              <tbody>
                {Z_SIZES.map((size) => {
                  const pvc = necImpedance({ circuit: 'single', size, material: 'Cu', raceway: 'pvc' });
                  const steel = necImpedance({ circuit: 'single', size, material: 'Cu', raceway: 'steel' });
                  if (!pvc || !steel) throw new Error(`voltage drop page: no impedance for ${size}`);
                  return (
                    <tr key={size}>
                      <th scope="row" className={RSTICKY_TD}>
                        <span data-size={size}>{size}</span>
                      </th>
                      <td className={RTD}>
                        <Num v={table9R(size, 'Cu', 'pvc') as number} src={TABLES} format={{ sig: 2 }} />
                      </td>
                      <td className={RTD}>
                        <Num v={table9X(size, 'pvc') as number} src={TABLES} format={{ fixed: 3 }} />
                      </td>
                      <td className={RTD}>
                        <Num v={table9X(size, 'steel') as number} src={TABLES} format={{ fixed: 3 }} />
                      </td>
                      <td className={RTD}>
                        <Num v={pvc.z} src={CALC} format={SIG} />
                      </td>
                      <td className={RTD}>
                        <Num v={steel.z} src={CALC} format={SIG} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES]} />
            <p className={P}>
              So for a branch circuit, leave the power factor on Not sure and move on. For a feeder in large wire, enter the load&apos;s power factor:
              a heating load near <Num v={1} src={CALC} /> drops less than the worst case.
            </p>
          </section>

          <section aria-labelledby="three-phase" className="space-y-4">
            <h2 id="three-phase" className={H2}>
              Three-phase circuits
            </h2>
            <p className={P} data-src={CALC}>
              On a balanced three-phase circuit the three line currents are equal and a third of a cycle apart. The drop between two lines is
              then √3 times the drop along one wire, not twice it, which is why three-phase uses √3. Enter the line-to-line voltage:{' '}
              <span data-src={VOLTS}>
                <Val v={208} unit="V" src={VOLTS} /> on a 208Y/120 V system, <Val v={480} unit="V" src={VOLTS} /> on 480Y/277 V
              </span>
              .
            </p>
            <p className={P} data-src={VOLTS}>
              A load connected from one line to neutral, such as a <Val v={120} unit="V" src={VOLTS} /> circuit on a 208Y/120 V panel or a{' '}
              <Val v={277} unit="V" src={VOLTS} /> lighting circuit on 480Y/277 V, is a single-phase circuit: choose single-phase and that
              voltage. The{' '}
              <Link href="/calculators/three-phase-calculator" className={LINK}>
                three-phase calculator
              </Link>{' '}
              turns kilowatts into line current.
            </p>
          </section>

          <section aria-labelledby="parallel" className="space-y-4">
            <h2 id="parallel" className={H2}>
              Conductors in parallel
            </h2>
            <p className={P} data-src={GEO}>
              A large feeder can run two or more conductors for each phase, one set in each conduit. The current divides between the sets, and so
              does the drop. Two sets of <Size s="1/0" /> (<Val v={areaCmil('1/0')} unit="cmil" src={GEO} /> each) have{' '}
              <Val v={PARALLEL.totalCmil} unit="cmil" src={CALC} /> of copper, just under one <Size s="4/0" /> at{' '}
              <Val v={areaCmil('4/0')} unit="cmil" src={GEO} />, and drop less than it does: two conduits also halve the reactance.
            </p>
            <p className={P}>
              The calculator takes one to six sets under More settings. The 2017 NEC (310.10(H)(1)) lets conductors run in parallel from{' '}
              <Size s={NEC_PARALLEL_MIN} /> up, with exceptions such as control wiring, and a search for the smallest size starts there.
            </p>
          </section>

          <section aria-labelledby="aluminum" className="space-y-4">
            <h2 id="aluminum" className={H2}>
              Copper or aluminum
            </h2>
            <p className={P} data-src={TABLES}>
              Size for size, aluminum has <Num v={AL_TO_CU} src={CALC} format={{ fixed: 2 }} /> times the resistance of copper in Table 8 (
              <Val v={table8R('4/0', 'Al') as number} unit="Ω" src={TABLES} format={SIG} /> against{' '}
              <Val v={table8R('4/0', 'Cu') as number} unit="Ω" src={TABLES} format={SIG} /> per 1,000 ft for <Size s="4/0" />
              ), so the same run drops that much more on DC. To drop no more than <Size s="4" /> copper, aluminum needs <Size s={AL_FOR_4} />.
              Aluminum starts at <Size s="12" /> in Table 310.16, and so does the calculator.
            </p>
          </section>

          <section aria-labelledby="limits" className="space-y-4">
            <h2 id="limits" className={H2}>
              What the calculator leaves out
            </h2>
            <p className={P} data-src={TABLES}>
              <strong>Cable that isn&apos;t in conduit.</strong> Table 9 is for three single conductors in conduit. The wires of a cable lie closer
              together, which lowers their reactance, so PVC is the nearest column and errs slightly high.
            </p>
            <p className={P}>
              <strong>Loads along the run.</strong> The whole load is taken to be at the far end. A row of lights on one cable loses less: the{' '}
              <Link href="/calculators/landscape-lighting-voltage-drop-calculator" className={LINK}>
                landscape lighting calculator
              </Link>{' '}
              gives the voltage at each of them.
            </p>
            <p className={P}>
              <strong>Starting current.</strong> A motor draws far more current while it starts than while it runs, and the drop grows with it. Enter
              the starting current to see that drop.
            </p>
            <p className={P}>
              <strong>Splices and terminals.</strong> Each connection adds a little resistance the tables don&apos;t have. A loose one adds a lot.
            </p>
            <p className={P} data-src={AMP}>
              <strong>Corrected ampacity.</strong> The check compares the load with Table 310.16 and, for small wire,{' '}
              <span data-src={SMALL}>the breaker limits of 240.4(D)</span>, in the column <span data-src={TERM}>110.14(C) allows the terminals</span>.
              It leaves out hot rooms and bundled wires. The{' '}
              <Link href="/calculators/wire-size-calculator" className={LINK}>
                wire size calculator
              </Link>{' '}
              takes both into account.
            </p>
            <p className={P}>
              <strong>Well pumps.</strong> The maker of a submersible motor publishes the longest cable for each size, figured for that
              motor&apos;s own current: the{' '}
              <Link href="/calculators/well-pump-calculator" className={LINK}>
                well pump calculator
              </Link>{' '}
              reads Franklin Electric&apos;s tables.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>How do you calculate voltage drop?</h3>
              <p className={P} data-src={CALC}>
                Multiply the current by the impedance of the wire per 1,000 ft and by the one-way length, divide by <Num v={1000} src={CALC} />, and
                multiply by <Num v={2} src={CALC} /> for a single-phase or DC circuit or by √3 for three-phase.{' '}
                <a href="#formula" className={LINK}>
                  The formula, step by step
                </a>
                .
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                How far can you run <Size s="12" /> wire on a <Val v={20} unit="A" src={AMP} /> circuit?
              </h3>
              <p className={P} data-src={CALC}>
                At <Val v={TWELVE_120.amps} unit="A" src={AMP} />, copper in PVC conduit stays within a{' '}
                <Val v={DROP_CHART.targetPct} unit="%" src={NOTE} /> drop for <Val v={TWELVE_120.ft} unit="ft" src={CALC} /> one way on{' '}
                <Val v={120} unit="V" src={VOLTS} /> and <Val v={TWELVE_240.ft} unit="ft" src={CALC} /> on <Val v={240} unit="V" src={VOLTS} />. A
                smaller load goes further in proportion.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Do you enter the length one way or both ways?</h3>
              <p className={P}>
                One way, from the supply to the load along the wire&apos;s route. The formula adds the return wire, so doubling the length yourself
                would count it twice.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Does a higher voltage reduce voltage drop?</h3>
              <p className={P}>
                For the same current, the drop in volts is the same, but it is a smaller share of a higher supply: on{' '}
                <Val v={240} unit="V" src={VOLTS} /> the percent is half what it is on <Val v={120} unit="V" src={VOLTS} />. For the same power,
                twice the voltage also draws half the current, so the volts lost halve as well.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Should I enter the breaker size as the load?</h3>
              <p className={P}>
                Enter what the load draws, from its nameplate or a clamp meter. The breaker size gives the worst drop the circuit could ever have,
                which is the figure to use for a receptacle circuit whose load you don&apos;t know.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>What does too much voltage drop do?</h3>
              <p className={P} data-src={CALC}>
                The load gets less than its rated voltage, and the missing volts heat the wire instead. A heater&apos;s output falls with the square
                of the voltage: <Val v={NOTES.totalPct} unit="%" src={NOTE} /> under, it gives{' '}
                <Val v={(1 - (1 - NOTES.totalPct / 100) ** 2) * 100} unit="%" src={CALC} format={{ fixed: 1 }} /> less heat.{' '}
                <span data-src={MOTOR}>
                  A motor draws more current for the same work: at <Val v={MOTOR_UNDERVOLTAGE.atPct} unit="%" src={MOTOR} /> of its nameplate
                  voltage, the U.S. Department of Energy gives <Num v={MOTOR_UNDERVOLTAGE.currentFrom} src={MOTOR} /> to{' '}
                  <Val v={MOTOR_UNDERVOLTAGE.currentTo} unit="%" src={MOTOR} /> more full-load current and{' '}
                  <Val v={MOTOR_UNDERVOLTAGE.torqueLoss} unit="%" src={MOTOR} /> less torque.
                </span>
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[TABLES, AMP, SMALL, TERM, NOTE_BRANCH, NOTE, RULES_2017, VOLTS, GEO, EIA, DOE, SI, PHYSICS, MOTOR]}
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
              describes each source and how the calculated values are derived. NFPA 70®, National Electrical Code® and NEC® are registered
              trademarks of the National Fire Protection Association; wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
