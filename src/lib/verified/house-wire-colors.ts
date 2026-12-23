// data/verified/house-wire-colors.json (WSZ-057): what NIOSH, OSHA, a university course, the Electrical Safety Foundation, the
// IET and NEMA say about wire colors in houses, cords and cable jackets, one registry domain per document. The pages state the
// facts in their own words; the numbers come from here.
import data from '../../../data/verified/house-wire-colors.json';
import type { SizeKey } from './awg';

if (data.status !== 'VERIFIED-2026') throw new Error('house-wire-colors.json: not verified');

/** Black and red at 120 V, white at 0 V; a case of a white wire that was hot. */
export const NIOSH_DOMAIN = data.niosh.domain;
export const HOT_VOLTS = data.niosh.hot_volts;
export const NEUTRAL_VOLTS = data.niosh.neutral_volts;
/** Screws, switch loops and the travelers of 3-way switches. */
export const SWITCH_DOMAIN = data.hawaii.domain;
/** Neutral and ground must be told apart from every other wire; no color named. */
export const OSHA_COLOR_DOMAIN = data.osha.domain;
/** Which wires to test against which. */
export const TEST_DOMAIN = data.esfi.domain;
/** Brown, blue, green and yellow in the leads of appliances. */
export const CORD_COLOR_DOMAIN = data.iet.domain;
export const CORD_COLORS_SINCE = data.iet.since;
/** NM-B jackets by wire size. */
export const JACKET_DOMAIN = data.jackets.nema.domain;
export const JACKETS_SINCE = data.jackets.nema.since;
export const JACKET_BY_SIZE = data.jackets.nema.by_size as Record<'14' | '12' | '10', string>;
/** From this size up NEMA knows no jacket color. */
export const NO_JACKET_CODE_FROM = data.jackets.nema.none_from as SizeKey;
/** A second maker's jackets, cable by cable. */
export const CERROWIRE_DOMAIN = data.jackets.cerrowire.domain;
export const CERROWIRE_JACKETS = data.jackets.cerrowire.by_cable as Record<string, string>;
