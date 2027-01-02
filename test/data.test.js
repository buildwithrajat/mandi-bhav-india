import test from "node:test";
import assert from "node:assert/strict";
import {
  apiUrl,
  normalize,
  latestRows,
  organize,
  dateISO,
} from "../src/data.js";
import { handle } from "../src/worker.js";
import fs from "node:fs/promises";
const row = {
  state: "Himachal Pradesh",
  district: "Kangra",
  market: "SMY Palampur",
  commodity: "Tomato",
  variety: "Tomato",
  grade: "FAQ",
  arrival_date: "31/12/2026",
  min_price: 2200,
  max_price: 2500,
  modal_price: 2350,
};
test("government filter keys and parameters", () => {
  const u = apiUrl(
    "example",
    {
      state: "Himachal Pradesh",
      district: "Kangra",
      market: "SMY Palampur",
      commodity: "Tomato",
    },
    10,
    10,
  );
  assert.equal(u.searchParams.get("filters[state.keyword]"), row.state);
  assert.equal(u.searchParams.get("filters[district]"), row.district);
  assert.equal(u.searchParams.get("filters[market]"), row.market);
  assert.equal(u.searchParams.get("filters[commodity]"), row.commodity);
  assert.equal(u.searchParams.get("offset"), "10");
});
test("validation checks dates, numeric fields, and min/modal/max order", () => {
  assert.equal(normalize(row).date, "2026-12-31");
  assert.equal(dateISO("31/02/2026"), null);
  assert.equal(normalize({ ...row, modal_price: 999 }), null);
  assert.equal(normalize({ ...row, min_price: null }), null);
  assert.equal(normalize({ ...row, market: "" }), null);
});
test("latest distinct rows and automatic hierarchy", () => {
  const result = latestRows([
    row,
    { ...row, arrival_date: "30/12/2026" },
    { ...row, market: "PMY Kangra" },
    { ...row, state: "Punjab", district: "Amritsar" },
  ]);
  assert.equal(result.length, 3);
  const h = organize(result);
  assert.equal(h.hierarchy.length, 2);
  assert.equal(h.hierarchy[0].districts[0].markets.length, 2);
  assert.match(h.districts[0].file, /Himachal~20Pradesh/);
});
test("live route sends correct filters and hides upstream secrets", async () => {
  let seen;
  const response = await handle(
    new Request(
      "https://example.com/api/prices?state=Himachal+Pradesh&district=Kangra&market=SMY+Palampur",
    ),
    { AGMARKNET_API_KEY: "secret" },
    async (url) => {
      seen = url;
      return Response.json({
        status: "ok",
        records: [row],
        count: 1,
        total: 1,
      });
    },
  );
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(seen.searchParams.get("filters[market]"), row.market);
  assert.equal(data.records[0].modal_price, 2350);
  assert.equal(JSON.stringify(data).includes("secret"), false);
});
test("missing config and invalid live filter produce explicit status", async () => {
  const req = new Request(
    "https://example.com/api/prices?state=HP&district=Kangra",
  );
  assert.equal((await handle(req, {})).status, 503);
  assert.equal(
    (await handle(new Request("https://example.com/api/prices"), {})).status,
    400,
  );
});
test("snapshot files and data hierarchy are internally consistent", async () => {
  const root = new URL("../public/data/", import.meta.url);
  const meta = JSON.parse(await fs.readFile(new URL("metadata.json", root)));
  const h = JSON.parse(await fs.readFile(new URL("hierarchy.json", root)));
  let count = 0;
  for (const s of h)
    for (const d of s.districts) {
      const rows = JSON.parse(await fs.readFile(new URL(d.file, root)));
      assert.equal(rows.length, d.count);
      assert.ok(rows.every((r) => r.state === s.name && r.district === d.name));
      count += rows.length;
    }
  assert.equal(count, meta.records);
  assert.equal(h.length, meta.states);
});

test("snapshot endpoint uses a fixed source and falls back on incomplete data", async () => {
  const request = new Request("https://example.org/api/snapshot?url=ignored");
  const bundled = () => Response.json({ fallback: true });
  const env = { ASSETS: { fetch: bundled } };
  const good = await handle(request, env, async (url) => {
    assert.equal(new URL(url).hostname, "raw.githubusercontent.com");
    return Response.json([normalize(row)]);
  });
  assert.deepEqual(await good.json(), [normalize(row)]);
  const bad = await handle(request, env, async () => Response.json([]));
  assert.deepEqual(await bad.json(), { fallback: true });
});
