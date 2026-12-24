import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoard } from "../data/storage";
import type { Board } from "../data/models";

export default function BoardHeader({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [board, setBoard] = useState<Board>();
  const revision = sharedSignal("muninn:boardRevision", 0);

  useEffect(() => {
    if (!resolvedBoardId) return;
    let active = true;
    getBoard(resolvedBoardId).then((value) => {
      if (active) setBoard(value);
    });
    return () => {
      active = false;
    };
  }, [resolvedBoardId, revision.value]);

  if (!resolvedBoardId) return <h1>Select a board</h1>;
  if (!board) return <h1>Board not found</h1>;

  return (
    <div class="row row-wrap" style={{ marginBottom: "var(--space-4)" }}>
      <h1 style={{ flex: 1, minWidth: 0 }}>{board.title}</h1>
    </div>
  );
}
