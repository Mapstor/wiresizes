// A reference table in a horizontal scroller (WSZ-005a): the table never widens the page at 320 px, the first column
// stays in view while the rest scrolls, and the region is focusable and named by the caption above it, so keyboard
// users can scroll it. src is the table's default citation (data-src on <table>, D-15): cells that come from another source carry
// their own data-src, which the gates read first. Server component, no client JS.
// variant "ruled" is the picked look's table (D-33, WSZ-025): a double rule on top, a darker line every five rows, a
// 2 px close, numbers in Azeret Mono; cells use the R* classes below.
// data-aid opts the table into the reading aids (WSZ-047, D-46): a tinted row and column under a mouse, and a row a
// click or tap marks (globals.css, ReadingAid.tsx).
// Phones (WSZ-049, D-49): below 640 px the ruled cells close up to their contents. `dense` tightens a table that still
// runs a little past the screen, `wrapLabels` lets its row labels wrap, and a table that stays wider than the screen
// fades at its right edge with a chevron until it is scrolled to the end (data-table-scroller, TableEdge.tsx).
import type { ReactNode } from 'react';
import { clsx } from 'clsx';

interface DataTableProps {
  id: string;
  caption: ReactNode;
  src: string;
  children: ReactNode;
  className?: string;
  variant?: 'boxed' | 'ruled';
  /** False leaves the reading aids out, for a table that shades its own cells (the voltage drop chart, WSZ-050). */
  aid?: boolean;
  /** On phones: 13 px figures (globals.css .phone-dense). */
  dense?: boolean;
  /** On phones: row labels wrap instead of holding one line (globals.css .phone-wrap). */
  wrapLabels?: boolean;
}

export function DataTable({ id, caption, src, children, className, variant = 'boxed', dense = false, wrapLabels = false, aid = true }: DataTableProps) {
  const ruled = variant === 'ruled';
  // The caption sits above the scroller, so it wraps to the screen instead of scrolling (and clipping) with a wide table.
  // The scroller is relative, so a cell's sr-only text is placed inside it and never widens the page (DEVLOG §4).
  return (
    <div data-src={src} className={clsx('space-y-2', className)}>
      <p id={`${id}-caption`} className={ruled ? 'font-display text-base font-semibold text-ink' : 'text-sm font-semibold text-gray-900'}>
        {caption}
      </p>
      <div className="table-edge">
        <div
          role="region"
          aria-labelledby={`${id}-caption`}
          tabIndex={0}
          data-table-scroller=""
          className={clsx(
            'relative max-w-full overflow-x-auto focus:outline-none',
            ruled ? 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink' : 'rounded-md border border-gray-300 bg-white focus-visible:ring-2 focus-visible:ring-blue-600',
          )}
        >
          <table
            id={id}
            data-src={src}
            data-aid={aid ? '' : undefined}
            aria-labelledby={`${id}-caption`}
            className={clsx(
              'w-full border-collapse text-left',
              ruled
                ? '[border-bottom:2px_solid_#111111] [border-top:3px_double_#111111] text-[15px] leading-snug [&>tbody>tr:nth-child(5n)>*]:border-cut-rule-dark'
                : 'text-sm tabular-nums',
              dense && 'phone-dense',
              wrapLabels && 'phone-wrap',
            )}
          >
            {children}
          </table>
        </div>
      </div>
    </div>
  );
}

/** Header cell classes; STICKY on the first cell of each row keeps the row label in view while the table scrolls. */
export const TH = 'border-b border-gray-300 bg-gray-100 px-3 py-2 align-bottom font-semibold text-gray-900';
export const TD = 'border-b border-gray-200 px-3 py-1.5 text-gray-800';
export const STICKY = 'sticky left-0 z-10 border-r border-gray-200';
/** STICKY with the background of its row (a sticky cell needs one, or scrolled cells show through). */
export const STICKY_TH = clsx(STICKY, 'bg-gray-100');
export const STICKY_TD = clsx(STICKY, 'bg-white font-semibold text-gray-900');

/**
 * The ruled variant's cells (D-33): headers in Archivo, figures right-aligned in Azeret Mono, the row label sticky.
 * Only the first cell of the first header row (the row-label column) is left-aligned: in a two-row header the second
 * row holds figure columns only (WSZ-028 fix: "Copper" and "60 °C" had been left-aligned).
 * Below 640 px the columns close up to their contents, so a table that can fit a phone does (WSZ-049): at the desktop
 * spacing 45 of the site's 118 tables ran past a 390 px screen, Table 310.16 with four of its six ampacity columns.
 */
export const RTH =
  'min-w-[7.5em] border-b border-ink bg-white px-3.5 py-2.5 text-right align-bottom font-display text-[13.5px] font-semibold leading-tight text-[#2b2b2b] [tr:first-child>&:first-child]:min-w-0 [tr:first-child>&:first-child]:text-left max-sm:min-w-0 max-sm:px-1 max-sm:text-[13px] max-sm:[tr>&:first-child]:pl-0';
export const RTD =
  'whitespace-nowrap border-b border-cut-rule px-3.5 py-1.5 text-right font-figures text-sm text-ink max-sm:px-1';
export const RSTICKY_TH = 'sticky left-0 z-20';
export const RSTICKY_TD =
  'sticky left-0 z-10 whitespace-nowrap border-b border-cut-rule bg-white px-3.5 py-1.5 text-left font-figures text-[14.5px] font-semibold text-ink max-sm:pl-0 max-sm:pr-2';
