import {
  BuildPipeline,
  discoverAPIs,
  generateAPIFile,
  discoverSSRRoutes,
  generateSSRFile,
  discoverAssets,
  generateAssetUtils,
  discoverIslands,
  prerenderIslands,
  discoverMarkdownPages,
  prerenderMarkdownPages,
  discoverPreactPages,
  prerenderPreactPages,
  generateRouteMap,
  generateRouteUtils,
  generateStaticPages,
  generateServiceWorker,
} from "noxt";
import { Fragment, h } from "preact";

(
  globalThis as typeof globalThis & {
    React: { createElement: typeof h; Fragment: typeof Fragment };
  }
).React = { createElement: h, Fragment };

const base = process.env.NOXT_BASE ?? "";

await BuildPipeline.newPipeline()
  .with(() => ({ base }))
  .with(discoverIslands)
  .with(prerenderIslands)
  .with(discoverAssets)
  .with(generateAssetUtils)
  .with(discoverPreactPages)
  .with(discoverMarkdownPages)
  .with(({ preactFiles, markdownFiles }) => ({
    pageFiles: [...preactFiles, ...markdownFiles],
  }))
  .with(generateRouteUtils)
  .with(prerenderPreactPages)
  .with(prerenderMarkdownPages)
  .with(discoverAPIs)
  .do(generateAPIFile)
  .with(discoverSSRRoutes)
  .do(generateSSRFile)
  .with(({ preactPages, markdownPages }) => ({
    pages: [...preactPages, ...markdownPages],
  }))
  .with(generateStaticPages)
  .with(
    generateServiceWorker({
      name: "Muninn",
      shortName: "Muninn",
      description: "A local app for notes, lists, events, wiki pages, and code.",
      icons: [
        { src: "icons/pwa-192.png", sizes: "192x192", purpose: "any" },
        { src: "icons/pwa-512.png", sizes: "512x512", purpose: "any" },
        { src: "icons/pwa-512.png", sizes: "512x512", purpose: "maskable" },
      ],
      themeColor: "#1a1714",
      backgroundColor: "#1a1714",
      display: "standalone",
    }),
  )
  .with(generateRouteMap)
  .build();
