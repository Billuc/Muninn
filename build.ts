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
  .with(generateServiceWorker)
  .with(generateRouteMap)
  .build();
