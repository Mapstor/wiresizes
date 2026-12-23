// The wires of the color guide led out of a conduit and dressed the way a panel is (WSZ-057; DESIGN.md "Dressed Wires"): each
// leaves the mouth, turns out at a right angle, the outermost first, and drops at its own column. Paths and their lengths for
// the page's drawing at both widths (WireFan.tsx) and for the chart picture and the sharing drawing (render-chart-pictures.mjs).
// Pure geometry: pixels out, inches in.
export interface FanDims {
  /** Across a wire's insulation and across its copper, in. */
  wireIn: number;
  copperIn: number;
  /** The conduit's outside and inside diameters, in. */
  outsideIn: number;
  insideIn: number;
}

export interface FanSpec {
  width: number;
  /** Left and right margin beside the outermost columns. */
  pad: number;
  /** Pixels per inch of diameter. */
  perIn: number;
  /** Where the conduit ends: the top of the panel. The wires come down from the drawing's upper edge. */
  mouth: number;
  /** Radius of the bends, to the wire's middle. */
  bend: number;
  /** Room between two wires running side by side. */
  gap: number;
  /** Where the insulation ends when a wire hangs at its full length. */
  end: number;
}

export interface FanStrand {
  /** The middle of its column. */
  x: number;
  d: string;
  length: number;
}

const round = (v: number) => Math.round(v * 100) / 100;

/** The length of a cubic with vertical tangents from (x0, y0) to (x1, y1). */
function sLength(x0: number, y0: number, x1: number, y1: number): number {
  const m = (y0 + y1) / 2;
  let length = 0;
  let [px, py] = [x0, y0];
  for (let i = 1; i <= 48; i++) {
    const t = i / 48;
    const u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * x0 + 3 * u * t * t * x1 + t * t * t * x1;
    const y = u * u * u * y0 + 3 * u * u * t * m + 3 * u * t * t * m + t * t * t * y1;
    length += Math.hypot(x - px, y - py);
    [px, py] = [x, y];
  }
  return length;
}

/** `count` wires from the conduit in the middle to their columns, left to right. */
export function fanStrands(spec: FanSpec, dims: FanDims, count: number): FanStrand[] {
  const { width, pad, perIn, mouth, bend: r, gap, end } = spec;
  const wire = dims.wireIn * perIn;
  const inside = dims.insideIn * perIn;
  const center = width / 2;
  const column = (width - 2 * pad) / count;
  const step = (inside - wire) / (count - 1);
  const pitch = wire + gap;
  return Array.from({ length: count }, (_, i) => {
    const x = pad + (i + 0.5) * column;
    const x0 = center + (i - (count - 1) / 2) * step;
    // the outermost wire of each side turns out first, the ones inside pass under it
    const turn = mouth + r + 2 + Math.min(i, count - 1 - i) * pitch;
    const side = Math.sign(x - x0) || 1;
    const across = Math.abs(x - x0);
    if (across < 2 * r) {
      const d = `M${round(x0)} 0V${round(turn - r)}C${round(x0)} ${round(turn)} ${round(x)} ${round(turn)} ${round(x)} ${round(turn + r)}V${end}`;
      return { x: round(x), d, length: round(turn - r + sLength(x0, turn - r, x, turn + r) + end - turn - r) };
    }
    const sweep = side > 0 ? [0, 1] : [1, 0];
    const d =
      `M${round(x0)} 0V${round(turn - r)}A${r} ${r} 0 0 ${sweep[0]} ${round(x0 + side * r)} ${round(turn)}` +
      `H${round(x - side * r)}A${r} ${r} 0 0 ${sweep[1]} ${round(x)} ${round(turn + r)}V${end}`;
    return { x: round(x), d, length: round(turn - r + Math.PI * r + across - 2 * r + end - turn - r) };
  });
}
