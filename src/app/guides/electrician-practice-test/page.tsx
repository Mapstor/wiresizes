import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { ArticleSchema } from '@/components/seo/ArticleSchema';
import { PracticeTest } from '@/components/calculators/PracticeTest';
import { Byline } from '@/components/content/Byline';
import { ChartPicture } from '@/components/content/ChartPicture';
import { DataTable, RSTICKY_TD, RSTICKY_TH, RTD, RTH } from '@/components/content/DataTable';
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { SourceLine } from '@/components/content/SourceLine';
import { Sources } from '@/components/content/Sources';
import { TextTable } from '@/components/content/TextTable';
import { Val } from '@/components/content/Val';
import { ValText } from '@/components/content/ValText';
import { LookGuideBody } from '@/components/layout/LookGuideBody';
import { OnThisPage } from '@/components/look/OnThisPage';
import { PageTitle } from '@/components/look/PageTitle';
import { WorkedProblem } from '@/components/practice/WorkedProblem';
import {
  LOOK_BYLINE,
  LOOK_BYLINE_LINK,
  LOOK_CAPTION,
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
import { DOMAINS } from '@/lib/calculations/practice-test';
import { articleDates } from '@/lib/page-dates';
import { shareImages } from '@/lib/page-picture';
import { NUMBER_DOMAINS, NUMBER_GROUPS } from '@/lib/exam-numbers';
import {
  CALIFORNIA,
  EDITIONS,
  EXAM_FACTS,
  EXAM_ROWS,
  FIRST_QUESTIONS,
  KINDS,
  LONGEST,
  MASTERS,
  MASTER_MORE,
  PROBLEMS,
  SHORTEST,
  SLOWEST,
  TEXAS,
  TEXAS_ROWS,
  THREE_TO_FOUR_HOURS,
  clock,
} from '@/lib/practice-test-page';

// /guides/electrician-practice-test (WSZ-058): a free practice test for the journeyman and master exams, made from this site's own
// tables, with the exams of 20 states beside it. One page for both licenses and every state: the test and the facts are the same,
// only the settings differ. The guides and calculators keep "how is it done"; this page asks and checks.
const ROUTE = '/guides/electrician-practice-test';
const URL = `https://wiresizes.com${ROUTE}`;
const TITLE = 'Free Electrician Practice Test: Journeyman and Master';
const DESCRIPTION =
  'Free practice test for the journeyman and master electrician exams on the 2023 NEC: 10, 25 or 50 questions, every answer worked out, printable, no sign-up.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: ROUTE },
  openGraph: { type: 'article', locale: 'en_US', siteName: 'WireSizes.com', title: TITLE, description: DESCRIPTION, url: URL, images: shareImages(ROUTE) },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: shareImages(ROUTE) },
};

const EXAMS = EXAM_FACTS.domain;
const NEC_2026 = 'nec-2026-edition';
const L220 = 'nec-220-load-calcs';
const T310 = 'nec-310-16';

const TOC: ([string, string] | [string, string, string])[] = [
  ['problems', 'Practice problems, worked out'],
  ['exam', `The exam in ${EXAM_FACTS.states} states`, EXAMS],
  ['hard', 'How hard the exam is'],
  ['mistakes', 'Mistakes that cost points'],
  ['numbers', 'Numbers worth knowing by heart'],
  ['tables', 'Tables to find fast'],
  ['master', 'Journeyman or master'],
  ['made', 'How the questions are made'],
  ['faq', 'Questions about the exam'],
  ['sources', 'Sources'],
];

const articleData = { headline: 'Electrician Practice Test, Journeyman and Master', description: DESCRIPTION, url: URL, ...articleDates(ROUTE) };

const Pct = ({ v, src = EXAMS }: { v: number; src?: string }) => <Val v={v} unit="%" src={src} format={{ fixed: 0 }} />;
const names = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
const Words = (n: number) => WORDS[n][0].toUpperCase() + WORDS[n].slice(1);
const ed = (y: string) => EDITIONS.find((e) => e.edition === y)?.states ?? [];
if (EXAM_FACTS.fastest.minutes / SLOWEST.pace >= 0.5) throw new Error('practice test page: the fastest exam no longer gives less than half the time of the slowest');
const COMMON = 80;
if (EXAM_ROWS.filter((r) => r.questions === COMMON).length < 5) throw new Error('practice test page: 80 questions is no longer the most common length');

export default function PracticeTestPage() {
  return (
    <div className={LOOK_PAGE}>
      <article className="container pb-16">
        <ArticleSchema article={articleData} />

        <header className="pt-10 sm:pt-12 xl:flex xl:items-end xl:justify-between xl:gap-x-14">
          <PageTitle main="Electrician Practice Test" sub="journeyman and master, on the 2023 NEC" />
          <p className={clsx(LOOK_LEAD, 'mt-4 sm:mt-5 xl:mt-0 xl:max-w-[24.5rem] xl:shrink-0 xl:!text-[17.5px] xl:!leading-[1.5]')}>
            Free, no sign-up. Every answer is worked out, the wrong ones too.
          </p>
        </header>

        <section aria-label="Practice test" data-src="calc:practice-test" className="mt-6 border-t-2 border-ink pt-5 sm:mt-7 sm:pt-6">
          <PracticeTest first={FIRST_QUESTIONS} facts={EXAM_FACTS} />
        </section>

        <LookGuideBody className="mt-12 border-t border-cut-rule pt-10">
          <OnThisPage items={TOC} />

          <section aria-labelledby="problems" className="space-y-5">
            <h2 id="problems" className={H2}>
              Practice problems, worked out
            </h2>
            <p className={P}>
              One problem from each corner of the exam, from Ohm&apos;s law to the clear space in front of a panel. Try it first. The answer then shows the steps and <strong>the mistake behind each wrong
              choice</strong>.
            </p>
            <div className="grid gap-x-14 gap-y-9 pt-2 md:grid-cols-2">
              {PROBLEMS.map((p) => (
                <WorkedProblem key={p.id} problem={p} />
              ))}
            </div>
          </section>

          <section aria-labelledby="exam" className="space-y-5">
            <h2 id="exam" className={H2} data-src={EXAMS}>
              The journeyman exam in {EXAM_FACTS.states} states
            </h2>
            <p className={P} data-src={EXAMS}>
              There is no single exam. Those below run from {SHORTEST.questions} questions in {SHORTEST.state} to {LONGEST.questions} in {LONGEST.state}.{' '}
              <strong>
                {Words(EXAM_FACTS.low.states)} states pass you at <Pct v={EXAM_FACTS.low.pct} />, {WORDS[EXAM_FACTS.high.states]} at <Pct v={EXAM_FACTS.high.pct} />.
              </strong>{' '}
              Time differs most: {EXAM_FACTS.fastest.state} gives you less than half the minutes for a question that {SLOWEST.state} does.
            </p>
            <DataTable
              id="state-exams"
              variant="ruled"
              src={EXAMS}
              dense
              wrapLabels
              caption="Journeyman electrician exams by state: questions, time, passing score and code edition"
            >
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    State
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    Questions
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    Hours
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0 max-sm:hidden')}>
                    Minutes each
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    To pass
                  </th>
                  <th scope="col" className={clsx(RTH, '!min-w-0')}>
                    NEC
                  </th>
                </tr>
              </thead>
              <tbody>
                {EXAM_ROWS.map((r) => (
                  <tr key={r.code}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!font-display !text-[15px] max-sm:!text-[14px]')}>
                      <a href={r.url} className={LINK}>
                        {r.state}
                      </a>
                      {r.mark && (
                        <sup className="ml-0.5 font-figures text-[11.5px] font-normal">
                          <a href={`#exam-note-${r.mark}`} aria-label={`Note ${r.mark}`} className="px-0.5">
                            {r.mark}
                          </a>
                        </sup>
                      )}
                    </th>
                    <td className={RTD}>{r.questions}</td>
                    <td className={RTD}>{clock(r.minutes)}</td>
                    <td className={clsx(RTD, 'max-sm:hidden')}>
                      <Num v={r.pace} src={EXAMS} format={{ fixed: 1 }} />
                    </td>
                    <td className={RTD}>
                      <Pct v={r.passPct} />
                    </td>
                    <td className={RTD}>
                      {r.nec.length
                        ? r.nec.map((y, k) => (
                            <span key={y} className="max-sm:block">
                              {k > 0 && ' '}
                              {y}
                              {k < r.nec.length - 1 && ' or'}
                            </span>
                          ))
                        : 'varies'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <ol className={clsx(LOOK_CAPTION, 'list-decimal space-y-1 pl-6 md:columns-2 md:gap-x-14')} data-src={EXAMS}>
              {EXAM_ROWS.filter((r) => r.mark).map((r) => (
                <li key={r.code} id={`exam-note-${r.mark}`} className="scroll-mt-24 break-inside-avoid">
                  {r.state}: {r.note}.
                </li>
              ))}
            </ol>
            <p className={LOOK_CAPTION} data-src={EXAMS}>
              Each state&apos;s name links the paper its row comes from. States whose papers give no number of questions, or whose papers contradict each other, are left out.
            </p>
            <h3 className={H3}>Which NEC is the exam on?</h3>
            <p className={P} data-src={EXAMS}>
              {names(ed('2026'))} already test on the 2026 edition, and Arkansas does from January 1, 2027. {Words(ed('2023').length)} states use 2023 and {WORDS[ed('2020').length]} use 2020. Connecticut&apos;s
              bulletin lists both books, and Oregon names the edition in its approval letter. The edition your state builds by can be another one:{' '}
              <Link href="/guides/nec-code-compliance#states" className={LINK}>
                see the NEC edition by state
              </Link>
              .
            </p>
            <p className={P} data-src={NEC_2026}>
              <strong>This test follows the 2023 edition.</strong> For a 2026 exam, mind two changes: a dwelling&apos;s lighting counts <Val v={2} unit="VA" src={NEC_2026} /> for each square foot instead of{' '}
              <Val v={3} unit="VA" src={L220} />, and the load calculations have moved from Article 220 to Article 120.
            </p>
          </section>

          <section aria-labelledby="hard" className="space-y-5">
            <h2 id="hard" className={H2}>
              How hard is the journeyman exam?
            </h2>
            <p className={P} data-src={TEXAS.domain}>
              In Texas <strong>fewer than one try in four passes</strong>. From September 2025 through March 2026, <Pct v={TEXAS.pass.calculations.pct} src={TEXAS.domain} /> of{' '}
              <Num v={TEXAS.pass.calculations.attempts} src={TEXAS.domain} /> tries at the calculations part and <Pct v={TEXAS.pass.knowledge.pct} src={TEXAS.domain} /> of{' '}
              <Num v={TEXAS.pass.knowledge.attempts} src={TEXAS.domain} /> at the code part succeeded, first tries and repeats together.{' '}
              <span data-src={CALIFORNIA.domain}>
                California did better in {CALIFORNIA.year}: <Pct v={CALIFORNIA.firstPct} src={CALIFORNIA.domain} /> of the general electricians passed at the first try and{' '}
                <Pct v={CALIFORNIA.repeatPct} src={CALIFORNIA.domain} /> of those who came back.
              </span>
            </p>
            <TexasBars />
            <p className={P} data-src={TEXAS.domain}>
              A first-time candidate gets <Num v={TEXAS.mean.mean} src={TEXAS.domain} format={{ fixed: 1 }} /> of the {TEXAS.mean.max} scored calculations right on average, and it takes {TEXAS.needed} to pass.
              Theory goes well enough.{' '}
              <strong>
                Services and grounding, branch circuits, feeders, and special places such as RV parks cost the most
              </strong>
              : they hold {TEXAS.costly.questions} of the {TEXAS.mean.max} questions and <Pct v={TEXAS.costly.lostPct} src={TEXAS.domain} /> of the points lost.
            </p>
          </section>

          <section aria-labelledby="mistakes" className="space-y-5">
            <h2 id="mistakes" className={H2}>
              Mistakes that cost points
            </h2>
            <p className={P}>Each wrong choice in this test is what you get when you skip one step. These eight slips are behind many of them.</p>
            <ul className={LOOK_LIST_PAIR}>
              <li data-src={T310}>
                <strong>The wrong column of Table 310.16.</strong> THHN starts from <Val v={90} unit="°C" src={T310} /> when you correct for heat and bundling. The terminals, <Val v={60} unit="°C" src="nec-110-14c" />{' '}
                or <Val v={75} unit="°C" src="nec-110-14c" />, still have the last word.{' '}
                <Link href="/guides/nec-table-310-16" className={LINK}>
                  Worked problems
                </Link>
              </li>
              <li data-src="nec-430-circuits">
                <strong>The nameplate where the table belongs.</strong> A motor&apos;s wires and breaker go by Tables 430.247 to 430.250. Only the overload device goes by the nameplate (430.6(A)).{' '}
                <Link href="/calculators/horsepower-to-amps-calculator" className={LINK}>
                  Motor currents
                </Link>
              </li>
              <li data-src="nec-ch9-t8-t9">
                <strong>Twice the length on three-phase.</strong> The current goes out and back on a single-phase circuit, so the length counts twice. On three-phase it counts √3 times.{' '}
                <Link href="/guides/voltage-drop-formula" className={LINK}>
                  Both formulas
                </Link>
              </li>
              <li data-src="nec-314-16-box-fill">
                <strong>Every ground counted in a box.</strong> Up to four ground wires count as one, and a receptacle or switch counts as two (314.16(B)).{' '}
                <Link href="/calculators/box-fill-calculator" className={LINK}>
                  Box fill, line by line
                </Link>
              </li>
              <li data-src="nec-440-hvac">
                <strong>An air conditioner wired for its breaker.</strong> The plate gives two numbers. MCA sizes the wire, MOCP limits the breaker, and the breaker may be the larger of the two.{' '}
                <Link href="/calculators/air-conditioner-calculator" className={LINK}>
                  AC circuits
                </Link>
              </li>
              <li data-src="nec-310-12">
                <strong>Full size for a house service.</strong> Service wires of a dwelling need <Val v={83} unit="%" src="nec-310-12" /> of the rating (310.12). <Val v={200} unit="A" src="nec-310-12" /> takes{' '}
                <Size s="2/0" /> copper or <Size s="4/0" /> aluminum.{' '}
                <Link href="/guides/wire-size-for-200-amp" className={LINK}>
                  200 amp service
                </Link>
              </li>
              <li data-src={L220}>
                <strong>A range at its nameplate.</strong> One household range of up to <Val v={12} unit="kW" src={L220} /> counts as <Val v={8} unit="kW" src={L220} /> in a load calculation (Table 220.55).{' '}
                <Link href="/calculators/range-calculator" className={LINK}>
                  Range loads
                </Link>
              </li>
              <li data-src="nec-250-grounding">
                <strong>A small ground beside larger wires.</strong> Wires made larger for voltage drop take their ground with them, in the same proportion (250.122(B)).{' '}
                <Link href="/calculators/ground-wire-calculator" className={LINK}>
                  Ground wire sizes
                </Link>
              </li>
            </ul>
          </section>

          <section aria-labelledby="numbers" className="space-y-5">
            <h2 id="numbers" className={H2}>
              Numbers worth knowing by heart
            </h2>
            <p className={P}>
              You may use the code book, but the clock runs while you search it. These are the values behind the look-up questions, all from the 2023 NEC. <strong>Each one you know saves you a search.</strong>
            </p>
            <div className="gap-x-14 pt-1 lg:columns-2">
              {NUMBER_GROUPS.map((g) => (
                <div key={g.id} className="mb-8 break-inside-avoid">
                  <h3 id={g.id} className={clsx(H3, 'scroll-mt-24')}>
                    {g.title}
                  </h3>
                  <table aria-labelledby={g.id} className="mt-2 w-full border-collapse border-t-2 border-ink text-left">
                    <thead className="sr-only">
                      <tr>
                        <th scope="col">Value</th>
                        <th scope="col">What it is, and its section</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.rows.map((r) => (
                        <tr key={r.key} data-src={r.src} className="border-b border-cut-rule align-baseline">
                          <th scope="row" className="w-[8rem] whitespace-nowrap py-2 pr-3 font-display text-[17px] font-extrabold tracking-[-0.01em] text-ink">
                            <ValText parts={r.value} />
                          </th>
                          <td className="py-2 text-[15.5px] leading-[1.45] text-ink">
                            <ValText parts={r.what} />{' '}
                            <span className="text-[14px] text-cut-muted">
                              {r.ref.split(/(?<=[,;]) /).map((s) => (
                                <span key={s} className="mr-1 inline-block whitespace-nowrap">
                                  {s}
                                </span>
                              ))}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
            <p className={P}>The same numbers on one sheet, to print or to keep on your phone:</p>
            <ChartPicture id="electrical-code-cheat-sheet" />
          </section>

          <section aria-labelledby="tables" className="space-y-5">
            <h2 id="tables" className={H2}>
              Tables to find fast in the code book
            </h2>
            <p className={P} data-src={NEC_2026}>
              Most calculations start in one of these places. The numbers are those of the 2023 book. In the 2026 book Article 220 is Article 120 and the burial depths stand in Table 300.7(A).
            </p>
            <TextTable
              id="book-tables"
              src={T310}
              caption="Where the 2023 NEC keeps what an exam asks for"
              columns={['You need', 'Look in', 'On this site']}
              rows={BOOK_ROWS.map((r) => ({
                key: r.need,
                src: r.src,
                cells: [
                  r.need,
                  r.where,
                  <Link key="l" href={r.href} className={LINK}>
                    {r.page}
                  </Link>,
                ],
              }))}
            />
            <p className={LOOK_CAPTION} data-src="nec-250-grounding">
              The sizes this site gives from Table 250.66 are those of NFPA&apos;s 2020 grounding fact sheet.
            </p>
          </section>

          <section aria-labelledby="master" className="space-y-5">
            <h2 id="master" className={H2}>
              Journeyman or master
            </h2>
            <p className={P} data-src={EXAMS}>
              A master exam is the longer one. In the four states whose papers give both, it has{' '}
              <strong>
                {MASTER_MORE[0]} to {MASTER_MORE[1]} more questions
              </strong>{' '}
              and the same passing score, <Pct v={MASTERS[0].passPct} />.
            </p>
            <DataTable id="master-exams" variant="ruled" src={EXAMS} caption="Journeyman and master exams: questions and hours" className="max-w-[40rem]">
              <thead>
                <tr>
                  <th scope="col" className={clsx(RTH, RSTICKY_TH)}>
                    State
                  </th>
                  <th scope="col" className={RTH}>
                    Journeyman
                  </th>
                  <th scope="col" className={RTH}>
                    Master
                  </th>
                </tr>
              </thead>
              <tbody>
                {MASTERS.map((m) => (
                  <tr key={m.code}>
                    <th scope="row" className={clsx(RSTICKY_TD, '!font-display !text-[15px]')}>
                      {m.state}
                    </th>
                    <td className={RTD}>
                      {m.journeyman.questions} in {clock(m.journeyman.minutes)}
                    </td>
                    <td className={RTD}>
                      {m.questions} in {clock(m.minutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <p className={P}>
              For a master electrician practice test, choose Master above the topics. Four questions in ten then come from what this test keeps for that license: feeder taps, the protection of a transformer, a
              feeder for several motors, the neutral of a feeder with ranges and dryers, the optional method, apartment houses, RV parks, the ground of upsized wires, and conduits with wires of two sizes.
            </p>
          </section>

          <section aria-labelledby="made" className="space-y-5">
            <h2 id="made" className={H2}>
              How the questions are made
            </h2>
            <div className={LOOK_PAIR}>
              <p className={P} data-src="calc:practice-test">
                <strong>None of them comes from a real exam, a prep book or a question bank.</strong> The test picks the values, this site&apos;s calculators work out the answer, and the wrong answers are what you get
                with a common mistake. There are {KINDS.all} kinds of questions, {KINDS.calc} to work out and {KINDS.code} to look up, so a new test has new numbers every time.
              </p>
              <p className={P} data-src={TEXAS.domain}>
                Each value comes from the 2023 NEC or a source listed at the foot of this page. As on the Texas exam, an exception or an optional method counts only where the question names it.{' '}
                <Link href="/methodology#practice-method" className={LINK}>
                  The method, step by step
                </Link>
              </p>
              <p className={P}>
                The test remembers your answers while this browser tab is open, so you can read up on a topic and come back. A link to a test brings up the same questions for anyone who opens it.
              </p>
              <p className={P}>
                If an answer looks wrong to you,{' '}
                <Link href="/contact" className={LINK}>
                  write to us
                </Link>{' '}
                with the link of the test and the number of the question.
              </p>
            </div>
          </section>

          <section aria-labelledby="faq" className="space-y-6">
            <h2 id="faq" className={H2}>
              Questions about the exam
            </h2>
            <div className="grid gap-x-14 gap-y-7 md:grid-cols-2">
              <Question q="How many questions are on the journeyman electrician exam?" src={EXAMS}>
                Between {SHORTEST.questions} and {LONGEST.questions} in the {EXAM_FACTS.states} states above. {COMMON} is the most common number.
              </Question>
              <Question q="What score do you need to pass?" src={EXAMS}>
                <Pct v={EXAM_FACTS.low.pct} /> in most states. {names(EXAM_ROWS.filter((r) => r.passPct === EXAM_FACTS.high.pct).map((r) => r.state))} ask for <Pct v={EXAM_FACTS.high.pct} />. On an exam of {COMMON}{' '}
                questions that is {(COMMON * EXAM_FACTS.low.pct) / 100} or {(COMMON * EXAM_FACTS.high.pct) / 100} right answers.
              </Question>
              <Question q="Is the journeyman exam open book?" src={EXAMS}>
                Yes, in all {EXAM_FACTS.states} states above, with one exception: the theory part in New Mexico. California, Colorado and Minnesota hand you the code book for the test.
              </Question>
              <Question q="How long is the exam?" src={EXAMS}>
                From two and a half hours in Michigan to five and a half in Minnesota. {Words(THREE_TO_FOUR_HOURS)} of the {EXAM_FACTS.states} states give you three to four hours.
              </Question>
              <Question q="How do I prepare for the exam with this test?" src={EXAMS}>
                Take 25 mixed questions with the answers at the end and your code book open, as on the exam. Then press “Only the topics I missed” until you pass each of them. Watch the clock as well:{' '}
                {EXAM_FACTS.fastest.state} gives you <Num v={EXAM_FACTS.fastest.minutes} src={EXAMS} format={{ fixed: 1 }} /> minutes a question, {SLOWEST.state} <Num v={SLOWEST.pace} src={EXAMS} format={{ fixed: 1 }} />.
              </Question>
              <Question q="Can I print this practice test or save it as a PDF?" src="calc:practice-test">
                Yes. “Print the test above” puts the questions first and the answers with their working on a page of their own. Choose “Save as PDF” in the print window to keep it as a file.
              </Question>
              <Question q="Is the practice test free?" src="calc:practice-test">
                Yes, all {KINDS.all} kinds of questions, both levels and the printed sheet. There is no sign-up, no email to give and nothing to buy.
              </Question>
              <Question q="Can I practice one topic only?" src="calc:practice-test">
                Yes. Choose the topics under “Make your own test”, or press “Only the topics I missed” when you see your result.
              </Question>
            </div>
          </section>

          <section aria-label="Sources and notices" className={LOOK_SOURCES_SECTION}>
            <Sources
              domains={[EXAMS, TEXAS.domain, CALIFORNIA.domain, ...NUMBER_DOMAINS, ...DOMAINS]}
              hrefs={{ [EXAMS]: '#state-exams' }}
              headingClassName={LOOK_SOURCES_HEADING}
              listClassName={clsx(LOOK_SOURCES_LIST, 'lg:columns-2 lg:gap-x-14')}
              linkClassName={LINK}
              noteClassName={LOOK_SOURCES_NOTE}
            />
            <p>
              A practice test shows where you stand. It does not guarantee a pass, and no exam board has reviewed it. NFPA 70®, National Electrical Code® and NEC® are registered trademarks of the National Fire Protection
              Association; wiresizes.com is not affiliated with or endorsed by NFPA, a state or an exam company.
            </p>
          </section>
          <Byline route={ROUTE} className={LOOK_BYLINE} linkClassName={LOOK_BYLINE_LINK} />
        </LookGuideBody>
      </article>
    </div>
  );
}

const BOOK_ROWS: { need: string; where: string; page: string; href: string; src: string }[] = [
  { need: 'Ampacity of a wire', where: 'Table 310.16', page: 'Table 310.16', href: '/guides/nec-table-310-16', src: T310 },
  { need: 'Its loss to heat and bundling', where: 'Tables 310.15(B)(1)(1) and 310.15(C)(1)', page: 'Ampacity calculator', href: '/calculators/ampacity-calculator', src: 'nec-310-15-corrections' },
  { need: 'Service wires of a house', where: 'Table 310.12', page: 'Service entrance calculator', href: '/calculators/service-entrance-calculator', src: 'nec-310-12' },
  { need: 'Breaker ratings, small wires', where: 'Table 240.6(A) and 240.4(D)', page: 'Breaker size calculator', href: '/calculators/circuit-breaker-calculator', src: 'nec-240-ocpd' },
  { need: 'Ground wire of a circuit', where: 'Table 250.122', page: 'Ground wire size calculator', href: '/calculators/ground-wire-calculator', src: 'nec-250-grounding' },
  { need: 'Wire to the ground rod or water pipe', where: 'Table 250.66', page: 'Ground wire size calculator', href: '/calculators/ground-wire-calculator', src: 'nec-250-grounding' },
  { need: 'Box fill', where: 'Tables 314.16(A) and 314.16(B)(1)', page: 'Box fill calculator', href: '/calculators/box-fill-calculator', src: 'nec-314-16-box-fill' },
  { need: 'Conduit fill', where: 'Annex C for wires of one size; Chapter 9, Tables 1, 4 and 5 for a mix', page: 'Conduit fill chart', href: '/guides/conduit-fill-chart', src: 'nec-ch9-fill' },
  { need: 'Resistance for voltage drop', where: 'Chapter 9, Tables 8 and 9', page: 'Voltage drop with the NEC’s tables', href: '/guides/nec-voltage-drop', src: 'nec-ch9-t8-t9' },
  { need: 'Burial depth', where: 'Table 300.5(A)', page: 'Conduit burial depth', href: '/guides/conduit-burial-depth', src: 'nec-300-5-burial' },
  { need: 'Load of a house', where: '220.41, Tables 220.45, 220.54 and 220.55, or the optional method of 220.82', page: 'Residential load calculator', href: '/calculators/residential-load-calculator', src: L220 },
  { need: 'Current of a motor', where: 'Tables 430.248 (single-phase) and 430.250 (three-phase)', page: 'Horsepower to amps', href: '/calculators/horsepower-to-amps-calculator', src: 'nec-430-flc' },
  { need: 'Breaker of a motor', where: 'Table 430.52(C)(1)', page: 'Worked problem above', href: '#problem-motor-breaker', src: 'nec-430-circuits' },
  { need: 'Protection of a transformer', where: 'Table 450.3(B)', page: 'Transformer amps from kVA', href: '/calculators/kva-to-amps-calculator', src: 'nec-transformer-switch' },
  { need: 'Clear space at a panel', where: 'Table 110.26(A)(1)', page: 'Numbers above', href: '#numbers', src: 'nec-working-space' },
];

/** Texas's topics, best first: a bar for the share of its questions that first-time candidates get right, and ten questions on it. */
function TexasBars() {
  return (
    <figure className="space-y-3">
      <ol aria-label="Share of the calculations first-time candidates get right in Texas, by topic" className="max-w-[56rem] border-t-2 border-ink">
        {TEXAS_ROWS.map((r) => (
          <li key={r.topic} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-cut-rule py-2 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_3.4rem_6.6rem]" data-src={TEXAS.domain}>
            <span className="text-[15.5px] font-semibold leading-snug text-ink">{r.topic}</span>
            <span aria-hidden="true" className="relative block h-[15px] max-sm:order-1">
              <span className="viz-grow-x block h-full bg-[#57514c]" style={{ width: `${r.pct.toFixed(1)}%` }} />
              {/* the pass mark */}
              <span className="absolute inset-y-[-3px] w-[2px] bg-ink" style={{ left: `${EXAM_FACTS.low.pct}%` }} />
            </span>
            <span className="text-right font-figures text-[15px] text-ink">
              <Pct v={r.pct} src={TEXAS.domain} />
            </span>
            <a href={`#topics=${r.practice.join('.')}`} className={clsx(LINK, 'text-[15px] max-sm:order-2 sm:text-right')}>
              Practice this
            </a>
          </li>
        ))}
      </ol>
      <figcaption className={LOOK_CAPTION} data-src={TEXAS.domain}>
        Share of the scored calculations that first-time journeyman candidates got right in Texas, as of March 2026. The line marks the pass at <Pct v={EXAM_FACTS.low.pct} src={EXAMS} />. The state publishes the averages per
        topic; the percentages are worked out from them.
      </figcaption>
      <SourceLine domains={[TEXAS.domain]} />
    </figure>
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
