// The site's live calculators and guides, in reading order (WSZ-005b, D-26): one entry per page. The homepage,
// /calculators, /guides, the guides navigation, the sitemap and the "Cited on" names on /methodology all read this
// list, so a page added here shows up in each of them, and a page that is not here shows up in none.
// tests/wsz005b-home-hubs.test.ts fails when an entry is a withdrawn route (research/wsz002-withdrawals.csv) or a
// redirect source (next.config.ts), when it has no src/data/page-dates.json entry, or when a dated calculator or guide
// is missing here. Names render with data-name (D-20). Lines are reader text with no numbers, so they need no
// citation; NEC section references in them come from research/nec-sections-allowlist.csv. Pure data, no JSX: the
// tests import it.

export type Section = 'calculators' | 'guides';

export interface RouteGroup {
  id: string;
  section: Section;
  /** The group's heading on the homepage, the hubs and the guides navigation. */
  title: string;
}

export const GROUPS = [
  { id: 'wire-sizing', section: 'calculators', title: 'Wire and conductor sizing' },
  { id: 'load-calcs', section: 'calculators', title: 'Load calculations' },
  { id: 'conversions', section: 'calculators', title: 'Power and unit conversions' },
  { id: 'tables', section: 'guides', title: 'Charts and code tables' },
  { id: 'service-circuit', section: 'guides', title: 'Wire size by service or circuit' },
  { id: 'basics', section: 'guides', title: 'Power and circuit basics' },
] as const satisfies readonly RouteGroup[];

export type GroupId = (typeof GROUPS)[number]['id'];

export interface SiteRoute {
  path: string;
  group: GroupId;
  /** The page's name in navigation and related links. */
  name: string;
  /** One factual line: what the page gives the reader. */
  line: string;
  /** Listed under Calculators in the guides navigation. */
  guidesNav?: true;
}

export const ROUTES: readonly SiteRoute[] = [
  {
    path: '/calculators/wire-size-calculator',
    group: 'wire-sizing',
    name: 'Wire Size Calculator',
    line: 'Copper or aluminum wire size for a breaker or fuse rating, from NEC Table 310.16 at the terminal temperature, with heat, bundling, continuous loads, the ground wire and voltage drop.',
    guidesNav: true,
  },
  {
    path: '/calculators/ampacity-calculator',
    group: 'wire-sizing',
    name: 'Ampacity Calculator',
    line: 'Allowable ampacity of a copper or aluminum conductor from NEC Table 310.16, corrected for the surrounding temperature and for more than three current-carrying conductors.',
    guidesNav: true,
  },
  {
    path: '/calculators/circuit-breaker-calculator',
    group: 'wire-sizing',
    name: 'Circuit Breaker Calculator',
    line: 'Breaker or fuse size for a continuous and a noncontinuous load under NEC 210.20(A), the next standard rating from Table 240.6(A), and the wire and ground wire it needs.',
  },
  {
    path: '/calculators/voltage-drop-calculator',
    group: 'wire-sizing',
    name: 'Voltage Drop Calculator',
    line: 'Voltage drop in volts and percent for a DC, single-phase or three-phase run, from the NEC resistance and reactance tables, or the smallest wire size that keeps it within your target.',
    guidesNav: true,
  },
  {
    path: '/calculators/ground-wire-calculator',
    group: 'wire-sizing',
    name: 'Ground Wire Calculator',
    line: 'Equipment grounding conductor size for a breaker or fuse rating, copper or aluminum, from NEC Table 250.122.',
  },
  {
    path: '/calculators/service-entrance-calculator',
    group: 'wire-sizing',
    name: 'Service Entrance Calculator',
    line: 'Dwelling service conductors from NEC Table 310.12, with the grounding electrode conductor and the voltage drop over your run.',
  },
  {
    path: '/calculators/garage-subpanel-calculator',
    group: 'wire-sizing',
    name: 'Garage Subpanel Calculator',
    line: 'The feeder to a subpanel in a detached garage: wire and ground wire, the four wires, the garage disconnect, the voltage drop and how deep to bury the run.',
  },
  {
    path: '/calculators/wire-resistance-calculator',
    group: 'wire-sizing',
    name: 'Wire Resistance Calculator',
    line: 'Resistance in ohms of a copper or aluminum run, one conductor and a two-wire circuit, at the temperature you choose.',
  },
  {
    path: '/calculators/low-voltage-calculator',
    group: 'wire-sizing',
    name: 'Low Voltage Calculator',
    line: 'Copper wire size for a low-voltage DC circuit from the load, the one-way length and your voltage-drop target, checked against the current.',
  },
  {
    path: '/calculators/landscape-lighting-voltage-drop-calculator',
    group: 'wire-sizing',
    name: 'Landscape Lighting Calculator',
    line: 'The voltage at every light on a low-voltage cable, drawn as you type, the wire size that keeps the last one above your limit, and five ways to wire the same lights.',
  },
  {
    path: '/calculators/rv-hookup-calculator',
    group: 'wire-sizing',
    name: 'RV Hookup Calculator',
    line: 'Wire size for an RV outlet at a house, with the voltage drop over the run and GFCI, and the calculated load of an RV park feeder from NEC 551.73.',
  },
  {
    path: '/calculators/well-pump-calculator',
    group: 'wire-sizing',
    name: 'Well Pump Wire Size Calculator',
    line: "Copper or aluminum cable for a submersible well pump by its length, with the breaker, fuses and motor amps, from Franklin Electric's tables for its single-phase motors.",
  },
  {
    path: '/calculators/hot-tub-calculator',
    group: 'wire-sizing',
    name: 'Hot Tub Wire Size Calculator',
    line: "Copper wire for a hot tub from the breaker its manual asks for, with the ground wire and the voltage drop over the run, and the makers' GFCI and disconnect requirements.",
  },
  {
    path: '/calculators/air-conditioner-calculator',
    group: 'wire-sizing',
    name: 'Air Conditioner Wire Size Calculator',
    line: 'Copper wire, ground wire and breaker for an air conditioner from the MCA and MOCP on its nameplate, with the voltage drop over the run.',
  },
  {
    path: '/calculators/welder-calculator',
    group: 'wire-sizing',
    name: 'Welder Wire Size Calculator',
    line: "Copper wire, breaker and ground wire for a welder from its manual, with the NEC's breaker limits for welders and the voltage drop over the run.",
  },
  {
    path: '/calculators/box-fill-calculator',
    group: 'wire-sizing',
    name: 'Box Fill Calculator',
    line: 'Whether an electrical box is large enough: the NEC 314.16 fill for its conductors, devices, ground wires and clamps against the volume of a metal box from Table 314.16(A) or the volume marked on the box.',
  },
  {
    path: '/calculators/conduit-fill-calculator',
    group: 'wire-sizing',
    name: 'Conduit Fill Calculator',
    line: 'The conduit size for any mix of wires, with a smaller or bare ground wire and NM-B cable included, or how many wires of one size a conduit takes, by the NEC 2023 fill tables.',
  },
  {
    path: '/calculators/residential-load-calculator',
    group: 'load-calcs',
    name: 'Residential Load Calculator',
    line: "A dwelling's calculated load by the NEC standard and optional methods, side by side with every step, and the service rating and conductors from Table 310.12.",
  },
  {
    path: '/calculators/range-calculator',
    group: 'load-calcs',
    name: 'Range Calculator',
    line: 'Branch-circuit load of a range, or a cooktop and wall ovens, by NEC Table 220.55, its current, and the wire and ground wire for the circuit the range instructions give.',
  },
  {
    path: '/calculators/dryer-calculator',
    group: 'load-calcs',
    name: 'Dryer Calculator',
    line: "An electric dryer's load on a feeder or service under NEC 220.54 and Table 220.54, kept apart from its own circuit, with the wire and ground wire for the circuit the dryer instructions give.",
  },
  {
    path: '/calculators/watts-to-amps-calculator',
    group: 'conversions',
    name: 'Watts to Amps Calculator',
    line: 'Amps from watts and the voltage for DC, single-phase and three-phase loads, with a table of amps by watts.',
  },
  {
    path: '/calculators/amps-to-watts-calculator',
    group: 'conversions',
    name: 'Amps to Watts Calculator',
    line: 'Watts from amps and the voltage for DC, single-phase and three-phase loads, with a table of watts by amps.',
  },
  {
    path: '/calculators/volts-to-amps-calculator',
    group: 'conversions',
    name: 'Volts to Amps Calculator',
    line: 'Amps from the voltage and either the power in watts or the resistance in ohms, single-phase or three-phase.',
  },
  {
    path: '/calculators/kilowatts-to-amps-calculator',
    group: 'conversions',
    name: 'Kilowatts to Amps Calculator',
    line: 'Amps from kilowatts and the power factor, single-phase or three-phase, with a table of amps per kW.',
  },
  {
    path: '/calculators/kva-to-amps-calculator',
    group: 'conversions',
    name: 'kVA to Amps Calculator',
    line: "Amps from a kVA rating, such as a transformer's or a generator's, single-phase or three-phase, with a table of amps by kVA.",
  },
  {
    path: '/calculators/horsepower-to-amps-calculator',
    group: 'conversions',
    name: 'Horsepower to Amps Calculator',
    line: "A motor's full-load current by horsepower and voltage, single-phase, three-phase or DC, read from NEC Tables 430.248, 430.250 and 430.247 as 430.6(A) requires, never from a formula.",
  },
  {
    path: '/calculators/three-phase-calculator',
    group: 'conversions',
    name: 'Three Phase Calculator',
    line: 'Three-phase amps, kW, kVA, kVAR and power factor from the line-to-line voltage and any two known values, with the capacitor bank for a target power factor.',
  },
  {
    path: '/calculators/ohms-law-calculator',
    group: 'conversions',
    name: "Ohm's Law Calculator",
    line: 'Any two of volts, amps, ohms and watts give the other two, with all twelve formulas.',
  },
  {
    path: '/calculators/resistor-voltage-drop-calculator',
    group: 'conversions',
    name: 'Resistor Voltage Drop Calculator',
    line: 'The voltage drop across each resistor of a series or parallel circuit, with the circuit drawn, and the resistor that lowers a voltage or runs an LED.',
  },
  {
    path: '/calculators/btu-to-watts-calculator',
    group: 'conversions',
    name: 'BTU to Watts Calculator',
    line: "Btu per hour, watts and tons of refrigeration from any one of them, on NIST's conversion factors.",
  },
  {
    path: '/guides/awg-wire-size-chart',
    group: 'tables',
    name: 'AWG Wire Size Chart',
    line: 'Diameter, area, resistance and weight of each AWG gauge in the NIST copper wire tables, and the kcmil sizes, with metric sizes and NEC ampacity.',
  },
  {
    path: '/guides/nec-table-310-16',
    group: 'tables',
    name: 'NEC Table 310.16',
    line: 'Every row of the 2023 ampacity table for copper and aluminum, with the corrections for temperature and conductor count and a worked example.',
  },
  {
    path: '/guides/voltage-drop-chart',
    group: 'tables',
    name: 'Voltage Drop Chart',
    line: 'Voltage drop by wire size and current for any length, at household, three-phase and battery voltages, with the longest run of each size and the copper size each distance needs.',
  },
  {
    path: '/guides/nec-voltage-drop',
    group: 'tables',
    name: 'NEC Voltage Drop',
    line: 'What the NEC says about voltage drop in 210.19 and 215.2(A), why those notes are advice, and the limits that do bind: fire pumps, sensitive equipment, cities and energy codes.',
  },
  {
    path: '/guides/copper-vs-aluminum-wire',
    group: 'tables',
    name: 'Copper vs Aluminum Wire',
    line: 'The aluminum size that stands in for each copper size, drawn to scale, with its rating, voltage drop, weight and metal price, and what the NEC asks of aluminum wire.',
  },
  {
    path: '/guides/conduit-fill-chart',
    group: 'tables',
    name: 'Conduit Fill Chart',
    line: 'How many wires of each size fit in EMT, PVC, rigid and flexible conduit, from NEC Annex C, with the conduit drawn to scale, how many of the wires may carry current, and conduit diameters.',
  },
  {
    path: '/guides/conduit-burial-depth',
    group: 'tables',
    name: 'Conduit Burial Depth',
    line: 'How deep to bury PVC, rigid metal and EMT conduit, cable and low-voltage wire under a lawn, driveway, slab or street, NEC Table 300.5(A), drawn to scale, and how deep to dig for each conduit size.',
  },
  {
    path: '/guides/wire-color-code',
    group: 'tables',
    name: 'Wire Color Code',
    line: 'What each electrical wire color means in houses, light switches, cords and on three-phase systems, which colors the NEC fixes and which are custom, with the colors of Romex cable.',
  },
  {
    path: '/guides/nec-code-compliance',
    group: 'tables',
    name: 'NEC Edition by State',
    line: 'The National Electrical Code edition each state has adopted, with its start date, who it covers and any scheduled change, from state records.',
  },
  {
    path: '/guides/wire-size-for-15-amp',
    group: 'service-circuit',
    name: 'Wire Size for 15 Amp Breaker',
    line: 'Copper and aluminum wire for the breaker, why the small-conductor limit of NEC 240.4(D) and not Table 310.16 sets the answer, how far the circuit runs at both household voltages, and its receptacle.',
  },
  {
    path: '/guides/wire-size-for-20-amp',
    group: 'service-circuit',
    name: 'Wire Size for 20 Amp Breaker',
    line: 'Copper and aluminum wire for the breaker, why the next smaller size may not be used under NEC 240.4(D), the circuit at both household voltages with the long-run sizes, and its receptacles.',
  },
  {
    path: '/guides/wire-size-for-30-amp',
    group: 'service-circuit',
    name: 'Wire Size for 30 Amp Breaker',
    line: 'Copper and aluminum wire for the breaker at the limit of NEC 240.4(D), the circuit at both household voltages, the four receptacles of this rating with the dryers, RV outlets and chargers that use them, and a feeder to an outbuilding.',
  },
  {
    path: '/guides/wire-size-for-40-amp',
    group: 'service-circuit',
    name: 'Wire Size for 40 Amp Breaker',
    line: 'Copper wire that does not change with the terminals and aluminum that does, NM cable at its limit, ranges and EV chargers on the circuit, the voltage drop and a subpanel feeder.',
  },
  {
    path: '/guides/wire-size-for-50-amp',
    group: 'service-circuit',
    name: 'Wire Size for 50 Amp Breaker',
    line: 'Copper and aluminum wire for the breaker in NM cable or at each terminal temperature, with the receptacles it feeds, a subpanel feeder, the ground wire and the voltage drop.',
  },
  {
    path: '/guides/wire-size-for-60-amp',
    group: 'service-circuit',
    name: 'Wire Size for 60 Amp Breaker',
    line: 'Copper and aluminum wire by the terminal rating, the smaller size NEC 240.4(B) allows and the load it may carry, a subpanel or service, an EV charger, the ground wire and the voltage drop.',
  },
  {
    path: '/guides/wire-size-for-70-80-90-amp',
    group: 'service-circuit',
    name: 'Wire Size for 70, 80 and 90 Amp Breakers',
    line: 'The three ratings side by side at each terminal temperature, every smaller size NEC 240.4(B) allows with the load it carries, an EV charger on the lowest rating, feeders to a detached building and the run lengths.',
  },
  {
    path: '/guides/wire-size-for-100-amp',
    group: 'service-circuit',
    name: 'Wire Size for 100 Amp Subpanel or Service',
    line: 'A subpanel feeder by the rating of its terminals, a dwelling service from NEC Table 310.12, the ground wires, a feeder to a detached garage and the voltage drop.',
  },
  {
    path: '/guides/wire-size-for-125-amp',
    group: 'service-circuit',
    name: 'Wire Size for 125 Amp Service or Subpanel',
    line: 'A dwelling service from NEC Table 310.12 beside a subpanel feeder from Table 310.16, the service sizes on a lightly loaded feeder under 240.4(B), both ground wires, a detached building and the voltage drop.',
  },
  {
    path: '/guides/wire-size-for-200-amp',
    group: 'service-circuit',
    name: 'Wire Size for 200 Amp Service',
    line: 'Dwelling service conductors from NEC Table 310.12 beside Table 310.16 for other feeders, with the ground wires and the voltage drop.',
  },
  {
    path: '/guides/wire-size-for-ev-charger',
    group: 'service-circuit',
    name: 'Wire Size for EV Charger',
    line: 'The breaker and copper wire for a home EV charger by its output, in NM cable or single conductors, plug-in or hardwired, with the makers’ own tables.',
  },
  {
    path: '/guides/electrician-practice-test',
    group: 'basics',
    name: 'Electrician Practice Test',
    line: 'A free practice test for the journeyman and master exams, on the 2023 NEC: every answer worked out, printable with a key, and the exams of many states side by side.',
  },
  {
    path: '/guides/voltage-drop-formula',
    group: 'basics',
    name: 'Voltage Drop Formula',
    line: 'The formula with your own numbers in it, the steps by hand, and how to solve it for the wire size or the length, on DC, single-phase and three-phase circuits.',
  },
  {
    path: '/guides/three-phase-voltage-drop',
    group: 'basics',
    name: 'Three-Phase Voltage Drop',
    line: 'The formula and where its square root comes from, a motor feeder and a second load worked through, and how far motor wire runs before the voltage drop decides its size.',
  },
  {
    path: '/guides/electrical-power-calculations',
    group: 'basics',
    name: 'Electrical Power Calculations',
    line: 'Formulas linking watts, amps, volts and power factor in DC, single-phase and three-phase circuits, with worked examples.',
  },
  {
    path: '/guides/power-factor-explained',
    group: 'basics',
    name: 'Power Factor Explained',
    line: 'Power factor as real power over apparent power, why a low one raises the current, and the capacitor kVAR that corrects it.',
  },
  {
    path: '/guides/single-vs-three-phase',
    group: 'basics',
    name: 'Single vs Three Phase Systems',
    line: 'One AC voltage or three: how the power, the current for the same load and the US voltages differ.',
  },
];

/** The homepage and the two hubs, by route: their names where another page lists them (the "Cited on" lines of /methodology). */
export const HUB_NAMES: Readonly<Record<string, string>> = {
  '/': 'Homepage',
  '/calculators': 'Electrical Calculators',
  '/guides': 'Electrical Guides',
};

export function sectionOf(path: string): Section {
  if (path.startsWith('/calculators/')) return 'calculators';
  if (path.startsWith('/guides/')) return 'guides';
  throw new Error(`routes.ts: ${path} is neither a calculator nor a guide`);
}

/** A section's routes in list order. */
export function sectionRoutes(section: Section): SiteRoute[] {
  return ROUTES.filter((r) => sectionOf(r.path) === section);
}

/** A section's groups in order, each with its routes; a group with no routes is left out. */
export function sectionGroups(section: Section): { group: RouteGroup; routes: SiteRoute[] }[] {
  return GROUPS.filter((g) => g.section === section)
    .map((group) => ({ group, routes: ROUTES.filter((r) => r.group === group.id) }))
    .filter((g) => g.routes.length > 0);
}

/** A page's name: a calculator's or guide's from ROUTES, or the homepage's or a hub's from HUB_NAMES. Throws for any other route. */
export function pageName(path: string): string {
  const name = ROUTES.find((r) => r.path === path)?.name ?? HUB_NAMES[path];
  if (name === undefined) throw new Error(`routes.ts: no page name for ${path}`);
  return name;
}
