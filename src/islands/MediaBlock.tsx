import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { MediaBlock as MediaBlockData, MediaRecord } from "../data/models";
import { createId, deleteMedia, getMedia, saveMedia, updateBlock } from "../data/storage";
import BlockActions from "./BlockActions";

export default function MediaBlock({
  boardId,
  block,
  first,
  last,
}: {
  boardId: string;
  block: MediaBlockData;
  first: boolean;
  last: boolean;
}) {
  const [media, setMedia] = useState<MediaRecord[]>([]);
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

  async function upload(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []).filter((file) => file.type.startsWith("image/"));
    const records = await Promise.all(files.map(async (file) => ({
      id: createId(),
      blob: file,
      name: file.name,
      type: file.type,
      createdAt: Date.now(),
    })));
    await Promise.all(records.map(saveMedia));
    await updateBlock(boardId, {
      ...block,
      mediaIds: [...block.mediaIds, ...records.map((record) => record.id)],
    });
    revision.value += 1;
  }

  async function remove(mediaId: string) {
    await deleteMedia(mediaId);
    await updateBlock(boardId, {
      ...block,
      mediaIds: block.mediaIds.filter((id) => id !== mediaId),
    });
    revision.value += 1;
  }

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
        {media.map((record) => (
          <figure key={record.id}>
            <img src={URL.createObjectURL(record.blob)} alt={record.name} />
            <figcaption>
              <span>{record.name}</span>
              <button class="icon-button icon-button-danger" onClick={() => remove(record.id)}>
                ×
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
    </article>
  );
}
