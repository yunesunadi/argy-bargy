const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 font-semibold disabled:cursor-not-allowed disabled:opacity-55";

const variants = {
  accent: "bg-accent text-on-accent",
  solid: "bg-solid text-on-solid",
  outline: "border-2 border-border bg-surface text-ink",
};

/** Classes for anything that should look like a button: <button> or <Link>. */
export function buttonStyles(variant: keyof typeof variants) {
  return `${base} ${variants[variant]}`;
}
