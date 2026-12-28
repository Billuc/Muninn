import { useEffect, useRef, useState } from "preact/hooks";
import { getBoardRepository } from "../data/boardRepository";
import type { BoardChange, BoardChangeFilter, BoardChangeKind } from "../data/boardRepository";

/**
 * Subscribes to repository change events. Pass a board id and/or kinds to
 * only react to matching events; with no arguments every committed write
 * matches.
 *
 * Two modes:
 * - Without `onChange`, the returned revision counter increments on every
 *   matching event; islands pass it in their loading effect's dependency
 *   array to re-read the data they display (via src/data/storage).
 * - With `onChange`, the callback receives each matching event payload
 *   (boardId, kind, blockId, blockType, updatedAt) and the counter is not
 *   incremented, so subscribers can update state incrementally instead of
 *   re-reading.
 *
 * The subscription lives in an effect, so this is safe during prerendering:
 * the repository singleton is only constructed in the browser.
 */
export default function useBoardChanges(
  boardId?: string,
  kinds?: BoardChangeKind[],
  onChange?: (change: BoardChange) => void,
): number {
  const [revision, setRevision] = useState(0);
  const filterRef = useRef<BoardChangeFilter>({});
  filterRef.current = { boardId, kinds };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const kindsKey = kinds?.join(",") ?? "";
  useEffect(() => {
    return getBoardRepository().subscribe((change) => {
      const callback = onChangeRef.current;
      if (callback) callback(change);
      else setRevision((value) => value + 1);
    }, filterRef.current);
  }, [boardId, kindsKey]);
  return revision;
}
