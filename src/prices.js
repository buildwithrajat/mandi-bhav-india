const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const money = (price, unit) =>
  currency.format(unit === "kg" ? price / 100 : price);
export const reportDate = (value) =>
  value
    ? new Date(value + "T00:00:00Z").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";
export const distinct = (rows, key) =>
  [...new Set(rows.map((row) => row[key]))].sort();

export function selectPrices(rows, { market, commodity, search, sort }) {
  const term = search.trim().toLowerCase();
  return rows
    .filter(
      (row) =>
        (!market || row.market === market) &&
        (!commodity || row.commodity === commodity) &&
        [row.commodity, row.variety, row.market, row.grade]
          .join(" ")
          .toLowerCase()
          .includes(term),
    )
    .sort((a, b) => {
      if (sort === "asc") return a.modal_price - b.modal_price;
      if (sort === "desc") return b.modal_price - a.modal_price;
      if (sort === "date") return b.date.localeCompare(a.date);
      return (
        a.commodity.localeCompare(b.commodity) ||
        a.market.localeCompare(b.market)
      );
    });
}

export function groupPrices(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.commodity)) groups.set(row.commodity, []);
    groups.get(row.commodity).push(row);
  }
  return Array.from(groups, ([name, records]) => {
    const date = distinct(records, "date").at(-1);
    const latest = records.filter((row) => row.date === date);
    const prices = latest.map((row) => row.modal_price);
    return {
      name,
      records,
      date,
      markets: distinct(latest, "market").length,
      low: Math.min(...prices),
      high: Math.max(...prices),
    };
  });
}

export function csv(rows) {
  const fields = [
    "state",
    "district",
    "market",
    "commodity",
    "variety",
    "grade",
    "date",
    "min_price",
    "modal_price",
    "max_price",
  ];
  const quote = (value) =>
    '"' +
    String(value ?? "")
      .replace(/^\s*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return [
    fields.join(","),
    ...rows.map((row) => fields.map((field) => quote(row[field])).join(",")),
  ].join("\r\n");
}
