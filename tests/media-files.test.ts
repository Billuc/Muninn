import assert from "node:assert/strict";

import test from "node:test";

import { formatFileSize, isImageFile } from "../src/media/files";

test("isImageFile returns true for image MIME types", () => {
  assert.equal(isImageFile("image/png"), true);
  assert.equal(isImageFile("image/jpeg"), true);
  assert.equal(isImageFile("image/gif"), true);
  assert.equal(isImageFile("image/webp"), true);
  assert.equal(isImageFile("image/svg+xml"), true);
});

test("isImageFile returns false for non-image MIME types", () => {
  assert.equal(isImageFile("application/pdf"), false);
  assert.equal(isImageFile("text/plain"), false);
  assert.equal(isImageFile("application/msword"), false);
  assert.equal(isImageFile("video/mp4"), false);
  assert.equal(isImageFile(""), false);
});

test("formatFileSize formats bytes under 1 KB as-is", () => {
  assert.equal(formatFileSize(0), "0 B");
  assert.equal(formatFileSize(1), "1 B");
  assert.equal(formatFileSize(512), "512 B");
  assert.equal(formatFileSize(1023), "1023 B");
});

test("formatFileSize formats kilobytes", () => {
  assert.equal(formatFileSize(1024), "1.0 KB");
  assert.equal(formatFileSize(1536), "1.5 KB");
  assert.equal(formatFileSize(10240), "10.0 KB");
});

test("formatFileSize formats megabytes", () => {
  assert.equal(formatFileSize(1048576), "1.0 MB");
  assert.equal(formatFileSize(2621440), "2.5 MB");
});

test("formatFileSize formats gigabytes", () => {
  assert.equal(formatFileSize(1073741824), "1.0 GB");
});
