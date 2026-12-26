import { h, Fragment } from "preact";
import { useState } from "preact/hooks";
import type { CodeBlock as CodeBlockData } from "../data/models";
import { highlightCode, LANGUAGES } from "../data/highlight";
import useBoardService from "../components/useBoardService";
import BlockHeader from "./BlockHeader";
import CodeBlockSettingsDialog from "../components/CodeBlockSettingsDialog";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";

type CodeBlockProps = {
  boardId: string;
  block: CodeBlockData;
};

export default function CodeBlock({ boardId, block }: CodeBlockProps) {
  const [code, setCode] = useState(block.code);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const service = useBoardService(boardId);

  async function save() {
    const updated = await service.updateBlock({ ...block, code });
    if (updated) setEditing(false);
  }

  function cancel() {
    setCode(block.code);
    setEditing(false);
  }

  function startEditing() {
    setCode(block.code);
    setEditing(true);
  }

  async function copy() {
    await navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function saveLanguage(language: string) {
    const updated = await service.updateBlock({ ...block, language });
    if (updated) setSettingsOpen(false);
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
      menuItems={[
        {
          label: "Language settings...",
          icon: "settings-2",
          onSelect: () => setSettingsOpen(true),
        },
      ]}
    />
  );

  const settingsDialog = settingsOpen ? (
    <CodeBlockSettingsDialog
      language={block.language}
      onSave={saveLanguage}
      onClose={() => setSettingsOpen(false)}
    />
  ) : null;

  if (editing) {
    return (
      <article class="card block-card">
        {header}
        <div class="code-editor">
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
        {settingsDialog}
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
      {settingsDialog}
    </article>
  );
}
