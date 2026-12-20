import { h } from "preact";
import { useUtilsContext } from "noxt/runtime";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  match: string;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: "⌂", match: "/" },
  { href: "/boards", label: "Boards", icon: "▤", match: "/boards" },
  { href: "/calendar", label: "Calendar", icon: "▦", match: "/calendar" },
  { href: "/styleguide", label: "Style", icon: "◈", match: "/styleguide" },
];

export type AppShellProps = {
  title: string;
  currentPath: string;
  children: preact.ComponentChildren;
  headerActions?: preact.ComponentChildren;
};

function isActive(item: NavItem, currentPath: string): boolean {
  if (item.match === "/") return currentPath === "/";
  return currentPath.startsWith(item.match);
}

export default function AppShell({ title, currentPath, children, headerActions }: AppShellProps) {
  const { asset, page } = useUtilsContext();

  return (
    <html data-theme="ember">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{title}</title>
        <link
          rel="icon"
          href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22><rect width=%2232%22 height=%2232%22 rx=%226%22 fill=%22%23c2541d%22/><circle cx=%2216%22 cy=%2216%22 r=%226%22 fill=%22white%22/></svg>"
        />
        <link rel="stylesheet" href={asset("/assets/style.css")} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var params = new URLSearchParams(location.search);
                var theme = params.get('theme') || localStorage.getItem('muninn-theme') || 'ember';
                document.documentElement.setAttribute('data-theme', theme);
              })();
            `,
          }}
        />
      </head>
      <body>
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
                  <span class="sidebar-link-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </a>
              ))}
            </nav>
          </aside>

          <div class="app-main">
            <main class="app-content">
              <header class="page-header">
                <h1>{title}</h1>
                {headerActions ? <div class="page-header-actions">{headerActions}</div> : null}
              </header>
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
                <span class="bottom-nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>
      </body>
    </html>
  );
}
