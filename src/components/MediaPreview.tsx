import { h } from "preact";
import type { MediaRecord } from "../data/models";
import {
  formatFileSize,
  isAudioFile,
  isImageFile,
  isPlayableInViewer,
  isVideoFile,
} from "../media/files";
import IconButton from "./ui/IconButton";
import Icon from "./Icon";

type MediaPreviewProps = {
  record: MediaRecord;
  url: string;
  viewerIndex: number;
  onOpenViewer: (event: MouseEvent, viewerIndex: number) => void;
  onDelete: (mediaId: string) => void;
};

export default function MediaPreview({
  record,
  url,
  viewerIndex,
  onOpenViewer,
  onDelete,
}: MediaPreviewProps) {
  const playable = isPlayableInViewer(record.type);
  const isImage = isImageFile(record.type);

  return (
    <figure>
      {preview()}
      <figcaption>
        <span>{record.name}</span>
        <span class="media-item-actions">
          {playable && !isImage && (
            <IconButton
              label={`Expand ${record.name}`}
              size="sm"
              onClick={(event) => onOpenViewer(event, viewerIndex)}
            >
              <Icon name="maximize-2" />
            </IconButton>
          )}
          <IconButton
            label={`Delete ${record.name}`}
            size="sm"
            danger
            onClick={() => onDelete(record.id)}
          >
            <Icon name="trash" />
          </IconButton>
        </span>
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
          onClick={(event) => onOpenViewer(event, viewerIndex)}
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
          <Icon name="file" />
        </span>
        <span class="media-file-size">{formatFileSize(record.blob.size)}</span>
      </a>
    );
  }
}
