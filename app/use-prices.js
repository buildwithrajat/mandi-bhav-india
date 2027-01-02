import { useEffect, useState } from "react";

async function read(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("Prices unavailable");
  return response.json();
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
        if (!controller.signal.aborted) setSaved({ file, rows });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSaved({ file, error: true });
      });
    return () => controller.abort();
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
