import { h } from "preact";
import type { MediaRecord } from "../data/models";
import { formatFileSize, isAudioFile, isImageFile, isVideoFile } from "../media/files";
import IconButton from "./ui/IconButton";

type MediaPreviewProps = {
  record: MediaRecord;
  url: string;
  imageIndex: number;
  onOpenViewer: (event: MouseEvent, imageIndex: number) => void;
  onDelete: (mediaId: string) => void;
};

export default function MediaPreview({
  record,
  url,
  imageIndex,
  onOpenViewer,
  onDelete,
}: MediaPreviewProps) {
  return (
    <figure>
      {preview()}
      <figcaption>
        <span>{record.name}</span>
        <IconButton
          label={`Delete ${record.name}`}
          size="sm"
          danger
          onClick={() => onDelete(record.id)}
        >
          ×
        </IconButton>
      </figcaption>
    </figure>
  );

  function preview() {
    if (isImageFile(record.type)) {
      return (
        <button
          class="media-thumb"
          type="button"
          aria-label={`Open ${record.name}`}
          onClick={(event) => onOpenViewer(event, imageIndex)}
        >
          {url && <img src={url} alt={record.name} />}
        </button>
      );
    }
    if (isAudioFile(record.type)) {
      return (
        <div class="media-audio">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio controls src={url} preload="metadata" />
        </div>
      );
    }
    if (isVideoFile(record.type)) {
      return (
        <div class="media-video">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video controls src={url} preload="metadata" />
        </div>
      );
    }
    return (
      <a class="media-file" href={url} download={record.name} target="_blank" rel="noopener">
        <span class="media-file-icon" aria-hidden="true">
          📄
        </span>
        <span class="media-file-size">{formatFileSize(record.blob.size)}</span>
      </a>
    );
  }
}
