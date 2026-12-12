"use client";

import { useEffect, useRef } from "react";

export function SearchInput({ value }: { value: string }) {
  const input = useRef<HTMLInputElement>(null);

  // Keep the box in step with the URL, for example after the Back button.
  useEffect(() => {
    if (input.current) input.current.value = value;
  }, [value]);

  return (
    <input
      ref={input}
      type="search"
      name="search"
      defaultValue={value}
      aria-label="Search questions by title"
      placeholder="Search by title"
      className="h-12 w-full rounded-full border-2 border-border bg-surface pr-12 pl-5 placeholder:text-muted"
    />
  );
}
