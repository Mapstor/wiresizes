// The drawings of the conduit fill pages (WSZ-056), built from the cut conduit of ConduitCut.tsx. The chart guide's: what fits in
// a 3/4 EMT beside what may carry current in it, and one trade size in five kinds of conduit at one scale. The calculator's: two
// flat cables in the conduit that is too small for them and in the one that takes them.
import { Num } from '@/components/content/Num';
import { Size } from '@/components/content/Size';
import { Val } from '@/components/content/Val';
import { ConduitCut, nmCut } from '@/components/look/ConduitCut';
import { RACEWAY_NAMES, WORKING, WORKING_TRADE } from '@/lib/conduit-chart-page';
import { insideDiameter, wireDiameter } from '@/lib/calculations/fill-areas';
import { PULL_CALC } from '@/lib/calculations/pull-size';
import { TWO_CABLES } from '@/lib/conduit-fill-page';
import { DIMENSION_RACEWAYS, conduitDiameters, dimensionDomain } from '@/lib/verified/conduit-dimensions';
import { CONDUIT_FILL_DOMAIN } from '@/lib/verified/nec-annex-c';
import { table8Row } from '@/lib/verified/nec-ch9-table8';

const FILL = CONDUIT_FILL_DOMAIN;
const ADJUST = 'nec-310-15-corrections';
const LIMIT = 'nec-240-4-d';

/** A 3/4 EMT with all the 14, 12 or 10 AWG wires it holds: copper for the ones that may carry current, outlines for the rest. */
export function WorkingPipes() {
  const inside = insideDiameter('emt', WORKING_TRADE);
  if (inside === null) throw new Error('conduit drawings: no inside diameter for 3/4 EMT');
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-8">
      {WORKING.map((w) => {
        const od = wireDiameter('thhn', w.size);
        if (od === null) throw new Error(`conduit drawings: no diameter for ${w.size}`);
        const cu = table8Row(w.size)?.od_in ?? null;
        return (
          <li key={w.size}>
            <ConduitCut
              id={`working-${w.size}`}
              racewayId="emt"
              trade={WORKING_TRADE}
              insideIn={inside}
              wires={[
                { n: w.most, od, cu },
                { n: w.fit - w.most, od, cu, hollow: true },
              ]}
              label={`A trade size ${WORKING_TRADE} EMT holding ${w.fit} wires of ${w.size} AWG, ${w.most} of them drawn in copper`}
            />
            <p className="mt-3 text-[14px] leading-[1.4] text-ink sm:text-[16px]">
              <strong className="block text-[17px] sm:text-[20px]">
                <Size s={w.size} />
              </strong>
              <span className="block" data-src={FILL}>
                <Num v={w.fit} src={FILL} /> fit
              </span>
              <span className="block" data-src={ADJUST}>
                <Num v={w.most} src={ADJUST} /> may carry <Val v={w.breaker} unit="A" src={LIMIT} />
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** Two 12/2 cables in a trade size 1 EMT and in the next one, both conduits at one scale: each flat cable counts as its circle. */
export function CablesInPipes() {
  const pipes = TWO_CABLES.pipes.map((p) => ({ ...p, inside: insideDiameter('emt', p.trade), d: conduitDiameters('emt', p.trade) }));
  const widest = Math.max(...pipes.map((p) => p.d?.od ?? 0));
  return (
    <ul className="grid max-w-[34rem] grid-cols-2 gap-x-6 sm:gap-x-12">
      {pipes.map((p) => {
        if (p.inside === null || !p.d) throw new Error(`conduit drawings: no diameters for ${p.trade} EMT`);
        return (
          <li key={p.trade} className="flex flex-col">
            <div className="flex flex-1 items-end">
              <div style={{ width: `${((100 * p.d.od) / widest).toFixed(1)}%` }}>
                <ConduitCut
                  id={`cables-${p.trade.replace('/', '-')}`}
                  racewayId="emt"
                  trade={p.trade}
                  insideIn={p.inside}
                  wires={[nmCut(2, TWO_CABLES.name)]}
                  label={`Two flat ${TWO_CABLES.name} cables in a trade size ${p.trade} EMT, each in the circle it counts as`}
                />
              </div>
            </div>
            <p className="mt-3 text-[15px] leading-[1.4] text-ink sm:text-[16px]" data-src={FILL}>
              <strong className="block text-[17px] sm:text-[20px]">Trade size {p.trade}</strong>
              <Val v={p.percent} unit="%" src={PULL_CALC} format={{ upTo: 1 }} />, {p.fits ? 'they fit' : 'too full'}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** Pixels per inch and half the frame, in inches: every ring below is drawn in the same frame, so at one scale. */
const PX = 100;
const FRAME = 0.7;

/** One trade size in every conduit with a maker's diameters, at one scale, with a bar of exactly one inch in each. */
export function TradeSizeRings({ trade }: { trade: string }) {
  const rings = DIMENSION_RACEWAYS.map((r) => ({ ...r, d: conduitDiameters(r.id, trade) }));
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 sm:gap-x-5">
      {rings.map(({ id, d }) => {
        if (!d) throw new Error(`conduit drawings: no diameters for ${id} ${trade}`);
        const wall = (d.od - d.id) / 2;
        const src = dimensionDomain(id) as string;
        const plastic = id.startsWith('pvc');
        const f = FRAME * PX;
        return (
          <li key={id}>
            <svg viewBox={`${-f} ${-f} ${2 * f} ${2 * f}`} width={140} height={140} role="img" aria-label={`${RACEWAY_NAMES[id].short}, trade size ${trade}, cut across, to scale`} className="h-auto w-full">
              <circle r={((d.id + wall) / 2) * PX} fill="#ffffff" stroke={plastic ? '#a39b93' : '#57514c'} strokeWidth={wall * PX} />
              <g stroke="#111111" strokeWidth={1.6}>
                <line x1={-PX / 2} x2={PX / 2} y1={0} y2={0} />
                <line x1={-PX / 2} x2={-PX / 2} y1={-5} y2={5} />
                <line x1={PX / 2} x2={PX / 2} y1={-5} y2={5} />
              </g>
            </svg>
            <p className="mt-2 text-[14px] leading-[1.45] text-ink sm:text-[15px]" data-src={src}>
              <strong className="block">{RACEWAY_NAMES[id].short}</strong>
              <span className="block">
                <Val v={d.od} unit="in" src={src} format={{ fixed: 3 }} /> outside
              </span>
              <span className="block">
                <Val v={d.id} unit="in" src={src} format={{ fixed: 3 }} /> inside
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
