import { useState, useEffect } from "react";
import { loadDistrict } from "../src/api/client.js";
export function useSnapshot(file) {
  const [snapshot, setSnapshot] = useState(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const refresh = () => setRevision((value) => value + 1);
  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    const timer = setInterval(onVisible, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    loadDistrict(file, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setSnapshot({ file, rows });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [file, revision]);
  const rows = snapshot?.file === file ? snapshot.rows : [];
  return { rows, loading, failed, refresh, checked: revision > 0 };
}
