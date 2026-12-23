'use client';

// The practice test as a panel (WSZ-058; DESIGN.md "The Panel"): every question is a branch circuit of a panelboard, its topic on the
// breaker like the name in a panel's directory. A right answer switches the breaker on and its wire goes live, black or red by the
// row as in a panel; a wrong one trips it, handle in the middle. From 1024 px the panel is drawn whole and stands beside the
// question; below that the same buttons are one row of small breakers, ten at a time. Styles in globals.css (.panel).
import type { CSSProperties } from 'react';
import { clsx } from 'clsx';
import { INSULATION } from '@/lib/insulation';

export type BreakerState = 'open' | 'chosen' | 'right' | 'wrong';
export interface Breaker {
  name: string;
  state: BreakerState;
}

const STATE_WORDS: Record<BreakerState, string> = { open: 'open', chosen: 'answered', right: 'right', wrong: 'wrong' };

const W = 360;
/** The enclosure starts and ends this far inside the drawing: the wires lead out of it. */
const OUT = 15;
const GUTTER = 36;
const MAIN = 106;
const TUBE = '#c4bdb5';

/** Rows of a panel with this many breakers, and how high each one is. */
const rowHeight = (n: number) => (n <= 12 ? 46 : n <= 26 ? 31 : 22);

function Wires({ breakers, rows, h, H }: { breakers: Breaker[]; rows: number; h: number; H: number }) {
  const upper = Math.ceil(rows / 2);
  const pitch = Math.min(12, (GUTTER - 6) / upper);
  const wide = Math.min(6, pitch * 0.56);
  return breakers.map((b, i) => {
    const row = Math.floor(i / 2);
    const up = row < upper;
    // the rows nearest the way out take the lane next to the breakers, so no wire crosses another
    const lane = up ? row : rows - 1 - row;
    const x = GUTTER - 3 - (lane + 0.5) * pitch;
    const y = OUT + MAIN + (row + 0.5) * h;
    const r = Math.min(9, pitch * 0.8);
    const end = up ? 0 : H;
    const d = `M${GUTTER + 1} ${y}H${(x + r).toFixed(1)}Q${x.toFixed(1)} ${y} ${x.toFixed(1)} ${up ? y - r : y + r}V${end}`;
    const tone = INSULATION[row % 2 ? 'red' : 'black'];
    return (
      <g key={i} fill="none" transform={i % 2 ? `matrix(-1 0 0 1 ${W} 0)` : undefined}>
        {/* not live yet: an outline, or one thin line where fifty wires share the gutters */}
        <path d={d} stroke={TUBE} strokeWidth={wide < 2.4 ? 0.9 : wide + 1.2} />
        {wide >= 2.4 && <path d={d} stroke="#ffffff" strokeWidth={wide - 1} />}
        {b.state === 'right' && (
          <>
            <path d={d} pathLength={1} className="panel-live" stroke={tone.rim} strokeWidth={wide + 1.6} />
            <path d={d} pathLength={1} className="panel-live" stroke={tone.fill} strokeWidth={wide} />
          </>
        )}
      </g>
    );
  });
}

export function BreakerPanel({
  breakers,
  at,
  score,
  onPick,
  className,
}: {
  breakers: Breaker[];
  /** The breaker of the question on show, or -1. */
  at: number;
  /** What stands on the main breaker. */
  score: string;
  onPick: (k: number) => void;
  className?: string;
}) {
  const n = breakers.length;
  const rows = Math.ceil(n / 2);
  const h = rowHeight(n);
  const H = OUT + MAIN + rows * h + 24 + OUT;
  // the ten of a long test a phone shows: those around the question on show
  const ten = Math.floor(Math.max(0, at) / 10);
  const size = n <= 12 ? 'l' : n <= 26 ? 'm' : 's';
  return (
    <div className={clsx('panel relative', className)} data-size-of={size} style={{ '--panel-h': `${H}px`, '--row-h': `${h}px`, '--top': `${OUT + MAIN}px` } as CSSProperties}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" className="panel-drawing">
        {[
          { x: W / 2 - 19, tone: INSULATION.black },
          { x: W / 2 + 19, tone: INSULATION.red },
        ].map((w) => (
          <g key={w.x}>
            <path d={`M${w.x} 0V46`} stroke={w.tone.rim} strokeWidth={13.6} />
            <path d={`M${w.x} 0V46`} stroke={w.tone.fill} strokeWidth={12} />
          </g>
        ))}
        <Wires breakers={breakers} rows={rows} h={h} H={H} />
        <path d={`M1 ${OUT}H${W - 1}V${H - OUT}H1Z`} fill="none" stroke="#111111" strokeWidth={2} />
      </svg>
      <p className="panel-main" aria-live="off">
        {score}
      </p>
      <ol className="panel-list" aria-label="The questions of this test" data-src="calc:practice-test">
        {breakers.map((b, i) => (
          <li key={i} className={clsx(Math.floor(i / 10) !== ten && 'panel-other')}>
            <button
              type="button"
              onClick={() => onPick(i)}
              data-state={b.state}
              aria-current={i === at ? 'step' : undefined}
              aria-label={`Question ${i + 1}, ${b.name}: ${STATE_WORDS[b.state]}`}
              className="panel-breaker"
            >
              <span className="panel-number">{i + 1}</span>
              <span className="panel-body">
                <span className="panel-name">{b.name}</span>
                <span className="panel-handle">
                  <span />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
