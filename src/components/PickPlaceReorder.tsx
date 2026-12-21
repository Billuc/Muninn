import { h, Fragment } from "preact";
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import {
  advanceReorderTarget,
  COMPACT_PREVIEW_HEIGHT,
  moveReorderTarget,
  reorderScrollBoundary,
  shouldUseCompactPreview,
} from "../data/reorder";
import PickPlaceCompactPreview from "./PickPlaceCompactPreview";
import PickPlaceToolbar from "./PickPlaceToolbar";

export type PickedReorderItem = {
  id: string;
  originalIndex: number;
  targetIndex: number;
  top: number;
  left: number;
  width: number;
  height: number;
  placeholderHeight: number;
  label: string | undefined;
  compact: boolean;
};

export type PickPlaceApi = {
  picked: PickedReorderItem | null;
  pickedId: string | null;
  placing: boolean;
  disabled: boolean;
  pick: (id: string, trigger: HTMLButtonElement, list: HTMLElement, label?: string) => void;
};

type PickPlaceReorderProps = {
  scope: string;
  label: string;
  itemCount: number;
  resetKey?: unknown;
  onPlace: (id: string, targetIndex: number) => Promise<void>;
  children: (api: PickPlaceApi) => ComponentChildren;
};

function createPickedItem(id: string, list: HTMLElement, label?: string): PickedReorderItem | null {
  const items = Array.from(list.children).filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement && Boolean(element.dataset.reorderId),
  );
  const originalIndex = items.findIndex((element) => element.dataset.reorderId === id);
  const item = items[originalIndex];
  if (!item) return null;
  const rect = item.getBoundingClientRect();
  const maxHeight = Math.max(160, window.innerHeight - 180);
  const compact = shouldUseCompactPreview(rect.height, window.innerHeight, Boolean(label));
  const height = compact ? COMPACT_PREVIEW_HEIGHT : Math.min(rect.height, maxHeight);
  const top = Math.max(16, Math.min(rect.top, window.innerHeight - height - 160));
  return {
    id,
    originalIndex,
    targetIndex: originalIndex,
    top,
    left: rect.left,
    width: rect.width,
    height,
    placeholderHeight: compact ? COMPACT_PREVIEW_HEIGHT : rect.height,
    label,
    compact,
  };
}

export function pickedReorderStyle(picked: PickedReorderItem): JSX.CSSProperties {
  return {
    top: `${picked.top}px`,
    left: `${picked.left}px`,
    width: `${picked.width}px`,
    height: `${picked.height}px`,
  };
}

export function pickPlaceItemClass(
  baseClass: string,
  picked: PickedReorderItem | null,
  index: number,
  id: string,
): string {
  const classes = [baseClass];
  if (!picked) return baseClass;
  if (picked.id === id) {
    classes.push("is-picked");
    if (picked.compact) classes.push("is-compact");
  }
  if (index === picked.targetIndex && picked.targetIndex !== picked.originalIndex) {
    classes.push(picked.targetIndex < picked.originalIndex ? "is-drop-before" : "is-drop-after");
  }
  return classes.join(" ");
}

function targetAfterScroll(
  current: PickedReorderItem,
  scroll: { lastY: number; remainder: number },
  itemCount: number,
): number {
  const scrollY = window.scrollY;
  const delta = scrollY - scroll.lastY;
  scroll.lastY = scrollY;
  if (!delta) return current.targetIndex;
  const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const boundary = reorderScrollBoundary(scrollY, maxScrollY, delta);
  const next = advanceReorderTarget(
    { targetIndex: current.targetIndex, remainder: scroll.remainder },
    itemCount,
    delta,
    boundary,
  );
  scroll.remainder = next.remainder;
  return next.targetIndex;
}

export default function PickPlaceReorder({
  scope,
  label,
  itemCount,
  resetKey,
  onPlace,
  children,
}: PickPlaceReorderProps) {
  const [picked, setPicked] = useState<PickedReorderItem | null>(null);
  const [placing, setPlacing] = useState(false);
  const pickedRef = useRef<PickedReorderItem | null>(null);
  const scrollRef = useRef({ lastY: 0, remainder: 0 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const hadPickedRef = useRef(false);
  const placingRef = useRef(false);
  const onPlaceRef = useRef(onPlace);
  const previousResetRef = useRef(resetKey);
  const activity = sharedSignal("muninn:pickPlaceActivity", "");
  const activeScope = activity.value;
  const pickedId = picked?.id ?? null;
  const disabled = activeScope !== "" && activeScope !== scope;
  onPlaceRef.current = onPlace;

  useEffect(() => {
    if (previousResetRef.current === resetKey) return;
    previousResetRef.current = resetKey;
    if (pickedRef.current) clearReorder();
  }, [resetKey]);

  useEffect(() => {
    if (pickedId) scrollRef.current = { lastY: window.scrollY, remainder: 0 };
  }, [pickedId]);

  useEffect(() => {
    if (!pickedId || placing) return;
    let frame = 0;
    const updateTarget = () => {
      frame = 0;
      const current = pickedRef.current;
      if (!current || placingRef.current) return;
      const targetIndex = targetAfterScroll(current, scrollRef.current, itemCount);
      if (targetIndex === current.targetIndex) return;
      const next = { ...current, targetIndex };
      pickedRef.current = next;
      setPicked(next);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(updateTarget);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pickedId, placing, itemCount]);

  useEffect(() => {
    if (!pickedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelReorder();
        return;
      }
      const interactive =
        event.target instanceof HTMLElement &&
        event.target.closest("button, a, input, textarea, select");
      if (interactive) return;
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        moveTarget(event.key === "ArrowUp" ? -1 : 1);
      }
      if (event.key === "Enter") {
        event.preventDefault();
        void placePickedItem();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickedId, placing, itemCount]);

  useEffect(() => {
    if (pickedId) {
      hadPickedRef.current = true;
      return;
    }
    if (!hadPickedRef.current) return;
    hadPickedRef.current = false;
    triggerRef.current?.focus({ preventScroll: true });
    triggerRef.current = null;
  }, [pickedId]);

  useEffect(() => {
    return () => {
      if (activity.value === scope) activity.value = "";
    };
  }, [activity, scope]);

  function updatePlacing(value: boolean) {
    placingRef.current = value;
    setPlacing(value);
  }

  function clearReorder() {
    pickedRef.current = null;
    scrollRef.current.remainder = 0;
    if (activity.value === scope) activity.value = "";
    setPicked(null);
  }

  function pick(id: string, trigger: HTMLButtonElement, list: HTMLElement, label?: string) {
    const active = activity.value;
    if (pickedRef.current || placingRef.current || (active && active !== scope)) return;
    const next = createPickedItem(id, list, label);
    if (!next) return;
    triggerRef.current = trigger;
    pickedRef.current = next;
    scrollRef.current = { lastY: window.scrollY, remainder: 0 };
    activity.value = scope;
    setPicked(next);
  }

  function cancelReorder() {
    if (!placingRef.current) clearReorder();
  }

  function moveTarget(direction: -1 | 1) {
    const current = pickedRef.current;
    if (!current || placingRef.current) return;
    const targetIndex = moveReorderTarget(current.targetIndex, itemCount, direction);
    if (targetIndex === current.targetIndex) return;
    const next = { ...current, targetIndex };
    scrollRef.current = { lastY: window.scrollY, remainder: 0 };
    pickedRef.current = next;
    setPicked(next);
  }

  async function placePickedItem() {
    const current = pickedRef.current;
    if (!current || placingRef.current) return;
    updatePlacing(true);
    try {
      await onPlaceRef.current(current.id, current.targetIndex);
      if (pickedRef.current === current) clearReorder();
    } finally {
      updatePlacing(false);
    }
  }

  return (
    <Fragment>
      {children({ picked, pickedId, placing, disabled, pick })}
      {picked && !picked.compact && (
        <PickPlaceToolbar
          label={label}
          position={picked.targetIndex + 1}
          count={itemCount}
          placing={placing}
          onMove={moveTarget}
          onPlace={() => void placePickedItem()}
          onCancel={cancelReorder}
        />
      )}
      {picked && picked.compact && (
        <PickPlaceCompactPreview
          label={picked.label ?? label}
          style={pickedReorderStyle(picked)}
          position={picked.targetIndex + 1}
          count={itemCount}
          placing={placing}
          onMove={moveTarget}
          onPlace={() => void placePickedItem()}
          onCancel={cancelReorder}
        />
      )}
    </Fragment>
  );
}
