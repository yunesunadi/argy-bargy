import "server-only"; // keeps the Markdown parser out of browser code
import { fromMarkdown } from "mdast-util-from-markdown";

const MAX_LENGTH = 300;

// Deeply nested Markdown is very slow to read, and one such post would hold up
// the whole question list. The start of a post is enough for a preview.
const MAX_MARKDOWN = 1500;

/** Plain-text preview of a post. Show it as normal text, never as HTML. */
export function excerpt(markdown: string) {
  const text = nodeToText(fromMarkdown(markdown.slice(0, MAX_MARKDOWN)));
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_LENGTH);
}

type Node = { type: string; value?: string; children?: Node[] };

/** Markdown is read into a tree of nodes; the text sits in its leaves. */
function nodeToText({ type, value, children }: Node): string {
  if (type === "break") return " ";
  if (!children) return value ?? "";

  // Paragraphs and list items need a space between them, words in bold don't.
  const isBlock = children.some((child) => BLOCKS.has(child.type));
  return children.map(nodeToText).join(isBlock ? " " : "");
}

const BLOCKS = new Set([
  "paragraph", "heading", "blockquote", "list", "listItem", "code",
]);
