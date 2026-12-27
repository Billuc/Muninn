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
                var params = new URLSearchParams(location.search);
                if (params.get('seed') !== 'demo') return;
                var req = indexedDB.open('muninn');
                req.onupgradeneeded = function(e) {
                  var db = e.target.result;
                  if (!db.objectStoreNames.contains('boards')) {
                    db.createObjectStore('boards', { keyPath: 'id' });
                  }
                  if (!db.objectStoreNames.contains('media')) {
                    db.createObjectStore('media', { keyPath: 'id' });
                  }
                };
                req.onsuccess = function(e) {
                  var db = e.target.result;
                  var tx = db.transaction('boards', 'readwrite');
                  var store = tx.objectStore('boards');
                  var check = store.getAll();
                  check.onsuccess = function() {
                    if (check.result.length > 0) {
                      location.href = '/board?id=' + check.result[0].id;
                      return;
                    }
                    var now = Date.now();
                    var board = {
                      id: 'demo-board-1',
                      title: 'Trip to Paris',
                      favorite: true,
                      tags: ['travel', 'europe'],
                      createdAt: now,
                      updatedAt: now,
                      blocks: [
                        { id: 'b1', type: 'note', text: 'Flight AF1234 departs at 08:30 from CDG Terminal 2E. Remember to check in online 24h before.' },
                        { id: 'b2', type: 'todo', items: [
                          { id: 't1', text: 'Book hotel near Eiffel Tower', completed: true },
                          { id: 't2', text: 'Reserve Louvre museum tickets', completed: true },
                          { id: 't3', text: 'Make dinner reservation for Friday', completed: false },
                          { id: 't4', text: 'Buy metro card on arrival', completed: false },
                          { id: 't5', text: 'Pack power adapter for EU outlets', completed: false }
                        ]},
                        { id: 'b3', type: 'event', title: 'Flight to Paris', startsAt: new Date(now + 86400000).toISOString(), timeZone: 'Europe/Paris', durationMinutes: 120, recurrence: null },
                        { id: 'b4', type: 'event', title: 'Eiffel Tower visit', startsAt: new Date(now + 2*86400000).toISOString(), timeZone: 'Europe/Paris', durationMinutes: 90, recurrence: null },
                        { id: 'b5', type: 'note', text: 'Restaurant recommendations:\\n- Le Petit Bistrot (French onion soup)\\n- Cafe de Flore (hot chocolate)\\n- Maison Kayser (croissants)' }
                      ]
                    };
                    store.put(board);
                    tx.oncomplete = function() {
                      location.href = '/board?id=demo-board-1';
                    };
                  };
                };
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
