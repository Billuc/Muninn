import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import MistralSettings from "../islands/MistralSettings";
import ThemePicker from "../islands/ThemePicker";

export default function SettingsPage() {
  return (
    <AppShell title="Settings" currentPath="/settings">
      <section class="settings-section" aria-labelledby="theme-settings-title">
        <div class="settings-intro">
          <h2 id="theme-settings-title">Pick your pace</h2>
          <p>A fresh coat of paint for Muninn. Your choice stays on this device.</p>
        </div>
        <Island component={ThemePicker} props={{}} />
      </section>
      <section class="settings-section" aria-labelledby="assistant-settings-title">
        <div class="settings-intro">
          <h2 id="assistant-settings-title">AI assistant</h2>
          <p>Enable the Mistral-powered assistant for creating boards, notes, todos, and events.</p>
        </div>
        <Island component={MistralSettings} props={{}} />
      </section>
    </AppShell>
  );
}
