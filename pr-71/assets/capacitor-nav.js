/**
 * Capacitor WebView navigation fix.
 *
 * Capacitor's WebViewAssetLoader cannot resolve directory-style URLs
 * (/boards -> boards/index.html). Noxt outputs multi-page HTML with
 * directory-based routes, which the WebView asset loader cannot serve.
 *
 * This script intercepts internal link clicks on native platforms and
 * rewrites directory URLs to their full index.html file path.
 *
 * Only activates when running inside Capacitor — zero impact on web.
 */
(function () {
  if (!window.Capacitor || !window.Capacitor.isNativePlatform()) return;

  document.addEventListener(
    "click",
    function (e) {
      var a = e.target.closest("a[href]");
      if (!a) return;
      var href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      var url = new URL(href, location.origin);
      var path = url.pathname;
      // Skip root, file paths (with extension), and already-rewritten paths
      if (path === "/" || path.endsWith(".html") || /\.[a-z]+$/.test(path)) return;
      e.preventDefault();
      url.pathname = path + "/index.html";
      location.href = url.toString();
    },
    true,
  );
})();
