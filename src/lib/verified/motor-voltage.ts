// The U.S. Department of Energy's figures for a motor on low voltage (Motor Systems Tip Sheet #9, Table 2), read from the
// registry row's coverage, so no page types them (WSZ-049; the pattern of power-examples.ts). Server only.
import 'server-only';
import { coverage } from './registry';

export const MOTOR_VOLTAGE_DOMAIN = 'doe-motor-voltage';

const m = /at (\d+) % of nameplate voltage: full-load current \+(\d+) % to \+(\d+) %, starting and maximum running torque −(\d+) %.*?within ±(\d+) %/.exec(
  coverage(MOTOR_VOLTAGE_DOMAIN),
);
if (!m) throw new Error(`data-sources.csv ${MOTOR_VOLTAGE_DOMAIN}: the coverage no longer gives the motor figures at reduced voltage`);

/** At `atPct` of the nameplate voltage: the rise in full-load current and the loss of torque, percent. */
export const MOTOR_UNDERVOLTAGE = { atPct: Number(m[1]), currentFrom: Number(m[2]), currentTo: Number(m[3]), torqueLoss: Number(m[4]), designedWithinPct: Number(m[5]) };
