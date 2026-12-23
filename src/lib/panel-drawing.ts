// The panel of the practice test (WSZ-058; DESIGN.md "The Panel") as geometry: how high its rows are and where the wires of its
// breakers run. Drawn on the page by src/components/look/BreakerPanel.tsx and in the page's pictures by
// scripts/render-chart-pictures.mjs. Pure, in the units of a panel 360 wide.
import type { Insulation } from './insulation';

export const PANEL = {
  width: 360,
  /** The enclosure starts and ends this far inside the drawing: the wires lead out of it. */
  out: 15,
  gutter: 36,
  /** From the enclosure's top to the first breakers. */
  main: 106,
  /** From the last breakers to the enclosure's bottom. */
  foot: 24,
};

/** Rows of a panel with this many breakers, and how high each one is. */
export const panelRows = (breakers: number) => Math.ceil(breakers / 2);
export const panelRowHeight = (breakers: number) => (breakers <= 12 ? 46 : breakers <= 26 ? 31 : 22);
export const panelHeight = (breakers: number) => PANEL.out + PANEL.main + panelRows(breakers) * panelRowHeight(breakers) + PANEL.foot + PANEL.out;

export interface PanelWire {
  /** From the breaker's outer end through its gutter and out of the panel, for a breaker of the left column. */
  d: string;
  /** A breaker of the right column: the same, mirrored. */
  right: boolean;
  width: number;
  /** The two legs of a real panel feed its rows by turns. */
  tone: Extract<Insulation, 'black' | 'red'>;
}

export function panelWires(breakers: number): PanelWire[] {
  const rows = panelRows(breakers);
  const h = panelRowHeight(breakers);
  const H = panelHeight(breakers);
  const upper = Math.ceil(rows / 2);
  const pitch = Math.min(12, (PANEL.gutter - 6) / upper);
  return Array.from({ length: breakers }, (_, i) => {
    const row = Math.floor(i / 2);
    const up = row < upper;
    // the rows nearest the way out take the lane next to the breakers, so no wire crosses another
    const lane = up ? row : rows - 1 - row;
    const x = PANEL.gutter - 3 - (lane + 0.5) * pitch;
    const y = PANEL.out + PANEL.main + (row + 0.5) * h;
    const r = Math.min(9, pitch * 0.8);
    return {
      d: `M${PANEL.gutter + 1} ${y}H${(x + r).toFixed(1)}Q${x.toFixed(1)} ${y} ${x.toFixed(1)} ${up ? y - r : y + r}V${up ? 0 : H}`,
      right: i % 2 === 1,
      width: Math.min(6, pitch * 0.56),
      tone: row % 2 ? 'red' : 'black',
    };
  });
}
