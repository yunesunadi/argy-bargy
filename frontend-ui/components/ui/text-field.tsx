import { useId } from "react";

type Props = Omit<React.ComponentProps<"input">, "id" | "className"> & {
  name: string;
  label: string;
  hint?: string;
  error?: string;
};

/** A labelled input. An error replaces the hint below it. */
export function TextField({ name, label, hint, error, ...input }: Props) {
  const note = error ?? hint;
  // Next.js keeps recent pages hidden in the document, so an ID such as "email"
  // could exist twice. useId makes a different one for every field.
  const id = useId();
  const noteId = `${id}-note`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <input
        {...input}
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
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
