import { apiUrl, normalize, filters } from "./data.js";
const json = (obj, status = 200, cache = "no-store") =>
  Response.json(obj, {
    status,
    headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" },
  });
export async function handle(request, env, fetcher = fetch) {
  const u = new URL(request.url);
  if (u.pathname === "/api/snapshot") {
    if (request.method !== "GET")
      return json({ error: "Method not allowed" }, 405);
    // Only the validated Kangra snapshot from our main branch is public here.
    const file = "districts/Himachal~20Pradesh/Kangra.json";
    const source =
      "https://raw.githubusercontent.com/buildwithrajat/mandi-bhav-india/main/public/data/" +
      file;
    try {
      const response = await fetcher(source, {
        signal: AbortSignal.timeout(8000),
        cf: { cacheEverything: true, cacheTtl: 900 },
      });
      if (response.ok) {
        const rows = await response.json();
        if (
          Array.isArray(rows) &&
          rows.length &&
          rows.every(
            (row) =>
              row?.state === "Himachal Pradesh" &&
              row.district === "Kangra" &&
              normalize(row),
          )
        ) {
          return json(rows, 200, "public, max-age=300");
        }
      }
    } catch {
      // The bundled snapshot is also available when GitHub is offline.
    }
    return env.ASSETS.fetch(new URL("/data/" + file, u).href);
  }
  if (u.pathname !== "/api/prices") return env.ASSETS.fetch(request);
  if (request.method !== "GET")
    return json({ error: "Method not allowed" }, 405);
  const p = {};
  for (const key of Object.keys(filters)) {
    const v = u.searchParams.get(key);
    if (v) {
      if (v.length > 120) return json({ error: "Filter too long" }, 400);
      p[key] = v;
    }
  }
  if (!p.state || !p.district)
    return json({ error: "State and district required" }, 400);
  const offset = Number(u.searchParams.get("offset") || 0);
  if (!Number.isInteger(offset) || offset < 0 || offset > 50000)
    return json({ error: "Invalid offset" }, 400);
  const key = env.AGMARKNET_API_KEY;
  if (!key)
    return json(
      { error: "Live key not configured; daily snapshot remains available." },
      503,
    );
  // A single bounded page per invocation. Never expose the key or upstream errors.
  try {
    const response = await fetcher(apiUrl(key, p, offset, 10), {
      signal: AbortSignal.timeout(10000),
      cf: { cacheEverything: true, cacheTtl: 300 },
    });
    if (!response.ok)
      return json({ error: "Government service temporarily unavailable" }, 502);
    const body = await response.json();
    if (body.status !== "ok" || !Array.isArray(body.records))
      return json({ error: "Invalid government response" }, 502);
    const records = body.records
      .map(normalize)
      .filter((r) => r && Object.entries(p).every(([k, v]) => r[k] === v));
    return json(
      {
        records,
        total: Number(body.total) || records.length,
        count: records.length,
        offset,
        next_offset:
          offset + Math.max(1, Number(body.count || body.records.length)),
        source: "AGMARKNET",
        updated_at: body.updated_date || null,
      },
      200,
      "public, max-age=300",
    );
  } catch {
    return json({ error: "Government service temporarily unavailable" }, 502);
  }
}
export default {
  fetch(request, env) {
    return handle(request, env);
  },
};
