// /methodology (WSZ-004b): one section per verified source domain that a live page's <Sources> lists, in reading
// order, each with the live pages whose Sources list it ("Cited on"), named as the route list names them
// (src/lib/routes.ts, D-26). Domains that no live page cites (doe-efficiency-standards and the rest) stay off
// (WSZ-017 answers 10 and 12). check-structure 24 compares these
// lists with the built pages, so a domain added to or dropped from a page's Sources fails the build until this file
// follows. Pure data, no JSX: the tests import it.
import { pageName } from './routes';

export const METHODOLOGY_ROUTE = '/methodology';

export interface MethodologySection {
  /** The section's id, its #fragment. */
  id: string;
  /** The verified domain of research/data-sources.csv the section describes. */
  domain: string;
  /** Its h2. */
  title: string;
  /** Routes of the live pages whose <Sources> list the domain. */
  citedOn: string[];
}

const WIRE_SIZE = '/calculators/wire-size-calculator';
const VOLTAGE_DROP = '/calculators/voltage-drop-calculator';
const AMPACITY = '/calculators/ampacity-calculator';
const CIRCUIT_BREAKER = '/calculators/circuit-breaker-calculator';
const GROUND_WIRE = '/calculators/ground-wire-calculator';
const WIRE_RESISTANCE = '/calculators/wire-resistance-calculator';
const LOW_VOLTAGE = '/calculators/low-voltage-calculator';
const LANDSCAPE = '/calculators/landscape-lighting-voltage-drop-calculator';
const RESISTOR = '/calculators/resistor-voltage-drop-calculator';
const THREE_PHASE = '/calculators/three-phase-calculator';
const SINGLE_VS_THREE = '/guides/single-vs-three-phase';
const KW_TO_AMPS = '/calculators/kilowatts-to-amps-calculator';
const KVA_TO_AMPS = '/calculators/kva-to-amps-calculator';
const VOLTS_TO_AMPS = '/calculators/volts-to-amps-calculator';
const WATTS_TO_AMPS = '/calculators/watts-to-amps-calculator';
const AMPS_TO_WATTS = '/calculators/amps-to-watts-calculator';
const OHMS_LAW = '/calculators/ohms-law-calculator';
const POWER_FACTOR = '/guides/power-factor-explained';
const POWER_CALCS = '/guides/electrical-power-calculations';
const SERVICE_ENTRANCE = '/calculators/service-entrance-calculator';
const RESIDENTIAL_LOAD = '/calculators/residential-load-calculator';
const RANGE = '/calculators/range-calculator';
const DRYER = '/calculators/dryer-calculator';
const HP_TO_AMPS = '/calculators/horsepower-to-amps-calculator';
const GUIDE_200 = '/guides/wire-size-for-200-amp';
const GUIDE_100 = '/guides/wire-size-for-100-amp';
const GUIDE_50 = '/guides/wire-size-for-50-amp';
const GUIDE_15 = '/guides/wire-size-for-15-amp';
const GUIDE_20 = '/guides/wire-size-for-20-amp';
const GUIDE_30 = '/guides/wire-size-for-30-amp';
const GUIDE_40 = '/guides/wire-size-for-40-amp';
const GUIDE_60 = '/guides/wire-size-for-60-amp';
const GUIDE_7090 = '/guides/wire-size-for-70-80-90-amp';
const GUIDE_125 = '/guides/wire-size-for-125-amp';
const GUIDE_EV = '/guides/wire-size-for-ev-charger';
const GARAGE = '/calculators/garage-subpanel-calculator';
const BOX_FILL = '/calculators/box-fill-calculator';
const CONDUIT_FILL = '/calculators/conduit-fill-calculator';
const CONDUIT_CHART = '/guides/conduit-fill-chart';
const BURIAL = '/guides/conduit-burial-depth';
const COLORS = '/guides/wire-color-code';
const PRACTICE = '/guides/electrician-practice-test';
const RV_HOOKUP = '/calculators/rv-hookup-calculator';
const WELL_PUMP = '/calculators/well-pump-calculator';
const HOT_TUB = '/calculators/hot-tub-calculator';
const AIR_CONDITIONER = '/calculators/air-conditioner-calculator';
const WELDER = '/calculators/welder-calculator';
const AWG_CHART = '/guides/awg-wire-size-chart';
const TABLE_310_16 = '/guides/nec-table-310-16';
const EDITIONS = '/guides/nec-code-compliance';
const DROP_CHART = '/guides/voltage-drop-chart';
const NEC_DROP = '/guides/nec-voltage-drop';
const DROP_FORMULA = '/guides/voltage-drop-formula';
const THREE_PHASE_DROP = '/guides/three-phase-voltage-drop';
const METALS = '/guides/copper-vs-aluminum-wire';
// The homepage lists the three sources of its wire size table under Sources (WSZ-005b); it and the two hubs also list
// the two sources of the NEC edition line (WSZ-005c)
const HOME = '/';
const CALCULATORS_HUB = '/calculators';
const GUIDES_HUB = '/guides';

export const METHODOLOGY_SECTIONS: MethodologySection[] = [
  {
    id: 'wire-gauge',
    domain: 'awg-geometry',
    title: 'Wire gauge sizes and areas',
    citedOn: [WIRE_SIZE, VOLTAGE_DROP, GROUND_WIRE, WIRE_RESISTANCE, LOW_VOLTAGE, SERVICE_ENTRANCE, GUIDE_200, GUIDE_100, AWG_CHART, HOME, PRACTICE],
  },
  {
    id: 'resistance',
    domain: 'conductor-resistance-20c',
    title: 'Conductor resistance',
    citedOn: [WIRE_RESISTANCE, LOW_VOLTAGE, AWG_CHART, DROP_FORMULA, METALS],
  },
  {
    id: 'ac-dc-impedance',
    domain: 'nec-ch9-t8-t9',
    title: 'Resistance, reactance and voltage drop from NEC Chapter 9',
    citedOn: [VOLTAGE_DROP, DROP_CHART, NEC_DROP, DROP_FORMULA, THREE_PHASE_DROP, METALS, LANDSCAPE, CONDUIT_FILL, GUIDE_100, GUIDE_125, PRACTICE, WIRE_SIZE, SERVICE_ENTRANCE, GUIDE_200, GUIDE_EV, GARAGE, RV_HOOKUP, HOT_TUB, AIR_CONDITIONER, WELDER, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090],
  },
  {
    id: 'stranded-resistance',
    domain: 'stranded-resistance-75c',
    title: 'Stranded wire',
    citedOn: [WIRE_RESISTANCE],
  },
  {
    id: 'ampacity',
    domain: 'nec-310-16',
    title: 'Ampacity',
    citedOn: [WIRE_SIZE, VOLTAGE_DROP, AMPACITY, CIRCUIT_BREAKER, RANGE, DRYER, WIRE_RESISTANCE, LOW_VOLTAGE, AWG_CHART, TABLE_310_16, GUIDE_200, GUIDE_100, HOME, GUIDE_EV, GARAGE, RV_HOOKUP, HOT_TUB, AIR_CONDITIONER, WELDER, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125, KW_TO_AMPS, DROP_CHART, NEC_DROP, SERVICE_ENTRANCE, DROP_FORMULA, THREE_PHASE_DROP, METALS, LANDSCAPE, CONDUIT_CHART, CONDUIT_FILL, COLORS, PRACTICE],
  },
  {
    id: 'corrections',
    domain: 'nec-310-15-corrections',
    title: 'Ambient temperature and bundling',
    citedOn: [WIRE_SIZE, AMPACITY, TABLE_310_16, CONDUIT_CHART, PRACTICE],
  },
  {
    id: 'older-table-numbers',
    domain: 'nec-2017-310-15-b-16',
    title: 'Table 310.16 under its 2017 number',
    citedOn: [TABLE_310_16],
  },
  {
    id: 'counting',
    domain: 'nec-310-15-counting',
    title: 'Which conductors count',
    citedOn: [AMPACITY, TABLE_310_16, CONDUIT_CHART, PRACTICE],
  },
  {
    id: 'terminals',
    domain: 'nec-110-14c',
    title: 'Terminal temperatures',
    citedOn: [WIRE_SIZE, AMPACITY, CIRCUIT_BREAKER, RANGE, DRYER, GUIDE_200, GUIDE_100, GUIDE_EV, GARAGE, RV_HOOKUP, HOT_TUB, AIR_CONDITIONER, WELDER, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125, TABLE_310_16, VOLTAGE_DROP, DROP_CHART, SERVICE_ENTRANCE, DROP_FORMULA, THREE_PHASE_DROP, METALS, PRACTICE],
  },
  {
    id: 'small-conductors',
    domain: 'nec-240-4-d',
    title: 'Small-conductor limits',
    citedOn: [WIRE_SIZE, AMPACITY, CIRCUIT_BREAKER, RANGE, DRYER, AWG_CHART, TABLE_310_16, HOME, GARAGE, RV_HOOKUP, HOT_TUB, AIR_CONDITIONER, WELDER, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, VOLTAGE_DROP, DROP_CHART, DROP_FORMULA, THREE_PHASE_DROP, METALS, LANDSCAPE, CONDUIT_CHART, PRACTICE],
  },
  {
    id: 'breaker-ratings',
    domain: 'nec-240-ocpd',
    title: 'Standard breaker and fuse ratings',
    citedOn: [WIRE_SIZE, CIRCUIT_BREAKER, RANGE, DRYER, GROUND_WIRE, GUIDE_200, GUIDE_100, GUIDE_EV, GARAGE, RV_HOOKUP, HOT_TUB, AIR_CONDITIONER, WELDER, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125, KW_TO_AMPS, SERVICE_ENTRANCE, PRACTICE],
  },
  {
    id: 'continuous-loads',
    domain: 'nec-continuous-load',
    title: 'Continuous loads and the voltage-drop note',
    citedOn: [WIRE_SIZE, CIRCUIT_BREAKER, VOLTAGE_DROP, LOW_VOLTAGE, GUIDE_200, GUIDE_100, GUIDE_EV, GARAGE, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125, KW_TO_AMPS, DROP_CHART, NEC_DROP, DROP_FORMULA, THREE_PHASE_DROP, METALS, LANDSCAPE, PRACTICE],
  },
  {
    id: 'voltage-drop-notes',
    domain: 'nec-210-19-note',
    title: 'The voltage-drop note for branch circuits',
    citedOn: [VOLTAGE_DROP, DROP_CHART, NEC_DROP, DROP_FORMULA, THREE_PHASE_DROP, LANDSCAPE, PRACTICE],
  },
  {
    id: 'voltage-drop-rules',
    domain: 'nec-2017-vd-rules',
    title: 'Voltage-drop limits in the 2017 NEC',
    citedOn: [VOLTAGE_DROP, NEC_DROP, THREE_PHASE_DROP],
  },
  {
    id: 'aluminum-rules',
    domain: 'nec-2017-aluminum',
    title: 'Rules for aluminum conductors in the 2017 NEC',
    citedOn: [METALS],
  },
  {
    id: 'aluminum-older-homes',
    domain: 'cpsc-aluminum-wiring',
    title: 'Aluminum wiring in older homes',
    citedOn: [METALS],
  },
  {
    id: 'copper-price',
    domain: 'usgs-copper-price',
    title: 'The price of copper',
    citedOn: [METALS],
  },
  {
    id: 'aluminum-price',
    domain: 'usgs-aluminum-price',
    title: 'The price of aluminum',
    citedOn: [METALS],
  },
  {
    id: 'chicago-voltage-drop',
    domain: 'chicago-electrical-code',
    title: 'Voltage drop in Chicago',
    citedOn: [NEC_DROP],
  },
  {
    id: 'ashrae-voltage-drop',
    domain: 'doe-ashrae-901-2016',
    title: 'Voltage drop in ASHRAE/IES 90.1',
    citedOn: [NEC_DROP],
  },
  {
    id: 'title-24-voltage-drop',
    domain: 'ca-title24-2025',
    title: 'Voltage drop in California’s Title 24',
    citedOn: [NEC_DROP],
  },
  {
    id: 'boat-voltage-drop',
    domain: 'abyc-e11',
    title: 'Voltage drop on boats',
    citedOn: [DROP_CHART, NEC_DROP],
  },
  {
    id: 'low-voltage-lighting',
    domain: 'nec-411',
    title: 'Low-voltage lighting, NEC Article 411',
    citedOn: [LANDSCAPE],
  },
  {
    id: 'grounding',
    domain: 'nec-250-grounding',
    title: 'Ground wires and grounding electrode conductors',
    citedOn: [WIRE_SIZE, CIRCUIT_BREAKER, RANGE, DRYER, GROUND_WIRE, SERVICE_ENTRANCE, GUIDE_200, GUIDE_100, GUIDE_EV, GARAGE, RV_HOOKUP, HOT_TUB, AIR_CONDITIONER, WELDER, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125, CONDUIT_FILL, PRACTICE],
  },
  {
    id: 'service-conductors',
    domain: 'nec-310-12',
    title: 'Dwelling services and feeders',
    citedOn: [WIRE_SIZE, SERVICE_ENTRANCE, RESIDENTIAL_LOAD, GROUND_WIRE, TABLE_310_16, SINGLE_VS_THREE, GUIDE_200, GUIDE_100, GUIDE_50, GUIDE_60, GUIDE_125, METALS, PRACTICE],
  },
  {
    id: 'separate-buildings',
    domain: 'nec-feeders-outbuildings',
    title: 'Feeders to a separate building',
    citedOn: [GUIDE_100, GARAGE, GUIDE_50, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125, PRACTICE],
  },
  {
    id: 'separate-building-grounding',
    domain: 'nec-250-32',
    title: 'Grounding at a separate building',
    citedOn: [GUIDE_100, GARAGE, GUIDE_50, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125],
  },
  {
    id: 'burial-depth',
    domain: 'nec-300-5-burial',
    title: 'Underground cover',
    citedOn: [GARAGE, BURIAL, PRACTICE],
  },
  {
    id: 'beside-a-pool',
    domain: 'nec-680-11-underground',
    title: 'Buried wiring beside a pool',
    citedOn: [BURIAL],
  },
  {
    id: 'leaving-the-ground',
    domain: 'mn-underground-checklist',
    title: 'Wires that leave the ground: Minnesota’s checklist',
    citedOn: [BURIAL],
  },
  {
    id: 'before-you-dig',
    domain: 'phmsa-811',
    title: 'Calling 811 before you dig',
    citedOn: [BURIAL],
  },
  {
    id: 'box-fill',
    domain: 'nec-314-16-box-fill',
    title: 'Box fill',
    citedOn: [BOX_FILL, GROUND_WIRE, GUIDE_15, GUIDE_20, PRACTICE],
  },
  {
    id: 'conduit-fill',
    domain: 'nec-ch9-fill',
    title: 'Conduit fill',
    citedOn: [CONDUIT_FILL, CONDUIT_CHART, SERVICE_ENTRANCE, GUIDE_200, GUIDE_125, GUIDE_100, GUIDE_60, GUIDE_50, COLORS, PRACTICE],
  },
  {
    id: 'conduit-areas',
    domain: 'nec-ch9-table4',
    title: 'The area inside a conduit',
    citedOn: [CONDUIT_FILL, CONDUIT_CHART, GUIDE_100, GUIDE_125, PRACTICE],
  },
  {
    id: 'steel-conduit',
    domain: 'mfr-steel-conduit',
    title: 'Steel conduit in inches (Wheatland Tube)',
    citedOn: [CONDUIT_CHART, BURIAL, COLORS],
  },
  {
    id: 'pvc-conduit',
    domain: 'mfr-pvc-conduit',
    title: 'PVC conduit in inches (JM Eagle)',
    citedOn: [CONDUIT_CHART, BURIAL],
  },
  {
    id: 'nm-cable',
    domain: 'mfr-southwire-nm',
    title: 'NM-B cable in inches (Southwire)',
    citedOn: [CONDUIT_FILL, COLORS, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_50, GUIDE_60, GUIDE_7090, GUIDE_100],
  },
  {
    id: 'pge-service-conduit',
    domain: 'utility-pge-063927',
    title: 'Service conduit: PG&E',
    citedOn: [SERVICE_ENTRANCE, GUIDE_200, GUIDE_125, GUIDE_100],
  },
  {
    id: 'idaho-power-service-conduit',
    domain: 'utility-idaho-power-conduit',
    title: 'Service conduit: Idaho Power',
    citedOn: [SERVICE_ENTRANCE, GUIDE_200],
  },
  {
    id: 'pse-service-conduit',
    domain: 'utility-pse-1218',
    title: 'Service conduit: Puget Sound Energy',
    citedOn: [SERVICE_ENTRANCE, GUIDE_200],
  },
  {
    id: 'se-cable',
    domain: 'nec-338-se-cable',
    title: 'Service-entrance cable, NEC Article 338',
    citedOn: [SERVICE_ENTRANCE, GUIDE_200, GUIDE_125, GUIDE_100, GUIDE_60, GUIDE_40, GUIDE_50, GUIDE_7090, GARAGE],
  },
  {
    id: 'ser-cable',
    domain: 'mfr-southwire-ser',
    title: 'Aluminum SER cable (Southwire)',
    citedOn: [SERVICE_ENTRANCE, GUIDE_200, GUIDE_125, GUIDE_100, GUIDE_60, GUIDE_40, GUIDE_50, GUIDE_7090],
  },
  {
    id: 'rv-parks',
    domain: 'nec-551-rv-demand',
    title: 'RV parks',
    citedOn: [RV_HOOKUP, PRACTICE],
  },
  {
    id: 'well-pumps',
    domain: 'mfr-well-pump',
    title: 'Submersible well pumps (Franklin Electric)',
    citedOn: [WELL_PUMP],
  },
  {
    id: 'spa-makers',
    domain: 'mfr-spas',
    title: 'Hot tub makers’ instructions',
    citedOn: [HOT_TUB, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_60],
  },
  {
    id: 'air-conditioning',
    domain: 'nec-440-hvac',
    title: 'Air conditioner circuits, NEC Article 440',
    citedOn: [AIR_CONDITIONER, WELDER, GUIDE_50, GUIDE_30, GUIDE_40, PRACTICE],
  },
  {
    id: 'ac-makers',
    domain: 'mfr-hvac-specs',
    title: 'Air conditioner makers’ product data',
    citedOn: [AIR_CONDITIONER],
  },
  {
    id: 'welders',
    domain: 'nec-630-welders',
    title: 'Welder circuits, NEC Article 630',
    citedOn: [WELDER, PRACTICE],
  },
  {
    id: 'welder-makers',
    domain: 'mfr-welders',
    title: 'Welder makers’ electrical service guides',
    citedOn: [WELDER, GUIDE_50],
  },
  {
    id: 'cable-ampacity',
    domain: 'nec-cable-rules',
    title: 'NM cable and neutral counting',
    citedOn: [GUIDE_100, GUIDE_EV, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_40, GUIDE_60, KW_TO_AMPS, DROP_CHART, COLORS, PRACTICE, GUIDE_30, GUIDE_7090],
  },
  {
    id: 'neutral-ground-colors',
    domain: 'nec-conductor-colors',
    title: 'Neutral and ground colors',
    citedOn: [COLORS, PRACTICE],
  },
  {
    id: 'hot-wire-marks',
    domain: 'nec-phase-colors',
    title: 'Hot wire and dc colors in the code',
    citedOn: [COLORS],
  },
  {
    id: 'high-leg',
    domain: 'nec-high-leg',
    title: 'The high leg',
    citedOn: [COLORS, PRACTICE],
  },
  {
    id: 'cord-marks',
    domain: 'nec-cord-colors',
    title: 'Colors in cords',
    citedOn: [COLORS],
  },
  {
    id: 'phase-colors',
    domain: 'phase-color-owners',
    title: 'Phase colors of seven owners',
    citedOn: [COLORS, PRACTICE],
  },
  {
    id: 'house-wire-voltages',
    domain: 'niosh-2009-113',
    title: 'Wires in a house (NIOSH)',
    citedOn: [COLORS],
  },
  {
    id: 'switch-wiring',
    domain: 'uh-switch-wiring',
    title: 'Outlet and switch wiring (University of Hawaiʻi)',
    citedOn: [COLORS],
  },
  {
    id: 'osha-colors',
    domain: 'osha-1910-304',
    title: 'Neutral and ground in workplaces (OSHA)',
    citedOn: [COLORS],
  },
  {
    id: 'testing-wires',
    domain: 'esfi-test-wires',
    title: 'Testing wires (ESFI)',
    citedOn: [COLORS],
  },
  {
    id: 'cords-abroad',
    domain: 'iet-cord-colors',
    title: 'Appliance leads abroad (IET)',
    citedOn: [COLORS],
  },
  {
    id: 'jacket-colors',
    domain: 'nema-nm-jackets',
    title: 'NM-B jacket colors (NEMA)',
    citedOn: [COLORS, AWG_CHART, GUIDE_20],
  },
  {
    id: 'cerrowire-nm',
    domain: 'mfr-cerrowire-nm',
    title: 'NM-B jacket colors by cable (Cerrowire)',
    citedOn: [COLORS],
  },
  {
    id: 'ev-charging',
    domain: 'nec-625-ev',
    title: 'EV charger circuits, NEC Article 625',
    citedOn: [GUIDE_EV, GUIDE_50, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, PRACTICE],
  },
  {
    id: 'ev-makers',
    domain: 'mfr-evse',
    title: 'EV charger makers’ instructions',
    citedOn: [GUIDE_EV, GUIDE_7090],
  },
  {
    id: 'ev-credit',
    domain: 'irs-30c-credit',
    title: 'The federal credit for home chargers',
    citedOn: [GUIDE_EV],
  },
  {
    id: 'load-calcs',
    domain: 'nec-220-load-calcs',
    title: 'Dwelling load calculations',
    citedOn: [RESIDENTIAL_LOAD, RANGE, DRYER, GUIDE_EV, GARAGE, PRACTICE],
  },
  {
    id: 'maker-instructions',
    domain: 'mfr-dryer-range',
    title: 'Range and dryer makers’ instructions',
    citedOn: [RANGE, DRYER, GUIDE_50, GUIDE_30, GUIDE_40],
  },
  {
    id: 'nema-configs',
    domain: 'nema-receptacle-configs',
    title: 'NEMA receptacle configurations',
    citedOn: [RANGE, DRYER, GUIDE_EV, RV_HOOKUP, WELDER, GUIDE_50, GUIDE_15, GUIDE_20, GUIDE_30],
  },
  {
    id: 'rule-excerpts',
    domain: 'nec-2023-rule-excerpts',
    title: 'Other NEC 2023 sections',
    citedOn: [RANGE, DRYER, HP_TO_AMPS, GUIDE_EV, RV_HOOKUP, METALS],
  },
  {
    id: 'motor-currents',
    domain: 'nec-430-flc',
    title: 'Motor full-load currents',
    citedOn: [HP_TO_AMPS, THREE_PHASE_DROP, PRACTICE],
  },
  {
    id: 'motor-conductors',
    domain: 'nec-2017-430-22',
    title: 'Conductors to a motor, 2017 NEC 430.22',
    citedOn: [THREE_PHASE_DROP],
  },
  {
    id: 'motor-circuits',
    domain: 'nec-430-circuits',
    title: 'Motor circuits, NEC 2023',
    citedOn: [PRACTICE],
  },
  {
    id: 'receptacle-rules',
    domain: 'nec-outlet-rules',
    title: 'Receptacles and small-appliance circuits',
    citedOn: [PRACTICE],
  },
  {
    id: 'working-space',
    domain: 'nec-working-space',
    title: 'Space to work in, and two definitions',
    citedOn: [PRACTICE],
  },
  {
    id: 'ground-rods',
    domain: 'nec-ground-rods',
    title: 'Ground rods',
    citedOn: [PRACTICE],
  },
  {
    id: 'nm-support',
    domain: 'nec-nm-support',
    title: 'Fastening NM cable',
    citedOn: [PRACTICE],
  },
  {
    id: 'emt-and-pull-boxes',
    domain: 'nec-emt-pull-box',
    title: 'Fastening EMT, and pull boxes',
    citedOn: [PRACTICE],
  },
  {
    id: 'bored-holes',
    domain: 'nec-wiring-holes',
    title: 'Bored holes and free wire',
    citedOn: [PRACTICE],
  },
  {
    id: 'service-drops-and-taps',
    domain: 'nec-service-taps',
    title: 'Overhead service wires and feeder taps',
    citedOn: [PRACTICE],
  },
  {
    id: 'transformers-and-switches',
    domain: 'nec-transformer-switch',
    title: 'Transformer protection and the height of a switch',
    citedOn: [PRACTICE],
  },
  {
    id: 'appliance-circuits',
    domain: 'nec-appliance-circuits',
    title: 'Water heaters and electric heat',
    citedOn: [PRACTICE],
  },
  {
    id: 'state-exams',
    domain: 'state-exam-bulletins',
    title: 'State electrician exams',
    citedOn: [PRACTICE],
  },
  {
    id: 'texas-results',
    domain: 'tdlr-exam-results',
    title: 'Exam results in Texas',
    citedOn: [PRACTICE],
  },
  {
    id: 'california-results',
    domain: 'dir-exam-results',
    title: 'Exam results in California',
    citedOn: [PRACTICE],
  },
  {
    id: 'power-terms',
    domain: 'eia-power-glossary',
    title: 'Real, reactive and apparent power',
    citedOn: [VOLTAGE_DROP, THREE_PHASE, SINGLE_VS_THREE, POWER_FACTOR, KW_TO_AMPS, KVA_TO_AMPS, VOLTS_TO_AMPS, WATTS_TO_AMPS, AMPS_TO_WATTS, OHMS_LAW, HP_TO_AMPS, POWER_CALCS, DROP_FORMULA, THREE_PHASE_DROP],
  },
  {
    id: 'three-phase-power',
    domain: 'doe-motor-load-efficiency',
    title: 'Three-phase power',
    citedOn: [VOLTAGE_DROP, THREE_PHASE, SINGLE_VS_THREE, POWER_FACTOR, KW_TO_AMPS, VOLTS_TO_AMPS, WATTS_TO_AMPS, AMPS_TO_WATTS, HP_TO_AMPS, POWER_CALCS, THREE_PHASE_DROP],
  },
  {
    id: 'line-voltages',
    domain: 'mit-polyphase-networks',
    title: 'Line-to-line and line-to-neutral voltage',
    citedOn: [THREE_PHASE, SINGLE_VS_THREE, POWER_FACTOR, KW_TO_AMPS, KVA_TO_AMPS, VOLTS_TO_AMPS, WATTS_TO_AMPS, AMPS_TO_WATTS, POWER_CALCS, THREE_PHASE_DROP],
  },
  {
    id: 'power-factor-correction',
    domain: 'doe-power-factor-cost',
    title: 'Power factor correction',
    citedOn: [THREE_PHASE, POWER_FACTOR, KW_TO_AMPS, KVA_TO_AMPS, WATTS_TO_AMPS, HP_TO_AMPS, POWER_CALCS, LANDSCAPE],
  },
  {
    id: 'circuits',
    domain: 'doe-electrical-science',
    title: 'Current, voltage and power in a circuit',
    citedOn: [VOLTAGE_DROP, DROP_CHART, DROP_FORMULA, LANDSCAPE, RESISTOR],
  },
  {
    id: 'meters',
    domain: 'doe-test-instruments',
    title: 'Voltmeters and ammeters',
    citedOn: [RESISTOR],
  },
  {
    id: 'resistor-values',
    domain: 'e-series',
    title: 'Standard resistor values',
    citedOn: [RESISTOR],
  },
  {
    id: 'motor-voltage',
    domain: 'doe-motor-voltage',
    title: 'Motors on low voltage',
    citedOn: [VOLTAGE_DROP, NEC_DROP],
  },
  {
    id: 'si-units',
    domain: 'nist-sp330-si-units',
    title: 'Watts, volts and ohms',
    citedOn: [VOLTAGE_DROP, LOW_VOLTAGE, VOLTS_TO_AMPS, WATTS_TO_AMPS, AMPS_TO_WATTS, OHMS_LAW, POWER_CALCS],
  },
  {
    id: 'water-heaters',
    domain: 'mfr-water-heaters',
    title: 'Water heater elements',
    citedOn: [WATTS_TO_AMPS],
  },
  {
    id: 'nominal-voltages',
    domain: 'us-nominal-voltages',
    title: 'Nominal system voltages',
    citedOn: [WIRE_SIZE, VOLTAGE_DROP, THREE_PHASE, SINGLE_VS_THREE, POWER_FACTOR, KW_TO_AMPS, KVA_TO_AMPS, VOLTS_TO_AMPS, WATTS_TO_AMPS, AMPS_TO_WATTS, HP_TO_AMPS, POWER_CALCS, NEC_DROP, THREE_PHASE_DROP, COLORS],
  },
  {
    id: 'conversions',
    domain: 'nist-sp811-conversions',
    title: 'Unit conversions',
    citedOn: ['/calculators/btu-to-watts-calculator', HP_TO_AMPS, AIR_CONDITIONER, METALS],
  },
  {
    id: 'metric-sizes',
    domain: 'iec-60228-metric-sizes',
    title: 'Metric conductor sizes',
    citedOn: [AWG_CHART],
  },
  {
    id: 'nec-adoption',
    domain: 'nec-adoption',
    title: 'NEC editions adopted by the states',
    citedOn: [EDITIONS, TABLE_310_16, HOME, CALCULATORS_HUB, GUIDES_HUB],
  },
  {
    id: 'nec-2026-issuance',
    domain: 'nec-2026-issuance',
    title: 'The 2026 NEC: issue and effective dates',
    citedOn: [EDITIONS, TABLE_310_16, HOME, CALCULATORS_HUB, GUIDES_HUB],
  },
  {
    id: 'nec-2026',
    domain: 'nec-2026-edition',
    title: 'Changes in the 2026 NEC',
    citedOn: [EDITIONS, TABLE_310_16, RESIDENTIAL_LOAD, GUIDE_EV, METALS, COLORS, PRACTICE],
  },
];

/** Link text of the pages a section cites, by route: each page's name in the route list (src/lib/routes.ts). */
export const CITED_PAGE_NAMES: Record<string, string> = Object.fromEntries(
  [...new Set(METHODOLOGY_SECTIONS.flatMap((s) => s.citedOn))].map((route) => [route, pageName(route)]),
);

/** The sections in a page's reading order that are not one source: the method overview and the closing notes. */
export const METHODOLOGY_EXTRA_SECTIONS = {
  method: { id: 'wire-size-method', title: 'How the wire size calculator picks a size' },
  breakerMethod: { id: 'breaker-method', title: 'How the circuit breaker calculator picks a breaker' },
  loadMethod: { id: 'load-method', title: 'How the residential load calculator counts a house' },
  rangeMethod: { id: 'range-method', title: 'How the range calculator sizes a range circuit' },
  dryerMethod: { id: 'dryer-method', title: 'How the dryer calculator counts a dryer' },
  hpMethod: { id: 'hp-method', title: 'How the horsepower to amps calculator reads the tables' },
  garageMethod: { id: 'garage-method', title: 'How the garage subpanel calculator sizes a feeder' },
  boxFillMethod: { id: 'box-fill-method', title: 'How the box fill calculator adds the fill' },
  conduitFillMethod: { id: 'conduit-fill-method', title: 'How the conduit fill calculator picks a conduit' },
  fillAreasMethod: { id: 'fill-areas-method', title: 'How the wire areas come out of Annex C' },
  rvMethod: { id: 'rv-method', title: 'How the RV hookup calculator sizes an outlet and a park' },
  wellPumpMethod: { id: 'well-pump-method', title: 'How the well pump calculator reads Franklin’s tables' },
  hotTubMethod: { id: 'hot-tub-method', title: 'How the hot tub calculator sizes a hot tub circuit' },
  acMethod: { id: 'ac-method', title: 'How the air conditioner calculator sizes a circuit' },
  welderMethod: { id: 'welder-method', title: 'How the welder calculator sizes a circuit' },
  practiceMethod: { id: 'practice-method', title: 'How the practice test makes its questions' },
  notCovered: { id: 'not-covered', title: 'Not covered yet' },
  errors: { id: 'errors', title: 'Errors and corrections' },
} as const;
