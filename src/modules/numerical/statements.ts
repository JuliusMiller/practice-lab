/**
 * 37 statements about the data in data.ts, in the order they are shown.
 * True/False statements carry a `check` that recomputes the answer from the data;
 * "Cannot say" statements have none, because the data does not decide them.
 * The first 18 (6 True, 6 False, 6 Cannot say) form the compact 6-minute version.
 */
import { range, sum } from '../../lib/rng.ts';
import {
  CHANNELS,
  COSTS,
  MARKET_SHARE,
  OUTLOOK,
  REVENUE,
  STAFF,
  costTotal,
  forecast2026,
  gt,
  lt,
  pct,
  revenue,
  revenueTotal,
  staffTotal,
} from './data.ts';

export type Answer = 'T' | 'F' | 'C';

export const ANSWER_LABEL: Readonly<Record<Answer, string>> = { T: 'True', F: 'False', C: 'Cannot say' };

export interface Statement {
  /** Index into SHEETS: the tab that holds the data. */
  sheet: number;
  answer: Answer;
  text: string;
  /** The working, shown after answering. */
  why: string;
  /** Recomputes a True/False answer from the data (absent for Cannot say). */
  check?: () => boolean;
}

const rising = (values: readonly number[]): boolean => values.every((x, i) => i === 0 || gt(x, values[i - 1]));

export const COMPACT_COUNT = 18;

export const STATEMENTS: readonly Statement[] = [
  {
    sheet: 0,
    answer: 'T',
    text: 'Skin care revenue grew in every year from 2022 to 2025.',
    check: () => rising(revenue('Skin care')),
    why: '210 → 231 → 254 → 268: up every year.',
  },
  {
    sheet: 0,
    answer: 'F',
    text: 'Hair care revenue in 2023 was more than 5% lower than in 2022.',
    check: () => lt(pct(revenue('Hair care')[0], revenue('Hair care')[1]), -5),
    why: '180 → 171 is a fall of 9, which is exactly 5.0%, so not more than 5%.',
  },
  {
    sheet: 2,
    answer: 'C',
    text: 'The company sold more products in Poland than in Spain in 2025.',
    why: 'The shares are percentages of two different national markets. Without market sizes or sales volumes you cannot compare them.',
  },
  {
    sheet: 1,
    answer: 'T',
    text: 'Marketing costs rose by more than €20 million from 2024 to 2025.',
    check: () => gt(COSTS.Marketing[3] - COSTS.Marketing[2], 20),
    why: '104 → 126 is an increase of 22 million.',
  },
  {
    sheet: 3,
    answer: 'F',
    text: 'The total number of employees fell from 2024 to 2025.',
    check: () => lt(staffTotal(1), staffTotal(0)),
    why: '3,000 in both years: unchanged, so it did not fall.',
  },
  {
    sheet: 4,
    answer: 'C',
    text: 'The company’s supermarket revenue grew in 2025.',
    why: 'The channel sheet covers 2025 only, so there is no earlier figure to compare with.',
  },
  {
    sheet: 5,
    answer: 'F',
    text: 'According to the forecast, oral care revenue in 2026 will be higher than €135 million.',
    check: () => gt(forecast2026('Oral care'), 135),
    why: '125 × 1.08 = 135.0 exactly, which is not higher than 135.',
  },
  {
    sheet: 0,
    answer: 'T',
    text: 'Home care was the largest category by revenue in every year shown.',
    check: () =>
      range(4).every((i) => Object.keys(REVENUE).every((k) => k === 'Home care' || gt(revenue('Home care')[i], revenue(k)[i]))),
    why: '315, 330, 322 and 347 are above every other category in each year.',
  },
  {
    sheet: 3,
    answer: 'C',
    text: 'The company hired 25 new R&D employees in 2025.',
    why: 'R&D headcount rose by 25 (240 → 265), but that is a net change. Hires and leavers are not shown.',
  },
  {
    sheet: 1,
    answer: 'T',
    text: 'In 2022, personnel costs made up more than a quarter of total costs.',
    check: () => gt(COSTS.Personnel[0] / costTotal(0), 0.25),
    why: '190 ÷ 660 = 28.8%.',
  },
  {
    sheet: 4,
    answer: 'F',
    text: 'In 2025, online sales brought in more revenue than drugstores and pharmacies combined.',
    check: () => gt(CHANNELS.Online, CHANNELS.Drugstores + CHANNELS.Pharmacies),
    why: 'Online is 15%, against 31% + 8% = 39%.',
  },
  {
    sheet: 2,
    answer: 'C',
    text: 'The company’s revenue in Spain was the same in 2024 and 2025.',
    why: 'The share stayed at 4.1%, but the size of the Spanish market is not given, so revenue may have changed.',
  },
  {
    sheet: 2,
    answer: 'T',
    text: 'In 2025, the company’s market share in Germany was more than twice its share in France.',
    check: () => gt(MARKET_SHARE.Germany[1], 2 * MARKET_SHARE.France[1]),
    why: '2 × 6.2% = 12.4%, and Germany is at 12.6%.',
  },
  {
    sheet: 3,
    answer: 'F',
    text: 'Sales and marketing headcount grew by more than 10% from 2024 to 2025.',
    check: () => gt(pct(STAFF['Sales and marketing'][0], STAFF['Sales and marketing'][1]), 10),
    why: '620 → 680 is +60, which is 9.7%.',
  },
  {
    sheet: 0,
    answer: 'C',
    text: 'Home care revenue fell in 2024 because of lower prices.',
    why: 'The fall (330 → 322) is shown, but no reason is given.',
  },
  {
    sheet: 4,
    answer: 'T',
    text: 'Drugstores generated more than €280 million of revenue in 2025.',
    check: () => gt((CHANNELS.Drugstores / 100) * revenueTotal(3), 280),
    why: '31% × 930 = 288.3 million.',
  },
  {
    sheet: 0,
    answer: 'F',
    text: 'Hair care’s share of total revenue was higher in 2025 than in 2022.',
    check: () => gt(revenue('Hair care')[3] / revenueTotal(3), revenue('Hair care')[0] / revenueTotal(0)),
    why: '2022: 180 ÷ 800 = 22.5%. 2025: 190 ÷ 930 = 20.4%. It fell.',
  },
  {
    sheet: 2,
    answer: 'C',
    text: 'The company was the market leader in Austria in 2025.',
    why: '14.8% is the company’s own share. Competitors’ shares are not shown.',
  },
  {
    sheet: 2,
    answer: 'T',
    text: 'The company’s market share in Austria fell by less than half a percentage point from 2024 to 2025.',
    check: () => {
      const fall = MARKET_SHARE.Austria[0] - MARKET_SHARE.Austria[1];
      return gt(fall, 0) && lt(fall, 0.5);
    },
    why: '15.2 → 14.8 is a fall of 0.4 points.',
  },
  {
    sheet: 1,
    answer: 'F',
    text: 'Logistics costs rose by more than 25% from 2022 to 2025.',
    check: () => gt(pct(COSTS.Logistics[0], COSTS.Logistics[3]), 25),
    why: '74 → 92 is +18, which is 24.3%.',
  },
  {
    sheet: 3,
    answer: 'C',
    text: 'The average salary in production fell in 2025.',
    why: 'No salary figures are given for any function.',
  },
  {
    sheet: 1,
    answer: 'T',
    text: 'Between 2022 and 2025, total costs grew faster than total revenue.',
    check: () => gt(pct(costTotal(0), costTotal(3)), pct(revenueTotal(0), revenueTotal(3))),
    why: 'Costs 660 → 784 = +18.8%. Revenue 800 → 930 = +16.3%.',
  },
  {
    sheet: 2,
    answer: 'F',
    text: 'France was the only market where the company’s share went down.',
    check: () => {
      const fell = Object.entries(MARKET_SHARE)
        .filter(([, [a, b]]) => lt(b, a))
        .map(([country]) => country);
      return fell.length === 1 && fell[0] === 'France';
    },
    why: 'Austria fell too (15.2 → 14.8).',
  },
  {
    sheet: 4,
    answer: 'C',
    text: 'Online revenue was higher in 2025 than in 2024.',
    why: 'Only 2025 channel shares are given.',
  },
  {
    sheet: 5,
    answer: 'T',
    text: 'According to the forecast, skin care revenue will be more than €280 million in 2026.',
    check: () => gt(forecast2026('Skin care'), 280),
    why: '268 × 1.06 = 284.1 million.',
  },
  {
    sheet: 3,
    answer: 'F',
    text: 'Production made up more than 60% of all employees in 2025.',
    check: () => gt(STAFF.Production[1] / staffTotal(1), 0.6),
    why: '1,790 ÷ 3,000 = 59.7%.',
  },
  {
    sheet: 2,
    answer: 'C',
    text: 'The German market for personal and home care products grew in 2025.',
    why: 'Only market shares are shown, not the size of the market.',
  },
  {
    sheet: 4,
    answer: 'T',
    text: 'Supermarkets and online together accounted for more than half of 2025 revenue.',
    check: () => gt(CHANNELS.Supermarkets + CHANNELS.Online, 50),
    why: '46% + 15% = 61%.',
  },
  {
    sheet: 5,
    answer: 'F',
    text: 'According to the forecast, total revenue will exceed €1 billion in 2026.',
    check: () => gt(sum(Object.keys(OUTLOOK).map(forecast2026)), 1000),
    why: '284.1 + 193.8 + 135.0 + 357.4 = 970.3 million.',
  },
  {
    sheet: 0,
    answer: 'C',
    text: 'Skin care was the most profitable category in 2025.',
    why: 'Costs are not broken down by category, so profit per category is unknown.',
  },
  {
    sheet: 1,
    answer: 'T',
    text: 'The operating result was higher in 2025 than in any earlier year shown.',
    check: () => [0, 1, 2].every((i) => gt(revenueTotal(3) - costTotal(3), revenueTotal(i) - costTotal(i))),
    why: 'Revenue − costs: 140, 123 and 136, then 146 million in 2025.',
  },
  {
    sheet: 0,
    answer: 'F',
    text: 'Oral care was the fastest-growing category from 2024 to 2025.',
    check: () =>
      Object.keys(REVENUE).every(
        (k) => k === 'Oral care' || gt(pct(revenue('Oral care')[2], revenue('Oral care')[3]), pct(revenue(k)[2], revenue(k)[3])),
      ),
    why: 'Growth: hair care +8.0%, home care +7.8%, oral care +5.9%, skin care +5.5%.',
  },
  {
    sheet: 3,
    answer: 'T',
    text: 'Administration headcount fell by more than 10% from 2024 to 2025.',
    check: () => lt(pct(STAFF.Administration[0], STAFF.Administration[1]), -10),
    why: '300 → 265 is −35, which is −11.7%.',
  },
  {
    sheet: 4,
    answer: 'C',
    text: 'More than half of drugstore sales in 2025 were skin care products.',
    why: 'Channels are not broken down by category.',
  },
  {
    sheet: 2,
    answer: 'T',
    text: 'Poland had the largest increase in market share, in percentage points, from 2024 to 2025.',
    check: () => {
      const changes = Object.entries(MARKET_SHARE)
        .map(([country, [a, b]]): [string, number] => [country, b - a])
        .sort((x, y) => y[1] - x[1]);
      return changes[0][0] === 'Poland' && gt(changes[0][1], changes[1][1]);
    },
    why: 'Poland +0.7, Germany +0.6, Spain 0, France −0.3, Austria −0.4.',
  },
  {
    sheet: 1,
    answer: 'F',
    text: 'Raw materials made up a larger share of total costs in 2025 than in 2022.',
    check: () => gt(COSTS['Raw materials'][3] / costTotal(3), COSTS['Raw materials'][0] / costTotal(0)),
    why: '2022: 300 ÷ 660 = 45.5%. 2025: 351 ÷ 784 = 44.8%.',
  },
  {
    sheet: 1,
    answer: 'T',
    text: 'Marketing costs were higher than logistics costs in every year shown.',
    check: () => range(4).every((i) => gt(COSTS.Marketing[i], COSTS.Logistics[i])),
    why: '96 > 74, 110 > 79, 104 > 88 and 126 > 92.',
  },
];
