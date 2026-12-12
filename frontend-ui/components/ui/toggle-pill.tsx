type Props = {
  /** Read out before the number, such as "Vote". */
  purpose: string;
  count: number;
  word: string;
  /** The path of a 24 by 24 icon. */
  icon: string;
  /** Fills the icon in as well when the button is on. */
  fillIcon?: boolean;
  pressed: boolean;
  onClick: () => void;
};

/** A number that is also an on/off button. It is filled in when on. */
export function TogglePill(props: Props) {
  const { purpose, count, word, icon, fillIcon, pressed, onClick } = props;
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 pr-4 pl-3 text-[0.9375rem] whitespace-nowrap ${
        pressed
          ? "border-(--solid) bg-solid text-on-solid"
          : "border-border bg-surface text-ink"
      }`}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className={`size-4.5 stroke-current stroke-[2.4] ${
          fillIcon && pressed ? "fill-current" : "fill-none"
        }`}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
      <span>
        <span className="sr-only">{purpose}: </span>
        <strong className="font-semibold">{count}</strong> {word}
      </span>
    </button>
  );
}
