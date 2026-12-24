// The opening of an amp guide (WSZ-059; DESIGN.md "Wire Lineup"): the answer in one sentence, the wires that fit as a drawing, and
// what to buy by kind of cable. A phone gets them in that order, so the answer and the drawing share its first screen; from
// 1024 px the table stands under the answer with the drawing beside both, and how far each size runs under the drawing (phones
// have that further down, in the section on distance).
import type { ReactNode } from 'react';
import { WireLineup } from '@/components/look/WireLineup';
import { ReachTable } from '@/components/look/AmpParts';
import { LINEUPS, REACH } from '@/lib/amp-lineup';
import type { LineupId } from '@/lib/amp-lineup';
import { NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';
import { SER_DOMAIN } from '@/lib/verified/ser-cable-southwire';

interface AmpOpeningProps {
  /** Unique on the page. */
  id: string;
  /** The answer: one or two paragraphs. */
  lead: ReactNode;
  /** The guide's drawing and its distances. */
  lineup: LineupId;
  /** The drawing for screen readers. */
  label: string;
  /** What the drawing shows in a sentence or two; where its numbers come from follows by itself. */
  caption: ReactNode;
  table: ReactNode;
}

export function AmpOpening({ id, lead, lineup: of, label, caption, table }: AmpOpeningProps) {
  const lineup = LINEUPS[of];
  const cable = lineup.items.some((i) => i.kind === 'cable');
  const ser = lineup.items.some((i) => i.kind === 'ser');
  return (
    <div className="mt-8 grid gap-x-12 gap-y-7 [&>*]:min-w-0 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div className="space-y-4 lg:col-start-1 lg:row-start-1">{lead}</div>
      <div className="space-y-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <figure className="space-y-3">
          <WireLineup id={id} items={lineup.items} perIn={lineup.perIn} label={label} />
          <figcaption className="max-w-[40rem] border-t-2 border-ink pt-3 text-[15px] leading-[1.55] text-cut-caption">
            {caption}{' '}
            <span className="text-cut-muted" data-src="nec-310-16">
              Amps from NEC Table 310.16
              {(cable || ser) && (
                <span data-src={cable ? NM_DOMAIN : SER_DOMAIN}>, cables from Southwire&apos;s data sheets</span>
              )}
              ; drawn to one scale.
            </span>
          </figcaption>
        </figure>
        <div className="hidden max-w-[40rem] lg:block">
          <ReachTable id={`${id}-reach`} lines={REACH[of]} both={REACH[of].every((l) => l.amps <= 30)} />
        </div>
      </div>
      <div className="lg:col-start-1 lg:row-start-2">{table}</div>
    </div>
  );
}
