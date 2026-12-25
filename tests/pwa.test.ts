import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

type ManifestIcon = {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
};

type Manifest = {
  name: string;
  short_name: string;
  display: string;
  start_url: string;
  scope: string;
  icons: ManifestIcon[];
};

test("PWA manifest provides install metadata and valid icons", async () => {
  const manifestUrl = new URL("../src/assets/manifest.webmanifest", import.meta.url);
  const manifest = JSON.parse(await readFile(manifestUrl, "utf8")) as Manifest;
  assert.equal(manifest.name, "Muninn");
  assert.equal(manifest.short_name, "Muninn");
  assert.equal(manifest.display, "standalone");

  const baseManifestUrl = "https://example.test/Muninn/assets/manifest.webmanifest";
  assert.equal(new URL(manifest.start_url, baseManifestUrl).pathname, "/Muninn/");
  assert.equal(new URL(manifest.scope, baseManifestUrl).pathname, "/Muninn/");

  for (const size of [192, 512]) {
    const icon = manifest.icons.find(
      (candidate) => candidate.sizes === `${size}x${size}` && candidate.purpose === "any",
    );
    assert.ok(icon);
    assert.equal(icon.type, "image/png");
    const data = await readFile(new URL(`../src/assets/${icon.src}`, import.meta.url));
    assert.equal(data.readUInt32BE(16), size);
    assert.equal(data.readUInt32BE(20), size);
  }
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"));
});
