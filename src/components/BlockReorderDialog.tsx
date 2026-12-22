import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block } from "../data/models";
import BlockReorderCard, { BlockReorderPreview } from "./BlockReorderCard";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";
import useDragReorder from "./useDragReorder";

type BlockReorderDialogProps = {
  blocks: Block[];
  initialBlockId: string;
  scope: string;
  disabled: boolean;
  onClose: () => void;
  onReorder: (id: string, targetIndex: number) => Promise<void>;
};

export default function BlockReorderDialog({
  blocks,
  initialBlockId,
  scope,
  disabled,
  onClose,
  onReorder,
}: BlockReorderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activity = sharedSignal("muninn:reorderActivity", "");
  const { listRef, drag, displayItems, saving, announcement, getHandleProps } = useDragReorder({
    items: blocks,
    scope,
    disabled,
    keepActivity: true,
    scrollRoot: "list",
    onReorder,
  });
  const draggedBlock = drag?.active
    ? drag.initialItems.find((block) => block.id === drag.id)
    : undefined;
  const busy = disabled || saving || drag !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    activity.value = scope;
    const frame = requestAnimationFrame(() => {
      const card = Array.from(
        dialog?.querySelectorAll<HTMLElement>("[data-block-reorder-id]") ?? [],
      ).find((element) => element.dataset.blockReorderId === initialBlockId);
      card
        ?.querySelector<HTMLButtonElement>(".block-reorder-handle")
        ?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      dialog?.close();
      if (activity.value === scope) activity.value = "";
    };
  }, [activity, scope]);

  return (
    <dialog
      ref={dialogRef}
      class="block-reorder-dialog"
      aria-labelledby="block-reorder-title"
      aria-describedby="block-reorder-instructions"
      onClose={onClose}
    >
      <div class="block-reorder-header">
        <div>
          <h2 id="block-reorder-title">Reorder blocks</h2>
          <p id="block-reorder-instructions">
            Drag the cards, or focus a handle and use the arrow keys. Drops save immediately.
          </p>
        </div>
        <IconButton
          label="Close block reordering"
          size="sm"
          disabled={busy}
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </IconButton>
      </div>
      <ul
        ref={listRef}
        class={`block-reorder-cards${drag?.active ? " is-dragging" : ""}`}
        aria-busy={drag?.active || undefined}
      >
        {displayItems.map((block, index) => (
          <BlockReorderCard
            key={block.id}
            block={block}
            position={index + 1}
            count={blocks.length}
            handleDisabled={disabled || saving || (drag !== null && drag.id !== block.id)}
            dragging={Boolean(drag?.active && drag.id === block.id)}
            dragHandlers={getHandleProps(block.id)}
          />
        ))}
      </ul>
      {drag && draggedBlock && <BlockReorderPreview block={draggedBlock} drag={drag} />}
      <div class="block-reorder-footer">
        <p class="sr-only" role="status" aria-atomic="true">
          {announcement}
        </p>
        <Button
          variant="primary"
          size="sm"
          disabled={busy}
          onClick={() => dialogRef.current?.close()}
        >
          Done
        </Button>
      </div>
    </dialog>
  );
}
