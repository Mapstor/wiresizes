// Where wires come to rest in a round conduit (WSZ-056): each next wire takes the lowest place that touches two of what is
// already there, the wall or other wires. The same wires always give the same picture, on the server and in the browser.
// Lengths in any one unit, the conduit's center at 0, y down.

export interface Rested {
  x: number;
  y: number;
  r: number;
}

/** The centers at distance `ra` from (ax, ay) and `rb` from (bx, by): none, or two (which may coincide). */
function meet(ax: number, ay: number, ra: number, bx: number, by: number, rb: number): [number, number][] {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy);
  if (d === 0 || d > ra + rb || d < Math.abs(ra - rb)) return [];
  const a = (ra * ra - rb * rb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, ra * ra - a * a));
  const mx = ax + (a * dx) / d;
  const my = ay + (a * dy) / d;
  return [
    [mx - (h * dy) / d, my + (h * dx) / d],
    [mx + (h * dy) / d, my - (h * dx) / d],
  ];
}

/** The wires at rest, in the order given, or null when one finds no place (more of them than the conduit holds). */
export function pile(radii: readonly number[], R: number): Rested[] | null {
  const placed: Rested[] = [];
  const free = new Map<number, [number, number][]>();
  for (const r of new Set(radii)) free.set(r, r <= R ? [[0, R - r]] : []);
  const e = R * 1e-7;
  const open = (x: number, y: number, r: number) => Math.hypot(x, y) <= R - r + e && placed.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r - e);
  let side = 1;
  for (const r of radii) {
    let best: [number, number] | null = null;
    for (const c of free.get(r) ?? []) {
      // the lowest place; of two as low, one side and then the other
      if (!best || c[1] > best[1] + e || (c[1] > best[1] - e && c[0] * side > best[0] * side)) best = c;
    }
    if (!best) return null;
    side = -side;
    const now: Rested = { x: best[0], y: best[1], r };
    const near = placed.slice();
    placed.push(now);
    for (const [q, list] of free) {
      const next = list.filter(([x, y]) => Math.hypot(now.x - x, now.y - y) >= now.r + q - e);
      const add: [number, number][] = meet(0, 0, R - q, now.x, now.y, now.r + q);
      for (const p of near) {
        if (Math.hypot(p.x - now.x, p.y - now.y) <= p.r + now.r + 2 * q) add.push(...meet(p.x, p.y, p.r + q, now.x, now.y, now.r + q));
      }
      for (const [x, y] of add) if (open(x, y, q)) next.push([x, y]);
      free.set(q, next);
    }
  }
  return placed;
}
