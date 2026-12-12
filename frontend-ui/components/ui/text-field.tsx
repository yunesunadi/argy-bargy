import { useId } from "react";

type Props = Omit<React.ComponentProps<"input">, "id" | "className"> & {
  name: string;
  label: string;
  hint?: string;
  /** Shows the hint above the box, where an error doesn't replace it. */
  hintAbove?: boolean;
  error?: string;
};

/** A labelled input. An error replaces the hint, unless that is above it. */
export function TextField(props: Props) {
  const { name, label, hint, hintAbove, error, ...input } = props;
  const note = error ?? (hintAbove ? undefined : hint);
  // Next.js keeps recent pages hidden in the document, so an ID such as "email"
  // could exist twice. useId makes a different one for every field.
  const id = useId();
  const noteId = `${id}-note`;
  const hintId = `${id}-hint`;
  const describedBy = [hintAbove && hintId, note && noteId].filter(Boolean);

  return (
    <div>
      <label htmlFor={id} className={`block font-semibold ${hintAbove ? "" : "mb-1.5"}`}>
        {label}
      </label>
      {hintAbove && (
        <p id={hintId} className="mt-0.5 mb-2 text-sm text-muted">
          {hint}
        </p>
      )}
      <input
        {...input}
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy.join(" ") || undefined}
        className={`h-12 w-full rounded-full border-2 bg-surface px-4.5 placeholder:text-muted ${
          error ? "border-accent" : "border-border"
        }`}
      />
      {note && (
        <p
          id={noteId}
          className={`mt-1.5 ${
            error ? "text-[0.9375rem] font-medium text-accent" : "text-sm text-muted"
          }`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
