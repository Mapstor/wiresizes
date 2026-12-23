// data/verified/nec-exam-rules-2023.json (WSZ-058): rules of the 2023 NEC that the practice test asks about and that no other
// file of this site holds, each read as plain base text in NFPA's public inputs of the 2026 cycle. One registry domain per group
// of rules, so a question links the PDF page its answer stands on.
import data from '../../../data/verified/nec-exam-rules-2023.json';
import motorData from '../../../data/verified/nec-430-440-2023.json';
import type { SizeKey } from './awg';

if (!data.status.startsWith('VERIFIED-2023')) throw new Error('nec-exam-rules-2023.json: not verified as 2023');

interface RawRule {
  id: string;
  ref: string;
  domain: string;
  values: Record<string, unknown>;
}

/** A rule's reference and domain with its values under names of their own. */
export interface ExamRule<V> {
  ref: string;
  domain: string;
  v: V;
}

function rule<V>(id: string): ExamRule<V> {
  const r = (data.rules as unknown as RawRule[]).find((x) => x.id === id);
  if (!r) throw new Error(`nec-exam-rules-2023.json: no rule ${id}`);
  return { ref: r.ref, domain: r.domain, v: r.values as V };
}

/** Receptacles, small-appliance circuits and ground-fault protection in homes; the load of one receptacle. */
export const WALL_RECEPTACLES = rule<{ max_ft_from_receptacle: number }>('wall-receptacles');
export const COUNTERTOP_RECEPTACLES = rule<{ max_in_from_receptacle: number }>('countertop-receptacles');
export const SMALL_APPLIANCE_CIRCUITS = rule<{ circuits: number; amps: number }>('small-appliance-circuits');
export const GFCI_DWELLING = rule<{ min_volts: number; max_volts: number; max_volts_to_ground: number }>('gfci-dwelling');
export const RECEPTACLE_LOAD = rule<{ va_per_yoke: number }>('receptacle-load');

/** Space to work in front of electrical equipment, and two definitions of Article 100. */
export const WORKING_DEPTH = rule<{ depth_ft: Record<'0-150' | '151-600', [number, number, number]>; conditions: string[] }>('working-depth');
export const WORKING_WIDTH = rule<{ min_in: number }>('working-width');
export const WORKING_HEIGHT = rule<{ min_ft: number }>('working-height');
export const IN_SIGHT = rule<{ max_ft: number }>('in-sight');
export const CONTINUOUS_LOAD = rule<{ hours: number }>('continuous-load');

/** Ground rods and the wire that goes to them. */
export const ROD_DEPTH = rule<{ min_ft: number }>('rod-depth');
export const ROD_RESISTANCE = rule<{ max_ohms: number }>('rod-resistance');
export const ROD_SPACING = rule<{ min_ft: number }>('rod-spacing');
export const ROD_WIRE = rule<{ max_cu: SizeKey; max_al: SizeKey }>('rod-wire');
export const FOOTING_WIRE = rule<{ max_cu: SizeKey }>('footing-wire');

/** Fastening cable and conduit, holes in studs, wire left in a box, boxes for angle pulls. */
export const NM_SUPPORT = rule<{ every_ft: number; from_box_in: number }>('nm-support');
export const EMT_SUPPORT = rule<{ every_ft: number; from_box_ft: number }>('emt-support');
export const BORED_HOLE = rule<{ min_in: number; plate_in: number }>('bored-hole');
export const FREE_CONDUCTOR = rule<{ min_in: number; outside_in: number }>('free-conductor');
export const ANGLE_PULL = rule<{ times: number; min_awg: SizeKey }>('angle-pull');

/** Overhead service wires, feeder taps, transformers, switch handles. */
export const SERVICE_DROP = rule<{ walk_ft: number; drive_ft: number; mid_ft: number; truck_ft: number; rail_ft: number }>('service-drop');
export const TAP_10_FT = rule<{ max_ft: number; fraction: number }>('tap-10ft');
export const TRANSFORMER_PRIMARY = rule<{ primary_only: { from_9A: number; under_9A: number; under_2A: number }; primary_with_secondary: number; secondary_from_9A: number }>('transformer-primary');
export const SWITCH_HEIGHT = rule<{ max_ft: number; max_in: number }>('switch-height');

/** Appliances at 125 %. */
export const WATER_HEATER = rule<{ max_gal: number; percent: number }>('water-heater');
export const SPACE_HEAT = rule<{ percent: number }>('space-heat');

/** Motor circuits: the wire of one motor, its overload device, and the rounding of its breaker. */
export const MOTOR_ROUND_UP = rule<Record<string, never>>('motor-round-up');
export const MOTOR_DOMAIN = data.motors.domain;
export const MOTOR_WIRE = { ref: data.motors.conductor.ref, percent: data.motors.conductor.percent };
export const MOTOR_OVERLOAD = {
  ref: data.motors.overload.ref,
  percent: data.motors.overload.percent,
  otherPercent: data.motors.overload.other_percent,
  serviceFactor: data.motors.overload.service_factor,
  riseC: data.motors.overload.rise_c,
};
if (MOTOR_WIRE.percent !== 125 || MOTOR_OVERLOAD.percent !== 125 || MOTOR_OVERLOAD.otherPercent !== 115) throw new Error('nec-exam-rules-2023.json: the motor percentages changed');

/** Table 430.52(C)(1), percent of the full-load current: the columns that are the same for every ac motor but the wound-rotor kind. */
const acRows = motorData.table_430_52_c_1.rows.filter((x) => !/^(Wound-rotor|DC)/.test(x.motor_type));
const [ocpd] = acRows;
if (!motorData.table_430_52_c_1.status.startsWith('VERIFIED-2023') || acRows.length !== 5 || acRows.some((x) => x.nontime_delay_fuse_pct !== ocpd.nontime_delay_fuse_pct || x.dual_element_fuse_pct !== ocpd.dual_element_fuse_pct || x.inverse_time_pct !== ocpd.inverse_time_pct)) {
  throw new Error('nec-430-440-2023.json: the ac rows of Table 430.52(C)(1) no longer agree');
}
export const MOTOR_OCPD = { inverse: ocpd.inverse_time_pct, dualElement: ocpd.dual_element_fuse_pct, plainFuse: ocpd.nontime_delay_fuse_pct };
