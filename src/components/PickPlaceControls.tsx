import { h } from "preact";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";

export type PickPlaceControlsProps = {
  position: number;
  count: number;
  placing: boolean;
  onMove: (direction: -1 | 1) => void;
  onPlace: () => void;
  onCancel: () => void;
};

export default function PickPlaceControls({
  position,
  count,
  placing,
  onMove,
  onPlace,
  onCancel,
}: PickPlaceControlsProps) {
  return (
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
  );
}
