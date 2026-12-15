import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { MediaBlock as MediaBlockData, MediaRecord } from "../data/models";
import { createId, deleteMedia, getMedia, saveMedia, updateBlock } from "../data/storage";
import { useObjectUrls } from "../media/objectUrls";
import { mediaIndexAfterDelete, stepMediaIndex } from "../media/viewer";
import BlockActions from "./BlockActions";
import MediaViewer from "./MediaViewer";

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
  const revision = sharedSignal("muninn:boardRevision", 0);

  useEffect(() => {
    let active = true;
    Promise.all(block.mediaIds.map(getMedia)).then((records) => {
      if (active) setMedia(records.filter((record): record is MediaRecord => !!record));
    });
    return () => {
      active = false;
    };
  }, [block.mediaIds.join(",")]);

  // The viewer closes on Esc, on its close button, and when its last image is
  // deleted; in every case focus goes back to the thumbnail that opened it.
  useEffect(() => {
    if (viewerIndex !== null) return;
    openerRef.current?.focus();
    openerRef.current = null;
  }, [viewerIndex]);

  async function upload(event: Event) {
    const records = imageFilesOf(event.target as HTMLInputElement).map(mediaRecordFromFile);
    await Promise.all(records.map(saveMedia));
    await updateBlock(boardId, {
      ...block,
      mediaIds: [...block.mediaIds, ...records.map((record) => record.id)],
    });
    revision.value += 1;
  }

  async function remove(mediaId: string) {
    const next = media.filter((record) => record.id !== mediaId);
    setMedia(next);
    if (viewerIndex !== null) {
      setViewerIndex(mediaIndexAfterDelete(viewerIndex, next.length));
    }
    await deleteMedia(mediaId);
    await updateBlock(boardId, { ...block, mediaIds: mediaIdsWithout(block.mediaIds, mediaId) });
    revision.value += 1;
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
              <button
                class="icon-button icon-button-danger"
                type="button"
                aria-label={`Delete ${record.name}`}
                onClick={() => remove(record.id)}
              >
                ×
              </button>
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
