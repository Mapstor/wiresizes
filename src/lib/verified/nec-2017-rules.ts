// data/verified/nec-2017-rules.json: rules read in the 2017 NEC that the voltage drop guides quote with their edition
// (WSZ-052): the ampacity of a motor's conductors (430.22) and what the code asks of aluminum (110.14, 310.106, 404.14(C)
// and 406.3(C)).
import data from '../../../data/verified/nec-2017-rules.json';
import type { SizeKey } from './awg';

/** 430.22: conductors to a single motor in continuous duty carry at least this percent of its full-load current. */
export const MOTOR_CONDUCTOR = { pct: data.motor_conductor.pct_of_flc, domain: data.motor_conductor.domain };

/** 310.106(B): the sizes of aluminum that must be an AA-8000 series alloy. */
export const ALLOY_2017 = {
  series: data.alloy.series,
  solid: data.alloy.solid_sizes as SizeKey[],
  strandedFrom: data.alloy.stranded_from as SizeKey,
  strandedTo: data.alloy.stranded_to as SizeKey,
};

/** 404.14(C) and 406.3(C): switches and receptacles up to this rating, wired directly with aluminum, are marked CO/ALR. */
export const DEVICES_2017 = { ratedToA: data.devices.rated_to_a, marking: data.devices.marking };

export const ALUMINUM_DOMAIN = data.alloy.domain;
