/**
 * Returns true when the MIME type represents an image that the media viewer
 * can display (PNG, JPEG, GIF, WebP, SVG, ...).
 */
export function isImageFile(type: string): boolean {
  return type.startsWith("image/");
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
