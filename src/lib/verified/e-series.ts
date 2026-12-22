// data/verified/e-series.json: the values resistors are made in, per decade (WSZ-053): the E24 series of ±5 % and ±2 %
// resistors and the E12 series of ±10 % ones.
import data from '../../../data/verified/e-series.json';

export const E24: readonly number[] = data.e24;
export const E12: readonly number[] = data.e12;
export const E24_TOLERANCES_PCT: readonly number[] = data.tolerance_pct.e24;
export const E12_TOLERANCE_PCT: number = data.tolerance_pct.e12[0];
export const E_SERIES_DOMAIN = data.domain;
