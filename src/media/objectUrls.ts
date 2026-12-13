import { useEffect, useRef, useState } from "preact/hooks";
import type { MediaRecord } from "../data/models";

/**
 * One object URL per media record, shared by every consumer. URLs are created
 * when a record first appears, revoked when the record disappears, and revoked
 * when the component unmounts. A record that is refetched under the same id
 * keeps its existing URL, so re-renders never leak a second set.
 */
export function useObjectUrls(records: MediaRecord[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const urlsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const previous = urlsRef.current;
    const next: Record<string, string> = {};
    for (const record of records) {
      next[record.id] = previous[record.id] ?? URL.createObjectURL(record.blob);
    }
    for (const [id, url] of Object.entries(previous)) {
      if (!next[id]) URL.revokeObjectURL(url);
    }
    urlsRef.current = next;
    setUrls(next);
  }, [records]);

  useEffect(() => {
    return () => {
      for (const url of Object.values(urlsRef.current)) URL.revokeObjectURL(url);
      urlsRef.current = {};
    };
  }, []);

  return urls;
}
