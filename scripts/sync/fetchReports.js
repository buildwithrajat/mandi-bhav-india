import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { apiUrl } from "../../src/api/agmarknet.js";
const exec = promisify(execFile);
export async function fetchReports({
  key,
  scope,
  sample,
  requestedLimit,
  maxPages,
  allowPartial,
  args,
}) {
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
        const status = e.stderr?.match(/error: (\d{3})/)?.[1];
        console.warn(
          "Page offset %d, attempt %d failed (%s)",
          offset,
          attempt + 1,
          status ? "HTTP " + status : e.name,
        );
        if (attempt < 2) {
          const wait = e.stderr?.includes("429") ? 300000 : 3000;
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
  console.log(
    "API total:",
    total,
    "page size:",
    limit,
    "pages to fetch:",
    pages,
  );
  const batch = sample ? 1 : 4;
  for (let i = 1; i < pages; i += batch) {
    if (sample) await new Promise((resolve) => setTimeout(resolve, 65000));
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
  return { first, total, raw };
}
