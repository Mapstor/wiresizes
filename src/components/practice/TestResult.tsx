'use client';

// The end of a practice test (WSZ-058): the score against the pass marks, topic by topic with the page that teaches it, and the pace.
import type { ReactNode } from 'react';
import Link from '@/components/look/SiteLink';
import { Num } from '@/components/content/Num';
import { Val } from '@/components/content/Val';
import { LOOK_LINK } from '@/components/look/styles';
import type { ExamFacts } from '@/lib/practice/facts';
import { scoreByTopic } from '@/lib/practice/settings';
import type { Chosen } from '@/lib/practice/settings';
import { topic } from '@/lib/practice/types';
import type { Question } from '@/lib/practice/types';

const TEST = 'calc:practice-test';

/** "52 seconds" or "2.4 minutes". */
function Pace({ seconds }: { seconds: number }) {
  return seconds < 100 ? (
    <>
      <Num v={Math.max(1, Math.round(seconds))} src={TEST} /> {seconds < 1.5 ? 'second' : 'seconds'}
    </>
  ) : (
    <>
      <Num v={seconds / 60} src={TEST} format={{ fixed: 1 }} /> minutes
    </>
  );
}

function Mark({ pct, facts }: { pct: number; facts: ExamFacts }) {
  const { low, high, states, domain } = facts;
  if (pct >= high.pct)
    return (
      <>
        That passes everywhere: the {states} states listed below ask for <Val v={low.pct} unit="%" src={domain} /> or <Val v={high.pct} unit="%" src={domain} />.
      </>
    );
  if (pct >= low.pct)
    return (
      <>
        That passes in {low.states} of the {states} states listed below. The other {high.states} ask for <Val v={high.pct} unit="%" src={domain} />.
      </>
    );
  return (
    <>
      Not a pass yet: the {states} states listed below ask for <Val v={low.pct} unit="%" src={domain} /> or <Val v={high.pct} unit="%" src={domain} />.
    </>
  );
}

export function TestResult({
  questions,
  chosen,
  seconds,
  facts,
  children,
}: {
  questions: Question[];
  chosen: Chosen;
  /** Spent on all questions together. */
  seconds: number;
  facts: ExamFacts;
  /** What to do next: the buttons between the score and the topics. */
  children: ReactNode;
}) {
  const rows = scoreByTopic(questions, chosen).sort((a, b) => a.right / a.asked - b.right / b.asked || b.asked - a.asked);
  const answered = chosen.filter((c) => c !== null).length;
  const right = rows.reduce((sum, r) => sum + r.right, 0);
  const pct = answered ? (100 * right) / answered : 0;
  const open = questions.length - answered;
  return (
    <>
      <p className="mt-3 max-w-[36rem] text-[17px] leading-[1.6] text-ink">
        That is <Val v={pct} unit="%" src={TEST} format={{ fixed: 0 }} />
        {open > 0 ? ` of the ${answered} you answered` : ''}. <Mark pct={pct} facts={facts} />
        {seconds > 0 && answered > 0 && (
          <>
            {' '}
            You took <Pace seconds={seconds / answered} /> a question; the tightest of those exams, {facts.fastest.state}’s, leaves{' '}
            <Num v={facts.fastest.minutes} src={facts.domain} format={{ fixed: 1 }} /> minutes.
          </>
        )}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">{children}</div>
      <table className="mt-7 w-full max-w-[40rem] border-t-2 border-ink text-left text-[16px] text-ink">
        <caption className="sr-only">Your answers by topic, the weakest first</caption>
        <thead>
          <tr className="border-b border-ink text-[13.5px] font-semibold text-cut-graphite">
            <th scope="col" className="py-2 pr-3 font-semibold">
              Topic
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              Right
            </th>
            <th scope="col" className="py-2 pl-3 font-semibold">
              Read more
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const t = topic(r.topic);
            return (
              <tr key={r.topic} className={r.right < r.asked ? 'border-b border-cut-rule bg-[#f5e3d3]' : 'border-b border-cut-rule'}>
                <th scope="row" className="py-2 pl-2 pr-3 font-semibold">
                  {t.name}
                </th>
                <td className="whitespace-nowrap px-3 py-2 font-figures text-[15px]">
                  {r.right} of {r.asked}
                </td>
                <td className="py-2 pl-3 pr-2">
                  <Link href={t.href} className={LOOK_LINK}>
                    {t.page}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
