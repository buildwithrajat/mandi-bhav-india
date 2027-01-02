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
