import { Fragment, h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";

export interface MediaViewerImage {
  id: string;
  name: string;
  url: string;
}

type MediaViewerProps = {
  images: MediaViewerImage[];
  index: number;
  onNavigate: (direction: -1 | 1) => void;
  onDelete: (mediaId: string) => void;
  onClose: () => void;
};

export default function MediaViewer({
  images,
  index,
  onNavigate,
  onDelete,
  onClose,
}: MediaViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const current = images[index];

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
        <Fragment>
          <div class="media-viewer-bar">
            <span class="media-viewer-name">{current.name}</span>
            <a class="button button-secondary button-sm" href={current.url} download={current.name}>
              Download
            </a>
            <Button variant="danger" size="sm" onClick={() => onDelete(current.id)}>
              Delete
            </Button>
            <IconButton label="Close viewer" size="sm" onClick={() => dialogRef.current?.close()}>
              ×
            </IconButton>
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
        </Fragment>
      )}
    </dialog>
  );
}
