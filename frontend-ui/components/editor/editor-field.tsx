"use client"; // typing and formatting happen in the browser

import { EditorContent, useEditor } from "@tiptap/react";
import { useId, useState } from "react";
import { extensions } from "./extensions";
import { LinkForm } from "./link-form";
import { Toolbar } from "./toolbar";

type Props = {
  name: string;
  label: string;
  hint: string;
  error?: string;
  /** Markdown to start with. */
  defaultValue?: string;
  autoFocus?: boolean;
};

/** A form field for formatted text. It sends Markdown under `name`. */
export function EditorField(props: Props) {
  const { name, label, hint, error, defaultValue = "", autoFocus = false } = props;
  const [markdown, setMarkdown] = useState(defaultValue);
  const [linkOpen, setLinkOpen] = useState(false);
  const id = useId();

  const editor = useEditor({
    extensions,
    content: defaultValue,
    contentType: "markdown",
    autofocus: autoFocus && "end",
    // The server can't make an editor, so wait for the browser.
    immediatelyRender: false,
    onUpdate: ({ editor }) => setMarkdown(editor.getMarkdown()),
    editorProps: {
      attributes: {
        // post-body: the text looks the same here as on the question page.
        class:
          "post-body min-h-55 px-4.5 py-4 focus-visible:-outline-offset-3 rounded-b-[18px]",
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-label`,
        "aria-describedby": error ? `${id}-hint ${id}-error` : `${id}-hint`,
        ...(error && { "aria-invalid": "true" }),
      },
    },
  });

  return (
    <div>
      {/* Not a <label>: those only work with real inputs. */}
      <p
        id={`${id}-label`}
        className="font-semibold"
        onClick={() => editor?.commands.focus()}
      >
        {label}
      </p>
      <p id={`${id}-hint`} className="mt-0.5 mb-2 text-sm text-muted">
        {hint}
      </p>
      <div
        className={`rounded-card border-2 ${error ? "border-accent" : "border-border"}`}
      >
        <Toolbar
          editor={editor}
          linkOpen={linkOpen}
          onLinkClick={() => setLinkOpen(!linkOpen)}
        />
        {editor && linkOpen && (
          <LinkForm editor={editor} onClose={() => setLinkOpen(false)} />
        )}
        {editor ? <EditorContent editor={editor} /> : <div className="h-55" />}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 text-[0.9375rem] font-medium text-accent"
        >
          {error}
        </p>
      )}
      {/* The editor isn't an input, so this is what the form sends. */}
      <input type="hidden" name={name} value={markdown} />
    </div>
  );
}
