import { Fragment, h } from "preact";
import { useEffect, useRef } from "preact/hooks";

export interface MediaViewerImage {
  id: string;
  name: string;
  url: string;
}

/**
 * Full-size media viewer. It renders a native modal <dialog>, which provides
 * the focus trap, Esc handling and backdrop; navigation is clamped at the ends
 * (prev is disabled on the first image, next on the last). Image URLs are
 * owned by the caller so the viewer never creates or revokes object URLs of
 * its own.
 */
export default function MediaViewer({
  images,
  index,
  onNavigate,
  onDelete,
  onClose,
}: {
  images: MediaViewerImage[];
  index: number;
  onNavigate: (direction: -1 | 1) => void;
  onDelete: (mediaId: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const current = images[index];

  // showModal() is client-only and has no declarative equivalent, so the
  // dialog is opened from an effect. Closing it before it leaves the DOM lets
  // the browser restore focus to the thumbnail that opened it.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    onNavigate(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <dialog
      ref={dialogRef}
      class="media-viewer"
      aria-label={current ? `Image ${current.name}` : "Image viewer"}
      onClose={onClose}
      onKeyDown={handleKeyDown}
    >
      {current && (
        <>
          <div class="media-viewer-bar">
            <span class="media-viewer-name">{current.name}</span>
            <a class="button button-secondary" href={current.url} download={current.name}>
              Download
            </a>
            <button
              class="button button-danger"
              type="button"
              onClick={() => onDelete(current.id)}
            >
              Delete
            </button>
            <button
              class="icon-button"
              type="button"
              aria-label="Close viewer"
              onClick={() => dialogRef.current?.close()}
            >
              ×
            </button>
          </div>
          <div class="media-viewer-stage">
            <button
              class="media-viewer-nav media-viewer-prev"
              type="button"
              aria-label="Previous image"
              disabled={index <= 0}
              onClick={() => onNavigate(-1)}
            >
              ‹
            </button>
            {current.url && <img src={current.url} alt={current.name} />}
            <button
              class="media-viewer-nav media-viewer-next"
              type="button"
              aria-label="Next image"
              disabled={index >= images.length - 1}
              onClick={() => onNavigate(1)}
            >
              ›
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
