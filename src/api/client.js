export async function loadDistrict(file, signal) {
  const response = await fetch("./data/" + file, { signal, cache: "no-cache" });
  if (!response.ok) throw Error("Price file unavailable");
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length)
    throw Error("Missing market reports");
  return rows;
}
