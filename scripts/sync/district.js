import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { API, filters } from "../../src/api/agmarknet.js";

const exec = promisify(execFile);
const resource =
  "https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi";

// Use the public download advertised by the catalogue. Never follow an
// arbitrary URL from the page or log its query string.
export function districtDownload(html, scope) {
  const encoded = html
    .replaceAll("\\u002F", "/")
    .match(/field_datafile_url:"([^"]+)"/)?.[1];
  if (!encoded) throw Error("Catalogue download link missing");
  const link = new URL(encoded.replaceAll("&amp;", "&"));
  if (
    link.origin + link.pathname !== API ||
    link.username ||
    link.password ||
    link.searchParams.get("limit") !== "all"
  )
    throw Error("Unexpected catalogue download");
  if (!scope.state || !scope.district)
    throw Error("District download requires a state and district");
  const url = new URL(API);
  for (const field of ["api-key", "offset", "limit"]) {
    const value = link.searchParams.get(field);
    if (value) url.searchParams.set(field, value);
  }
  url.searchParams.set("format", "json");
  for (const name of ["state", "district"])
    url.searchParams.set("filters[" + filters[name] + "]", scope[name]);
  return url;
}

async function download(url) {
  try {
    const { stdout } = await exec(
      "curl",
      [
        "--silent",
        "--show-error",
        "--fail",
        "--max-time",
        "90",
        "--retry",
        "2",
        "--retry-max-time",
        "180",
        String(url),
      ],
      { maxBuffer: 16 * 1024 * 1024 },
    );
    return stdout;
  } catch (error) {
    const status = error.stderr?.match(/error: (\d{3})/)?.[1];
    throw Error(
      "Government download failed" + (status ? " (HTTP " + status + ")" : ""),
    );
  }
}

export function completeReports(first) {
  const total = Number(first.total);
  if (
    first.status !== "ok" ||
    !Number.isSafeInteger(total) ||
    total < 1 ||
    !Array.isArray(first.records) ||
    first.records.length !== total ||
    Number(first.count) !== total
  )
    throw Error("Incomplete district download");
  return { first, total, raw: first.records };
}

export async function fetchDistrict(scope) {
  const html = await download(resource);
  const url = districtDownload(html, scope);
  const body = await download(url);
  const reports = completeReports(JSON.parse(body));
  console.log("Downloaded %d district reports in one request", reports.total);
  return reports;
}
