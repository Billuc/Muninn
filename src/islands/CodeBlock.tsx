import { h } from "preact";
import { useState } from "preact/hooks";
import type { CodeBlock as CodeBlockData } from "../data/models";
import { highlightCode, LANGUAGES } from "../data/highlight";
import useBoardService from "../components/useBoardService";
import BlockActions from "./BlockActions";
import BlockTitle from "../components/BlockTitle";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";

type CodeBlockProps = {
  boardId: string;
  block: CodeBlockData;
  first: boolean;
  last: boolean;
};

export default function CodeBlock({ boardId, block, first, last }: CodeBlockProps) {
  const [language, setLanguage] = useState(block.language);
  const [code, setCode] = useState(block.code);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const service = useBoardService(boardId);

  async function save() {
    const updated = await service.updateBlock({ ...block, language, code });
    if (updated) setEditing(false);
  }

  function cancel() {
    setLanguage(block.language);
    setCode(block.code);
    setEditing(false);
  }

  async function copy() {
    await navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (editing) {
    return (
      <article class="card block-card">
        <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
        <BlockTitle boardId={boardId} block={block} />
        <div class="code-editor">
          <Field label="Language">
            <select
              class="input"
              value={language}
              onChange={(event) => setLanguage((event.target as HTMLSelectElement).value)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Code">
            <textarea
              class="input code-textarea"
              aria-label="Code content"
              value={code}
              onInput={(event) => setCode((event.target as HTMLTextAreaElement).value)}
            />
          </Field>
        </div>
        <div class="row" style={{ marginTop: "var(--space-3)" }}>
          <Button variant="primary" size="sm" onClick={save}>
            Save
          </Button>
          <Button variant="ghost" size="sm" onClick={cancel}>
            Cancel
          </Button>
        </div>
      </article>
    );
  }

  const tokens = highlightCode(block.code, block.language);
  const languageLabel =
    LANGUAGES.find((lang) => lang.value === block.language)?.label ?? block.language;

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <BlockTitle boardId={boardId} block={block} />
      <div class="code-header">
        <span class="badge">{languageLabel}</span>
        <Button variant="ghost" size="sm" onClick={copy}>
          {copied ? "Copied!" : "Copy"}
        </Button>
      </div>
      <pre class="code-display">
        <code>
          {tokens.map((token, index) => (
            <span key={index} class={`token-${token.type}`}>
              {token.value}
            </span>
          ))}
        </code>
      </pre>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setLanguage(block.language);
          setCode(block.code);
          setEditing(true);
        }}
      >
        Edit
      </Button>
    </article>
  );
}
