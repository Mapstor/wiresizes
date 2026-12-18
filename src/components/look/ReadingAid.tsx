'use client';

// Reading aids for the reference tables, the chart values and the AWG spiral (WSZ-047, D-46; DESIGN.md "Ruled Table",
// "Charts" and "Copper Spiral"). Microsoft Clarity showed readers clicking table rows and headers to keep their place,
// tapping chart rows on phones to read their values, and clicking the spiral's discs. One set of document listeners
// covers every page and every client-side navigation, with no component per table:
// - a click or tap on a body row of a reference table (table[data-aid]) marks that row; a second one clears it. A click
//   that ends a text selection, or lands on a link or a control, is left alone;
// - a tap on a chart mark (.viz-mark) shows its value until the next tap; a mouse shows it on hover already;
// - a click on a disc of the linked spiral ([data-spiral-linked] [data-disc]) scrolls to that gauge's row of the AWG
//   chart and marks it.
// Escape clears every mark. iOS Safari sends a tap to a document listener only from an element with a pointer cursor,
// so globals.css gives these targets one on touch screens.
import { useEffect } from 'react';

export const MARKED_ATTR = 'data-marked';
export const TIP_ON_CLASS = 'is-on';
const ROW_SELECTOR = 'table[data-aid] > tbody > tr';
const SKIP_SELECTOR = 'a, button, input, select, textarea, label, summary';

function markRow(row: Element, toggle: boolean) {
  const table = row.closest('table');
  if (!table) return;
  const wasMarked = row.hasAttribute(MARKED_ATTR);
  table.querySelectorAll(`:scope > tbody > tr[${MARKED_ATTR}]`).forEach((r) => r.removeAttribute(MARKED_ATTR));
  if (!(toggle && wasMarked)) row.setAttribute(MARKED_ATTR, '');
}

function clearTips(except?: Element) {
  document.querySelectorAll(`.viz-mark.${TIP_ON_CLASS}`).forEach((m) => {
    if (m !== except) m.classList.remove(TIP_ON_CLASS);
  });
}

export function ReadingAid() {
  useEffect(() => {
    let lastPointer = 'mouse';
    const onPointerDown = (e: PointerEvent) => {
      lastPointer = e.pointerType || 'mouse';
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      const disc = target.closest('[data-spiral-linked] [data-disc]');
      if (disc) {
        const key = disc.getAttribute('data-disc') ?? '';
        const label = document.querySelector(`#awg-table > tbody > tr > th [data-size="${CSS.escape(key)}"]`);
        const row = label?.closest('tr');
        if (row) {
          markRow(row, false);
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          row.scrollIntoView({ block: 'center', behavior: reduce ? 'instant' : 'smooth' });
        }
        return;
      }

      const mark = target.closest('.viz-mark');
      if (mark) {
        if (lastPointer === 'mouse') return;
        const wasOn = mark.classList.contains(TIP_ON_CLASS);
        clearTips(mark);
        mark.classList.toggle(TIP_ON_CLASS, !wasOn);
        return;
      }
      clearTips();

      const row = target.closest(ROW_SELECTOR);
      if (!row || target.closest(SKIP_SELECTOR)) return;
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.toString().trim() !== '') return;
      markRow(row, true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      document.querySelectorAll(`${ROW_SELECTOR}[${MARKED_ATTR}]`).forEach((r) => r.removeAttribute(MARKED_ATTR));
      clearTips();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return null;
}
