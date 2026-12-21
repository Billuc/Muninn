import { h, render } from "preact";
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { COMPACT_PREVIEW_HEIGHT, dropCardDocumentTop } from "../data/reorder";
import type { PickedReorderItem } from "./PickPlaceReorder";

type PickPlaceDropCardProps = {
  list: HTMLElement;
  picked: PickedReorderItem;
  position: number;
  count: number;
};

type DropCardStyle = {
  left: number;
  top: number;
  width: number;
};

function listChildren(list: HTMLElement): HTMLElement[] {
  return Array.from(list.children).filter(
    (element): element is HTMLElement => element instanceof HTMLElement,
  );
}

function dropTarget(list: HTMLElement, picked: PickedReorderItem): HTMLElement | undefined {
  const children = listChildren(list);
  if (picked.targetIndex === picked.originalIndex) {
    return children.find((element) => element.dataset.reorderPlaceholder === picked.id);
  }
  return children.filter((element) => Boolean(element.dataset.reorderId))[picked.targetIndex];
}

function computeDropStyle(list: HTMLElement, picked: PickedReorderItem): DropCardStyle {
  const target = dropTarget(list, picked);
  if (!target) {
    return {
      left: picked.left + window.scrollX,
      top: picked.top + window.scrollY,
      width: picked.width,
    };
  }
  const rect = target.getBoundingClientRect();
  const left = rect.left + window.scrollX;
  const width = rect.width;
  const top = dropCardDocumentTop(
    {
      top: rect.top,
      bottom: rect.bottom,
      targetIndex: picked.targetIndex,
      originalIndex: picked.originalIndex,
    },
    window.scrollY,
  );
  return { left, top, width };
}

export default function PickPlaceDropCard({
  list,
  picked,
  position,
  count,
}: PickPlaceDropCardProps) {
  const [style, setStyle] = useState<DropCardStyle>(() => computeDropStyle(list, picked));
  const containerRef = useRef<HTMLDivElement | null>(null);
  const visible = picked.targetIndex !== picked.originalIndex;

  useEffect(() => {
    const container = document.createElement("div");
    containerRef.current = container;
    document.body.appendChild(container);
    return () => {
      render(null, container);
      container.remove();
      containerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const update = () => setStyle(computeDropStyle(list, picked));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [list, picked]);

  const cardStyle: JSX.CSSProperties = {
    width: `${style.width}px`,
    height: `${COMPACT_PREVIEW_HEIGHT}px`,
    transform: `translate(${style.left}px, ${style.top}px)`,
    opacity: visible ? 1 : 0,
  };

  useEffect(() => {
    if (!containerRef.current) return;
    render(
      <div
        class="pick-place-drop-card"
        style={cardStyle}
        aria-hidden="true"
        data-drop-card={picked.id}
      >
        <strong>{picked.label}</strong>
        <span>
          Position {position} of {count}
        </span>
      </div>,
      containerRef.current,
    );
  });

  return null;
}
