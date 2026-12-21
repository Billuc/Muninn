import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";

type PickPlaceToolbarProps = {
  label: string;
  position: number;
  count: number;
  placing: boolean;
  onMove: (direction: -1 | 1) => void;
  onPlace: () => void;
  onCancel: () => void;
};

export default function PickPlaceToolbar({
  label,
  position,
  count,
  placing,
  onMove,
  onPlace,
  onCancel,
}: PickPlaceToolbarProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current
      ?.querySelector<HTMLButtonElement>(".pick-place-place")
      ?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={rootRef} class="pick-place-toolbar" role="group" aria-label={label}>
      <p class="pick-place-status" role="status">
        Position {position} of {count}. Scroll or use the arrows to choose a new position.
      </p>
      <div class="pick-place-buttons">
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
          class="pick-place-place"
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
