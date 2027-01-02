export function dateISO(v) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v || "");
  if (!m) return null;
  const s = m[3] + "-" + m[2] + "-" + m[1],
    d = new Date(s + "T00:00:00Z");
  return Number.isNaN(+d) || d.toISOString().slice(0, 10) !== s ? null : s;
}
export function normalize(row) {
  if (!row || typeof row !== "object") return null;
  const out = {};
  for (const f of [
    "state",
    "district",
    "market",
    "commodity",
    "variety",
    "grade",
  ]) {
    out[f] = String(row[f] ?? "").trim();
    if (["state", "district", "market", "commodity"].includes(f) && !out[f])
      return null;
  }
  out.date = dateISO(row.arrival_date) || dateISO(row.date);
  if (!out.date && /^\d{4}-\d{2}-\d{2}$/.test(row.date || ""))
    out.date = dateISO(row.date.split("-").reverse().join("/"));
  if (!out.date) return null;
  for (const f of ["min_price", "max_price", "modal_price"]) {
    if (row[f] === null || row[f] === undefined || row[f] === "") return null;
    out[f] = Number(row[f]);
    if (!Number.isFinite(out[f]) || out[f] < 0) return null;
  }
  if (out.min_price > out.modal_price || out.modal_price > out.max_price)
    return null;
  return out;
}
export const identity = (r) =>
  JSON.stringify([
    r.state,
    r.district,
    r.market,
    r.commodity,
    r.variety,
    r.grade,
  ]);
export const rowKey = (r) => JSON.stringify([identity(r), r.date]);
export function latestRows(rows) {
  const map = new Map();
  for (const row of rows) {
    const r = normalize(row);
    if (!r) continue;
    const old = map.get(identity(r));
    if (!old || r.date >= old.date) map.set(identity(r), r);
  }
  return [...map.values()].sort((a, b) =>
    identity(a).localeCompare(identity(b)),
  );
}
