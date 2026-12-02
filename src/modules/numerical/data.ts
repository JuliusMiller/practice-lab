/**
 * One fictional company (personal and home care products), shown on six data sheets.
 * Every True/False statement in statements.ts is checked against these numbers by a unit test.
 */
import { sum } from '../../lib/rng.ts';

export type Series = Readonly<Record<string, readonly number[]>>;

export const YEARS = [2022, 2023, 2024, 2025] as const;

/** € million, 2022–2025 */
export const REVENUE: Series = {
  'Skin care': [210, 231, 254, 268],
  'Hair care': [180, 171, 176, 190],
  'Oral care': [95, 104, 118, 125],
  'Home care': [315, 330, 322, 347],
};

/** € million, 2022–2025. These are all of the company's costs. */
export const COSTS: Series = {
  'Raw materials': [300, 326, 335, 351],
  Personnel: [190, 198, 207, 215],
  Marketing: [96, 110, 104, 126],
  Logistics: [74, 79, 88, 92],
};

/** The company's share of each national market for personal and home care products, %, [2024, 2025] */
export const MARKET_SHARE: Series = {
  Germany: [12.0, 12.6],
  France: [6.5, 6.2],
  Poland: [9.8, 10.5],
  Spain: [4.1, 4.1],
  Austria: [15.2, 14.8],
};

/** Headcount at year end, [2024, 2025] */
export const STAFF: Series = {
  Production: [1840, 1790],
  'Sales and marketing': [620, 680],
  'R&D': [240, 265],
  Administration: [300, 265],
};

/** Share of 2025 revenue by sales channel, % */
export const CHANNELS: Readonly<Record<string, number>> = {
  Supermarkets: 46,
  Drugstores: 31,
  Online: 15,
  Pharmacies: 8,
};

/** Forecast revenue growth for 2026 compared with 2025, % */
export const OUTLOOK: Readonly<Record<string, number>> = {
  'Skin care': 6,
  'Hair care': 2,
  'Oral care': 8,
  'Home care': 3,
};

export const SHEETS = ['Revenue', 'Revenue and costs', 'Market share', 'Employees', 'Sales channels', 'Outlook'] as const;

export const revenue = (category: string): readonly number[] => REVENUE[category];
export const revenueTotal = (year: number): number => sum(Object.values(REVENUE).map((v) => v[year]));
export const costTotal = (year: number): number => sum(Object.values(COSTS).map((v) => v[year]));
/** year: 0 = 2024, 1 = 2025 */
export const staffTotal = (year: number): number => sum(Object.values(STAFF).map((v) => v[year]));
export const forecast2026 = (category: string): number => REVENUE[category][3] * (1 + OUTLOOK[category] / 100);
/** Percentage change from a to b. */
export const pct = (a: number, b: number): number => ((b - a) / a) * 100;

/** Comparisons with a small tolerance, so 125 × 1.08 = 135.00000000000003 is not "more than 135". */
export const gt = (a: number, b: number): boolean => a > b + 1e-9;
export const lt = (a: number, b: number): boolean => a < b - 1e-9;
