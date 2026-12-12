"use client"; // searches while the user types

import { useEffect, useId, useRef, useState } from "react";
import type { Tag } from "@/lib/api/questions";
import { plural } from "@/lib/format";
import { MAX_TAGS } from "@/lib/post-limits";

const TYPING_PAUSE_MS = 200;

type Result = { search: string; tags: Tag[] } | { search: string; failed: true };

/** Sends the ID of every chosen tag under the name "tags". */
export function TagPicker(props: { defaultTags?: Tag[]; error?: string }) {
  const [chosen, setChosen] = useState<Tag[]>(props.defaultTags ?? []);
  // Choosing a tag fixes the mistake, so stop showing it.
  const error = chosen.length === 0 ? props.error : undefined;
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [result, setResult] = useState<Result>();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const full = chosen.length >= MAX_TAGS;
  const found = result && "tags" in result ? result.tags : [];
  const options = found.filter((tag) => !chosen.some(({ id }) => id === tag.id));
  const showList = open && !full && options.length > 0;

  // Ask the server once the user pauses. Typing again cancels the old request,
  // so a slow early answer can't replace a newer one.
  useEffect(() => {
    if (!open || full) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ search });
        const response = await fetch(`/api/tags?${query}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`replied ${response.status}`);
        setResult({ search, tags: await response.json() });
      } catch {
        if (!controller.signal.aborted) setResult({ search, failed: true });
      }
      setActive(0);
    }, TYPING_PAUSE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, open, full]);

  function choose(tag: Tag) {
    setChosen([...chosen, tag]);
    setSearch("");
    setActive(0);
  }

  function remove(tag: Tag) {
    setChosen(chosen.filter(({ id }) => id !== tag.id));
    input.current?.focus(); // the button that had the focus is gone
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault(); // never post the question from here
      if (showList) choose(options[active]);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!showList) return setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + options.length) % options.length);
    } else if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Backspace" && !search && chosen.length > 0) {
      remove(chosen[chosen.length - 1]);
    }
  }

  let status = "";
  if (full) status = `That's all ${MAX_TAGS} tags. Remove one to choose another.`;
  else if (open && result?.search === search) {
    if ("failed" in result) status = "Tags can't be loaded right now. Try again in a minute.";
    else if (options.length > 0) status = `${plural(options.length, "tag")} found.`;
    else status = search.trim() ? `No other tag matches “${search.trim()}”.` : "No tags to choose.";
  }

  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        Tags
      </label>
      <p id={`${id}-hint`} className="mt-0.5 mb-2 text-sm text-muted">
        Choose 1 to {MAX_TAGS} tags.
      </p>

      {chosen.length > 0 && (
        <ul aria-label="Chosen tags" className="mb-2 flex flex-wrap gap-2">
          {chosen.map((tag) => (
            <li
              key={tag.id}
              className="flex min-w-0 items-center rounded-full bg-soft pl-3.5 text-[0.9375rem] font-semibold"
            >
              <span className="truncate">{tag.name}</span>
              <button
                type="button"
                aria-label={`Remove ${tag.name}`}
                onClick={() => remove(tag)}
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-4 stroke-current stroke-[2.6]"
                  strokeLinecap="round"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
              <input type="hidden" name="tags" value={tag.id} />
            </li>
          ))}
        </ul>
      )}

      <input
        ref={input}
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        placeholder="Search tags"
        value={search}
        readOnly={full}
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${id}-${options[active].id}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        onChange={(event) => {
          setSearch(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={`h-12 w-full rounded-full border-2 bg-surface px-4.5 placeholder:text-muted ${
          error ? "border-accent" : "border-border"
        }`}
      />

      {showList && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Matching tags"
          className="mt-2 max-h-72 overflow-y-auto rounded-card border-2 border-border bg-surface py-2"
          // Keeps the cursor in the search box while the mouse is used.
          onMouseDown={(event) => event.preventDefault()}
        >
          {options.map((tag, index) => (
            <li
              key={tag.id}
              id={`${id}-${tag.id}`}
              ref={(item) => {
                if (index === active) item?.scrollIntoView({ block: "nearest" });
              }}
              role="option"
              aria-selected={index === active}
              onMouseMove={() => setActive(index)}
              onClick={() => choose(tag)}
              className={`cursor-pointer px-4.5 py-2.5 wrap-anywhere ${
                index === active ? "bg-soft" : ""
              }`}
            >
              <span className="font-semibold">{tag.name}</span>
              <span
                className={`line-clamp-2 text-sm ${index === active ? "" : "text-muted"}`}
              >
                {tag.description}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Screen readers announce changes here. When the list is visible,
          the text is only for them. */}
      <p
        role="status"
        className={showList ? "sr-only" : "mt-1.5 text-sm text-muted empty:hidden"}
      >
        {status}
      </p>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 text-[0.9375rem] font-medium text-accent"
        >
          {error}
        </p>
      )}
    </div>
  );
}
