import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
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
    </AppShell>
  );
}
