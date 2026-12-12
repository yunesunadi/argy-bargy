import CodeBlock from "@tiptap/extension-code-block";
import Paragraph from "@tiptap/extension-paragraph";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";

/**
 * A line typed as normal text can look like Markdown: "# install" would turn
 * into a heading after saving. A backslash keeps it as typed. Tiptap already
 * does this for signs inside a line, such as * and _.
 */
const SafeParagraph = Paragraph.extend({
  renderMarkdown(node, helpers, context) {
    const markdown = this.parent?.(node, helpers, context) ?? "";
    return markdown
      .replace(/^[ \t]+/gm, "") // four spaces would become a code block
      .replace(/^(#{1,6}(?=\s|$)|[-+=|:])/gm, "\\$1")
      .replace(/^(\d{1,9})([.)])(?=\s|$)/gm, "$1\\$2");
  },
});

/** Code that contains ``` needs a longer fence around it, or it ends early. */
const SafeCodeBlock = CodeBlock.extend({
  renderMarkdown(node) {
    const code = (node.content ?? []).map((child) => child.text ?? "").join("");
    const runs = code.match(/`{3,}/g) ?? [];
    const fence = "`".repeat(Math.max(2, ...runs.map((run) => run.length)) + 1);
    return `${fence}${node.attrs?.language ?? ""}\n${code}\n${fence}`;
  },
});

/** What the editor can do. Markdown has no underline, so that is left out. */
export const extensions = [
  StarterKit.configure({
    paragraph: false,
    codeBlock: false,
    underline: false,
    heading: { levels: [3, 4, 5, 6] }, // h1 and h2 belong to the page
    link: { openOnClick: false, defaultProtocol: "https" },
  }),
  SafeParagraph,
  SafeCodeBlock,
  Markdown,
];
