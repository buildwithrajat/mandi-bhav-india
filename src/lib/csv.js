export function csv(rows) {
  const fields = [
    "state",
    "district",
    "market",
    "commodity",
    "variety",
    "grade",
    "date",
    "min_price",
    "modal_price",
    "max_price",
  ];
  const quote = (value) =>
    '"' +
    String(value ?? "")
      .replace(/^\s*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return [
    fields.join(","),
    ...rows.map((row) => fields.map((field) => quote(row[field])).join(",")),
  ].join("\r\n");
}

export function download(rows) {
  const url = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "mandi-prices-per-quintal.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
