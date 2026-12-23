'use client';

// The practice test as a panel (WSZ-058; DESIGN.md "The Panel"): every question is a branch circuit of a panelboard, its topic on the
// breaker like the name in a panel's directory. A right answer switches the breaker on and its wire goes live, black or red by the
// row as in a panel; a wrong one trips it, handle in the middle. From 1024 px the panel is drawn whole and stands beside the
// question; below that the same buttons are one row of small breakers, ten at a time. Styles in globals.css (.panel).
import type { CSSProperties } from 'react';
import { clsx } from 'clsx';
import { INSULATION } from '@/lib/insulation';
import { PANEL, panelHeight, panelRowHeight, panelWires } from '@/lib/panel-drawing';

export type BreakerState = 'open' | 'chosen' | 'right' | 'wrong';
export interface Breaker {
  name: string;
  state: BreakerState;
}

const STATE_WORDS: Record<BreakerState, string> = { open: 'open', chosen: 'answered', right: 'right', wrong: 'wrong' };

const { width: W, out: OUT, main: MAIN } = PANEL;
const TUBE = '#c4bdb5';

function Wires({ breakers }: { breakers: Breaker[] }) {
  return panelWires(breakers.length).map(({ d, right, width, tone }, i) => (
    <g key={i} fill="none" transform={right ? `matrix(-1 0 0 1 ${W} 0)` : undefined}>
      {/* not live yet: an outline, or one thin line where fifty wires share the gutters */}
      <path d={d} stroke={TUBE} strokeWidth={width < 2.4 ? 0.9 : width + 1.2} />
      {width >= 2.4 && <path d={d} stroke="#ffffff" strokeWidth={width - 1} />}
      {breakers[i].state === 'right' && (
        <>
          <path d={d} pathLength={1} className="panel-live" stroke={INSULATION[tone].rim} strokeWidth={width + 1.6} />
          <path d={d} pathLength={1} className="panel-live" stroke={INSULATION[tone].fill} strokeWidth={width} />
        </>
      )}
    </g>
  ));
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
  const h = panelRowHeight(n);
  const H = panelHeight(n);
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
        <Wires breakers={breakers} />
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
