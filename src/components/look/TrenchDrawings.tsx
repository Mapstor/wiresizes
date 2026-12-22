// The two smaller drawings of the burial guide (WSZ-056): trenches for three conduits with the same cover, and a buried cable
// where it comes up at a wall. Depths to scale in both; what stands above the ground is not. Wide and phone versions swap at
// 768 px. Depths from src/lib/verified/nec-300-5.ts, trenches from src/lib/calculations/burial-depth.ts.
import { clsx } from 'clsx';
import { Val } from '@/components/content/Val';
import { boreOf } from '@/lib/burial-page';
import { BURIAL_DEPTH_CALC, digDepth, runCover, tapeInches } from '@/lib/calculations/burial-depth';
import { NEC_300_5_DOMAIN, PROTECT_FROM_IN, RIBBON } from '@/lib/verified/nec-300-5';

const SRC = NEC_300_5_DOMAIN;
const CALC = BURIAL_DEPTH_CALC;
const INK = '#111111';
const MUTED = '#555555';
const SOIL = '#f1ede7';
const OPEN = '#ffffff';
const STEEL = '#57514c';
const PLASTIC = '#a39b93';
const CONCRETE_GRAY = '#cbc4bb';
const JACKET = '#2b2826';
const COPPER = '#d6904f';

// ── The same cover, three trenches ────────────────────────────────────────────────────────────────────────────────

const PIPES = ['3/4', '2', '4'];
const LAWN = runCover('nonmetallic', 'any', 'general').cover.inches;

function DigPlot({ narrow }: { narrow: boolean }) {
  const pipes = narrow ? [PIPES[0], PIPES[PIPES.length - 1]] : PIPES;
  const W = narrow ? 340 : 780;
  const perIn = narrow ? 7 : 9;
  const grade = narrow ? 44 : 50;
  const deepest = Math.max(...pipes.map((t) => digDepth(LAWN, boreOf('nonmetallic', t)?.od ?? 0)));
  const H = Math.round(grade + deepest * perIn + (narrow ? 34 : 22));
  const colW = W / pipes.length;
  const open = narrow ? 128 : 128;
  const number = narrow ? 17 : 20;
  const id = `trench-${narrow ? 'narrow' : 'wide'}`;
  const tick = narrow ? 5 : 6;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-md-narrow' : 'swap-md-wide')}
      data-src={CALC}
    >
      <title id={`${id}-title`}>
        {`Trenches for PVC conduit under a lawn, ${LAWN} in from the top of the conduit to the grass in each: ${pipes
          .map((t) => `trade size ${t} takes a trench ${tapeInches(digDepth(LAWN, boreOf('nonmetallic', t)?.od ?? 0))} in deep`)
          .join(', ')}.`}
      </title>
      <rect x={0} y={grade} width={W} height={H - grade} fill={SOIL} />
      <line x1={0} x2={W} y1={grade} y2={grade} stroke={INK} strokeWidth={2} />
      {pipes.map((t, i) => {
        const bore = boreOf('nonmetallic', t);
        if (!bore) return null;
        const left = i * colW + (narrow ? 14 : 10);
        const cx = left + open / 2 + (narrow ? 20 : 22);
        const top = grade + LAWN * perIn;
        const dig = digDepth(LAWN, bore.od);
        const bottom = grade + dig * perIn;
        const R = (bore.od * perIn) / 2;
        const r = (bore.inside * perIn) / 2;
        const cy = bottom - R;
        const edge = left + open;
        const dimX = edge + 20;
        const coverX = left + (narrow ? 27 : 33);
        return (
          <g key={t}>
            <text x={left} y={narrow ? 26 : 30} fontSize={narrow ? 15.5 : 17} fontWeight={700} fill={INK}>
              Trade size {t}
            </text>
            <rect x={left} y={grade - 1.5} width={open} height={bottom - grade + 1.5} fill={OPEN} />
            <path d={`M${left} ${grade}V${bottom}H${edge}V${grade}`} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
            <circle cx={cx} cy={cy} r={((R + r) / 2).toFixed(2)} fill="#ffffff" stroke={PLASTIC} strokeWidth={Math.max(1.2, R - r).toFixed(2)} />
            {[-1, 1].map((side) => (
              <g key={side}>
                <circle cx={(cx + side * r * 0.36).toFixed(2)} cy={(cy + r * 0.5).toFixed(2)} r={(r * 0.34).toFixed(2)} fill={JACKET} />
                <circle cx={(cx + side * r * 0.36).toFixed(2)} cy={(cy + r * 0.5).toFixed(2)} r={(r * 0.22).toFixed(2)} fill={COPPER} />
              </g>
            ))}
            <circle cx={cx} cy={(cy - r * 0.1).toFixed(2)} r={(r * 0.34).toFixed(2)} fill={JACKET} />
            <circle cx={cx} cy={(cy - r * 0.1).toFixed(2)} r={(r * 0.22).toFixed(2)} fill={COPPER} />
            {/* cover, to the top of the conduit */}
            <path d={`M${coverX} ${grade}V${cy - R}M${coverX - tick} ${cy - R}H${cx}`} fill="none" stroke={INK} strokeWidth={1.4} />
            <text x={coverX + 8} y={(grade + top) / 2 + number * 0.36} fontSize={number} fontWeight={800} fill={INK} letterSpacing="-0.02em">
              <Val v={LAWN} unit="in" src={SRC} svg />
            </text>
            <text x={coverX + 8} y={(grade + top) / 2 + number * 0.36 + (narrow ? 17 : 19)} fontSize={narrow ? 14.5 : 15} fill={MUTED}>
              cover
            </text>
            {/* the trench, to its floor: beside it, on a phone under it */}
            {narrow ? (
              <text x={left} y={bottom + 24} fontSize={number} fontWeight={800} fill={INK} letterSpacing="-0.02em" data-src={CALC}>
                {tapeInches(dig)} in{' '}
                <tspan fontSize={14.5} fontWeight={400} letterSpacing="0" fill={MUTED}>
                  trench
                </tspan>
              </text>
            ) : (
              <>
                <path d={`M${dimX} ${grade}V${bottom}M${dimX - tick} ${bottom}H${dimX + tick}`} fill="none" stroke={INK} strokeWidth={1.4} />
                <text x={dimX + 9} y={bottom - 26} fontSize={number} fontWeight={800} fill={INK} letterSpacing="-0.02em" data-src={CALC}>
                  {tapeInches(dig)} in
                </text>
                <text x={dimX + 9} y={bottom - 7} fontSize={15} fill={MUTED}>
                  trench
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** PVC of three trade sizes under a lawn: the cover is the same, the trench is deeper by the conduit's own thickness. */
export function SameCover() {
  return (
    <div>
      <DigPlot narrow={false} />
      <DigPlot narrow />
    </div>
  );
}

// ── Where the run comes up ────────────────────────────────────────────────────────────────────────────────────────

const CABLE = runCover('direct', 'any', 'general').cover.inches;

function Badge({ x, y, n, narrow }: { x: number; y: number; n: number; narrow: boolean }) {
  const r = narrow ? 11.5 : 14;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={INK} stroke="#ffffff" strokeWidth={2.5} />
      <text x={x} y={y + (narrow ? 5 : 6)} textAnchor="middle" fontSize={narrow ? 14.5 : 17} fontWeight={800} fill="#ffffff">
        {n}
      </text>
    </g>
  );
}

function RiserPlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 340 : 780;
  const perIn = narrow ? 6.6 : 8.4;
  const grade = narrow ? 132 : 158;
  const H = Math.round(grade + 29 * perIn);
  const y = (inches: number) => grade + inches * perIn;
  const wall = narrow ? 292 : 620;
  const riser = wall - (narrow ? 19 : 24);
  const half = narrow ? 6.5 : 8.5;
  const boxW = narrow ? 34 : 46;
  const boxH = narrow ? 44 : 58;
  const boxY = narrow ? 20 : 16;
  const run = y(CABLE) + (narrow ? 2.5 : 3.5);
  const mouth = y(PROTECT_FROM_IN);
  const bend = narrow ? 34 : 46;
  // along the trench, then an S before the conduit's mouth
  const up = run - mouth;
  const cable = `M0 ${run}H${riser - bend * 1.5}C${riser - bend * 0.2} ${run} ${riser + bend * 0.42} ${run - up * 0.12} ${riser + bend * 0.16} ${run - up * 0.42}C${riser - bend * 0.12} ${run - up * 0.7} ${riser - bend * 0.62} ${run - up * 0.52} ${riser - bend * 0.44} ${run - up * 0.8}C${riser - bend * 0.3} ${mouth + up * 0.02} ${riser} ${mouth + up * 0.16} ${riser} ${mouth - 6}V${boxY + boxH - 8}`;
  const ribbonY = y(CABLE - RIBBON.above.inches);
  const ribbonTo = riser - (narrow ? 112 : 190);
  const dimX = riser - (narrow ? 34 : 62);
  const ribbonDim = narrow ? 34 : 96;
  const id = `riser-${narrow ? 'narrow' : 'wide'}`;
  const number = narrow ? 16 : 20;
  const badges = [
    { n: 1, x: riser - (narrow ? 27 : 38), y: grade - (narrow ? 34 : 32), side: 'left', text: 'Rigid, IMC or Schedule 80 PVC conduit' },
    { n: 2, x: riser - (narrow ? 36 : 48), y: boxY + boxH - (narrow ? 2 : 3), side: 'left', text: 'A seal in its end' },
    { n: 3, x: riser - bend * (narrow ? 1.5 : 1.55), y: run - (narrow ? 17 : 24), side: 'left', text: 'Slack for moving ground' },
    { n: 4, x: narrow ? ribbonTo - 4 : 38, y: ribbonY - (narrow ? 1 : 26), side: 'right', text: 'Warning ribbon over service conductors' },
  ] as const;
  const halo = { stroke: SOIL, strokeWidth: 5, paintOrder: 'stroke', strokeLinejoin: 'round' } as const;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-md-narrow' : 'swap-md-wide')}
      data-src={SRC}
    >
      <title id={`${id}-title`}>
        {`A cable buried ${CABLE} in deep comes up at a house wall: 1, inside conduit from ${PROTECT_FROM_IN} in below the ground up to its box; 2, the conduit sealed at its end; 3, an S loop of slack below it; 4, a warning ribbon ${RIBBON.above.inches} in above the run, for service conductors.`}
      </title>
      <defs>
        <pattern id={`${id}-tape`} width={narrow ? 12 : 16} height={narrow ? 12 : 16} patternUnits="userSpaceOnUse" patternTransform="skewX(-35)">
          <rect width={narrow ? 12 : 16} height={narrow ? 12 : 16} fill={COPPER} />
          <rect width={narrow ? 5 : 7} height={narrow ? 12 : 16} fill={INK} />
        </pattern>
      </defs>
      <rect x={0} y={grade} width={W} height={H - grade} fill={SOIL} />
      {/* the wall on its foundation */}
      <rect x={wall} y={0} width={W - wall} height={grade} fill="#ffffff" />
      <rect x={wall} y={0} width={narrow ? 9 : 13} height={grade} fill={INK} />
      <rect x={wall} y={grade} width={W - wall} height={H - grade} fill={CONCRETE_GRAY} />
      <line x1={0} x2={wall} y1={grade} y2={grade} stroke={INK} strokeWidth={2} />

      {/* 4: the ribbon */}
      <rect x={narrow ? 8 : 24} y={ribbonY - (narrow ? 2.5 : 3)} width={ribbonTo - (narrow ? 8 : 24)} height={narrow ? 5 : 6} fill={`url(#${id}-tape)`} />
      <path d={`M${ribbonDim} ${ribbonY + 4}V${y(CABLE)}M${ribbonDim - 5} ${y(CABLE)}H${ribbonDim + 5}`} fill="none" stroke={INK} strokeWidth={1.4} />
      <text x={ribbonDim + 8} y={(ribbonY + y(CABLE)) / 2 + number * 0.36} fontSize={number} fontWeight={800} letterSpacing="-0.02em" fill={INK} {...halo}>
        <Val v={RIBBON.above.inches} unit="in" src={SRC} svg />
      </text>

      {/* 1: the conduit from below the ground to the box, and the cable through it */}
      <rect x={riser - half} y={boxY + boxH - 2} width={2 * half} height={mouth - boxY - boxH + 2} fill="#ffffff" stroke={STEEL} strokeWidth={narrow ? 2.6 : 3.4} />
      <path d={cable} fill="none" stroke={JACKET} strokeWidth={narrow ? 5 : 7} strokeLinejoin="round" />
      <path d={cable} fill="none" stroke={COPPER} strokeWidth={narrow ? 2 : 2.8} strokeLinejoin="round" pathLength={1} className="viz-draw-once" />
      {[grade - (narrow ? 26 : 34), boxY + boxH + (narrow ? 14 : 18)].map((s) => (
        <rect key={s} x={riser - half - (narrow ? 4 : 5)} y={s} width={wall - riser + half + (narrow ? 4 : 5)} height={narrow ? 3.5 : 4.5} fill={STEEL} />
      ))}
      <rect x={riser - boxW / 2} y={boxY} width={boxW} height={boxH} fill="#ffffff" stroke={INK} strokeWidth={narrow ? 2 : 2.4} />
      {/* 2: the seal in the conduit's end */}
      <rect x={riser - half} y={boxY + boxH - (narrow ? 1 : 2)} width={2 * half} height={narrow ? 7 : 9} fill={COPPER} stroke={INK} strokeWidth={1} />

      <path d={`M${dimX} ${grade}V${mouth}M${dimX - 5} ${mouth}H${riser - half - 2}`} fill="none" stroke={INK} strokeWidth={1.4} />
      <text x={dimX - 8} y={(grade + mouth) / 2 + number * 0.36} textAnchor="end" fontSize={number} fontWeight={800} letterSpacing="-0.02em" fill={INK}>
        <Val v={PROTECT_FROM_IN} unit="in" src={SRC} svg />
      </text>

      {badges.map((b) => (
        <g key={b.n}>
          <Badge x={b.x} y={b.y} n={b.n} narrow={narrow} />
          {!narrow && (
            <text x={b.x + (b.side === 'left' ? -22 : 22)} y={b.y + 6} textAnchor={b.side === 'left' ? 'end' : 'start'} fontSize={17} fontWeight={600} fill={INK}>
              {b.text}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** A direct-buried cable where it leaves the ground: conduit around it, a seal, slack, and the ribbon over a service. */
export function RunComesUp() {
  return (
    <div>
      <RiserPlot narrow={false} />
      <RiserPlot narrow />
    </div>
  );
}
