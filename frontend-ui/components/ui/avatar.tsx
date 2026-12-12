import { initials } from "@/lib/format";

/** Decorative: always show or label the name nearby. Pass a display class. */
export function Avatar({
  name,
  className = "flex",
}: {
  name?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`size-9 shrink-0 items-center justify-center rounded-full bg-solid text-[0.8125rem] font-semibold text-on-solid ${className}`}
    >
      {initials(name)}
    </span>
  );
}
