import "server-only"; // keeps the sanitizer out of browser code
import sanitizeHtml from "sanitize-html";

/**
 * Only what is listed here survives. Scripts, styles, event handlers, images
 * and anything else a post contains are dropped.
 */
const options: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "div", "br", "hr", "h3", "h4", "h5", "h6", "blockquote",
    "ul", "ol", "li", "pre", "code", "kbd", "a",
    "strong", "b", "em", "i", "u", "s", "del", "sub", "sup",
    "table", "thead", "tbody", "tr", "th", "td",
  ],
  allowedAttributes: {
    a: ["href", "rel"],
    ol: ["start"],
    pre: ["tabindex"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
  },
  allowedSchemes: ["http", "https", "mailto"], // so never javascript:
  allowProtocolRelative: false,
  nestingLimit: 50,
  transformTags: {
    // The page already uses h1 for the title and h2 for "3 answers".
    h1: "h3",
    h2: "h3",
    // Tells search engines that we don't vouch for these links.
    a: sanitizeHtml.simpleTransform("a", { rel: "nofollow ugc noreferrer" }),
    // Lets keyboard users scroll long code sideways.
    pre: sanitizeHtml.simpleTransform("pre", { tabindex: "0" }),
  },
};

/**
 * The one place that shows post HTML. Never use dangerouslySetInnerHTML with a
 * question or answer anywhere else. Its styles are in globals.css.
 */
export function PostBody({ html }: { html: string }) {
  return (
    <div
      className="post-body"
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(html, options) }}
    />
  );
}
