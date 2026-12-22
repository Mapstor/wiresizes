'use client';

// Shows that a table goes on past the right edge of the screen (WSZ-049, D-49). A reference table wider than its column
// scrolls sideways, and on a phone nothing said so: the cut fell between two columns. This marks the frame around such a
// table (.table-edge gets data-cut) until it is scrolled to its end, and globals.css draws a fade with a chevron there.
// One observer covers every table on the page and every client-side navigation; without JavaScript the table still scrolls.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const SCROLLER = '[data-table-scroller]';
/** Columns hidden by less than this many pixels don't count: borders and rounding. */
const SLACK_PX = 8;

export function isCut(el: { scrollWidth: number; clientWidth: number; scrollLeft: number }): boolean {
  const room = el.scrollWidth - el.clientWidth;
  return room > SLACK_PX && el.scrollLeft < room - SLACK_PX;
}

function mark(el: Element | null) {
  if (el) el.parentElement?.toggleAttribute('data-cut', isCut(el));
}

export function TableEdge() {
  const pathname = usePathname();

  useEffect(() => {
    const scrollers = [...document.querySelectorAll(SCROLLER)];
    if (scrollers.length === 0) return;
    // the frame changes with the window, the table inside it with its content (the site's own font arriving)
    const sizes = new ResizeObserver((entries) => entries.forEach((e) => mark(e.target.closest(SCROLLER))));
    scrollers.forEach((el) => [el, ...el.children].forEach((x) => sizes.observe(x)));
    // scroll events don't bubble, so one capturing listener hears every table's
    const onScroll = (e: Event) => {
      if (e.target instanceof Element && e.target.matches(SCROLLER)) mark(e.target);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      sizes.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [pathname]);

  return null;
}
