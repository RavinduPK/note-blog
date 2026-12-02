export type NoteBlock =
  | { id: string; type: "text"; text: string }
  | { id: string; type: "image"; src: string; caption: string };

const INLINE_IMAGE_REGEX = /!\[([^\]]*)\]\(vault-img:\/\/(\d+)\)/g;

let blockCounter = 0;
export function createBlockId(): string {
  blockCounter += 1;
  return `blk-${Date.now()}-${blockCounter}`;
}

/**
 * Converts a stored note's content string and attachment_urls into ordered
 * interleaved text and image blocks for editing or reading.
 */
export function parseNoteBlocks(
  content: string,
  attachmentUrls: string[] = []
): NoteBlock[] {
  const blocks: NoteBlock[] = [];
  const usedIndexes = new Set<number>();
  let lastIndex = 0;

  for (const match of content.matchAll(INLINE_IMAGE_REGEX)) {
    const matchIndex = match.index ?? 0;
    const beforeText = content.slice(lastIndex, matchIndex).trim();
    if (beforeText) {
      blocks.push({ id: createBlockId(), type: "text", text: beforeText });
    }

    const caption = match[1] ?? "";
    const imgIndex = Number(match[2]);
    const src = attachmentUrls[imgIndex];
    if (src) {
      usedIndexes.add(imgIndex);
      blocks.push({ id: createBlockId(), type: "image", src, caption });
    }

    lastIndex = matchIndex + match[0].length;
  }

  const remainingText = content.slice(lastIndex).trim();
  if (remainingText) {
    blocks.push({ id: createBlockId(), type: "text", text: remainingText });
  }

  // Append any attachments that weren't referenced inline (e.g. older notes)
  attachmentUrls.forEach((src, index) => {
    if (!usedIndexes.has(index) && src) {
      blocks.push({ id: createBlockId(), type: "image", src, caption: "" });
    }
  });

  if (blocks.length === 0) {
    blocks.push({ id: createBlockId(), type: "text", text: "" });
  }

  return blocks;
}

/**
 * Serializes interleaved blocks back into a Markdown content string with
 * lightweight `vault-img://N` placeholders plus an ordered `attachment_urls` array.
 */
export function serializeNoteBlocks(blocks: NoteBlock[]): {
  content: string;
  attachment_urls: string[];
  plainSummary: string;
} {
  const attachment_urls: string[] = [];
  const contentParts: string[] = [];
  const summaryParts: string[] = [];

  for (const block of blocks) {
    if (block.type === "text") {
      const trimmed = block.text.trim();
      if (trimmed) {
        contentParts.push(trimmed);
        summaryParts.push(trimmed);
      }
    } else if (block.type === "image" && block.src) {
      const imgIdx = attachment_urls.length;
      attachment_urls.push(block.src);
      const safeCaption = block.caption.replace(/[\[\]]/g, "").trim();
      contentParts.push(`![${safeCaption}](vault-img://${imgIdx})`);
    }
  }

  const plainSummary = summaryParts
    .join(" ")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#>*`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);

  return {
    content: contentParts.join("\n\n"),
    attachment_urls,
    plainSummary,
  };
}
