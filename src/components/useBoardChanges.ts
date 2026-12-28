import { useEffect, useRef, useState } from "preact/hooks";
import { getBoardRepository } from "../data/boardRepository";
import type { BoardChangeFilter, BoardChangeKind } from "../data/boardRepository";

/**
 * Subscribes to repository change events and returns a revision counter that
 * increments on every matching event. Islands pass the counter in their
 * loading effect's dependency array so they re-read the data they display
 * (via src/data/storage) when a relevant write commits.
 *
 * Pass a board id and/or kinds to only react to matching events; with no
 * arguments every committed write increments the counter. The subscription
 * lives in an effect, so this is safe during prerendering: the repository
 * singleton is only constructed in the browser.
 */
export default function useBoardChanges(boardId?: string, kinds?: BoardChangeKind[]): number {
  const [revision, setRevision] = useState(0);
  const filterRef = useRef<BoardChangeFilter>({});
  filterRef.current = { boardId, kinds };
  const kindsKey = kinds?.join(",") ?? "";
  useEffect(() => {
    return getBoardRepository().subscribe(
      () => setRevision((value) => value + 1),
      filterRef.current,
    );
  }, [boardId, kindsKey]);
  return revision;
}
