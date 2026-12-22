// data/verified/metal-prices.json: the average United States price of a pound of copper and of aluminum, USGS Mineral
// Commodity Summaries 2026 (WSZ-052). The figures of the last year are the sheets' estimates.
import data from '../../../data/verified/metal-prices.json';
import type { Material } from './awg';

export const PRICE_YEAR: number = data.year;
export const COPPER_PRICE_DOMAIN = data.copper.domain;
export const ALUMINUM_PRICE_DOMAIN = data.aluminum.domain;

const PRICES: Record<Material, Record<string, number>> = { Cu: data.copper.cents_per_lb, Al: data.aluminum.cents_per_lb };
/** The years both sheets list, oldest first. */
export const PRICE_YEARS: number[] = Object.keys(PRICES.Cu).map(Number);

/** Cents per pound, the average of a year. */
export function metalCentsPerLb(material: Material, year: number = PRICE_YEAR): number {
  const cents = PRICES[material][String(year)];
  if (!(cents > 0)) throw new Error(`metal-prices: no ${material} price for ${year}`);
  return cents;
}

/** Aluminum's price per pound as a share of copper's in a year, percent. */
export function aluminumPriceShare(year: number = PRICE_YEAR): number {
  return (metalCentsPerLb('Al', year) / metalCentsPerLb('Cu', year)) * 100;
}
