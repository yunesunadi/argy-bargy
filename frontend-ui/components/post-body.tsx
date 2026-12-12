import "server-only"; // keeps the Markdown reader out of browser code
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/** Anything else, such as images, is dropped. */
const allowedElements = [
  "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote",
  "ul", "ol", "li", "pre", "code", "a", "strong", "em", "del",
  "table", "thead", "tbody", "tr", "th", "td",
];

const components: Components = {
  // The page already uses h1 for the title and h2 for "3 answers".
  h1: "h3",
  h2: "h3",
  // rel tells search engines that we don't vouch for links in posts.
  a: ({ href, children }) => (
    <a href={href} rel="nofollow ugc noreferrer">
      {children}
    </a>
  ),
  // tabIndex lets keyboard users scroll long code sideways.
  pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
};

/**
 * The one place that shows a question's or answer's text. Never use
 * dangerouslySetInnerHTML with a post. Its styles are in globals.css.
 */
export function PostBody({ markdown }: { markdown: string }) {
  return <div className="post-body">{render(markdown)}</div>;
}

/**
 * Some text takes the Markdown reader many seconds, and the whole site waits
 * for it. No real post looks like this, so these are shown as plain text.
 */
function isTooComplex(markdown: string) {
  // A line that starts with 20 or more quote or list signs: "> > > > ...".
  const nested = /^(?:[ \t]*(?:>|(?:[-+*]|\d{1,9}[.)])(?=[ \t]))){20}/m;
  const boldAndItalicSigns = markdown.split(/[*_]/).length - 1;
  return nested.test(markdown) || boldAndItalicSigns > 3000;
}

/**
 * react-markdown makes React elements instead of HTML, and it shows any HTML
 * inside the Markdown as plain text. It also drops javascript: links.
 */
function render(markdown: string) {
  const plainText = <p className="whitespace-pre-wrap">{markdown}</p>;
  if (isTooComplex(markdown)) return plainText;
  try {
    // Called as a function, so that an error can be caught here.
    return Markdown({
      children: markdown,
      remarkPlugins: [remarkGfm],
      allowedElements,
      components,
    });
  } catch (error) {
    console.error("Markdown can't be shown:", error);
    return plainText;
  }
}
