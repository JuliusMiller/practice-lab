import { Fragment } from 'react';
import { thousands } from '../../lib/format.ts';
import {
  CHANNELS,
  COSTS,
  MARKET_SHARE,
  OUTLOOK,
  REVENUE,
  STAFF,
  YEARS,
  costTotal,
  revenueTotal,
  staffTotal,
} from './data.ts';

function YearHeads() {
  return (
    <>
      {YEARS.map((y) => (
        <th key={y}>{y}</th>
      ))}
    </>
  );
}

function Cells({ values, format = String }: { values: readonly number[]; format?: (n: number) => string }) {
  return (
    <>
      {values.map((v, i) => (
        <td key={i}>{format(v)}</td>
      ))}
    </>
  );
}

const YEAR_INDEXES = YEARS.map((_, i) => i);

/** One of the six data sheets of the numerical case. */
export function DataSheet({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <>
          <h3>Revenue by product category</h3>
          <p className="unit">€ million</p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <YearHeads />
                </tr>
              </thead>
              <tbody>
                {Object.entries(REVENUE).map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <Cells values={v} />
                  </tr>
                ))}
                <tr className="tot">
                  <td>Total</td>
                  <Cells values={YEAR_INDEXES.map(revenueTotal)} />
                </tr>
              </tbody>
            </table>
          </div>
        </>
      );
    case 1:
      return (
        <>
          <h3>Revenue and costs</h3>
          <p className="unit">€ million. All of the company’s costs are listed. Operating result = total revenue − total costs.</p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th aria-label="Item" />
                  <YearHeads />
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <b>Total revenue</b>
                  </td>
                  {YEAR_INDEXES.map((i) => (
                    <td key={i}>
                      <b>{revenueTotal(i)}</b>
                    </td>
                  ))}
                </tr>
                {Object.entries(COSTS).map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <Cells values={v} />
                  </tr>
                ))}
                <tr className="tot">
                  <td>Total costs</td>
                  <Cells values={YEAR_INDEXES.map(costTotal)} />
                </tr>
              </tbody>
            </table>
          </div>
        </>
      );
    case 2:
      return (
        <>
          <h3>Market share by country</h3>
          <p className="unit">The company’s share of each national market for personal and home care products, %</p>
          <div className="key">
            <span className="y0">2024</span>
            <span>2025</span>
          </div>
          <div className="hb">
            {Object.entries(MARKET_SHARE).map(([country, [a, b]]) => (
              <Fragment key={country}>
                <span>{country}</span>
                <div>
                  <div className="br y0">
                    <i style={{ width: `${(a / 16) * 80}%` }} />
                    {a.toFixed(1)}
                  </div>
                  <div className="br">
                    <i style={{ width: `${(b / 16) * 80}%` }} />
                    {b.toFixed(1)}
                  </div>
                </div>
              </Fragment>
            ))}
          </div>
        </>
      );
    case 3:
      return (
        <>
          <h3>Employees by function</h3>
          <p className="unit">Headcount at year end</p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Function</th>
                  <th>2024</th>
                  <th>2025</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(STAFF).map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <Cells values={v} format={thousands} />
                  </tr>
                ))}
                <tr className="tot">
                  <td>Total</td>
                  <td>{thousands(staffTotal(0))}</td>
                  <td>{thousands(staffTotal(1))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      );
    case 4:
      return (
        <>
          <h3>Revenue by sales channel, 2025</h3>
          <p className="unit">Share of 2025 revenue, %. Total 2025 revenue: €{revenueTotal(3)} million.</p>
          <div className="hb">
            {Object.entries(CHANNELS).map(([channel, v]) => (
              <Fragment key={channel}>
                <span>{channel}</span>
                <div className="br">
                  <i style={{ width: `${(v / 50) * 80}%` }} />
                  {v}%
                </div>
              </Fragment>
            ))}
          </div>
        </>
      );
    default:
      return (
        <>
          <h3>Outlook for 2026</h3>
          <p className="unit">Forecast revenue growth by category, compared with 2025</p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>2025 revenue, € m</th>
                  <th>Forecast growth, 2026</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(OUTLOOK).map(([k, g]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{REVENUE[k][3]}</td>
                    <td>+{g}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
  }
}
