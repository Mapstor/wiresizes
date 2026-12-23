// The two smaller drawings of the wire color guide (WSZ-057; DESIGN.md "Dressed Wires"): NM-B cables with their jackets cut back over
// the wires in them, and neutral and ground wires on both sides of the size where tape starts to count. Diameters to scale, one
// scale per drawing: the cables from Southwire's sheet, the wires as THHN from the NEC's own diameters. Colors from src/lib/insulation.ts,
// each named in words under its wire. Wide and phone versions swap at 640 px. Static, no motion of their own.
import { clsx } from 'clsx';
import { Size } from '@/components/content/Size';
import { COPPER, INSULATION } from '@/lib/insulation';
import type { Insulation } from '@/lib/insulation';
import { TAPE_ROWS } from '@/lib/wire-colors-page';
import { COLOR_RULE_DOMAIN } from '@/lib/verified/nec-wire-colors';
import { NM_CABLES, NM_DOMAIN } from '@/lib/verified/nm-cable-southwire';
import type { NmCable } from '@/lib/verified/nm-cable-southwire';
import { conductor } from '@/lib/verified/awg';

const INK = '#111111';
const MUTED = '#555555';

const n = (v: number) => Number(v.toFixed(2));

/** A piece of wire hanging down: insulation, its end, and the copper under it. */
function Hanging({ x, from, end, tip, wire, copper, color, path }: { x: number; from: number; end: number; tip: number; wire: number; copper: number; color: Insulation; path?: string }) {
  const tone = INSULATION[color];
  const d = path ?? `M${n(x)} ${from}V${end}`;
  const line = (stroke: string, width: number) => <path d={d} fill="none" stroke={stroke} strokeWidth={n(width)} />;
  if (color === 'bare') {
    const down = `${d.slice(0, d.lastIndexOf('V'))}V${end + tip}`;
    return (
      <g>
        <path d={down} fill="none" stroke={COPPER.rim} strokeWidth={n(copper + 1.6)} />
        <path d={down} fill="none" stroke={COPPER.mid} strokeWidth={n(copper)} />
        <path d={down} fill="none" stroke={COPPER.light} strokeWidth={n(copper * 0.28)} />
        <rect x={n(x - copper / 2 - 0.8)} y={end + tip - 0.5} width={n(copper + 1.6)} height={1} fill={COPPER.rim} />
      </g>
    );
  }
  return (
    <g>
      {line(tone.rim, wire + 1.8)}
      {line(tone.fill, wire)}
      {tone.stripe && line(tone.stripe, wire * 0.36)}
      <rect x={n(x - copper / 2)} y={end} width={n(copper)} height={tip} rx={n(copper * 0.16)} fill={COPPER.mid} stroke={COPPER.rim} strokeWidth={0.9} />
      <rect x={n(x - copper * 0.24)} y={end + 1} width={n(copper * 0.24)} height={tip - 3} fill={COPPER.light} />
      <rect x={n(x - wire / 2 - 0.9)} y={end - 0.6} width={n(wire + 1.8)} height={1.2} fill={tone.rim} />
    </g>
  );
}

// ── Cables ──────────────────────────────────────────────────────────────

const CABLES = ['14/2', '14/3', '12/2', '12/3', '10/2', '10/3', '8/3'].map((name) => {
  const cable = NM_CABLES.find((c) => c.name === name);
  if (!cable) throw new Error(`color drawings: no ${name} cable`);
  return cable;
});
const inchesOf = (size: string) => {
  const c = conductor(size);
  if (!c) throw new Error(`color drawings: no ${size} AWG`);
  return c.diameterMm / 25.4;
};
const wiresOf = (c: NmCable): Insulation[] => (c.conductors === 2 ? ['black', 'bare', 'white'] : ['black', 'red', 'white', 'bare']);

/** A phone has room for the six cables whose jackets tell a size; the table under the drawing has the rest. */
const PHONE_CABLES = CABLES.filter((c) => c.jacket !== 'black');

function CablePlot({ narrow }: { narrow: boolean }) {
  const cables = narrow ? PHONE_CABLES : CABLES;
  const W = narrow ? 358 : 720;
  const perIn = narrow ? 71 : 134;
  const cut = narrow ? 80 : 108;
  const end = narrow ? 132 : 174;
  const tip = narrow ? 14 : 22;
  const H = narrow ? 194 : 252;
  const column = W / cables.length;
  const id = `cables-${narrow ? 'narrow' : 'wide'}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-sm-narrow' : 'swap-sm-wide')}
      data-src={NM_DOMAIN}
    >
      <title id={`${id}-title`}>{`NM-B cables with the jacket cut back: ${cables.map((c) => `${c.name} in a ${c.jacket} jacket with ${c.wires.join(', ')} and a bare ground`).join('; ')}.`}</title>
      {cables.map((c, i) => {
        const cx = (i + 0.5) * column;
        const width = c.widthIn * perIn;
        const wires = wiresOf(c);
        const [wire, copper, ground] = [c.insulatedIn * perIn, c.copperIn * perIn, inchesOf(c.ground) * perIn];
        const across = wires.map((w) => (w === 'bare' ? ground : wire));
        const total = across.reduce((s, w) => s + w, 0);
        const gap = Math.min(narrow ? 5 : 9, (column - 2 - total) / (wires.length - 1));
        const inner = (width - 6 - total) / (wires.length - 1);
        const tone = INSULATION[c.jacket];
        let left = cx - (total + gap * (wires.length - 1)) / 2;
        let inside = cx - (total + inner * (wires.length - 1)) / 2;
        return (
          <g key={c.name}>
            {wires.map((w, k) => {
              const x = left + across[k] / 2;
              const x0 = inside + across[k] / 2;
              left += across[k] + gap;
              inside += across[k] + inner;
              const mid = cut + (narrow ? 11 : 17);
              const path = `M${n(x0)} ${cut - 4}C${n(x0)} ${mid} ${n(x)} ${mid - 4} ${n(x)} ${cut + (narrow ? 24 : 36)}V${end}`;
              return <Hanging key={w} x={x} from={cut - 4} end={end} tip={tip} wire={wire} copper={w === 'bare' ? ground : copper} color={w} path={path} />;
            })}
            <path
              d={`M${n(cx - width / 2)} 0V${cut - 5}a5 5 0 0 0 5 5H${n(cx + width / 2 - 5)}a5 5 0 0 0 5 -5V0`}
              fill={tone.fill}
              stroke={tone.rim}
              strokeWidth={1.4}
            />
            <text x={cx} y={end + tip + (narrow ? 22 : 29)} textAnchor="middle" fontSize={narrow ? 17.5 : 19} fontWeight={800} letterSpacing="-0.02em" fill={INK} data-size={c.size}>
              {c.name}
            </text>
            <text x={cx} y={end + tip + (narrow ? 41 : 48)} textAnchor="middle" fontSize={narrow ? 16.2 : 16.4} letterSpacing="-0.01em" fill={MUTED}>
              {c.jacket}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Cables as Southwire makes them: jacket, wires and ground. Seven on a wide screen, six on a phone. */
export function CableColors() {
  return (
    <>
      <CablePlot narrow={false} />
      <CablePlot narrow />
    </>
  );
}

// ── Tape ──────────────────────────────────────────────────────────────

function TapePlot({ narrow }: { narrow: boolean }) {
  const W = narrow ? 358 : 720;
  const rows = narrow ? TAPE_ROWS.filter((r) => r.phone) : TAPE_ROWS;
  const perIn = narrow ? 74 : 98;
  const top = narrow ? 56 : 58;
  const end = narrow ? 150 : 178;
  const tip = narrow ? 17 : 22;
  const H = narrow ? 204 : 238;
  const column = W / rows.length;
  const half = rows.filter((r) => !r.taped).length * column;
  const id = `tape-${narrow ? 'narrow' : 'wide'}`;
  const head = narrow ? 17 : 19;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-labelledby={`${id}-title`}
      className={clsx('h-auto w-full font-display', narrow ? 'swap-sm-narrow' : 'swap-sm-wide')}
      data-src={COLOR_RULE_DOMAIN}
    >
      <title id={`${id}-title`}>
        A neutral and a ground wire in several sizes: up to 6 AWG white and green all along, from 4 AWG up black wires with white and green tape near their ends.
      </title>
      <text x={0} y={head} fontSize={head} fontWeight={800} letterSpacing="-0.02em" fill={INK}>
        Colored all along
      </text>
      <text x={half + (narrow ? 8 : 12)} y={head} fontSize={head} fontWeight={800} letterSpacing="-0.02em" fill={INK}>
        Taped at the ends
      </text>
      <text x={0} y={head + (narrow ? 18 : 21)} fontSize={narrow ? 16.2 : 16.4} fill={MUTED}>
        6 AWG and smaller
      </text>
      <text x={half + (narrow ? 8 : 12)} y={head + (narrow ? 18 : 21)} fontSize={narrow ? 16.2 : 16.4} fill={MUTED}>
        4 AWG and larger
      </text>
      <line x1={0} x2={half - (narrow ? 8 : 12)} y1={top - 1} y2={top - 1} stroke={INK} strokeWidth={2} />
      <line x1={half + (narrow ? 8 : 12)} x2={W} y1={top - 1} y2={top - 1} stroke={INK} strokeWidth={2} />
      {rows.map((r, i) => {
        const start = r.taped ? half + (narrow ? 8 : 12) : 0;
        const room = r.taped ? W - start : half - (narrow ? 8 : 12);
        const inGroup = rows.filter((x) => x.taped === r.taped).length;
        const k = i - (r.taped ? rows.length - inGroup : 0);
        const cx = start + ((k + 0.5) * room) / inGroup;
        const [wire, copper] = [r.wireIn * perIn, r.copperIn * perIn];
        const off = wire / 2 + (narrow ? 4 : 6);
        return (
          <g key={r.size}>
            {(['white', 'green'] as const).map((tone, s) => {
              const x = cx + (s === 0 ? -off : off);
              return (
                <g key={tone}>
                  <Hanging x={x} from={top} end={end} tip={tip} wire={wire} copper={copper} color={r.taped ? 'black' : tone} />
                  {r.taped && (
                    <rect
                      x={n(x - wire / 2 - 1.6)}
                      y={end - (narrow ? 30 : 38)}
                      width={n(wire + 3.2)}
                      height={narrow ? 19 : 25}
                      rx={1}
                      fill={INSULATION[tone].fill}
                      stroke={INSULATION[tone].rim}
                      strokeWidth={1}
                    />
                  )}
                </g>
              );
            })}
            <text x={cx} y={end + tip + (narrow ? 22 : 28)} textAnchor="middle" fontSize={narrow ? 16.2 : 17} fontWeight={600} fill={INK}>
              <Size s={r.size} svg />
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Neutral and ground: colored through up to 6 AWG, taped from 4 AWG. */
export function TapeOrColor() {
  return (
    <>
      <TapePlot narrow={false} />
      <TapePlot narrow />
    </>
  );
}
