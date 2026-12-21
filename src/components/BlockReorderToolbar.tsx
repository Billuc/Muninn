import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import Button from "../components/ui/Button";

type BlockReorderToolbarProps = {
  position: number;
  count: number;
  placing: boolean;
  onPlace: () => void;
  onCancel: () => void;
};

export default function BlockReorderToolbar({
  position,
  count,
  placing,
  onPlace,
  onCancel,
}: BlockReorderToolbarProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={rootRef} class="block-reorder-toolbar" role="group" aria-label="Block reordering">
      <p class="block-reorder-status" role="status">
        Position {position} of {count}. Scroll to choose a new position.
      </p>
      <div class="block-reorder-buttons">
        <Button variant="primary" size="sm" disabled={placing} onClick={onPlace}>
          {placing ? "Placing…" : "Place"}
        </Button>
        <Button variant="ghost" size="sm" disabled={placing} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
