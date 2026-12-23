import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { MediaBlock as MediaBlockData, MediaRecord } from "../data/models";
import { createId, getMedia } from "../data/storage";
import useBoardService from "../components/useBoardService";
import { useObjectUrls } from "../media/objectUrls";
import { isImageFile } from "../media/files";
import { mediaIndexAfterDelete, stepMediaIndex } from "../media/viewer";
import BlockActions from "./BlockActions";
import BlockTitle from "../components/BlockTitle";
import MediaViewer from "./MediaViewer";
import MediaPreview from "../components/MediaPreview";

function filesOf(input: HTMLInputElement): File[] {
  return Array.from(input.files ?? []);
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

  const images = media.filter((record) => isImageFile(record.type));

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
    const records = filesOf(event.target as HTMLInputElement).map(mediaRecordFromFile);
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
      const nextImages = next.filter((record) => isImageFile(record.type));
      setViewerIndex(mediaIndexAfterDelete(viewerIndex, nextImages.length));
    }
    const deleted = await service.deleteMedia(mediaId);
    if (!deleted) {
      setMedia(media);
      setViewerIndex(viewerIndex);
      return;
    }
    await service.updateBlock({ ...block, mediaIds: mediaIdsWithout(block.mediaIds, mediaId) });
  }

  function openViewer(event: MouseEvent, imageIndex: number) {
    openerRef.current = event.currentTarget as HTMLButtonElement;
    setViewerIndex(imageIndex);
  }

  const currentIndex =
    viewerIndex === null || images.length === 0 ? null : Math.min(viewerIndex, images.length - 1);

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <BlockTitle boardId={boardId} block={block} />
      <input class="input" type="file" multiple aria-label="Upload files" onChange={upload} />
      <div class="media-grid">
        {media.map((record) => (
          <MediaPreview
            key={record.id}
            record={record}
            url={urls[record.id] ?? ""}
            imageIndex={images.indexOf(record)}
            onOpenViewer={openViewer}
            onDelete={remove}
          />
        ))}
      </div>
      {currentIndex !== null && (
        <MediaViewer
          images={images.map((record) => ({
            id: record.id,
            name: record.name,
            url: urls[record.id] ?? "",
          }))}
          index={currentIndex}
          onNavigate={(direction) =>
            setViewerIndex(stepMediaIndex(currentIndex, direction, images.length))
          }
          onDelete={remove}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </article>
  );
}
