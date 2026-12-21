import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import PickPlaceControls from "./PickPlaceControls";
import type { PickPlaceControlsProps } from "./PickPlaceControls";

type PickPlaceToolbarProps = PickPlaceControlsProps & {
  label: string;
};

export default function PickPlaceToolbar({ label, ...props }: PickPlaceToolbarProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current
      ?.querySelector<HTMLButtonElement>(".pick-place-place")
      ?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={rootRef} class="pick-place-toolbar" role="group" aria-label={label}>
      <p class="pick-place-status" role="status">
        Position {props.position} of {props.count}. Scroll or use the arrows to choose a new
        position.
      </p>
      <PickPlaceControls {...props} />
    </div>
  );
}
