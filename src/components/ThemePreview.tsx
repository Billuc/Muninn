import { h } from "preact";

export default function ThemePreview() {
  return (
    <span class="theme-preview" aria-hidden="true">
      <span class="theme-preview-nav">
        <span class="theme-preview-mark" />
        <span class="theme-preview-nav-line" />
        <span class="theme-preview-nav-line" />
      </span>
      <span class="theme-preview-content">
        <span class="theme-preview-heading" />
        <span class="theme-preview-card">
          <span />
          <span />
          <span />
        </span>
      </span>
    </span>
  );
}
