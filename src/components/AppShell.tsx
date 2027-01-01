import { h } from "preact";
import { Island } from "noxt";
import { useUtilsContext } from "noxt/runtime";
import Icon from "./Icon";
import Toast from "../islands/Toast";
import type { IconName } from "./Icon";
import {
  COLOR_MODE_STORAGE_KEY,
  COLOR_MODES,
  DEFAULT_COLOR_MODE,
  DEFAULT_THEME,
  THEME_IDS,
  THEME_STORAGE_KEY,
} from "./themeOptions";

export type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  match: string;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: "house", match: "/" },
  { href: "/boards", label: "Boards", icon: "layout-grid", match: "/boards" },
  { href: "/calendar", label: "Calendar", icon: "calendar-days", match: "/calendar" },
  { href: "/settings", label: "Settings", icon: "settings-2", match: "/settings" },
];

export type AppShellProps = {
  title: string;
  currentPath: string;
  children: preact.ComponentChildren;
  headerActions?: preact.ComponentChildren;
  hideHeader?: boolean;
};

function isActive(item: NavItem, currentPath: string): boolean {
  if (item.match === "/") return currentPath === "/";
  return currentPath.startsWith(item.match);
}

export default function AppShell({
  title,
  currentPath,
  children,
  headerActions,
  hideHeader = false,
}: AppShellProps) {
  const { asset, page } = useUtilsContext();

  return (
    <html data-theme={DEFAULT_THEME} data-color-mode={DEFAULT_COLOR_MODE}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{title}</title>
        <link rel="stylesheet" href={asset("/assets/style.css")} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var params = new URLSearchParams(location.search);
                var themes = ${JSON.stringify(THEME_IDS)};
                var modes = ${JSON.stringify(COLOR_MODES)};
                var requested = params.get('theme') || localStorage.getItem('${THEME_STORAGE_KEY}');
                var requestedMode = params.get('mode') || localStorage.getItem('${COLOR_MODE_STORAGE_KEY}');
                var theme = themes.includes(requested) ? requested : '${DEFAULT_THEME}';
                var mode = modes.includes(requestedMode) ? requestedMode : '${DEFAULT_COLOR_MODE}';
                document.documentElement.setAttribute('data-theme', theme);
                document.documentElement.setAttribute('data-color-mode', mode);
              })();
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // Capacitor's WebViewAssetLoader cannot resolve directory-style
                // URLs (/boards -> boards/index.html). Intercept internal link
                // clicks on native and rewrite them to the full file path.
                // Also unregister the service worker: its precache of directory
                // URLs fails on native and serves no purpose (assets are local).
                if (!window.Capacitor || !window.Capacitor.isNativePlatform()) return;

                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.getRegistrations().then(function(regs) {
                    regs.forEach(function(r) { r.unregister(); });
                  });
                }

                document.addEventListener('click', function(e) {
                  var a = e.target.closest('a[href]');
                  if (!a) return;
                  var href = a.getAttribute('href');
                  if (!href || !href.startsWith('/') || href.startsWith('//')) return;
                  var url = new URL(href, location.origin);
                  var path = url.pathname;
                  // Skip root, file paths (with extension), and already-rewritten paths
                  if (path === '/' || path.endsWith('.html') || /\\.[a-z]+$/.test(path)) return;
                  e.preventDefault();
                  url.pathname = path + '/index.html';
                  location.href = url.toString();
                }, true);
              })();
            `,
          }}
        />
      </head>
      <body>
        <Island component={Toast} props={{}} />
        <div class="app-shell">
          <aside class="sidebar">
            <a href={page("/")} class="sidebar-logo">
              <span class="sidebar-logo-mark">M</span>
              <span>Muninn</span>
            </a>
            <nav class="sidebar-nav">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={page(item.href)}
                  class={`sidebar-link${isActive(item, currentPath) ? " is-active" : ""}`}
                >
                  <span class="sidebar-link-icon">
                    <Icon name={item.icon} />
                  </span>
                  <span>{item.label}</span>
                </a>
              ))}
            </nav>
          </aside>

          <div class="app-main">
            <main class="app-content">
              {hideHeader ? null : (
                <header class="page-header">
                  <h1>{title}</h1>
                  {headerActions ? <div class="page-header-actions">{headerActions}</div> : null}
                </header>
              )}
              {children}
            </main>
          </div>

          <nav class="bottom-nav">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={page(item.href)}
                class={`bottom-nav-link${isActive(item, currentPath) ? " is-active" : ""}`}
              >
                <span class="bottom-nav-icon">
                  <Icon name={item.icon} />
                </span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>
      </body>
    </html>
  );
}
