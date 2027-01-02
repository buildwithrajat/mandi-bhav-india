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

const featured = [
  "Tomato",
  "Onion",
  "Potato",
  "Carrot",
  "Apple",
  "Banana",
  "Brinjal",
  "Cabbage",
  "Capsicum",
  "Garlic",
  "Grapes",
  "Lemon",
];

export function sortedGroups(rows, sort) {
  const groups = groupPrices(rows);
  if (sort === "featured")
    groups.sort(
      (a, b) =>
        (featured.indexOf(a.name) + 1 || 100) -
        (featured.indexOf(b.name) + 1 || 100),
    );
  if (sort === "asc") groups.sort((a, b) => a.low - b.low);
  if (sort === "desc") groups.sort((a, b) => b.high - a.high);
  return groups;
}
