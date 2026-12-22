import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { Byline } from '@/components/content/Byline';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Figure } from '@/components/content/Figure';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { TextTable } from '@/components/content/TextTable';
import { Val } from '@/components/content/Val';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { DropBudgetDiagram, DropLimitsChart } from '@/components/look/DropCharts';
import type { LimitBar } from '@/components/look/DropCharts';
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
import { ENGINE_ID, NEC_SIG, asShown, necDrop, necMinSize } from '@/lib/calculations/nec-voltage-drop';
import type { NecDrop, NecDropInput } from '@/lib/calculations/nec-voltage-drop';
import { articleDates } from '@/lib/page-dates';
import { MOTOR_UNDERVOLTAGE, MOTOR_VOLTAGE_DOMAIN } from '@/lib/verified/motor-voltage';
import { NOTES, VOLTAGE_DROP_RULES, rulePct, voltageDropRule } from '@/lib/verified/nec-voltage-drop-rules';
import type { VoltageDropRule } from '@/lib/verified/nec-voltage-drop-rules';

// /guides/nec-voltage-drop (WSZ-050, moved from voltagedropcalculator.org/blog/nec-voltage-drop-guidelines/ and rebuilt):
// the informational notes of 210.19 and 215.2(A) as advice, the mandatory limits of 647.4(D) and 695.7 (2017 text), and
// Chicago, ASHRAE/IES 90.1-2016, Title 24 and ABYC E-11, all from data/verified/nec-voltage-drop-rules.json with the
// edition each was read in; the worked circuits from the nec-voltage-drop engine.
const ROUTE = '/guides/nec-voltage-drop';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'NEC Voltage Drop Requirements: the 3 % and 5 % Notes';
const DESCRIPTION =
  'The NEC gives 3 % and 5 % voltage drop as advice in 210.19 and 215.2(A), not as a rule. Where a limit does bind: fire pumps, sensitive equipment, cities and energy codes.';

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
const BRANCH = 'nec-210-19-note';
const FEEDER = 'nec-continuous-load';
const OLD = 'nec-2017-vd-rules';
const CHICAGO = 'chicago-electrical-code';
const DOE = 'doe-ashrae-901-2016';
const T24 = 'ca-title24-2025';
const ABYC = 'abyc-e11';
const VOLTS = 'us-nominal-voltages';
const TABLES = 'nec-ch9-t8-t9';
const AMP = 'nec-310-16';
const ADOPT = 'nec-adoption';
const SIG = { sig: NEC_SIG };

function run(input: NecDropInput): NecDrop {
  const r = necDrop(input);
  if (!r) throw new Error(`NEC voltage drop guide: no result for ${input.size}`);
  return r;
}

// a detached garage: a feeder and the branch circuit it supplies, both to resistive loads in PVC conduit
const GARAGE_FEEDER = run({ circuit: 'single', size: '4', material: 'Cu', volts: 240, amps: 60, lengthFt: 100, raceway: 'pvc', pf: 1 });
const GARAGE_BRANCH = run({ circuit: 'single', size: '12', material: 'Cu', volts: 120, amps: 20, lengthFt: 40, raceway: 'pvc', pf: 1 });
const GARAGE_TOTAL = asShown(GARAGE_FEEDER.vdPct) + asShown(GARAGE_BRANCH.vdPct);
// one circuit against 3 %
const CHECK = { circuit: 'single', material: 'Cu', volts: 120, amps: 20, lengthFt: 100, raceway: 'pvc', pf: 1 } as const;
const CHECK_ROWS = ['12', '10', '8'].map((size) => run({ ...CHECK, size }));
const CHECK_FIT = necMinSize(CHECK, NOTES.onePct, 60)?.found as NecDrop;

const SYSTEM_VOLTS = [12, 24, 48, 120, 208, 240, 277, 480];
const nominal = (v: number) => (v >= 120 ? VOLTS : CALC);

/** The provisions table: the 2023 notes stand for both editions; the ampacity note and 90.5(C) are in the text. */
const TABLE_IDS = [
  'note-branch-2023',
  'note-feeder-2023',
  'sensitive-fixed-2017',
  'sensitive-cord-2017',
  'fire-pump-start-2017',
  'fire-pump-run-2017',
  'chicago',
  'ashrae-901-2016',
  'title24-2025',
  'abyc-critical',
  'abyc-other',
];
const TABLE_ROWS: VoltageDropRule[] = TABLE_IDS.map((id) => {
  const r = VOLTAGE_DROP_RULES.find((x) => x.id === id);
  if (!r) throw new Error(`NEC voltage drop guide: no rule ${id}`);
  return r;
});

/** The provisions outside the NEC, as their own documents name them. */
const NAMES: Record<string, string> = {
  chicago: 'Chicago code',
  'ashrae-901-2016': 'ASHRAE/IES 90.1',
  'title24-2025': 'Title 24, §130.5(c)',
  'abyc-critical': 'ABYC E-11',
  'abyc-other': 'ABYC E-11',
};

const BARS: LimitBar[] = [
  { key: 'notes', label: 'NEC notes, feeder and branch', pct: NOTES.totalPct, src: BRANCH, binding: false },
  { key: 'cord', label: '647.4(D), cord-connected', pct: rulePct('sensitive-cord-2017', 'total_pct'), src: OLD, binding: true },
  { key: 'fixed', label: '647.4(D), fixed equipment', pct: rulePct('sensitive-fixed-2017', 'total_pct'), src: OLD, binding: true },
  { key: 'run', label: 'Fire pump, running', pct: rulePct('fire-pump-run-2017', 'total_pct'), src: OLD, binding: true },
  { key: 'start', label: 'Fire pump, starting', pct: rulePct('fire-pump-start-2017', 'total_pct'), src: OLD, binding: true },
  { key: 'chicago', label: 'Chicago', pct: rulePct('chicago', 'total_pct'), src: CHICAGO, binding: true },
  { key: 'ashrae', label: 'ASHRAE/IES 90.1-2016', pct: rulePct('ashrae-901-2016', 'total_pct'), src: DOE, binding: true },
  { key: 't24', label: 'California Title 24', pct: rulePct('title24-2025', 'total_pct'), src: T24, binding: true },
  { key: 'abyc3', label: 'Boats, critical circuits', pct: rulePct('abyc-critical', 'total_pct'), src: ABYC, binding: true },
  { key: 'abyc10', label: 'Boats, other circuits', pct: rulePct('abyc-other', 'total_pct'), src: ABYC, binding: true },
];

const TOC: [string, string][] = [
  ['says', 'What the NEC says'],
  ['requirement', 'Rule or advice?'],
  ['budget', 'How the two figures fit together'],
  ['volts', 'The figures in volts'],
  ['binding', 'Where the NEC sets a limit'],
  ['local', 'Cities, energy codes and boats'],
  ['table', 'Every figure in one table'],
  ['check', 'Checking a circuit'],
  ['faq', 'Questions'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'NEC Voltage Drop', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

function Pct({ id, k }: { id: string; k: 'branch_pct' | 'feeder_pct' | 'total_pct' | 'receptacle_load_pct' | 'at_flc_pct' }) {
  return <Val v={rulePct(id, k)} unit="%" src={voltageDropRule(id).domain} />;
}

/** A provision's figures in words: "1.5 % on the branch circuit, 2.5 % with the feeder". */
function Figures({ r }: { r: VoltageDropRule }): ReactNode {
  const v = (n: number) => <Val v={n} unit="%" src={r.domain} />;
  if (r.branch_pct !== undefined && r.feeder_pct !== undefined && r.total_pct !== undefined) {
    return (
      <>
        {v(r.branch_pct)} branch, {v(r.feeder_pct)} feeder, {v(r.total_pct)} together
      </>
    );
  }
  if (r.branch_pct !== undefined && r.total_pct !== undefined) {
    return (
      <>
        {v(r.branch_pct)}, {v(r.total_pct)} with the feeder
      </>
    );
  }
  if (r.feeder_pct !== undefined && r.total_pct !== undefined) {
    return (
      <>
        {v(r.feeder_pct)}, {v(r.total_pct)} with the branch circuit
      </>
    );
  }
  return v(r.total_pct as number);
}

export default function NecVoltageDropPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12">
          <PageTitle main="NEC Voltage Drop" sub="What is advice, and where a limit binds" joiner=": " />
        </header>

        <div className="mt-7 grid gap-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-12">
          <div className="space-y-5">
            <p className={LOOK_LEAD} data-src={BRANCH}>
              <strong>
                The NEC suggests a voltage drop of no more than <Val v={NOTES.onePct} unit="%" src={BRANCH} /> on a branch circuit or a feeder and{' '}
                <Val v={NOTES.totalPct} unit="%" src={BRANCH} /> on the two together.
              </strong>{' '}
              Both figures stand in informational notes, in 210.19 and 215.2(A) of the 2023 edition, and a note is advice.
            </p>
            <p className={P}>
              The code does set limits for two kinds of equipment, fire pumps and sensitive electronics, and some cities, energy codes and the boat
              standard set limits of their own. This page lists each one with the edition it was read in.
            </p>
            <p className={P}>
              To test a circuit against any of them, use the{' '}
              <Link href="/calculators/voltage-drop-calculator" className={LINK}>
                voltage drop calculator
              </Link>{' '}
              or work it out with the{' '}
              <Link href="/guides/voltage-drop-formula" className={LINK}>
                formula
              </Link>
              .
            </p>
          </div>
          <Figure
            caption={
              <>
                <span data-src={BRANCH}>
                  The notes count from the service to the farthest outlet. Feeder and branch circuit may not both use their full{' '}
                  <Val v={NOTES.onePct} unit="%" src={BRANCH} />: a feeder that takes <Val v={NOTES.totalPct - NOTES.onePct} unit="%" src={BRANCH} />{' '}
                  leaves <Val v={NOTES.onePct} unit="%" src={BRANCH} /> for the branch circuit.
                </span>
                <SourceLine domains={[BRANCH, FEEDER]} />
              </>
            }
          >
            <DropBudgetDiagram />
          </Figure>
        </div>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="says" className="space-y-5">
            <h2 id="says" className={H2}>
              What the NEC says
            </h2>
            <p className={P} data-src={BRANCH}>
              Two informational notes carry the figures, one for branch circuits and one for feeders. In nearly the same words, each says that
              conductors sized to keep the drop at the farthest outlet to <Val v={NOTES.onePct} unit="%" src={BRANCH} />, with no more than{' '}
              <Val v={NOTES.totalPct} unit="%" src={BRANCH} /> on feeders and branch circuits together, provide &ldquo;reasonable efficiency of
              operation.&rdquo; <strong>Efficiency is the only reason they give.</strong> Neither mentions safety.
            </p>
            <TextTable
              id="note-places"
              src={OLD}
              caption="Where the voltage drop notes sit, by NEC edition"
              className="max-w-[44rem]"
              columns={['Edition', 'Branch circuits', 'Feeders']}
              rows={[
                { key: '2017', src: OLD, cells: ['2017', '210.19(A)(1), Informational Note No. 4', '215.2(A)(1), Informational Note No. 2'] },
                {
                  key: '2023',
                  src: BRANCH,
                  cells: ['2023', '210.19, Informational Note', <span key="f" data-src={FEEDER}>215.2(A), Informational Note No. 2</span>],
                },
              ]}
            />
            <SourceLine domains={[OLD, BRANCH, FEEDER]} />
            <p className={P} data-src={OLD}>
              A third note explains why ampacity can&apos;t settle the question. In the 2017 edition, 310.15(A)(1) Informational Note No. 1 says the
              ampacities &ldquo;do not take voltage drop into consideration.&rdquo; A wire that carries its current within its rating can still lose
              too many volts on a long run, so the drop is a check of its own.
            </p>
          </section>

          <section aria-labelledby="requirement" className="space-y-4">
            <h2 id="requirement" className={H2}>
              Rule or advice?
            </h2>
            <p className={P} data-src={OLD}>
              Advice. Section 90.5(C) says informational notes &ldquo;are informational only and are not enforceable as requirements of this
              Code.&rdquo; Under the NEC alone, an inspector has no <Val v={NOTES.onePct} unit="%" src={BRANCH} /> or{' '}
              <Val v={NOTES.totalPct} unit="%" src={BRANCH} /> to hold an ordinary circuit to.
            </p>
            <p className={P}>A limit can bind in four ways:</p>
            <ul className={LOOK_LIST}>
              <li>
                <strong>An NEC rule for particular equipment.</strong> There is one for{' '}
                <a href="#binding" className={LINK}>
                  fire pumps and one for sensitive electronics
                </a>
                .
              </li>
              <li>
                <strong>A local amendment</strong> that writes a figure into the code a city or state adopts, as Chicago has.
              </li>
              <li>
                <strong>An energy code</strong> with a figure of its own.
              </li>
              <li>
                <strong>The job&apos;s own documents:</strong> a specification, or the minimum voltage in a maker&apos;s installation instructions.
              </li>
            </ul>
            <p className={P}>
              Where none of these applies, the notes&apos; figures are a design target you choose. They are a sensible one: the volts lost in the
              wire are energy you pay for,{' '}
              <span data-src={MOTOR_VOLTAGE_DOMAIN}>
                and a motor at <Val v={MOTOR_UNDERVOLTAGE.atPct} unit="%" src={MOTOR_VOLTAGE_DOMAIN} /> of its rated voltage gives{' '}
                <Val v={MOTOR_UNDERVOLTAGE.torqueLoss} unit="%" src={MOTOR_VOLTAGE_DOMAIN} /> less torque
              </span>
              .
            </p>
          </section>

          <section aria-labelledby="budget" className="space-y-4">
            <h2 id="budget" className={H2}>
              How the two figures fit together
            </h2>
            <p className={P}>
              The feeder runs from the service to the panel that holds the circuit&apos;s breaker, and the branch circuit from that breaker to the
              outlets. In a house whose main panel feeds the outlets directly there is no feeder, and only the first figure counts. A subpanel in a
              garage hangs on a feeder, so its circuits start with part of the{' '}
              <Val v={NOTES.totalPct} unit="%" src={BRANCH} /> already spent.
            </p>
            <h3 className={H3}>Example: a detached garage</h3>
            <p className={P} data-src={CALC}>
              The garage stands <Val v={GARAGE_FEEDER.input.lengthFt} unit="ft" src={CALC} /> from the main panel, on a{' '}
              <Val v={GARAGE_FEEDER.input.volts} unit="V" src={CALC} />, <Val v={GARAGE_FEEDER.input.amps} unit="A" src={CALC} /> feeder of{' '}
              <Size s="4" /> copper. Inside, a <Val v={GARAGE_BRANCH.input.amps} unit="A" src={CALC} /> circuit at{' '}
              <Val v={GARAGE_BRANCH.input.volts} unit="V" src={CALC} /> runs <Val v={GARAGE_BRANCH.input.lengthFt} unit="ft" src={CALC} /> of{' '}
              <Size s="12" /> copper to a workbench. With both at full load, the feeder drops{' '}
              <Val v={GARAGE_FEEDER.vdPct} unit="%" src={CALC} format={SIG} /> and the branch circuit{' '}
              <Val v={GARAGE_BRANCH.vdPct} unit="%" src={CALC} format={SIG} />. Together that is{' '}
              <strong>
                <Val v={GARAGE_TOTAL} unit="%" src={CALC} format={SIG} />
              </strong>
              , inside the notes&apos; <Val v={NOTES.totalPct} unit="%" src={BRANCH} />. The{' '}
              <Link href="/calculators/garage-subpanel-calculator" className={LINK}>
                garage subpanel calculator
              </Link>{' '}
              sizes such a feeder.
            </p>
          </section>

          <section aria-labelledby="volts" className="space-y-5">
            <h2 id="volts" className={H2}>
              The figures in volts
            </h2>
            <p className={P} data-src={CALC}>
              A voltmeter reads volts, so here are the two percentages on common systems. Use the first column for a branch circuit or a feeder alone
              and the second for both together.
            </p>
            <DataTable id="volts-table" variant="ruled" src={CALC} caption={`${NOTES.onePct} % and ${NOTES.totalPct} % of common system voltages, in volts`} className="max-w-[34rem]">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    System
                  </th>
                  <th scope="col" className={RTH}>
                    <Val v={NOTES.onePct} unit="%" src={BRANCH} />
                  </th>
                  <th scope="col" className={RTH}>
                    <Val v={NOTES.totalPct} unit="%" src={BRANCH} />
                  </th>
                  <th scope="col" className={RTH}>
                    Left at <Val v={NOTES.totalPct} unit="%" src={BRANCH} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {SYSTEM_VOLTS.map((v) => (
                  <tr key={v}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Val v={v} unit="V" src={nominal(v)} />
                    </th>
                    <td className={RTD}>
                      <Val v={(v * NOTES.onePct) / 100} unit="V" src={CALC} format={{ fixed: 2 }} />
                    </td>
                    <td className={RTD}>
                      <Val v={(v * NOTES.totalPct) / 100} unit="V" src={CALC} format={{ fixed: 2 }} />
                    </td>
                    <td className={RTD}>
                      <Val v={v - (v * NOTES.totalPct) / 100} unit="V" src={CALC} format={{ fixed: 2 }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[BRANCH, VOLTS]} />
          </section>

          <section aria-labelledby="binding" className="space-y-5">
            <h2 id="binding" className={H2}>
              Where the NEC sets a limit
            </h2>
            <p className={P} data-src={OLD}>
              Two articles put a voltage drop limit in the rules themselves, so it applies wherever the code is enforced. The figures below are
              from the 2017 edition; check the edition your jurisdiction has{' '}
              <span data-src={ADOPT}>
                adopted (
                <Link href="/guides/nec-code-compliance" className={LINK}>
                  NEC edition by state
                </Link>
                )
              </span>{' '}
              before you design to them.
            </p>
            <div className="space-y-1.5">
              <h3 className={H3}>Fire pumps, 695.7</h3>
              <p className={P} data-src={OLD}>
                While the motor starts, the voltage at the fire pump controller&apos;s line terminals may fall no more than{' '}
                <Pct id="fire-pump-start-2017" k="total_pct" /> below normal; emergency-run mechanical starting is excepted. While it runs at{' '}
                <Pct id="fire-pump-run-2017" k="at_flc_pct" /> of its full-load current, the voltage at the controller&apos;s load terminals may fall no
                more than <Pct id="fire-pump-run-2017" k="total_pct" /> below the motor&apos;s rating. A motor draws more than its full-load
                current while it starts, so the first limit applies at the circuit&apos;s heaviest load.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Sensitive electronic equipment, 647.4(D)</h3>
              <p className={P} data-src={OLD}>
                Article 647 covers separately derived systems of <Val v={120} unit="V" src={OLD} /> line to line and{' '}
                <Val v={60} unit="V" src={OLD} /> to ground that supply sensitive electronic equipment. On those,{' '}
                <strong>fixed equipment</strong> may see a drop of <Pct id="sensitive-fixed-2017" k="branch_pct" /> on its branch circuit and{' '}
                <Pct id="sensitive-fixed-2017" k="total_pct" /> with the feeder. For <strong>cord-connected equipment</strong> the figures are{' '}
                <Pct id="sensitive-cord-2017" k="branch_pct" /> and <Pct id="sensitive-cord-2017" k="total_pct" />, with the load on the receptacles
                taken as <Pct id="sensitive-cord-2017" k="receptacle_load_pct" /> of the circuit&apos;s rating.
              </p>
            </div>
          </section>

          <section aria-labelledby="local" className="space-y-4">
            <h2 id="local" className={H2}>
              Cities, energy codes and boats
            </h2>
            <ul className={LOOK_LIST}>
              <li data-src={CHICAGO}>
                <strong>Chicago</strong> makes the notes&apos; figures binding: sections 14E-2-210 and 14E-2-215 of its electrical code cap the drop at{' '}
                <Pct id="chicago" k="branch_pct" /> on branch circuits, <Pct id="chicago" k="feeder_pct" /> on feeders and{' '}
                <Pct id="chicago" k="total_pct" /> in total.
              </li>
              <li data-src={DOE}>
                <strong>ASHRAE/IES Standard 90.1-2016</strong>, the energy standard for commercial buildings, allows{' '}
                <Pct id="ashrae-901-2016" k="total_pct" /> on feeders and branch circuits together. Earlier editions capped them apart, at{' '}
                <Val v={voltageDropRule('ashrae-901-2016').before?.feeder_pct as number} unit="%" src={DOE} /> and{' '}
                <Val v={voltageDropRule('ashrae-901-2016').before?.branch_pct as number} unit="%" src={DOE} />.
              </li>
              <li data-src={T24}>
                <strong>California&apos;s Title 24, Part 6</strong> (2025), §130.5(c), sets the same{' '}
                <Pct id="title24-2025" k="total_pct" /> to the farthest load, except where the state&apos;s electrical code gives a circuit its own
                figure, as it does for fire pumps.
              </li>
              <li data-src={ABYC}>
                <strong>Boats:</strong> ABYC E-11 allows <Pct id="abyc-critical" k="total_pct" /> on critical circuits, among them panelboard feeders,
                bilge blowers, electronics and navigation lights, and <Pct id="abyc-other" k="total_pct" /> on the others.
              </li>
            </ul>
            <p className={P}>
              Other places have amendments of their own. The office that inspects the work, the authority having jurisdiction, can tell you which
              edition and which changes it enforces.
            </p>
          </section>

          <section aria-labelledby="table" className="space-y-5">
            <h2 id="table" className={H2}>
              Every figure in one table
            </h2>
            <Figure
              caption={
                <>
                  <span>The largest total drop each provision allows. Solid bars bind where their code or standard applies; the hatched bar is advice.</span>
                  <SourceLine domains={[BRANCH, OLD, CHICAGO, DOE, T24, ABYC]} />
                </>
              }
            >
              <DropLimitsChart bars={BARS} src={OLD} />
            </Figure>
            <TextTable
              id="provisions"
              src={OLD}
              caption="Voltage drop provisions, what each covers and whether it binds"
              columns={['Provision', 'Largest drop', 'Status', 'Applies to', 'Read in']}
              rows={TABLE_ROWS.map((r) => ({
                key: r.id,
                src: r.domain,
                cells: [
                  NAMES[r.id] ?? `${r.ref}${r.part ? ', note' : ''}`,
                  <Figures key="v" r={r} />,
                  r.binding ? 'Binds' : 'Advice',
                  r.applies_to,
                  r.edition,
                ],
              }))}
            />
            <SourceLine domains={[BRANCH, FEEDER, OLD, CHICAGO, DOE, T24, ABYC]} />
          </section>

          <section aria-labelledby="check" className="space-y-5">
            <h2 id="check" className={H2}>
              Checking a circuit
            </h2>
            <p className={P} data-src={CALC}>
              Take a <Val v={CHECK.volts} unit="V" src={CALC} />, <Val v={CHECK.amps} unit="A" src={CALC} /> circuit that runs{' '}
              <Val v={CHECK.lengthFt} unit="ft" src={CALC} /> one way to a resistive load in PVC conduit. Its drop on three copper sizes:
            </p>
            <DataTable id="check-table" variant="ruled" src={CALC} caption="A 20 A, 120 V circuit 100 ft long on three copper sizes" className="max-w-[34rem]">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    Size
                  </th>
                  <th scope="col" className={RTH}>
                    Drop
                  </th>
                  <th scope="col" className={RTH}>
                    Of the supply
                  </th>
                  <th scope="col" className={RTH}>
                    Against <Val v={NOTES.onePct} unit="%" src={BRANCH} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {CHECK_ROWS.map((r) => (
                  <tr key={r.input.size}>
                    <th scope="row" className={RSTICKY_TD}>
                      <Size s={r.input.size} />
                    </th>
                    <td className={RTD}>
                      <Val v={r.vdVolts} unit="V" src={CALC} format={SIG} />
                    </td>
                    <td className={RTD}>
                      <Val v={r.vdPct} unit="%" src={CALC} format={SIG} />
                    </td>
                    <td className={RTD}>{asShown(r.vdPct) <= NOTES.onePct ? 'within' : 'above'}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <SourceLine domains={[TABLES]} />
            <p className={P} data-src={CALC}>
              <strong>
                <Size s={CHECK_FIT.input.size} /> is the first size within <Val v={NOTES.onePct} unit="%" src={BRANCH} />
              </strong>
              , though <Size s="12" /> carries the current. The{' '}
              <Link href="/guides/voltage-drop-chart" className={LINK}>
                voltage drop chart
              </Link>{' '}
              shows the same comparison for every size, current and voltage at once.
            </p>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions
            </h2>
            <div className="space-y-1.5">
              <h3 className={H3}>What is the maximum voltage drop the NEC allows?</h3>
              <p className={P} data-src={OLD}>
                For ordinary circuits it sets none; the notes suggest <Val v={NOTES.onePct} unit="%" src={BRANCH} /> and{' '}
                <Val v={NOTES.totalPct} unit="%" src={BRANCH} />. The limits it does set, in the 2017 text, are{' '}
                <Pct id="fire-pump-start-2017" k="total_pct" /> at a fire pump while it starts and <Pct id="fire-pump-run-2017" k="total_pct" /> while it
                runs, and <Pct id="sensitive-cord-2017" k="branch_pct" /> to <Pct id="sensitive-fixed-2017" k="total_pct" /> on Article 647 systems.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                When do you use <Val v={NOTES.onePct} unit="%" src={BRANCH} /> and when <Val v={NOTES.totalPct} unit="%" src={BRANCH} />?
              </h3>
              <p className={P} data-src={BRANCH}>
                <Val v={NOTES.onePct} unit="%" src={BRANCH} /> for a branch circuit or a feeder taken alone, <Val v={NOTES.totalPct} unit="%" src={BRANCH} />{' '}
                for the two added up, from the service to the farthest outlet.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Can an inspector fail a circuit for voltage drop?</h3>
              <p className={P}>
                Under the NEC alone, only on the equipment above. A local amendment or an energy code can give the inspector a figure to enforce, so
                ask before the walls are closed: replacing wire that is too small for the distance is the expensive way to find out.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>
                What is an acceptable drop on <Val v={120} unit="V" src={VOLTS} /> and <Val v={240} unit="V" src={VOLTS} />?
              </h3>
              <p className={P} data-src={CALC}>
                By the notes, <Val v={(120 * NOTES.onePct) / 100} unit="V" src={CALC} format={{ fixed: 1 }} /> on a{' '}
                <Val v={120} unit="V" src={VOLTS} /> branch circuit and <Val v={(240 * NOTES.onePct) / 100} unit="V" src={CALC} format={{ fixed: 1 }} /> on
                a <Val v={240} unit="V" src={VOLTS} /> one; with the feeder, <Val v={(120 * NOTES.totalPct) / 100} unit="V" src={CALC} /> and{' '}
                <Val v={(240 * NOTES.totalPct) / 100} unit="V" src={CALC} />.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className={H3}>Do the notes apply to low-voltage DC?</h3>
              <p className={P}>
                They speak of power, heating and lighting loads and name no voltage. For a battery or landscape-lighting run the makers&apos;
                instructions matter more, since the same few tenths of a volt weigh far more at <Val v={12} unit="V" src={CALC} />. The{' '}
                <Link href="/calculators/low-voltage-calculator" className={LINK}>
                  low voltage calculator
                </Link>{' '}
                takes any target, and the{' '}
                <Link href="/calculators/landscape-lighting-voltage-drop-calculator" className={LINK}>
                  landscape lighting calculator
                </Link>{' '}
                shows what each light on a cable gets.
              </p>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[BRANCH, FEEDER, OLD, CHICAGO, DOE, T24, ABYC, TABLES, AMP, VOLTS, MOTOR_VOLTAGE_DOMAIN]}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={LOOK_SOURCES_LIST}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              The{' '}
              <Link href="/methodology#voltage-drop-notes" className={LINK}>
                methodology page
              </Link>{' '}
              describes each source and the editions read. This page explains published rules; it is not legal advice, and the local code office has
              the last word. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the National Fire Protection Association;
              wiresizes.com is not affiliated with or endorsed by NFPA.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}
