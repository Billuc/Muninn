import { Fragment, h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";
import { isAudioFile, isImageFile, isVideoFile } from "../media/files";

export interface MediaViewerItem {
  id: string;
  name: string;
  url: string;
  type: string;
}

type MediaViewerProps = {
  items: MediaViewerItem[];
  index: number;
  onNavigate: (direction: -1 | 1) => void;
  onDelete: (mediaId: string) => void;
  onClose: () => void;
};

export default function MediaViewer({
  items,
  index,
  onNavigate,
  onDelete,
  onClose,
}: MediaViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const current = items[index];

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
      aria-label={current ? `Media viewer: ${current.name}` : "Media viewer"}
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
              <Icon name="x" />
            </IconButton>
          </div>
          <div class="media-viewer-stage">
            <button
              class="media-viewer-nav media-viewer-prev"
              type="button"
              aria-label="Previous item"
              disabled={index <= 0}
              onClick={() => onNavigate(-1)}
            >
              <Icon name="chevron-left" />
            </button>
            {stage()}
            <button
              class="media-viewer-nav media-viewer-next"
              type="button"
              aria-label="Next item"
              disabled={index >= items.length - 1}
              onClick={() => onNavigate(1)}
            >
              <Icon name="chevron-right" />
            </button>
          </div>
        </Fragment>
      )}
    </dialog>
  );

  function stage() {
    if (!current?.url) return null;
    if (isImageFile(current.type)) {
      return <img src={current.url} alt={current.name} />;
    }
    if (isAudioFile(current.type)) {
      return (
        <div class="media-viewer-audio">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio controls src={current.url} preload="metadata" />
        </div>
      );
    }
    if (isVideoFile(current.type)) {
      return (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video controls src={current.url} preload="metadata" />
      );
    }
    return null;
  }
}
