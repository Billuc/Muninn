import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Board } from "../data/models";
import { completeWikiLink, filterBoardsByTitle, wikiLinkQueryAtCursor } from "../data/wikilinks";

type WikiLinkTextareaProps = {
  value: string;
  boards: Board[];
  ariaLabel: string;
  onInput: (value: string) => void;
};

const MAX_SUGGESTIONS = 8;

/**
 * A textarea that suggests board titles when the user types [[, inserting a
 * complete [[Title]] link on selection. Behaves like a controlled textarea:
 * the parent owns the value and receives updates through onInput.
 */
export default function WikiLinkTextarea({
  value,
  boards,
  ariaLabel,
  onInput,
}: WikiLinkTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [cursor, setCursor] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [pendingCursor, setPendingCursor] = useState<number | null>(null);

  const linkQuery = wikiLinkQueryAtCursor(value, cursor);
  const suggestions =
    linkQuery === null ? [] : filterBoardsByTitle(boards, linkQuery).slice(0, MAX_SUGGESTIONS);
  const open = !dismissed && linkQuery !== null && suggestions.length > 0;

  useEffect(() => {
    if (pendingCursor === null) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.selectionStart = pendingCursor;
    textarea.selectionEnd = pendingCursor;
    textarea.focus();
    setPendingCursor(null);
  }, [pendingCursor, value]);

  useEffect(() => {
    setDismissed(false);
    setActiveIndex(0);
  }, [value]);

  function syncCursor() {
    const textarea = textareaRef.current;
    if (textarea) setCursor(textarea.selectionStart);
  }

  function handleInput(event: Event) {
    const textarea = event.target as HTMLTextAreaElement;
    setCursor(textarea.selectionStart);
    onInput(textarea.value);
  }

  function applySuggestion(title: string) {
    const textarea = textareaRef.current;
    const position = textarea ? textarea.selectionStart : cursor;
    const completed = completeWikiLink(value, position, title);
    onInput(completed.text);
    setCursor(completed.cursor);
    setPendingCursor(completed.cursor);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      applySuggestion(suggestions[activeIndex].title);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setDismissed(true);
    }
  }

  return (
    <div class="wiki-link-textarea">
      <textarea
        ref={textareaRef}
        class="input"
        aria-label={ariaLabel}
        value={value}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onClick={syncCursor}
        onKeyUp={syncCursor}
        onSelect={syncCursor}
      />
      {open ? (
        <ul class="wiki-link-suggestions" role="listbox" aria-label="Board suggestions">
          {suggestions.map((board, index) => (
            <li key={board.id}>
              <button
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                class={`wiki-link-suggestion${index === activeIndex ? " is-active" : ""}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  applySuggestion(board.title);
                }}
                onMouseEnter={() => setActiveIndex(index)}
              >
                {board.title}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
