/**
 * Index helpers for the media viewer.
 *
 * Navigation stops at the ends: prev is disabled on the first image and next
 * on the last, so the index is clamped rather than wrapped.
 */

export function stepMediaIndex(index: number, direction: -1 | 1, length: number): number {
  if (length <= 0) return 0;
  return Math.min(length - 1, Math.max(0, index + direction));
}

/**
 * The index to show after the image at `index` is deleted from a list of
 * `length` images. The next image takes the deleted one's place; deleting the
 * last image steps back to the previous one, and an empty list closes the
 * viewer (null).
 */
export function mediaIndexAfterDelete(index: number, length: number): number | null {
  if (length <= 0) return null;
  return Math.min(index, length - 1);
}
