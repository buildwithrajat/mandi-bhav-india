export async function loadDistrict(file, signal) {
  // GitHub Pages can cache the JSON separately from the HTML.
  const url = new URL("./data/" + file, document.baseURI);
  url.searchParams.set("checked", String(Date.now()));
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw Error("Price file unavailable");
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length)
    throw Error("Missing market reports");
  return rows;
}
