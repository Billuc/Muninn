import { useEffect, useRef } from "preact/hooks";
import { getBoardRepository } from "../data/boardRepository";
import type { BoardChange, BoardChangeFilter, BoardChangeKind } from "../data/boardRepository";

/**
 * Subscribes to repository change events and calls onChange on mount (initial
 * load) and after every matching committed write. Pass a board id and/or kinds
 * to only react to matching events; with no filter every write matches.
 *
 * onChange receives the event payload (boardId, kind, blockId, blockType,
 * updatedAt — undefined on the mount call) and an isCurrent() guard: async
 * continuations should check it before applying results, so loads superseded
 * by a newer event, a filter change or unmount are discarded.
 *
 * The subscription lives in an effect, so this is safe during prerendering:
 * the repository singleton is only constructed in the browser.
 */
export default function useBoardChanges(
  onChange: (change: BoardChange | undefined, isCurrent: () => boolean) => void,
  boardId?: string,
  kinds?: BoardChangeKind[],
): void {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const filterRef = useRef<BoardChangeFilter>({});
  filterRef.current = { boardId, kinds };
  const kindsKey = kinds?.join(",") ?? "";
  useEffect(() => {
    let active = true;
    let generation = 0;
    const invoke = (change: BoardChange | undefined) => {
      const mine = ++generation;
      onChangeRef.current(change, () => active && mine === generation);
    };
    const unsubscribe = getBoardRepository().subscribe(
      (change) => invoke(change),
      filterRef.current,
    );
    invoke(undefined);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [boardId, kindsKey]);
}
