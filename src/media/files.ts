/**
 * Returns true when the MIME type represents an image that the media viewer
 * can display (PNG, JPEG, GIF, WebP, SVG, ...).
 */
export function isImageFile(type: string): boolean {
  return type.startsWith("image/");
}

/**
 * Returns true when the MIME type represents an audio file that can be played
 * inline with an <audio> element (MP3, OGG, WAV, ...).
 */
export function isAudioFile(type: string): boolean {
  return type.startsWith("audio/");
}

/**
 * Returns true when the MIME type represents a video file that can be played
 * inline with a <video> element (MP4, WebM, OGG, ...).
 */
export function isVideoFile(type: string): boolean {
  return type.startsWith("video/");
}

/**
 * Returns true when the MIME type can be displayed in the media viewer
 * (images, audio, and video). Other file types are download-only.
 */
export function isPlayableInViewer(type: string): boolean {
  return isImageFile(type) || isAudioFile(type) || isVideoFile(type);
}

/**
 * Formats a byte count as a short human-readable string, e.g. "512 B",
 * "1.4 KB", "3.2 MB". Uses binary units (1 KB = 1024 B).
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = -1;
  do {
    value /= 1024;
    unit++;
  } while (value >= 1024 && unit < units.length - 1);
  return `${value.toFixed(1)} ${units[unit]}`;
}
