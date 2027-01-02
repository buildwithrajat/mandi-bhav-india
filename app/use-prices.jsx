import { useEffect, useState } from "react";

async function read(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("Prices unavailable");
  return response.json();
}

const kangra = "districts/Himachal~20Pradesh/Kangra.json";
function latestDate(rows) {
  return rows.reduce(
    (latest, row) => (row.date > latest ? row.date : latest),
    "",
  );
}

export function usePrices(file, filters, live, refresh) {
  const [saved, setSaved] = useState(null);
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cursor, setCursor] = useState(null);
  const query = new URLSearchParams(filters).toString();
  const key = query + "|" + refresh + "|" + live;
  useEffect(() => {
    const controller = new AbortController();
    read("/data/" + file, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted)
          setSaved((previous) =>
            previous?.file === file &&
            previous.rows &&
            latestDate(previous.rows) >= latestDate(rows)
              ? previous
              : { file, rows },
          );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setSaved((previous) =>
            previous?.file === file && previous.rows
              ? previous
              : { file, error: true },
          );
      });
    return () => controller.abort();
  }, [file]);

  useEffect(() => {
    if (file !== kangra) return;
    const controller = new AbortController();
    async function update() {
      if (document.hidden) return;
      try {
        const rows = await read("/api/snapshot", controller.signal);
        if (!controller.signal.aborted && Array.isArray(rows) && rows.length) {
          setSaved((previous) =>
            previous?.file === file &&
            previous.rows &&
            latestDate(previous.rows) > latestDate(rows)
              ? previous
              : { file, rows },
          );
        }
      } catch {
        // A failed background check must leave the current prices in place.
      }
    }
    update();
    const timer = setInterval(update, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [file]);

  const offset = cursor?.key === key ? cursor.offset : 0;
  useEffect(() => {
    setCursor(null);
    setPage(null);
  }, [key]);
  useEffect(() => {
    if (!live) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    read("/api/prices?" + query + "&offset=" + offset, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.records)) throw Error();
        setPage((previous) => ({
          key,
          rows: offset ? [...previous.rows, ...data.records] : data.records,
          next: data.next_offset < data.total ? data.next_offset : null,
        }));
      })
      .catch(() => {
        if (!controller.signal.aborted) setPage({ key, error: true });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [key, offset, query, live]);

  const snapshot = saved?.file === file ? saved : null;
  const current = live && page?.key === key ? page : null;
  return {
    rows: current?.rows ?? snapshot?.rows ?? [],
    saved: snapshot?.rows ?? [],
    isLive: !!current?.rows,
    failed: current?.error,
    missing: snapshot?.error && !current?.rows,
    loading: loading || (!snapshot && !current?.rows),
    more: current?.next ? () => setCursor({ key, offset: current.next }) : null,
  };
}
