// Aluminum SER cable by its numbers (WSZ-051): "2-2-2-4" is three insulated 2 AWG conductors (two hots and the neutral)
// and a bare 4 AWG ground. For each cable Southwire lists: the ampacity in the 60 and 75 °C columns of Table 310.16, the
// largest breaker of a feeder (the ampacity itself when it is a standard rating, else the next one up under 240.4(B)),
// and the dwelling service Table 310.12 pairs with the size. Throws, and fails the build, where the maker's ampacity
// differs from the table's or a cable's ground is smaller than Table 250.122 asks for its breaker.
import { maxProtection } from './calculations/breaker-sizing';
import { areaCmil } from './verified/awg';
import type { SizeKey } from './verified/awg';
import { egc } from './verified/nec-250-122';
import { TABLE_310_12_ROWS } from './verified/nec-310-12';
import { columnKey, table31016 } from './verified/nec-310-16';
import { SER_DOMAIN, SER_LISTINGS, SER_TWO_CONDUCTOR } from './verified/ser-cable-southwire';

export { SER_DOMAIN };

export interface SerCable {
  /** The conductors in order, insulated first and the bare ground last: "2-2-2-4". */
  name: string;
  size: SizeKey;
  ground: SizeKey;
  a60: number;
  a75: number;
  /** The largest breaker of a feeder at 75 °C, A. */
  breakerA: number;
  /** breakerA is above the ampacity, under 240.4(B): the feeder's calculated load must still fit the ampacity. */
  nextSizeUp: boolean;
  /** The dwelling service or main feeder Table 310.12 pairs with the size, A. */
  serviceA: number | null;
}

function amps(size: SizeKey, column: 60 | 75): number {
  const a = table31016(size, columnKey('Al', column));
  if (a === null) throw new Error(`SER cable: Table 310.16 has no ${column} °C aluminum value for ${size}`);
  return a;
}

export const SER_CABLES: SerCable[] = SER_LISTINGS.map(({ size, ground, a75: listed }) => {
  const a75 = amps(size, 75);
  if (a75 !== listed) throw new Error(`SER cable: Southwire lists ${listed} A for ${size}, Table 310.16 ${a75} A`);
  const { ratingA: breakerA, nextSizeUp } = maxProtection(a75);
  const needed = egc(breakerA, 'Al');
  if (!needed || areaCmil(ground) < areaCmil(needed)) throw new Error(`SER cable: the ${ground} ground of ${size} is too small for ${breakerA} A`);
  return {
    name: `${size}-${size}-${size}-${ground}`,
    size,
    ground,
    a60: amps(size, 60),
    a75,
    breakerA,
    nextSizeUp,
    serviceA: TABLE_310_12_ROWS.find((r) => r.alCca === size)?.ratingA ?? null,
  };
});

function must(row: SerCable | undefined, what: string): SerCable {
  if (!row) throw new Error(`SER cable: no cable for ${what}`);
  return row;
}

/** The smallest cable whose ampacity in the column reaches the rating. */
export function serForFeeder(ratingA: number, column: 60 | 75): SerCable {
  return must(
    SER_CABLES.find((r) => (column === 60 ? r.a60 : r.a75) >= ratingA),
    `a ${ratingA} A feeder at ${column} °C`,
  );
}

/** The cable of the Table 310.12 aluminum size for a service, or a feeder, that carries a whole dwelling. */
export function serForService(ratingA: number): SerCable {
  return must(
    SER_CABLES.find((r) => r.serviceA === ratingA),
    `a ${ratingA} A service`,
  );
}

/** The name of a cable with two insulated conductors and one bare: "4/0-4/0-2/0". */
export function twoConductorName(size: SizeKey): string {
  const row = SER_TWO_CONDUCTOR.find((r) => r.size === size);
  if (!row) throw new Error(`SER cable: no two-conductor cable of ${size}`);
  return `${size}-${size}-${row.bare}`;
}
