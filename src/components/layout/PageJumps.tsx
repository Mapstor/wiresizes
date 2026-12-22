'use client';

// Jumps within a page glide; page changes and the browser's Back don't (WSZ-056). `scroll-behavior: smooth` on <html> caught all
// three: a followed link showed the next page at the old scroll position and glided up for more than a second, and Back glided
// down again. So the style is on only while a link to a place on the same page is being followed: html[data-glide], globals.css,
// and there only for readers who have not turned motion off.
import { useEffect } from 'react';

const GLIDE = 'data-glide';
/** Browsers without the scrollend event drop the style after this long; a glide under way goes on. */
const LONGEST_MS = 1500;

export function PageJumps() {
  useEffect(() => {
    const html = document.documentElement;
    let timer = 0;
    const stop = () => {
      window.clearTimeout(timer);
      html.removeAttribute(GLIDE);
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target !== '' && link.target !== '_self')) return;
      const here = window.location;
      if (link.hash.length < 2 || link.origin !== here.origin || link.pathname !== here.pathname || link.search !== here.search) return;
      window.clearTimeout(timer);
      html.setAttribute(GLIDE, '');
      timer = window.setTimeout(stop, LONGEST_MS);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('scrollend', stop);
    return () => {
      stop();
      document.removeEventListener('click', onClick);
      document.removeEventListener('scrollend', stop);
    };
  }, []);
  return null;
}
