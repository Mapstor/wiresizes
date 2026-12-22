// data/verified/nec-411-2023.json: what the 2023 NEC sets for low-voltage lighting systems (WSZ-053): the highest operating
// voltages of 411.3, the rating of the power supply's output circuits (411.4) and the branch circuit that feeds it (411.8).
import data from '../../../data/verified/nec-411-2023.json';

export const LIGHTING_RULES = {
  domain: data.domain,
  /** 411.3: volts on AC and on DC. */
  acV: data.voltage_limits.ac_v,
  dcV: data.voltage_limits.dc_v,
  /** 411.3, where wet contact is likely. */
  wetAcV: data.voltage_limits.wet_ac_v,
  wetDcV: data.voltage_limits.wet_dc_v,
  /** 411.4: the most an output circuit of the power supply may be rated for, A. */
  outputA: data.output_circuits.max_a,
  /** 411.8: the largest branch circuit that may feed the system, A. */
  branchA: data.branch_circuit.max_a,
};
