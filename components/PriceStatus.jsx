export default function PriceStatus({ data, metadata, rows, view, unit }) {
  if (data.loading && !data.rows.length)
    return <p role="status">Loading market prices…</p>;
  let status = "";
  if (data.loading) status = "Checking for updated prices…";
  else if (data.failed)
    status = data.rows.length
      ? "Refresh failed. Showing saved prices."
      : "Could not load prices. Try Refresh.";
  else if (!metadata.complete) status = "Partial snapshot.";
  else if (data.checked) status = "Checked for updates.";
  return (
    <p role="status">
      {status} {rows.length} records ·{" "}
      {view === "grid"
        ? "Ranges show modal prices on each crop’s latest reporting date. Select a crop to compare mandis."
        : "Prices per " + unit + "."}{" "}
      CSV uses ₹/quintal.
    </p>
  );
}
