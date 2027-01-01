import { h } from "preact";
import { useUtilsContext } from "noxt/runtime";
import type { Board } from "../data/models";
import { findBoardByTitle, splitWikiLinks } from "../data/wikilinks";

type WikiLinkTextProps = {
  text: string;
  boards: Board[];
};

/**
 * Renders note text with [[Board Title]] wiki links as clickable anchors.
 * Links to boards that exist navigate to that board; links to unknown titles
 * get a distinct "missing" style and no href.
 */
export default function WikiLinkText({ text, boards }: WikiLinkTextProps) {
  const { page } = useUtilsContext();
  const segments = splitWikiLinks(text);

  return segments.map((segment, index) => {
    if (segment.type === "text") return segment.value;
    const target = findBoardByTitle(boards, segment.value);
    if (!target) {
      return (
        <span key={index} class="wiki-link wiki-link-missing" title="Board not found">
          {segment.value}
        </span>
      );
    }
    return (
      <a key={index} class="wiki-link" href={page("/board", { id: target.id })}>
        {target.title}
      </a>
    );
  });
}
