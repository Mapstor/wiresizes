// A number with its unit and its source: <Val v={20} unit="A" src="calc:conductor-sizing" /> renders
// <span data-src="calc:conductor-sizing" class="whitespace-nowrap">20 A</span>. The number comes from
// src/lib/calculations/format.ts, a plain space separates it from the unit, and nowrap keeps the two on one line
// (D-14). The unit is a unit symbol only (format.ts UNIT_SYMBOLS; anything else throws): words stay outside the span,
// and in a flex or grid container the text around it sits in one inline wrapper, so the line can still wrap.
// src is a verified registry domain, calc:<ENGINE_ID> for an engine output, or "input" for a value the reader
// entered that the page repeats back (D-15). No registry or fs import: client and server components both use it.
import { withUnit } from '@/lib/calculations/format';
import type { UnitSymbol, ValueFormat } from '@/lib/calculations/format';

interface ValProps {
  v: number;
  unit: UnitSymbol;
  src: string;
  /** How the number is written; as entered (grouped, unrounded) when left out. */
  format?: ValueFormat;
  /** Inside an SVG <text>: a <tspan>, since a <span> does not render there. */
  svg?: boolean;
  /** In a wide table whose caption or header names the unit: phones show the number alone (WSZ-049). */
  unitFromSm?: boolean;
}

export function Val({ v, unit, src, format, svg = false, unitFromSm = false }: ValProps) {
  const text = withUnit(v, unit, format);
  if (svg) return <tspan data-src={src}>{text}</tspan>;
  if (unitFromSm) {
    const cut = text.lastIndexOf(' ');
    return (
      <span data-src={src} className="whitespace-nowrap">
        {text.slice(0, cut)}
        <span className="max-sm:sr-only">{text.slice(cut)}</span>
      </span>
    );
  }
  return (
    <span data-src={src} className="whitespace-nowrap">
      {text}
    </span>
  );
}
