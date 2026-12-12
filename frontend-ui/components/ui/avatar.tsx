import { initials } from "@/lib/format";

const sizes = {
  small: "size-9 text-[0.8125rem]",
  medium: "size-12 text-[1.0625rem]",
  large: "size-18 text-[1.625rem]",
};

/** Decorative: always show or label the name nearby. Pass a display class. */
export function Avatar({
  name,
  size = "small",
  className = "flex",
}: {
  name?: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`shrink-0 items-center justify-center rounded-full bg-solid font-semibold text-on-solid ${sizes[size]} ${className}`}
    >
      {initials(name)}
    </span>
  );
}
