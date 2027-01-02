import { normalize, rowKey, latestRows } from "../../src/lib/normalize.js";
import { organize } from "../../src/lib/hierarchy.js";
export function validate({ raw, total, first }, { scope, args }, before) {
  const normalized = raw.map(normalize).filter(Boolean);
  const byKey = new Map(normalized.map((r) => [rowKey(r), r]));
  const valid = [...byKey.values()];
  const invalid = raw.length - normalized.length;
  const duplicates = normalized.length - valid.length;
  if (invalid > Math.max(3, raw.length * 0.1))
    throw Error("Too many invalid records; check upstream schema");
  if (duplicates > Math.max(3, raw.length * 0.1))
    throw Error("Too many duplicate rows; check pagination");
  if (
    valid.some(
      (r) =>
        (scope.state && r.state !== scope.state) ||
        (scope.district && r.district !== scope.district),
    )
  )
    throw Error("API returned records outside requested filters");
  const rows = latestRows(valid),
    { hierarchy, districts } = organize(rows);
  if (!rows.length) throw Error("No valid records");
  const complete = raw.length === total;
  const sameScope = JSON.stringify(before?.scope) === JSON.stringify(scope);
  const broaderScope =
    before?.scope?.state &&
    (!scope.state ||
      (scope.state === before.scope.state &&
        before.scope.district &&
        !scope.district));
  if (
    before?.complete &&
    (!complete || (!sameScope && !broaderScope)) &&
    !args["replace-scope"]
  )
    throw Error(
      "Refusing to overwrite complete snapshot with partial/different scope; use --replace-scope only intentionally",
    );
  if (
    before?.complete &&
    sameScope &&
    (rows.length < before.records * 0.6 ||
      hierarchy.length < before.states * 0.75 ||
      districts.length < before.districts * 0.7) &&
    !args["force-coverage-drop"]
  )
    throw Error(
      "Record count sharply decreased; inspect upstream before overriding",
    );
  const dates = rows.map((r) => r.date).sort();
  if (sameScope && before?.latest_date > dates.at(-1))
    throw Error("Refusing an older reporting date");
  const metadata = {
    source: "AGMARKNET / data.gov.in",
    source_url:
      "https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi",
    synced_at: new Date().toISOString(),
    upstream_updated: first.updated_date || null,
    latest_date: dates.at(-1),
    earliest_date: dates[0],
    scope,
    complete,
    upstream_total: total,
    fetched: raw.length,
    records: rows.length,
    invalid,
    duplicates,
    states: hierarchy.length,
    districts: districts.length,
    markets: new Set(
      rows.map((r) => JSON.stringify([r.state, r.district, r.market])),
    ).size,
  };
  return { metadata, hierarchy, districts };
}
