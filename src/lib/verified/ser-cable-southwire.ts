// data/verified/ser-cable-southwire.json: the aluminum Type SE, Style SER cables on Southwire's SPEC 10041 (updated
// 2026-02-12), with the 75 °C ampacity the sheet takes from the 2023 Table 310.16 (registry domain mfr-southwire-ser;
// WSZ-051). One maker's list, named as such on the page; src/lib/ser-cable.ts checks it against the NEC tables.
import data from '../../../data/verified/ser-cable-southwire.json';
import type { SizeKey } from './awg';

if (data.status !== 'VERIFIED-MFR-2026') throw new Error('ser-cable-southwire.json: not the verified 2026 data');

export const SER_DOMAIN = 'mfr-southwire-ser';

export interface SerListing {
  /** Each insulated conductor: the two hots and the neutral. */
  size: SizeKey;
  /** The bare conductor. */
  ground: SizeKey;
  /** The ampacity the sheet prints at 75 °C, A. */
  a75: number;
}
export const SER_LISTINGS: SerListing[] = data.three_conductor.map((r) => ({ size: r.size as SizeKey, ground: r.ground as SizeKey, a75: r.a75 }));

/** The cables with two insulated conductors and one bare: no insulated neutral. */
export const SER_TWO_CONDUCTOR: { size: SizeKey; bare: SizeKey }[] = data.two_conductor.map((r) => ({ size: r.size as SizeKey, bare: r.bare as SizeKey }));
