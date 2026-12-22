// data/verified/nm-cable-southwire.json: how wide copper NM-B cable is, from Southwire's SPEC 10028 (updated 2025-10-07;
// registry domain mfr-southwire-nm; WSZ-056). One maker's nominal sizes, named as such on the page: conduit fill counts a
// flat cable as a circle as wide as its wider side (Chapter 9, Note 9), so the width is all it needs.
import data from '../../../data/verified/nm-cable-southwire.json';
import type { SizeKey } from './awg';

if (data.status !== 'VERIFIED-MFR-2025') throw new Error('nm-cable-southwire.json: not the verified 2025 data');

export const NM_DOMAIN = 'mfr-southwire-nm';

export interface NmCable {
  /** "12/2": the size and number of the insulated conductors; the ground is besides. */
  name: string;
  size: SizeKey;
  /** Insulated conductors. */
  conductors: number;
  /** The bare ground's size. */
  ground: SizeKey;
  /** The wider side of a flat cable, the diameter of a round one, in. */
  widthIn: number;
  /** The narrow side of a flat cable, in; null for a round one. */
  heightIn: number | null;
}
export const NM_CABLES: NmCable[] = data.cables.map((c) => {
  const [size, conductors] = c.cable.split('/');
  return { name: c.cable, size: size as SizeKey, conductors: Number(conductors), ground: c.ground as SizeKey, widthIn: c.width_in, heightIn: c.height_in };
});
if (NM_CABLES.some((c) => c.heightIn !== null && c.heightIn > c.widthIn)) throw new Error('nm-cable-southwire.json: a cable is taller than wide');

export const nmCable = (name: string): NmCable | null => NM_CABLES.find((c) => c.name === name) ?? null;
