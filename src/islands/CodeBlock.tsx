import { h, Fragment } from "preact";
import { useState } from "preact/hooks";
import type { CodeBlock as CodeBlockData } from "../data/models";
import { highlightCode, LANGUAGES } from "../data/highlight";
import useBoardService from "../components/useBoardService";
import BlockHeader from "./BlockHeader";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";

type CodeBlockProps = {
  boardId: string;
  block: CodeBlockData;
};

export default function CodeBlock({ boardId, block }: CodeBlockProps) {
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

  function startEditing() {
    setLanguage(block.language);
    setCode(block.code);
    setEditing(true);
  }

  async function copy() {
    await navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tokens = highlightCode(block.code, block.language);
  const languageLabel =
    LANGUAGES.find((lang) => lang.value === block.language)?.label ?? block.language;

  const header = (
    <BlockHeader
      boardId={boardId}
      block={block}
      actions={
        <Fragment>
          <IconButton
            label="Copy code"
            title={copied ? "Copied!" : "Copy code"}
            size="sm"
            class="block-header-action"
            onClick={copy}
          >
            <Icon name={copied ? "check" : "copy"} />
            <span class="block-header-action-label">{copied ? "Copied!" : "Copy"}</span>
          </IconButton>
          {!editing && (
            <IconButton
              label="Edit code"
              title="Edit code"
              size="sm"
              class="block-header-action"
              onClick={startEditing}
            >
              <Icon name="pencil" />
              <span class="block-header-action-label">Edit</span>
            </IconButton>
          )}
        </Fragment>
      }
    />
  );

  if (editing) {
    return (
      <article class="card block-card">
        {header}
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

  return (
    <article class="card block-card">
      {header}
      <div class="code-header">
        <span class="badge">{languageLabel}</span>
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
    </article>
  );
}
