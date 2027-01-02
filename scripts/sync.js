import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import {
  apiUrl,
  SAMPLE_KEY,
  normalize,
  rowKey,
  latestRows,
  organize,
} from "../src/data.js";
const exec = promisify(execFile);
const root = path.resolve(fileURLToPath(new URL("../public", import.meta.url)));
const dataDir = path.join(root, "data");
const args = Object.fromEntries(
  process.argv.slice(2).map((s) => {
    const [k, ...v] = s.replace(/^--/, "").split("=");
    return [k, v.join("=") || true];
  }),
);
const scope = {
  state: String(args.state || process.env.MANDI_STATE || ""),
  district: String(args.district || process.env.MANDI_DISTRICT || ""),
};
if (scope.district && !scope.state) throw Error("District requires state");
const key = process.env.AGMARKNET_API_KEY || SAMPLE_KEY;
const sample = key === SAMPLE_KEY;
const maxPages = Number(
  args["max-pages"] || process.env.MANDI_MAX_PAGES || 2000,
);
const requestedLimit = Number(
  process.env.MANDI_PAGE_SIZE || (sample ? 10 : 500),
);
const allowPartial = args.partial === true;
if (sample && !scope.state && !args["allow-sample-national"])
  throw Error(
    "National sync requires a dedicated API key; use --state=Himachal Pradesh --district=Kangra for pilot",
  );
if (
  !Number.isInteger(maxPages) ||
  maxPages < 1 ||
  !Number.isInteger(requestedLimit) ||
  requestedLimit < 1
)
  throw Error("Invalid page settings");
async function fetchPage(offset, limit) {
  let last;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      // curl is available on GitHub runners and current Windows installations.
      const { stdout } = await exec(
        "curl",
        [
          "--silent",
          "--show-error",
          "--fail",
          "--max-time",
          "35",
          apiUrl(key, scope, offset, limit).href,
        ],
        { maxBuffer: 16 * 1024 * 1024 },
      );
      const d = JSON.parse(stdout);
      if (
        d.status !== "ok" ||
        !Array.isArray(d.records) ||
        !Number.isFinite(Number(d.total))
      )
        throw Error("API did not return valid records");
      return d;
    } catch (e) {
      last = e;
      if (attempt < 2) {
        const wait = e.stderr?.includes("429") ? 65000 : 3000;
        await new Promise((resolve) =>
          setTimeout(resolve, wait * (attempt + 1)),
        );
      }
    }
  }
  throw Error(
    "Government API failed at offset " +
      offset +
      "; check credentials/network/limits. " +
      (last?.name || ""),
  );
}
const first = await fetchPage(0, requestedLimit);
const total = Number(first.total);
const limit = Number(first.limit) || first.records.length;
if (!limit || total < 1 || first.records.length === 0)
  throw Error("No records; refusing to publish empty dataset");
if (!scope.state && limit < 100 && !args["allow-small-national-pages"])
  throw Error(
    "Nationwide sync needs at least 100 rows/page. Confirm dedicated key capacity or use a verified bulk feed; do not flood the sample API.",
  );
const totalPages = Math.ceil(total / limit),
  pages = Math.min(maxPages, totalPages);
if (pages < totalPages && !allowPartial)
  throw Error(
    "Page cap too small for complete snapshot; increase cap or use explicit --partial for local pilot",
  );
const raw = [...first.records];
console.log("API total:", total, "page size:", limit, "pages to fetch:", pages);
const batch = sample ? 1 : 4;
for (let i = 1; i < pages; i += batch) {
  if (sample) await new Promise((resolve) => setTimeout(resolve, 25000));
  const indexes = Array.from(
    { length: Math.min(batch, pages - i) },
    (_, j) => i + j,
  );
  const chunk = await Promise.all(
    indexes.map((n) => fetchPage(n * limit, limit)),
  );
  for (const [j, d] of chunk.entries()) {
    const expected = Math.min(limit, total - indexes[j] * limit);
    if (
      Number(d.total) !== total ||
      d.records.length !== expected ||
      String(d.updated_date || "") !== String(first.updated_date || "")
    )
      throw Error(
        "Dataset changed during pagination; retry later instead of publishing incomplete data",
      );
    raw.push(...d.records);
  }
  console.log("Fetched", raw.length, "of", total);
}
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
let before = null;
try {
  before = JSON.parse(
    await fs.readFile(path.join(dataDir, "metadata.json"), "utf8"),
  );
} catch {}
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
const stage = path.join(root, "data.tmp-" + Date.now()),
  old = path.join(root, "data.old-" + Date.now());
const write = async (file, obj) => {
  const p = path.join(stage, file);
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, JSON.stringify(obj));
};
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
try {
  await write("metadata.json", metadata);
  await write("hierarchy.json", hierarchy);
  for (const d of districts) await write(d.file, d.records);
  // Replace only after the entire snapshot is built.
  await fs.rename(dataDir, old).catch((e) => {
    if (e.code !== "ENOENT") throw e;
  });
  try {
    await fs.rename(stage, dataDir);
  } catch (e) {
    await fs.rename(old, dataDir).catch(() => {});
    throw e;
  }
  await fs.rm(old, { recursive: true, force: true });
} catch (e) {
  await fs.rm(stage, { recursive: true, force: true });
  throw e;
}
console.log("Snapshot ready:", JSON.stringify(metadata, null, 2));
