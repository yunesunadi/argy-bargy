import { type Editor, useEditorState } from "@tiptap/react";

type Tool = {
  label: string;
  /** The drawing inside a 24 by 24 square. */
  icon: string;
  run: (editor: Editor) => void;
  /** Whether the cursor is in this kind of text. Undo and redo have none. */
  isActive?: (editor: Editor) => boolean;
  isDisabled?: (editor: Editor) => boolean;
};

const tools: Tool[] = [
  {
    label: "Bold",
    icon: "M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z",
    run: (editor) => editor.chain().focus().toggleBold().run(),
    isActive: (editor) => editor.isActive("bold"),
  },
  {
    label: "Italic",
    icon: "M16 5h-6M14 19H8M14 5l-4 14",
    run: (editor) => editor.chain().focus().toggleItalic().run(),
    isActive: (editor) => editor.isActive("italic"),
  },
  {
    label: "Code",
    icon: "m8 8-4 4 4 4M16 8l4 4-4 4",
    run: (editor) => editor.chain().focus().toggleCode().run(),
    isActive: (editor) => editor.isActive("code"),
  },
  {
    label: "Bulleted list",
    icon: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
    isActive: (editor) => editor.isActive("bulletList"),
  },
  {
    label: "Numbered list",
    icon: "M10 6h10M10 12h10M10 18h10M4 4.5 5.5 4v4M4 14.5c0-1.5 2.5-1.5 2.5 0 0 1.2-2.5 2-2.5 3.5h2.7",
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
    isActive: (editor) => editor.isActive("orderedList"),
  },
  {
    label: "Quote",
    icon: "M5 5v14M10 8h10M10 12h10M10 16h6",
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
    isActive: (editor) => editor.isActive("blockquote"),
  },
  {
    label: "Code block",
    icon: "M4 5h16v14H4zM10 10l-2 2 2 2M14 10l2 2-2 2",
    run: (editor) => editor.chain().focus().toggleCodeBlock().run(),
    isActive: (editor) => editor.isActive("codeBlock"),
  },
  {
    label: "Undo",
    icon: "M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3",
    run: (editor) => editor.chain().focus().undo().run(),
    isDisabled: (editor) => !editor.can().undo(),
  },
  {
    label: "Redo",
    icon: "m16 5 4 4-4 4M20 9H10a5 5 0 0 0 0 10h3",
    run: (editor) => editor.chain().focus().redo().run(),
    isDisabled: (editor) => !editor.can().redo(),
  },
];

const LINK_ICON =
  "M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5";

/** `editor` is null for a moment, until the browser has created it. */
export function Toolbar({
  editor,
  linkOpen,
  onLinkClick,
}: {
  editor: Editor | null;
  linkOpen: boolean;
  onLinkClick: () => void;
}) {
  // Redraws the buttons when the cursor moves, but only if one changed.
  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor && {
        active: tools.map((tool) => tool.isActive?.(editor)),
        disabled: tools.map((tool) => tool.isDisabled?.(editor) ?? false),
        link: editor.isActive("link"),
        canLink: !editor.isActive("codeBlock"),
      },
  });

  const buttons = tools.map((tool, index) => (
    <ToolButton
      key={tool.label}
      label={tool.label}
      icon={tool.icon}
      pressed={state ? state.active[index] : tool.isActive && false}
      disabled={!state || state.disabled[index]}
      onClick={() => editor && tool.run(editor)}
    />
  ));
  // Link sits with the other tools for words, after Code.
  buttons.splice(
    3,
    0,
    <ToolButton
      key="Link"
      label="Link"
      icon={LINK_ICON}
      pressed={linkOpen || (state?.link ?? false)}
      disabled={!state?.canLink}
      onClick={onLinkClick}
    />,
  );

  return (
    <div
      role="group"
      aria-label="Formatting"
      className="flex flex-wrap gap-0.5 border-b-2 border-soft px-2.5 py-1.5"
    >
      {buttons}
    </div>
  );
}

function ToolButton(props: {
  label: string;
  icon: string;
  pressed?: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const { label, icon, pressed, disabled, onClick } = props;
  return (
    <button
      type="button" // a button in a form submits it unless told otherwise
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`flex size-11 cursor-pointer items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40 ${
        pressed ? "bg-solid text-on-solid" : "enabled:hover:bg-soft"
      }`}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current stroke-[2.2]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
    </button>
  );
}
