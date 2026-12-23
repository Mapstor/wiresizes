'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * A field's error message shows once the field loses focus, or for every invalid field once Calculate is pressed.
 * Inputs mark themselves with aria-invalid only while their message shows.
 */
export function useFieldErrors() {
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set());
  const [revealed, setRevealed] = useState(false);

  const touch = useCallback((name: string) => {
    setTouched((prev) => (prev.has(name) ? prev : new Set(prev).add(name)));
  }, []);

  /** Whether field `name` shows its state: it lost focus, or Calculate was pressed. */
  const visible = (name: string): boolean => revealed || touched.has(name);

  /** The message to show under field `name`, or undefined. */
  const shown = (name: string, error: string | null | undefined): string | undefined =>
    error && visible(name) ? error : undefined;

  /** Calculate with invalid inputs: show every message, then focus the first invalid field in `container`. */
  const revealAll = useCallback((container: HTMLElement | null) => {
    flushSync(() => setRevealed(true));
    container?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, []);

  const reset = useCallback(() => {
    setTouched(new Set());
    setRevealed(false);
  }, []);

  return { touch, visible, shown, revealAll, reset };
}

/** How much of a result has to show without scrolling, from the rule above its title: the title and its first answers. */
const ANSWER_PX = 360;
/** Below this width the result takes the whole screen; from it up, the form stays in sight beside the answer. */
const PHONE_MAX_PX = 767;

/**
 * How far the page has to move so that the answer shows (WSZ-049): 0 while the result's first ANSWER_PX already fit
 * between the sticky site header and the bottom of the window. A phone brings the result to the top of the screen; a wider
 * window moves only as far as the answer needs, so the form stays in view for the next try.
 * Before this, the page moved until the result's title line showed at the bottom edge, with every number below it.
 */
export function scrollToAnswer(view: { sectionTop: number; sectionHeight: number; header: number; width: number; height: number }): number {
  const { sectionTop, sectionHeight, header, width, height } = view;
  const need = Math.min(sectionHeight, ANSWER_PX, height - header);
  if (sectionTop >= header && sectionTop + need <= height) return 0;
  const toTop = sectionTop - header;
  if (width <= PHONE_MAX_PX || toTop <= 0) return toTop;
  return Math.min(toTop, sectionTop + need - height);
}

function siteHeaderHeight(): number {
  return document.querySelector('body header')?.getBoundingClientRect().height ?? 0;
}

/** Smooth unless the reader prefers reduced motion ('instant', because 'auto' would follow the page's smooth setting). */
function moveBy(top: number) {
  if (Math.abs(top) < 1) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({ top, behavior: reduceMotion ? 'instant' : 'smooth' });
}

/** Pages whose calculator has given an answer in this visit. */
const answered = new Set<string>();

/** The first answer a visit gets from a calculator, or gives in the practice test, as one event for the analytics that run (Consent.tsx); no inputs. */
export function reportAnswer() {
  const page = window.location.pathname;
  if (answered.has(page)) return;
  answered.add(page);
  window.gtag?.('event', 'calculator_answer');
  window.clarity?.('event', 'calculator_answer');
}

/** How long the form rests before the answer follows it: with the paint, inside the half second in which a move of the page
    still counts as the visitor's own. */
const LIVE_MS = 250;
/** How long the form may stay incomplete, a number being retyped, before the old answer is marked as old. */
const STALE_MS = 1200;

/**
 * The answer follows the inputs (WSZ-049, D-50): a moment after a change it is worked out again and drawn under the form,
 * and neither the page nor the focus moves; Calculate brings it into view. In the recordings of December 16 to 22 a quarter
 * of the visitors who touched a calculator never pressed Calculate and left without an answer.
 * `start` is the untouched form, the tool's DEFAULTS object itself: the page opens, and Reset leaves it, with no answer.
 * Returns whether the answer on the page is for older inputs because the form is not complete.
 */
export function useLiveAnswer<I, R>(inputs: I, start: I, compute: (inputs: I) => R | null, setResult: (result: R) => void): boolean {
  const [stale, setStale] = useState(false);
  const latest = useRef({ compute, setResult });

  useEffect(() => {
    latest.current = { compute, setResult };
  });

  useEffect(() => {
    if (inputs === start) return;
    let timer = window.setTimeout(() => {
      const next = latest.current.compute(inputs);
      if (next === null) {
        timer = window.setTimeout(() => setStale(true), STALE_MS);
        return;
      }
      setStale(false);
      latest.current.setResult(next);
      reportAnswer();
    }, LIVE_MS);
    return () => window.clearTimeout(timer);
  }, [inputs, start]);

  return stale;
}

/** Calculate with valid inputs: focus the results heading (tabIndex -1) and bring the answer under it into view. */
export function focusResults(heading: HTMLElement | null) {
  if (!heading) return;
  reportAnswer();
  heading.focus({ preventScroll: true });
  const section = (heading.closest('section') ?? heading).getBoundingClientRect();
  moveBy(
    scrollToAnswer({
      sectionTop: section.top,
      sectionHeight: section.height,
      header: siteHeaderHeight(),
      width: window.innerWidth,
      height: window.innerHeight,
    }),
  );
}

/** Brings an element's top under the site header when the reader has scrolled past it; a top still in sight stays where it is. */
export function bringToTop(element: HTMLElement | null) {
  if (!element) return;
  const top = element.getBoundingClientRect().top - siteHeaderHeight() - 12;
  if (top < 0 || top > window.innerHeight * 0.6) moveBy(top);
}

/**
 * Moves the page down until `last` shows, but never so far that `first` goes under the site header: what a press on an answer
 * brings, its reason and the next button, comes into sight, above the cookie banner while that is open.
 */
export function bringIntoSight(first: HTMLElement | null, last: HTMLElement | null) {
  if (!first || !last) return;
  const floor = document.querySelector('[data-cookie-banner]')?.getBoundingClientRect().top ?? window.innerHeight;
  const below = last.getBoundingClientRect().bottom + 16 - floor;
  const room = first.getBoundingClientRect().top - siteHeaderHeight() - 12;
  if (below > 0 && room > 0) moveBy(Math.min(below, room));
}

/** "Change the inputs" under a result: back to the form's first field, without opening a phone's keyboard. */
export function focusForm(from: HTMLElement | null) {
  const form = from?.closest('main')?.querySelector('form');
  if (!form) return;
  form.tabIndex = -1;
  form.focus({ preventScroll: true });
  moveBy(form.getBoundingClientRect().top - siteHeaderHeight() - 16);
}

/**
 * Share-link state. A shared link's query applies once after mount, so the server render and hydration use the
 * defaults. The address bar is rewritten (history.replaceState) only after a user change, so the first render
 * never overwrites a shared link.
 */
export function useUrlState(query: string, apply: (params: URLSearchParams) => void) {
  const changed = useRef(false);
  const applyRef = useRef(apply);

  useEffect(() => {
    applyRef.current = apply;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if ([...params.keys()].length > 0) applyRef.current(params);
  }, []);

  useEffect(() => {
    if (!changed.current) return;
    // debounced: Safari limits how often a page may call the History API
    const timer = window.setTimeout(() => {
      const { pathname, hash } = window.location;
      // the native method: Google Analytics and Clarity wrap the one on window.history and count every new address as a page
      History.prototype.replaceState.call(window.history, window.history.state, '', `${pathname}${query ? `?${query}` : ''}${hash}`);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  /** Call from every handler of a user change (and from Reset). */
  const markChanged = useCallback(() => {
    changed.current = true;
  }, []);

  const shareUrl = useCallback(
    () => `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ''}`,
    [query],
  );

  return { markChanged, shareUrl };
}
