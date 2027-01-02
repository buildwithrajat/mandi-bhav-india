import { money, reportDate } from "../src/lib/format.js";
export default function PriceTable({ rows, unit }) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {["Commodity", "Mandi", "Min", "Modal", "Max", "Reported"].map(
              (label) => (
                <th key={label}>{label}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              <td>
                <strong>{row.commodity}</strong>
                <small>
                  {[row.variety, row.grade].filter(Boolean).join(" · ")}
                </small>
              </td>
              <td>{row.market}</td>
              <td>{money(row.min_price, unit)}</td>
              <td>
                <strong>{money(row.modal_price, unit)}</strong>
              </td>
              <td>{money(row.max_price, unit)}</td>
              <td>{reportDate(row.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
