import assert from "node:assert/strict";

import test from "node:test";

import {
  formatFileSize,
  isAudioFile,
  isImageFile,
  isPlayableInViewer,
  isVideoFile,
} from "../src/media/files";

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

test("isAudioFile returns true for audio MIME types", () => {
  assert.equal(isAudioFile("audio/mpeg"), true);
  assert.equal(isAudioFile("audio/ogg"), true);
  assert.equal(isAudioFile("audio/wav"), true);
  assert.equal(isAudioFile("audio/webm"), true);
  assert.equal(isAudioFile("audio/flac"), true);
});

test("isAudioFile returns false for non-audio MIME types", () => {
  assert.equal(isAudioFile("image/png"), false);
  assert.equal(isAudioFile("video/mp4"), false);
  assert.equal(isAudioFile("application/pdf"), false);
  assert.equal(isAudioFile(""), false);
});

test("isVideoFile returns true for video MIME types", () => {
  assert.equal(isVideoFile("video/mp4"), true);
  assert.equal(isVideoFile("video/webm"), true);
  assert.equal(isVideoFile("video/ogg"), true);
  assert.equal(isVideoFile("video/quicktime"), true);
});

test("isVideoFile returns false for non-video MIME types", () => {
  assert.equal(isVideoFile("image/png"), false);
  assert.equal(isVideoFile("audio/mpeg"), false);
  assert.equal(isVideoFile("application/pdf"), false);
  assert.equal(isVideoFile(""), false);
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

test("isPlayableInViewer returns true for images, audio, and video", () => {
  assert.equal(isPlayableInViewer("image/png"), true);
  assert.equal(isPlayableInViewer("image/svg+xml"), true);
  assert.equal(isPlayableInViewer("audio/mpeg"), true);
  assert.equal(isPlayableInViewer("audio/wav"), true);
  assert.equal(isPlayableInViewer("video/mp4"), true);
  assert.equal(isPlayableInViewer("video/webm"), true);
});

test("isPlayableInViewer returns false for other file types", () => {
  assert.equal(isPlayableInViewer("application/pdf"), false);
  assert.equal(isPlayableInViewer("text/plain"), false);
  assert.equal(isPlayableInViewer("application/msword"), false);
  assert.equal(isPlayableInViewer("application/zip"), false);
  assert.equal(isPlayableInViewer(""), false);
});
