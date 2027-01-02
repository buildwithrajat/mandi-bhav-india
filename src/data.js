export const API =
  "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";
export const SAMPLE_KEY =
  "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b";
export const filters = {
  state: "state.keyword",
  district: "district",
  market: "market",
  commodity: "commodity",
  variety: "variety",
  grade: "grade",
};
export function apiUrl(key, params = {}, offset = 0, limit = 10) {
  const url = new URL(API);
  url.searchParams.set("api-key", key);
  url.searchParams.set("format", "json");
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("limit", String(limit));
  for (const [k, v] of Object.entries(params))
    if (filters[k] && typeof v === "string" && v.trim())
      url.searchParams.set("filters[" + filters[k] + "]", v.trim());
  return url;
}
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
export const slug = (name) => encodeURIComponent(name).replace(/%/g, "~");
export function organize(rows) {
  const states = new Map();
  for (const r of rows) {
    if (!states.has(r.state)) states.set(r.state, new Map());
    const districts = states.get(r.state);
    if (!districts.has(r.district)) districts.set(r.district, []);
    districts.get(r.district).push(r);
  }
  const hierarchy = [],
    districts = [];
  for (const [state, groups] of [...states].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    const entry = { name: state, districts: [] };
    for (const [district, records] of [...groups].sort((a, b) =>
      a[0].localeCompare(b[0]),
    )) {
      const file = "districts/" + slug(state) + "/" + slug(district) + ".json";
      entry.districts.push({
        name: district,
        file,
        markets: [...new Set(records.map((r) => r.market))].sort(),
        count: records.length,
      });
      districts.push({ file, records });
    }
    hierarchy.push(entry);
  }
  return { hierarchy, districts };
}
