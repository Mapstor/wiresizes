// A short piece of wire in its own insulation, a stripped end of copper to the right, set before the name of its color (WSZ-057;
// DESIGN.md "Wire Chip"). Never without the name beside it, so it is hidden from screen readers. A cable's jacket is the same
// piece without the copper. Pure SVG, any number on a page: colors from src/lib/insulation.ts, no ids.
import { COPPER, INSULATION } from '@/lib/insulation';
import type { Insulation } from '@/lib/insulation';

export function WireChip({ color, jacket = false, className = '' }: { color: Insulation; jacket?: boolean; className?: string }) {
  const { fill, rim, stripe } = INSULATION[color];
  const bare = color === 'bare';
  return (
    <svg viewBox="0 0 40 14" width="40" height="14" aria-hidden="true" className={`inline-block shrink-0 ${className}`}>
      {!jacket && (
        <>
          <rect x={bare ? 0.5 : 26} y={3.5} width={bare ? 39 : 13.5} height={7} rx={1.2} fill={COPPER.mid} stroke={COPPER.rim} strokeWidth={0.9} />
          <rect x={bare ? 1.5 : 28} y={5} width={bare ? 37 : 10.5} height={1.7} fill={COPPER.light} />
        </>
      )}
      {!bare && <rect x={0.6} y={1.1} width={jacket ? 38.8 : 27.4} height={11.8} rx={jacket ? 3.4 : 1} fill={fill} stroke={rim} strokeWidth={1.2} />}
      {stripe && <rect x={1.2} y={5.2} width={jacket ? 37.6 : 26.2} height={3.6} fill={stripe} />}
    </svg>
  );
}
