import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.muninn.client",
  appName: "Muninn",
  webDir: "dist",
  plugins: {
    CapacitorHttp: {
      // Do NOT enable the global fetch patch — it routes ALL fetch() calls
      // (including service worker and local asset requests) through the
      // native HTTP stack, which breaks WebView asset loading and SW caching.
      // Our httpClient.ts calls CapacitorHttp.request() directly instead.
      enabled: false,
    },
  },
};

export default config;
