import { h } from "preact";
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import PickPlaceControls from "./PickPlaceControls";
import type { PickPlaceControlsProps } from "./PickPlaceControls";

type PickPlaceCompactPreviewProps = PickPlaceControlsProps & {
  label: string;
  groupLabel: string;
  style: JSX.CSSProperties;
};

export default function PickPlaceCompactPreview({
  label,
  groupLabel,
  style,
  ...props
}: PickPlaceCompactPreviewProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current
      ?.querySelector<HTMLButtonElement>(".pick-place-place")
      ?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={rootRef}
      class="pick-place-compact"
      style={style}
      role="group"
      aria-label={groupLabel}
    >
      <div class="pick-place-compact-heading">
        <strong>{label}</strong>
        <p class="pick-place-status" role="status">
          Position {props.position} of {props.count}
        </p>
      </div>
      <PickPlaceControls {...props} />
    </div>
  );
}
