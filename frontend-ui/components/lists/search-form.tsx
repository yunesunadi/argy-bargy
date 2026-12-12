import Form from "next/form";
import { SearchInput } from "./search-input";

/** Submitting adds ?search=… to the URL; the page reads it on the server. */
export function SearchForm({
  action,
  value,
  label,
  placeholder,
}: {
  action: string;
  value: string;
  label: string;
  placeholder: string;
}) {
  return (
    <Form action={action} role="search" className="relative min-w-0 flex-[1_1_260px]">
      <SearchInput value={value} label={label} placeholder={placeholder} />
      <button
        type="submit"
        aria-label="Search"
        className="absolute top-0 right-0 flex size-12 cursor-pointer items-center justify-center rounded-full"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="size-5 fill-none stroke-current stroke-[2.5]"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      </button>
    </Form>
  );
}
