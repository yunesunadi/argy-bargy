import type { Editor } from "@tiptap/react";
import { useId, useState } from "react";
import { buttonStyles } from "@/components/ui/button";

/** The row under the toolbar for adding, changing or removing a link. */
export function LinkForm({
  editor,
  onClose,
}: {
  editor: Editor;
  onClose: () => void;
}) {
  const current: string = editor.getAttributes("link").href ?? "";
  const [address, setAddress] = useState(current);
  const [invalid, setInvalid] = useState(false);
  const errorId = useId();

  function close() {
    onClose();
    editor.commands.focus();
  }

  function save() {
    const href = toLink(address);
    if (!href) {
      setInvalid(true);
      return;
    }
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !current) {
      // Nothing is selected, so the address itself becomes the text.
      chain
        .insertContent({
          type: "text",
          text: address.trim(),
          marks: [{ type: "link", attrs: { href } }],
        })
        .unsetMark("link") // what is typed next is not part of the link
        .run();
    } else {
      chain.setLink({ href }).run();
    }
    onClose();
  }

  function remove() {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  }

  // Not a <form>: HTML doesn't allow one inside another.
  return (
    <div
      role="group"
      aria-label="Link"
      className="border-b-2 border-soft px-4 py-2.5"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <input
          autoFocus
          type="url"
          aria-label="Link address"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          placeholder="https://example.com"
          value={address}
          onChange={(event) => {
            setAddress(event.target.value);
            setInvalid(false);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault(); // Enter would post the whole question
            save();
          }}
          className={`h-11 min-w-0 flex-[1_1_200px] rounded-full border-2 bg-surface px-4 placeholder:text-muted ${
            invalid ? "border-accent" : "border-border"
          }`}
        />
        <button type="button" onClick={save} className={buttonStyles("solid")}>
          {current ? "Change link" : "Add link"}
        </button>
        {current && (
          <button type="button" onClick={remove} className={buttonStyles("outline")}>
            Remove link
          </button>
        )}
        <button type="button" onClick={close} className={buttonStyles("outline")}>
          Cancel
        </button>
      </div>
      {invalid && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-[0.9375rem] font-medium text-accent"
        >
          Enter a web address, like https://example.com.
        </p>
      )}
    </div>
  );
}

/** Adds a missing https://. Null when it isn't a web or email address. */
function toLink(text: string) {
  const address = text.trim();
  const full = /^[a-z][a-z\d+.-]*:/i.test(address) && !/^[^/]+:\d/.test(address)
    ? address
    : `https://${address}`;
  if (!address || !URL.canParse(full)) return null;
  const { protocol, href } = new URL(full);
  return ["http:", "https:", "mailto:"].includes(protocol) ? href : null;
}
