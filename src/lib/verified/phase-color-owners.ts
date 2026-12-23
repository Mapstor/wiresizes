// data/verified/phase-color-owners.json: the hot wire colors seven building owners and cities put in writing (WSZ-057): the
// Departments of Defense and Veterans Affairs, Chicago, Tucson, San Francisco and two universities. The NEC names no such
// colors; these documents show how far the custom goes and where it stops. One registry domain; each document is linked in the
// page's table, as the state records of nec-adoption are.
import data from '../../../data/verified/phase-color-owners.json';

if (data.status !== 'VERIFIED-2026') throw new Error('phase-color-owners.json: not verified');

export const OWNERS_DOMAIN = 'phase-color-owners';

export type HotColor = 'black' | 'red' | 'blue' | 'brown' | 'orange' | 'yellow' | 'purple';
export type NeutralColor = 'white' | 'gray' | 'white-stripe';
/** The hot wires in the document's order, which is A, B, C where `ordered`, and the neutral. */
export interface PhaseSet {
  colors: HotColor[];
  ordered: boolean;
  neutral: NeutralColor | null;
}
export interface PhaseOwner {
  id: string;
  name: string;
  publisher: string;
  document: string;
  year: number;
  /** Law in a city, a rule for an owner's own buildings elsewhere. */
  kind: 'agency' | 'city' | 'university';
  url: string;
  y208: PhaseSet;
  y480: PhaseSet;
  /** Black and red at home, where the document covers 120/240 V. */
  single: HotColor[] | null;
  /** The three hot wires of a 120/240 V delta system, where the document lists them. */
  delta: HotColor[] | null;
  high: HotColor | null;
}

const HOT: readonly string[] = ['black', 'red', 'blue', 'brown', 'orange', 'yellow', 'purple'];
function hot(colors: string[], owner: string): HotColor[] {
  const off = colors.filter((c) => !HOT.includes(c));
  if (off.length) throw new Error(`phase-color-owners.json: ${owner} names ${off.join(', ')}`);
  return colors as HotColor[];
}
interface RawSet {
  colors: string[];
  ordered: boolean;
  n: string | null;
}
const set = (raw: RawSet, owner: string): PhaseSet => {
  if (raw.colors.length !== 3) throw new Error(`phase-color-owners.json: ${owner} has not three phases`);
  return { colors: hot(raw.colors, owner), ordered: raw.ordered, neutral: raw.n as NeutralColor | null };
};

export const PHASE_OWNERS: PhaseOwner[] = data.owners.map((o) => ({
  id: o.id,
  name: o.name,
  publisher: o.publisher,
  document: o.document,
  year: o.year,
  kind: o.kind as PhaseOwner['kind'],
  url: o.url,
  y208: set(o.y208, o.id),
  y480: set(o.y480, o.id),
  single: o.single ? hot(o.single.colors, o.id) : null,
  delta: 'delta' in o && o.delta ? hot(o.delta.colors, o.id) : null,
  high: o.high ? hot([o.high], o.id)[0] : null,
}));

export function phaseOwner(id: string): PhaseOwner {
  const owner = PHASE_OWNERS.find((o) => o.id === id);
  if (!owner) throw new Error(`phase-color-owners.json: no owner ${id}`);
  return owner;
}

const same = (a: PhaseSet, b: PhaseSet) => a.colors.join() === b.colors.join();
/** The custom: the three colors most of the documents share, in their order, at 208Y/120 and 480Y/277 V. */
export const CUSTOM_208: PhaseSet = phaseOwner('va').y208;
export const CUSTOM_480: PhaseSet = phaseOwner('va').y480;
export const FOLLOW_208 = PHASE_OWNERS.filter((o) => same(o.y208, CUSTOM_208)).length;
export const FOLLOW_480 = PHASE_OWNERS.filter((o) => same(o.y480, CUSTOM_480)).length;
if (FOLLOW_208 < 5 || FOLLOW_480 < 5) throw new Error('phase-color-owners.json: the custom no longer holds for most owners');
