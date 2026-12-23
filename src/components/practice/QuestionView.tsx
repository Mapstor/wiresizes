// One question of the practice test (WSZ-058): the situation, what is asked, the drawing, four answers. Before it is answered the
// answers are buttons; after that each says in words what it is, and the wrong ones name the mistake that leads to them. The same
// view shows the worked questions further down the page, answers open, without a script. Server and client.
import type { ReactNode, Ref } from 'react';
import { clsx } from 'clsx';
import { ValText } from '@/components/content/ValText';
import { QuestionDrawing, WireEnd, wireEndScale } from '@/components/look/PracticeDrawings';
import type { Option, Question } from '@/lib/practice/types';

export const LETTERS = ['A', 'B', 'C', 'D'];

const ANSWER = 'flex min-h-[58px] w-full items-center gap-3.5 rounded-[6px] px-4 py-2 text-left font-display text-[18px] font-semibold leading-snug text-ink sm:text-[19px]';

function OptionText({ option, letter, scale, paint }: { option: Option; letter: string; scale: number; paint: string }) {
  return (
    <>
      <span className="w-4 shrink-0 font-figures text-[17px] font-semibold">{letter}</span>{' '}
      {option.size && <WireEnd size={option.size} aluminum={option.aluminum} scale={scale} paint={paint} />}
      <span className="min-w-0">
        <ValText parts={option.parts} />
      </span>
    </>
  );
}

/** What stands under an answer once the question is answered. */
function Verdict({ option, right, chosen }: { option: Option; right: boolean; chosen: boolean }): ReactNode {
  if (right) return <strong>{chosen ? 'Right, your answer.' : 'The right answer.'}</strong>;
  return (
    <>
      {chosen && <strong>Your answer. </strong>}
      {option.why && <ValText parts={option.why} />}
    </>
  );
}

export function QuestionView({
  q,
  id,
  paint,
  chosen,
  shown,
  onChoose,
  askRef,
  compact = false,
}: {
  q: Question;
  /** Unique on the page; the drawings' and the question's ids start with it. */
  id: string;
  /** The id of the WireEndPaint on the page. */
  paint: string;
  chosen: number | null;
  /** The answers are open: right and wrong marked, with their reasons. */
  shown: boolean;
  onChoose?: (k: number) => void;
  askRef?: Ref<HTMLParagraphElement>;
  /** Among the worked questions, where the question is not the page's main thing. */
  compact?: boolean;
}) {
  const sizes = q.options.flatMap((o) => (o.size ? [o.size] : []));
  const scale = sizes.length ? wireEndScale(sizes) : 0;
  return (
    <div>
      <div className={clsx(q.figure && 'md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] md:items-start md:gap-x-10')}>
        <div>
          <p className={clsx('max-w-[36rem] leading-[1.55] text-ink', compact ? 'text-[17px]' : 'text-[17px] sm:text-[18.5px]')}>
            <ValText parts={q.given} />
          </p>
          <p
            id={`${id}-ask`}
            ref={askRef}
            tabIndex={askRef ? -1 : undefined}
            className={clsx(
              'mt-2.5 max-w-[36rem] text-balance font-display font-extrabold text-ink !outline-none',
              compact ? 'text-[21px] leading-[1.2] tracking-[-0.02em]' : 'text-[24px] leading-[1.14] tracking-[-0.025em] sm:text-[31px] sm:leading-[1.1]',
            )}
          >
            <ValText parts={q.ask} />
          </p>
        </div>
        {q.figure && <QuestionDrawing figure={q.figure} id={`${id}-figure`} className="mt-4 md:mt-0" />}
      </div>
      <ol aria-labelledby={`${id}-ask`} className={clsx('grid gap-2.5 sm:grid-cols-2', compact ? 'mt-4' : 'mt-5 sm:mt-6')}>
        {q.options.map((option, k) => {
          const right = k === q.right;
          const mine = k === chosen;
          const text = <OptionText option={option} letter={LETTERS[k]} scale={scale} paint={paint} />;
          if (!shown) {
            return (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => onChoose?.(k)}
                  aria-pressed={mine}
                  className={clsx(ANSWER, 'h-full border', mine ? 'border-ink bg-ink !text-white' : 'border-cut-rule-dark bg-white hover:border-ink hover:shadow-[inset_0_0_0_1px_#111111]')}
                >
                  {text}
                </button>
              </li>
            );
          }
          return (
            <li key={k} className={clsx('rounded-[6px]', right ? 'bg-[#f5e3d3] shadow-[inset_0_0_0_2px_#111111]' : mine ? 'shadow-[inset_0_0_0_2px_#111111]' : 'shadow-[inset_0_0_0_1px_#ebe7e2]')}>
              <div className={clsx(ANSWER, '!min-h-[50px] !pb-1')}>{text}</div>
              <p className="px-4 pb-3 text-[15.5px] leading-[1.45] text-ink">
                <Verdict option={option} right={right} chosen={mine} />
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The way to the answer, step by step. */
export function Steps({ q }: { q: Question }) {
  return (
    <ol className="list-decimal space-y-2 pl-6 text-[17px] leading-[1.6] text-ink marker:font-figures marker:text-[15px] marker:font-semibold">
      {q.steps.map((s, k) => (
        <li key={k} className="max-w-[34rem] pl-1">
          <ValText parts={s} />
        </li>
      ))}
    </ol>
  );
}
