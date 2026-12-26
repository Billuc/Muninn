import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import Icon from "./Icon";
import type { IconName } from "./Icon";

export type BlockMenuItem = {
  label: string;
  icon: IconName;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

export type BlockMenuEntry = BlockMenuItem | "separator";

type BlockActionsMenuProps = {
  label: string;
  entries: BlockMenuEntry[];
  disabled?: boolean;
};

export default function BlockActionsMenu({
  label,
  entries,
  disabled = false,
}: BlockActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOnOutsidePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function select(item: BlockMenuItem) {
    setOpen(false);
    item.onSelect();
  }

  return (
    <div class="block-actions-menu" ref={rootRef}>
      <button
        type="button"
        class="icon-button icon-button-sm"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <Icon name="ellipsis" />
      </button>
      {open && (
        <ul class="block-actions-menu-list" role="menu" aria-label={label}>
          {entries.map((entry, index) =>
            entry === "separator" ? (
              <li
                key={`separator-${index}`}
                role="separator"
                class="block-actions-menu-separator"
              />
            ) : (
              <li key={entry.label} role="none">
                <button
                  type="button"
                  role="menuitem"
                  class={`block-actions-menu-item${entry.danger ? " is-danger" : ""}`}
                  disabled={entry.disabled}
                  onClick={() => select(entry)}
                >
                  <Icon name={entry.icon} />
                  <span>{entry.label}</span>
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}
