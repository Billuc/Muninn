import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { MediaBlock as MediaBlockData, MediaRecord } from "../data/models";
import { createId, getMedia } from "../data/storage";
import useBoardService from "../components/useBoardService";
import { useObjectUrls } from "../media/objectUrls";
import { mediaIndexAfterDelete, stepMediaIndex } from "../media/viewer";
import BlockActions from "./BlockActions";
import BlockTitle from "../components/BlockTitle";
import MediaViewer from "./MediaViewer";
import IconButton from "../components/ui/IconButton";

function imageFilesOf(input: HTMLInputElement): File[] {
  return Array.from(input.files ?? []).filter((file) => file.type.startsWith("image/"));
}

function mediaRecordFromFile(file: File): MediaRecord {
  return { id: createId(), blob: file, name: file.name, type: file.type, createdAt: Date.now() };
}

function mediaIdsWithout(ids: string[], mediaId: string): string[] {
  return ids.filter((id) => id !== mediaId);
}

type MediaBlockProps = {
  boardId: string;
  block: MediaBlockData;
  first: boolean;
  last: boolean;
};

export default function MediaBlock({ boardId, block, first, last }: MediaBlockProps) {
  const [media, setMedia] = useState<MediaRecord[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const urls = useObjectUrls(media);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const service = useBoardService(boardId);

  useEffect(() => {
    let active = true;
    Promise.all(block.mediaIds.map(getMedia)).then((records) => {
      if (active) setMedia(records.filter((record): record is MediaRecord => !!record));
    });
    return () => {
      active = false;
    };
  }, [block.mediaIds.join(",")]);

  useEffect(() => {
    if (viewerIndex !== null) return;
    openerRef.current?.focus();
    openerRef.current = null;
  }, [viewerIndex]);

  async function upload(event: Event) {
    const records = imageFilesOf(event.target as HTMLInputElement).map(mediaRecordFromFile);
    if (records.length === 0) return;
    const saved = await Promise.all(records.map(service.saveMedia));
    if (!saved.every(Boolean)) return;
    await service.updateBlock({
      ...block,
      mediaIds: [...block.mediaIds, ...records.map((record) => record.id)],
    });
  }

  async function remove(mediaId: string) {
    const next = media.filter((record) => record.id !== mediaId);
    setMedia(next);
    if (viewerIndex !== null) {
      setViewerIndex(mediaIndexAfterDelete(viewerIndex, next.length));
    }
    const deleted = await service.deleteMedia(mediaId);
    if (!deleted) {
      setMedia(media);
      setViewerIndex(viewerIndex);
      return;
    }
    await service.updateBlock({ ...block, mediaIds: mediaIdsWithout(block.mediaIds, mediaId) });
  }

  function openViewer(event: MouseEvent, index: number) {
    openerRef.current = event.currentTarget as HTMLButtonElement;
    setViewerIndex(index);
  }

  const currentIndex =
    viewerIndex === null || media.length === 0 ? null : Math.min(viewerIndex, media.length - 1);

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <BlockTitle boardId={boardId} block={block} />
      <input
        class="input"
        type="file"
        accept="image/*"
        multiple
        aria-label="Upload images"
        onChange={upload}
      />
      <div class="media-grid">
        {media.map((record, index) => (
          <figure key={record.id}>
            <button
              class="media-thumb"
              type="button"
              aria-label={`Open ${record.name}`}
              onClick={(event) => openViewer(event, index)}
            >
              {urls[record.id] && <img src={urls[record.id]} alt={record.name} />}
            </button>
            <figcaption>
              <span>{record.name}</span>
              <IconButton
                label={`Delete ${record.name}`}
                size="sm"
                danger
                onClick={() => remove(record.id)}
              >
                ×
              </IconButton>
            </figcaption>
          </figure>
        ))}
      </div>
      {currentIndex !== null && (
        <MediaViewer
          images={media.map((record) => ({
            id: record.id,
            name: record.name,
            url: urls[record.id] ?? "",
          }))}
          index={currentIndex}
          onNavigate={(direction) =>
            setViewerIndex(stepMediaIndex(currentIndex, direction, media.length))
          }
          onDelete={remove}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </article>
  );
}
