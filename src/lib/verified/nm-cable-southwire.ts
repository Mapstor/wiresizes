// data/verified/nm-cable-southwire.json: how wide copper NM-B cable is, from Southwire's SPEC 10028 (updated 2025-10-07;
// registry domain mfr-southwire-nm; WSZ-056). One maker's nominal sizes, named as such on the page: conduit fill counts a
// flat cable as a circle as wide as its wider side (Chapter 9, Note 9), so the width is all it needs. The wire color guide
// (WSZ-057) draws the cables with the wires in them: diameters, insulation colors and the jacket's color from the same table.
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
  /** Across a wire's copper and across its insulation, in. */
  copperIn: number;
  insulatedIn: number;
  /** The insulation of each wire; the ground beside them is bare. */
  wires: NmWire[];
  jacket: NmJacket;
}
export type NmWire = 'black' | 'red' | 'white';
export type NmJacket = 'white' | 'blue' | 'yellow' | 'purple' | 'orange' | 'pink' | 'black';
export const NM_CABLES: NmCable[] = data.cables.map((c) => {
  const [size, conductors] = c.cable.split('/');
  return {
    name: c.cable,
    size: size as SizeKey,
    conductors: Number(conductors),
    ground: c.ground as SizeKey,
    widthIn: c.width_in,
    heightIn: c.height_in,
    copperIn: c.conductor_in,
    insulatedIn: c.insulated_in,
    wires: c.wires as NmWire[],
    jacket: c.jacket as NmJacket,
  };
});
if (NM_CABLES.some((c) => c.wires.length !== c.conductors || c.copperIn >= c.insulatedIn)) throw new Error('nm-cable-southwire.json: wires that do not fit their cable');
if (NM_CABLES.some((c) => c.heightIn !== null && c.heightIn > c.widthIn)) throw new Error('nm-cable-southwire.json: a cable is taller than wide');

export const nmCable = (name: string): NmCable | null => NM_CABLES.find((c) => c.name === name) ?? null;
