// A reference table whose cells hold words rather than figures (WSZ-049; the pattern of the editions page's state table,
// DESIGN.md "Ruled Table"): Archivo throughout, left-aligned, wrapping cells on wide screens; below sm each row becomes a
// block with its column names in front of the values, so nothing scrolls sideways. Table roles are explicit, since the
// block layout drops the browser's own. Server component, no client JS.
import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export interface TextRow {
  key: string;
  /** The row's own source; the table's when left out. */
  src?: string;
  /** One node per column, the row's name first. */
  cells: ReactNode[];
}

const TH = 'border-b border-ink bg-white px-3 py-2.5 text-left align-bottom font-display text-[13.5px] font-semibold leading-tight text-[#2b2b2b]';
const TD = 'border-b border-cut-rule px-3 py-2 align-top text-[15px] leading-snug text-ink max-sm:block max-sm:border-0 max-sm:px-0 max-sm:py-0.5';

export function TextTable({ id, caption, src, columns, rows, className }: { id: string; caption: string; src: string; columns: string[]; rows: TextRow[]; className?: string }) {
  return (
    <div data-src={src} className={clsx('space-y-2', className)}>
      <p id={`${id}-caption`} className="font-display text-base font-semibold text-ink">
        {caption}
      </p>
      <table
        id={id}
        role="table"
        data-src={src}
        aria-labelledby={`${id}-caption`}
        className="w-full border-collapse font-display [border-bottom:2px_solid_#111111] [border-top:3px_double_#111111] max-sm:block"
      >
        <thead role="rowgroup" className="max-sm:sr-only">
          <tr role="row">
            {columns.map((c) => (
              <th key={c} role="columnheader" scope="col" className={TH}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-sm:block">
          {rows.map((r) => (
            <tr key={r.key} role="row" data-src={r.src} className="max-sm:block max-sm:border-b max-sm:border-cut-rule max-sm:py-3">
              {r.cells.map((cell, i) =>
                i === 0 ? (
                  <th key={columns[i]} role="rowheader" scope="row" className={clsx(TD, 'text-left font-semibold max-sm:!pb-1 max-sm:!text-[17px]')}>
                    {cell}
                  </th>
                ) : (
                  <td key={columns[i]} role="cell" className={TD}>
                    <span aria-hidden="true" className="text-[14px] text-cut-muted sm:hidden">
                      {columns[i]}:
                    </span>{' '}
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
