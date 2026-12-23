'use client';

// The practice test on paper (WSZ-058): questions first, answers with their working on pages of their own. It hangs under <body>,
// out of sight on the screen; globals.css prints it alone while <html> carries data-print="test".
import { createPortal } from 'react-dom';
import { ValText } from '@/components/content/ValText';
import { QuestionDrawing } from '@/components/look/PracticeDrawings';
import { LETTERS } from '@/components/practice/QuestionView';
import type { Question } from '@/lib/practice/types';

/** A line to write on. */
function Blank({ label, grow = false }: { label: string; grow?: boolean }) {
  return (
    <span className={`flex items-end gap-x-2 ${grow ? 'flex-1' : ''}`}>
      <span className="whitespace-nowrap">{label}</span>
      <span className={`h-[1.5rem] border-b border-ink ${grow ? 'flex-1' : 'w-[5.5rem]'}`} />
    </span>
  );
}

export function TestSheet({ questions, master, address }: { questions: Question[]; master: boolean; address: string }) {
  return createPortal(
    <div className="test-sheet look bg-white font-display text-ink">
      <p className="text-[26px] font-extrabold leading-tight tracking-[-0.03em]">Electrician practice test, {master ? 'master' : 'journeyman'}</p>
      <p className="mt-1 text-[14px]">
        {questions.length} questions on the 2023 NEC. Where the 2023 code gives a rule, an exception counts only if the question names it. {address}
      </p>
      <p className="mt-4 flex gap-x-8 text-[14px]">
        <Blank label="Name" grow />
        <Blank label="Date" />
        <Blank label={`Right, of ${questions.length}`} />
      </p>
      <ol className="mt-6 space-y-6">
        {questions.map((q, i) => (
          <li key={i} className="grid grid-cols-[2.2rem_minmax(0,1fr)]">
            <span className="font-figures text-[15px] font-semibold leading-[1.5]">{i + 1}.</span>
            <div className={q.figure ? 'grid grid-cols-[minmax(0,1fr)_220px] items-start gap-x-6' : undefined}>
              <div>
                <p className="text-[15px] leading-[1.5]">
                  <ValText parts={q.given} />{' '}
                  <strong>
                    <ValText parts={q.ask} />
                  </strong>
                </p>
                <ol className="mt-1.5 grid grid-cols-2 gap-x-6 gap-y-0.5 text-[15px]">
                  {q.options.map((o, k) => (
                    <li key={k}>
                      <span className="mr-1 font-figures font-semibold">{LETTERS[k]}</span>{' '}
                      <ValText parts={o.parts} />
                    </li>
                  ))}
                </ol>
              </div>
              {q.figure && <QuestionDrawing figure={q.figure} id={`sheet-${i}`} />}
            </div>
          </li>
        ))}
      </ol>
      <div className="test-answers">
        <p className="text-[24px] font-extrabold leading-tight tracking-[-0.03em]">Answers</p>
        <ol className="mt-4 columns-2 gap-x-8">
          {questions.map((q, i) => (
            <li key={i} className="mb-4 grid grid-cols-[2.2rem_minmax(0,1fr)]">
              <span className="font-figures text-[15px] font-semibold leading-[1.5]">{i + 1}.</span>
              <div>
                <p className="text-[15px] font-bold">
                  <span className="mr-1 font-figures">{LETTERS[q.right]}</span>{' '}
                  <ValText parts={q.options[q.right].parts} />
                </p>
                <div className="mt-0.5 space-y-0.5 text-[14px] leading-[1.45]">
                  {q.steps.map((s, k) => (
                    <p key={k}>
                      <ValText parts={s} />
                    </p>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>,
    document.body,
  );
}
