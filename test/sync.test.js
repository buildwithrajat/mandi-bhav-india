import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validate } from "../scripts/sync/validate.js";

const read = async (file) =>
  JSON.parse(
    await readFile(new URL("../public/data/" + file, import.meta.url)),
  );
const meta = await read("metadata.json");
const hierarchy = await read("hierarchy.json");
const raw = (
  await Promise.all(
    hierarchy.flatMap((state) =>
      state.districts.map((district) => read(district.file)),
    ),
  )
).flat();
const reports = { raw, total: raw.length, first: {} };
const options = { scope: meta.scope, args: {} };

test("a complete import uses the reported date, not the run date", () => {
  const { metadata } = validate(reports, options, meta);
  assert.equal(metadata.records, raw.length);
  assert.equal(metadata.latest_date, meta.latest_date);
});
test("partial and older reports cannot replace the last complete import", () => {
  assert.throws(
    () => validate({ ...reports, raw: raw.slice(1) }, options, meta),
    /partial/,
  );
  assert.throws(
    () => validate(reports, options, { ...meta, latest_date: "2999-01-01" }),
    /older/,
  );
});

import { districtDownload, completeReports } from "../scripts/sync/district.js";
import { API } from "../src/api/agmarknet.js";

test("catalogue link is pinned to the official resource and filtered to the district", () => {
  const html =
    'field_datafile_url:"' + API + '?api-key=demo&amp;offset=0&amp;limit=all"';
  const url = districtDownload(html, meta.scope);
  assert.equal(url.searchParams.get("limit"), "all");
  assert.equal(
    url.searchParams.get("filters[state.keyword]"),
    meta.scope.state,
  );
  assert.equal(url.searchParams.get("filters[district]"), meta.scope.district);
  assert.throws(
    () =>
      districtDownload(
        html.replace("api.data.gov.in", "example.org"),
        meta.scope,
      ),
    /Unexpected/,
  );
});
test("download must contain the reported number of rows", () => {
  const body = {
    status: "ok",
    records: raw,
    total: raw.length,
    count: raw.length,
  };
  assert.equal(completeReports(body).raw.length, raw.length);
  assert.throws(
    () => completeReports({ ...body, total: raw.length + 1 }),
    /Incomplete/,
  );
});
