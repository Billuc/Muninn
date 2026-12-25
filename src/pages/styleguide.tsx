import { h } from "preact";
import AppShell from "../components/AppShell";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import Badge from "../components/ui/Badge";
import Field from "../components/ui/Field";

export default function StyleguidePage() {
  return (
    <AppShell title="Style guide" currentPath="/styleguide">
      <section class="styleguide-section">
        <h2>Colors</h2>
        <div class="styleguide-swatches">
          <div class="styleguide-swatch">
            <div class="styleguide-swatch-color" style={{ background: "var(--color-bg)" }} />
            <div class="styleguide-swatch-label">Background</div>
          </div>
          <div class="styleguide-swatch">
            <div class="styleguide-swatch-color" style={{ background: "var(--color-surface)" }} />
            <div class="styleguide-swatch-label">Surface</div>
          </div>
          <div class="styleguide-swatch">
            <div class="styleguide-swatch-color" style={{ background: "var(--color-primary)" }} />
            <div class="styleguide-swatch-label">Primary</div>
          </div>
          <div class="styleguide-swatch">
            <div
              class="styleguide-swatch-color"
              style={{ background: "var(--color-primary-soft)" }}
            />
            <div class="styleguide-swatch-label">Primary soft</div>
          </div>
          <div class="styleguide-swatch">
            <div class="styleguide-swatch-color" style={{ background: "var(--color-danger)" }} />
            <div class="styleguide-swatch-label">Danger</div>
          </div>
          <div class="styleguide-swatch">
            <div class="styleguide-swatch-color" style={{ background: "var(--color-star)" }} />
            <div class="styleguide-swatch-label">Star</div>
          </div>
          <div class="styleguide-swatch">
            <div class="styleguide-swatch-color" style={{ background: "var(--color-text)" }} />
            <div class="styleguide-swatch-label">Text</div>
          </div>
          <div class="styleguide-swatch">
            <div
              class="styleguide-swatch-color"
              style={{ background: "var(--color-text-muted)" }}
            />
            <div class="styleguide-swatch-label">Text muted</div>
          </div>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Typography</h2>
        <div style={{ display: "grid", gap: "var(--space-3)" }}>
          <h1>Heading 1 — Display serif</h1>
          <h2>Heading 2 — Display serif</h2>
          <h3>Heading 3 — Display serif</h3>
          <p>Body text — Avenir Next / Segoe UI. The quick brown fox jumps over the lazy dog.</p>
          <p style={{ color: "var(--color-text-muted)", fontSize: "var(--text-sm)" }}>
            Muted small text for hints and metadata.
          </p>
          <p style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            Extra small text for labels and captions.
          </p>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Buttons</h2>
        <div class="styleguide-row">
          <span class="styleguide-label">Primary</span>
          <Button variant="primary">Primary action</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>
        <div class="styleguide-row">
          <span class="styleguide-label">Secondary</span>
          <Button variant="secondary">Secondary</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
        </div>
        <div class="styleguide-row">
          <span class="styleguide-label">Ghost</span>
          <Button variant="ghost">Ghost</Button>
          <Button variant="ghost" disabled>
            Disabled
          </Button>
        </div>
        <div class="styleguide-row">
          <span class="styleguide-label">Danger</span>
          <Button variant="danger">Danger</Button>
          <Button variant="danger-solid">Danger solid</Button>
          <Button variant="danger" disabled>
            Disabled
          </Button>
        </div>
        <div class="styleguide-row">
          <span class="styleguide-label">Small</span>
          <Button variant="primary" size="sm">
            Small primary
          </Button>
          <Button variant="secondary" size="sm">
            Small secondary
          </Button>
          <Button variant="ghost" size="sm">
            Small ghost
          </Button>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Icon buttons</h2>
        <div class="styleguide-row">
          <span class="styleguide-label">Default</span>
          <IconButton label="Edit">
            <Icon name="pencil" />
          </IconButton>
          <IconButton label="Move up">
            <Icon name="arrow-up" />
          </IconButton>
          <IconButton label="Move down">
            <Icon name="arrow-down" />
          </IconButton>
          <IconButton label="Close">
            <Icon name="x" />
          </IconButton>
        </div>
        <div class="styleguide-row">
          <span class="styleguide-label">Danger</span>
          <IconButton label="Delete" danger>
            <Icon name="trash" />
          </IconButton>
          <IconButton label="Delete" danger disabled>
            <Icon name="trash" />
          </IconButton>
        </div>
        <div class="styleguide-row">
          <span class="styleguide-label">Star</span>
          <IconButton label="Favorite">
            <Icon name="star" />
          </IconButton>
          <IconButton label="Unfavorite" active>
            <Icon name="star-filled" />
          </IconButton>
        </div>
        <div class="styleguide-row">
          <span class="styleguide-label">Small</span>
          <IconButton label="Edit" size="sm">
            <Icon name="pencil" />
          </IconButton>
          <IconButton label="Delete" size="sm" danger>
            <Icon name="trash" />
          </IconButton>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Inputs</h2>
        <div style={{ display: "grid", gap: "var(--space-4)", maxWidth: "400px" }}>
          <Field label="Text input">
            <Input placeholder="Enter some text" />
          </Field>
          <Field label="With value">
            <Input value="Filled in already" />
          </Field>
          <Field label="Invalid" error="This field has an error.">
            <Input value="Wrong value" invalid />
          </Field>
          <Field label="Disabled">
            <Input value="Cannot edit" disabled />
          </Field>
          <Field label="Textarea">
            <textarea class="input" placeholder="Multiple lines of text" rows={4} />
          </Field>
          <Field label="Select">
            <select class="input">
              <option>Option one</option>
              <option>Option two</option>
            </select>
          </Field>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Badges</h2>
        <div class="styleguide-row">
          <Badge>Default</Badge>
          <Badge variant="primary">Primary</Badge>
          <Badge variant="star">
            <Icon name="star-filled" /> Favorite
          </Badge>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Cards</h2>
        <div style={{ display: "grid", gap: "var(--space-4)", maxWidth: "500px" }}>
          <Card>
            <h3>Card title</h3>
            <p style={{ color: "var(--color-text-muted)", fontSize: "var(--text-sm)" }}>
              Cards group related content with a subtle border and shadow.
            </p>
          </Card>
          <Card>
            <div class="row" style={{ justifyContent: "space-between" }}>
              <span>Card with actions</span>
              <div class="row">
                <Button variant="ghost" size="sm">
                  Edit
                </Button>
                <Button variant="danger" size="sm">
                  Delete
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Weekday picker</h2>
        <div class="weekday-picker">
          <button class="weekday-button is-selected" type="button">
            Mon
          </button>
          <button class="weekday-button" type="button">
            Tue
          </button>
          <button class="weekday-button is-selected" type="button">
            Wed
          </button>
          <button class="weekday-button" type="button">
            Thu
          </button>
          <button class="weekday-button" type="button">
            Fri
          </button>
          <button class="weekday-button" type="button">
            Sat
          </button>
          <button class="weekday-button" type="button">
            Sun
          </button>
        </div>
      </section>

      <section class="styleguide-section">
        <h2>Checkbox</h2>
        <div class="styleguide-row">
          <label class="todo-toggle">
            <input type="checkbox" class="checkbox" />
            <span>Unchecked</span>
          </label>
          <label class="todo-toggle">
            <input type="checkbox" class="checkbox" checked />
            <span>Checked</span>
          </label>
        </div>
      </section>
    </AppShell>
  );
}
