'use client';

// The electrician practice test (WSZ-058): a panel with one breaker per question beside the question on show. The first test comes with
// the page, the same for everyone; the module that makes the questions loads once another test is asked for. A test has a name, so a
// link (#test=…, after the #, so no test is a page of its own) brings back the same questions, and #topics=motors from another page
// of this site starts a test on motors. The answers stay in the tab (sessionStorage), so a look at a page that teaches a topic
// doesn't lose them. Nothing is sent anywhere.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import dynamic from 'next/dynamic';
import { flushSync } from 'react-dom';
import { clsx } from 'clsx';
import Link from '@/components/look/SiteLink';
import { BreakerPanel } from '@/components/look/BreakerPanel';
import type { Breaker } from '@/components/look/BreakerPanel';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '@/components/look/Form';
import { WireEndPaint } from '@/components/look/PracticeDrawings';
import { LOOK_H3, LOOK_LINK } from '@/components/look/styles';
import { LETTERS, QuestionView, Steps } from '@/components/practice/QuestionView';
import { TestResult } from '@/components/practice/TestResult';
import { TestSettingsForm } from '@/components/practice/TestSettingsForm';
import type { NextTest, Reveal } from '@/components/practice/TestSettingsForm';
import { TestSheet } from '@/components/practice/TestSheet';
import { bringIntoSight, bringToTop, reportAnswer } from '@/lib/hooks/useCalculatorForm';
import { COPY_LINK_LABEL, useShareLink } from '@/lib/hooks/useShareLink';
import { formatSize } from '@/lib/verified/awg';
import { partsText } from '@/lib/calculations/format';
import type { ExamFacts } from '@/lib/practice/facts';
import { FIRST_TEST, newSeed, sameTest, settingsFromHash, testHash } from '@/lib/practice/settings';
import type { Chosen, TestSettings } from '@/lib/practice/settings';
import { topic } from '@/lib/practice/types';
import type { Question } from '@/lib/practice/types';

const AnswerConduit = dynamic(() => import('@/components/practice/AnswerConduit'), { ssr: false, loading: () => <div className="aspect-square w-full" /> });
const maker = () => import('@/lib/calculations/practice-test');

const PAINT = 'practice-ends';
const KEPT = 'practice-test';
/** Longer than this on one question is a break, not thinking. */
const LONGEST_S = 600;

interface Run {
  settings: TestSettings;
  questions: Question[];
  chosen: Chosen;
  /** Seconds until each question was answered. */
  seconds: number[];
  /** The question on show; one past the last is the result. */
  at: number;
  reveal: Reveal;
  done: boolean;
}

const fresh = (settings: TestSettings, questions: Question[], reveal: Reveal): Run => ({
  settings,
  questions,
  chosen: questions.map(() => null),
  seconds: questions.map(() => 0),
  at: 0,
  reveal,
  done: false,
});

type Kept = Omit<Run, 'questions'>;
function kept(): Kept | null {
  try {
    const run = JSON.parse(window.sessionStorage.getItem(KEPT) ?? 'null') as Kept | null;
    return run && settingsFromHash(testHash(run.settings), '') && Array.isArray(run.chosen) ? run : null;
  } catch {
    return null;
  }
}
function keep({ questions, ...run }: Run) {
  try {
    if (questions.length) window.sessionStorage.setItem(KEPT, JSON.stringify(run));
  } catch {
    // a browser that keeps nothing: the test still works, only a way back starts it anew
  }
}

/** The question to go to from `at`: the next open one, from the start again after the last; null when no other is open. */
function nextOpen(run: Run): number | null {
  const open = run.chosen.flatMap((c, k) => (c === null && k !== run.at ? [k] : []));
  return open.find((k) => k > run.at) ?? open[0] ?? null;
}

export function PracticeTest({ first, facts }: { first: Question[]; facts: ExamFacts }) {
  const [run, setRun] = useState<Run>(() => fresh(FIRST_TEST, first, 'each'));
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const ask = useRef<HTMLParagraphElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const opened = useRef(0);
  const asked = useRef(0);
  const fieldId = useId();

  const { settings, questions, chosen, at, reveal, done } = run;
  const n = questions.length;
  const q = at < n ? questions[at] : null;
  const mine = q ? chosen[at] : null;
  const shown = done || (reveal === 'each' && mine !== null);
  const answered = chosen.filter((c) => c !== null).length;
  const right = chosen.filter((c, k) => c === questions[k].right).length;
  const following = nextOpen(run);

  const shareUrl = useCallback(() => `${window.location.origin}${window.location.pathname}#${testHash(settings)}`, [settings]);
  const { status: copied, share, fieldRef, fieldUrl } = useShareLink(shareUrl, false);

  const show = useCallback((focus: boolean) => {
    opened.current = performance.now();
    bringToTop(box.current);
    if (focus) ask.current?.focus({ preventScroll: true });
  }, []);

  /** Makes a test and opens it, or an earlier one where it was left. */
  const open = useCallback(
    async (settings: TestSettings, reveal: Reveal, was: Kept | null, focus: boolean) => {
      const turn = ++asked.current;
      let made = first;
      if (!sameTest(settings, FIRST_TEST)) {
        setBusy(true);
        setStatus('');
        try {
          made = (await maker()).makeTest(settings);
        } catch {
          if (turn !== asked.current) return;
          setBusy(false);
          setStatus('The questions did not load. Check the connection and try again.');
          return;
        }
        if (turn !== asked.current) return;
        setBusy(false);
        setStatus(made.length < settings.count ? `These topics give ${made.length} different questions.` : '');
      }
      const run = was && was.chosen.length === made.length ? { ...was, questions: made } : fresh(settings, made, reveal);
      flushSync(() => setRun(run));
      if (focus) show(true);
      else opened.current = performance.now();
    },
    [first, show],
  );

  // a test named in the address, else the one this tab was working on
  const fromAddress = useRef<(loading: boolean) => void>(() => {});
  useEffect(() => {
    fromAddress.current = (loading) => {
      const wanted = settingsFromHash(window.location.hash, newSeed(Math.random));
      const was = loading ? kept() : null;
      if (!wanted) {
        if (was) void open(was.settings, was.reveal, was, false);
        return;
      }
      const named = window.location.hash.includes('test=');
      const same = was && (named ? sameTest(was.settings, wanted) : was.settings.topics.join() === wanted.topics.join());
      void open(same ? was.settings : wanted, same ? was.reveal : 'each', same ? was : null, true);
    };
  });
  useEffect(() => {
    opened.current = performance.now();
    fromAddress.current(true);
    const onHash = () => fromAddress.current(false);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (run.chosen.some((c) => c !== null) || !sameTest(run.settings, FIRST_TEST)) keep(run);
  }, [run]);

  const choose = (k: number) => {
    if (!q || shown) return;
    const spent = Math.min(LONGEST_S, (performance.now() - opened.current) / 1000);
    reportAnswer();
    flushSync(() =>
      setRun((was) => ({
        ...was,
        chosen: was.chosen.map((c, i) => (i === at ? k : c)),
        seconds: was.seconds.map((s, i) => (i === at ? s || spent : s)),
      })),
    );
    if (reveal === 'each') {
      next.current?.focus({ preventScroll: true });
      // beside the panel the whole question stays in sight; on a phone the question's own line is enough
      bringIntoSight(window.innerWidth >= 1024 ? box.current : ask.current, next.current);
    }
    // the makers load while the first answer is being read, so a new test starts at once
    void maker().catch(() => undefined);
  };

  const go = (k: number) => {
    flushSync(() => setRun((was) => ({ ...was, at: k, done: was.done || k === n })));
    show(true);
  };

  const start = (test: NextTest) => {
    const { reveal, ...rest } = test;
    void open({ ...rest, seed: newSeed(Math.random) }, reveal, null, true);
  };
  const like: NextTest = { count: settings.count, level: settings.level, kinds: settings.kinds, topics: settings.topics, reveal };
  const missed = [...new Set(questions.filter((x, k) => chosen[k] !== null && chosen[k] !== x.right).map((x) => x.topic))];

  const print = () => {
    flushSync(() => setSheet(true));
    document.documentElement.dataset.print = 'test';
    window.print();
  };
  useEffect(
    () => () => {
      delete document.documentElement.dataset.print;
    },
    [],
  );

  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !q || shown) return;
    const k = LETTERS.indexOf(e.key.toUpperCase());
    if (k >= 0) choose(k);
  };

  const breakers: Breaker[] = questions.map((x, k) => ({
    name: topic(x.topic).name,
    state: chosen[k] === null ? 'open' : reveal === 'end' && !done ? 'chosen' : chosen[k] === x.right ? 'right' : 'wrong',
  }));
  const score =
    answered === 0 && !done ? `${n} questions` : reveal === 'end' && !done ? `${answered} of ${n} answered` : `${right} of ${done ? n : answered} right`;

  return (
    <div>
      <WireEndPaint id={PAINT} />
      <div ref={box} className="lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-x-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <BreakerPanel breakers={breakers} at={q ? at : -1} score={score} onPick={go} />
          <p className="mt-2 flex justify-between gap-x-4 text-[15px] text-ink lg:hidden">
            <span>{q ? `${at + 1} of ${n}: ${topic(q.topic).name}` : 'Your result'}</span>
            {(answered > 0 || done) && <strong>{score}</strong>}
          </p>
          <p className="mt-2 hidden max-w-[22rem] text-sm leading-[1.5] text-cut-muted lg:block">
            A right answer switches its breaker on, and its black or red wire goes live. A wrong one trips it. Click a breaker to go to its question.
          </p>
        </div>

        <div className={clsx('mt-4 min-w-0 lg:mt-0', busy && 'opacity-40')} onKeyDown={onKey} aria-busy={busy}>
          {q ? (
            <>
              <h2 className="sr-only" data-src="calc:practice-test">
                Question {at + 1} of {n}
              </h2>
              <QuestionView key={`${settings.seed}-${at}`} q={q} id="practice" paint={PAINT} chosen={mine} shown={shown} onChoose={choose} askRef={ask} />
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <p role="status" className="text-[20px] font-extrabold leading-tight tracking-[-0.015em] text-ink empty:hidden">
                  {shown && mine !== null ? (mine === q.right ? 'Right.' : `Not this time. It is ${LETTERS[q.right]}, ${partsText(q.options[q.right].parts, formatSize)}.`) : ''}
                </p>
                {done ? (
                  <button ref={next} type="button" onClick={() => go(n)} className={BUTTON_PRIMARY}>
                    Back to the result
                  </button>
                ) : (
                  <button ref={next} type="button" onClick={() => go(following ?? n)} className={shown || (reveal === 'end' && mine !== null) ? BUTTON_PRIMARY : BUTTON_SECONDARY}>
                    {following === null ? (reveal === 'end' ? 'Finish the test' : 'See the result') : mine === null ? 'Skip for now' : 'Next question'}
                  </button>
                )}
                {!done && answered >= 5 && following !== null && (
                  <button type="button" onClick={() => go(n)} className={clsx(LOOK_LINK, 'py-2 text-[15px]')}>
                    Finish now
                  </button>
                )}
              </div>
              {shown && (
                <div className="mt-6 border-t-2 border-ink pt-4">
                  <p className={LOOK_H3}>How to work it out</p>
                  <div className={clsx('mt-3', q.answerFigure && 'sm:grid sm:grid-cols-[minmax(0,1fr)_180px] sm:gap-x-8')}>
                    <div>
                      <Steps q={q} />
                      <p className="mt-4 text-[16px] text-ink">
                        Read more:{' '}
                        <Link href={q.learn.href} className={LOOK_LINK}>
                          {q.learn.label}
                        </Link>
                      </p>
                    </div>
                    {q.answerFigure && (
                      <div className="mx-auto mt-5 w-[180px] sm:mt-0">
                        <AnswerConduit figure={q.answerFigure} id="practice-conduit" />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <h2 className="sr-only">Your result</h2>
              <p ref={ask} tabIndex={-1} className="font-display text-[40px] font-extrabold leading-none tracking-[-0.035em] text-ink !outline-none sm:text-[56px]">
                {right} of {answered} right
              </p>
              <TestResult questions={questions} chosen={chosen} seconds={run.seconds.reduce((a, b) => a + b, 0)} facts={facts}>
                <button type="button" onClick={() => start(like)} className={BUTTON_PRIMARY}>
                  New test
                </button>
                {missed.length > 0 && (
                  <button type="button" onClick={() => start({ ...like, topics: missed })} className={BUTTON_SECONDARY}>
                    Only the topics I missed
                  </button>
                )}
              </TestResult>
            </>
          )}
        </div>
      </div>

      <div className="mt-10 border-t-2 border-ink pt-5">
        <h2 className={LOOK_H3}>Make your own test</h2>
        <div className="mt-4">
          <TestSettingsForm start={{ ...FIRST_TEST, count: 25, reveal: 'each' }} busy={busy} onStart={start}>
            <button type="button" onClick={print} className={BUTTON_SECONDARY}>
              Print the test above
            </button>
            <button type="button" onClick={share} className={BUTTON_SECONDARY}>
              Copy its link
            </button>
            <p role="status" className="text-[15px] font-semibold text-ink">
              {busy ? 'Making the questions' : copied || status}
            </p>
          </TestSettingsForm>
        </div>
        {fieldUrl && (
          <div className="mt-3 max-w-[38rem]">
            <label htmlFor={fieldId} className="block font-display text-[15px] font-semibold text-ink">
              {COPY_LINK_LABEL}
            </label>
            <input
              id={fieldId}
              ref={fieldRef}
              type="text"
              readOnly
              value={fieldUrl}
              className="mt-2 h-11 w-full rounded-[6px] border border-[#8f877f] bg-white px-3 font-mono text-[14px] text-ink"
            />
          </div>
        )}
      </div>
      {sheet && <TestSheet questions={questions} master={settings.level === 'master'} address={`wiresizes.com/guides/electrician-practice-test#${testHash(settings)}`} />}
    </div>
  );
}
