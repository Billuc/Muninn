import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";

type BlockReorderToolbarProps = {
  position: number;
  count: number;
  placing: boolean;
  onMove: (direction: -1 | 1) => void;
  onPlace: () => void;
  onCancel: () => void;
};

export default function BlockReorderToolbar({
  position,
  count,
  placing,
  onMove,
  onPlace,
  onCancel,
}: BlockReorderToolbarProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current
      ?.querySelector<HTMLButtonElement>(".block-reorder-place")
      ?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={rootRef} class="block-reorder-toolbar" role="group" aria-label="Block reordering">
      <p class="block-reorder-status" role="status">
        Position {position} of {count}. Scroll or use the arrows to choose a new position.
      </p>
      <div class="block-reorder-buttons">
        <IconButton
          label="Move destination up"
          size="sm"
          disabled={placing || position <= 1}
          onClick={() => onMove(-1)}
        >
          ↑
        </IconButton>
        <IconButton
          label="Move destination down"
          size="sm"
          disabled={placing || position >= count}
          onClick={() => onMove(1)}
        >
          ↓
        </IconButton>
        <Button
          variant="primary"
          size="sm"
          class="block-reorder-place"
          disabled={placing}
          onClick={onPlace}
        >
          {placing ? "Placing…" : "Place"}
        </Button>
        <Button variant="ghost" size="sm" disabled={placing} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
