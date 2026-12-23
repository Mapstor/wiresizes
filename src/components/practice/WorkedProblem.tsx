// A practice problem worked out on the page (WSZ-058): the question with its drawing and answers, then the right answer, the way to it
// and the mistake behind each wrong one in a fold, so a reader can try first. All of it is in the page's HTML. Server component.
import { clsx } from 'clsx';
import { ValText } from '@/components/content/ValText';
import { QuestionDrawing } from '@/components/look/PracticeDrawings';
import { LOOK_H3, LOOK_LINK } from '@/components/look/styles';
import AnswerConduit from '@/components/practice/AnswerConduit';
import { LETTERS, Steps } from '@/components/practice/QuestionView';
import type { Problem } from '@/lib/practice-test-page';

export function WorkedProblem({ problem: { id, title, q, topic, name } }: { problem: Problem }) {
  const right = q.options[q.right];
  return (
    <section aria-labelledby={id} data-src="calc:practice-test" className="border-t border-cut-rule-dark pt-4">
      <h3 id={id} className={clsx(LOOK_H3, 'scroll-mt-24')}>
        {title}
      </h3>
      <p className="mt-2 text-[17px] leading-[1.55] text-ink">
        <ValText parts={q.given} />{' '}
        <strong>
          <ValText parts={q.ask} />
        </strong>
      </p>
      {q.figure && <QuestionDrawing figure={q.figure} id={`${id}-figure`} className="mt-4 !max-w-[292px]" />}
      <ol aria-label="The answers to choose from" className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[17px] text-ink">
        {q.options.map((o, k) => (
          <li key={k}>
            <span className="mr-1.5 font-figures text-[15.5px] font-semibold">{LETTERS[k]}</span>{' '}
            <ValText parts={o.parts} />
          </li>
        ))}
      </ol>
      <details className="group mt-3">
        <summary className="inline-flex h-11 cursor-pointer list-none items-center gap-2 font-display text-[16px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none">
            <svg viewBox="0 0 8 12" width="8" height="12">
              <path d="M1.5 1 6.5 6 1.5 11" fill="none" stroke="#111111" strokeWidth="1.8" />
            </svg>
          </span>
          <span className="underline decoration-cut-line decoration-2 underline-offset-[3px]">Answer and working</span>
        </summary>
        <div className="pb-2 pt-1">
          <p className="inline-block bg-[#f5e3d3] px-2 py-0.5 text-[18px] font-extrabold tracking-[-0.01em] text-ink">
            <span className="mr-1.5 font-figures font-semibold">{LETTERS[q.right]}</span>{' '}
            <ValText parts={right.parts} />
          </p>
          <div className="mt-3">
            <Steps q={q} />
          </div>
          {q.answerFigure && (
            <div className="mt-4 w-[170px]">
              <AnswerConduit figure={q.answerFigure} id={`${id}-conduit`} />
            </div>
          )}
          <p className="mt-4 text-[16px] font-bold text-ink">Where the wrong ones come from</p>
          <ul className="mt-1.5 space-y-1.5 text-[16px] leading-[1.5] text-ink">
            {q.options.map((o, k) =>
              o.why ? (
                <li key={k} className="grid grid-cols-[1.6rem_minmax(0,1fr)]">
                  <span className="font-figures text-[15px] font-semibold leading-[1.6]">{LETTERS[k]}</span>{' '}
                  <span>
                    <ValText parts={o.why} />
                  </span>
                </li>
              ) : null,
            )}
          </ul>
        </div>
      </details>
      <p className="text-[16px]">
        <a href={`#topics=${topic}`} className={LOOK_LINK}>
          Ten more on {name.startsWith('Ohm') ? name : name.toLowerCase()}
        </a>
      </p>
    </section>
  );
}
