import type { IconName } from "../components/Icon";
import type { Block, Board } from "./models";

export const BLOCK_TYPE_LABELS: Record<Block["type"], string> = {
  note: "Note block",
  todo: "To-do list",
  media: "Media block",
  event: "Event block",
  code: "Code block",
};

export const BLOCK_TYPE_ICONS: Record<Block["type"], IconName> = {
  note: "sticky-note",
  todo: "list-todo",
  media: "image",
  event: "calendar-days",
  code: "app-window",
};

export const BLOCK_TYPE_ADD_ICONS: Record<Block["type"], IconName> = {
  note: "sticky-note-plus",
  todo: "list-plus",
  media: "image-plus",
  event: "calendar-plus",
  code: "app-window-plus",
};

export function blockTitle(block: Block): string {
  return (block.title ?? "").trim();
}

export function blockSummary(block: Block): string {
  if (block.type === "note") return block.text.split("\n")[0].trim() || "Empty note";
  if (block.type === "todo") {
    const count = block.items.length;
    if (!count) return "No to-dos";
    const first = block.items.find((item) => !item.completed) ?? block.items[0];
    return `${count} ${count === 1 ? "item" : "items"} · ${first.text}`;
  }
  if (block.type === "media") {
    const count = block.mediaIds.length;
    return count ? `${count} ${count === 1 ? "file" : "files"}` : "No media";
  }
  if (block.type === "event") return block.title.trim() || "Untitled event";
  const firstLine = block.code.split("\n")[0].trim();
  return `${block.language}${firstLine ? ` · ${firstLine}` : " · Empty code"}`;
}

/**
 * Returns a new board with the given block's title updated. Returns the
 * original board when the title is unchanged so scheduled patches can skip
 * writes that would not change anything.
 */
export function patchBlockTitle(board: Board, blockId: string, title: string): Board {
  let changed = false;
  const blocks = board.blocks.map((block) => {
    if (block.id !== blockId || (block.title ?? "") === title) return block;
    changed = true;
    return { ...block, title };
  });
  return changed ? { ...board, blocks } : board;
}
