import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";

export type CalendarScrollPickerItem = {
  value: number;
  label: string;
};

type CalendarScrollPickerProps = {
  label: string;
  items: CalendarScrollPickerItem[];
  value: number;
  active: boolean;
  onChange: (value: number) => void;
};

export default function CalendarScrollPicker({
  label,
  items,
  value,
  active,
  onChange,
}: CalendarScrollPickerProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(false);
  const id = label.toLowerCase();

  useEffect(() => {
    readyRef.current = false;
    if (!active) return;
    const frame = requestAnimationFrame(() => {
      scrollToValue(value);
      readyRef.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);

  function itemHeight(): number {
    const option = listRef.current?.querySelector<HTMLElement>(".calendar-scroll-picker-option");
    return option?.offsetHeight || 40;
  }

  function scrollToValue(nextValue: number) {
    const list = listRef.current;
    const index = items.findIndex((item) => item.value === nextValue);
    if (!list || index < 0) return;
    list.scrollTop = index * itemHeight();
  }

  function choose(nextValue: number) {
    onChange(nextValue);
    scrollToValue(nextValue);
  }

  function handleScroll() {
    const list = listRef.current;
    if (!readyRef.current || !list) return;
    const index = Math.max(
      0,
      Math.min(items.length - 1, Math.round(list.scrollTop / itemHeight())),
    );
    const next = items[index];
    if (next && next.value !== value) onChange(next.value);
  }

  function handleKeyDown(event: KeyboardEvent) {
    let nextIndex = items.findIndex((item) => item.value === value);
    if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex += 1;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") nextIndex -= 1;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = items.length - 1;
    else return;
    event.preventDefault();
    nextIndex = Math.max(0, Math.min(items.length - 1, nextIndex));
    const next = items[nextIndex];
    if (next) choose(next.value);
  }

  return (
    <div class="calendar-scroll-picker">
      <span class="calendar-scroll-picker-label">{label}</span>
      <div
        ref={listRef}
        class="calendar-scroll-picker-list"
        role="listbox"
        aria-label={label}
        aria-activedescendant={`${id}-${value}`}
        aria-orientation="vertical"
        tabIndex={0}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
      >
        {items.map((item) => (
          <button
            id={`${id}-${item.value}`}
            type="button"
            role="option"
            aria-selected={item.value === value}
            tabIndex={-1}
            class={
              item.value === value
                ? "calendar-scroll-picker-option is-selected"
                : "calendar-scroll-picker-option"
            }
            key={item.value}
            onClick={() => choose(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
