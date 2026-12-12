import { useId } from "react";

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  /** Shows the hint above the box, where an error doesn't replace it. */
  hintAbove?: boolean;
  error?: React.ReactNode;
};
type Props<Tag extends "input" | "textarea"> = FieldProps &
  Omit<React.ComponentProps<Tag>, "id" | "className" | keyof FieldProps>;

/** A labelled input. An error replaces the hint, unless that is above it. */
export function TextField(props: Props<"input">) {
  const { label, hint, hintAbove, error, ...input } = props;
  return (
    <Field {...{ label, hint, hintAbove, error }}>
      {(box, border) => (
        <input
          {...input}
          {...box}
          className={`h-12 w-full rounded-full border-2 bg-surface px-4.5 placeholder:text-muted ${border}`}
        />
      )}
    </Field>
  );
}

/** Like TextField, for text of several lines. */
export function TextAreaField(props: Props<"textarea">) {
  const { label, hint, hintAbove, error, ...textarea } = props;
  return (
    <Field {...{ label, hint, hintAbove, error }}>
      {(box, border) => (
        <textarea
          {...textarea}
          {...box}
          className={`block w-full rounded-card border-2 bg-surface px-4.5 py-3 ${border}`}
        />
      )}
    </Field>
  );
}

/** The label, hint and error around a box, and what connects them to it. */
function Field(
  props: Omit<FieldProps, "name"> & {
    children: (
      box: {
        id: string;
        "aria-invalid"?: true;
        "aria-describedby"?: string;
      },
      border: string,
    ) => React.ReactNode;
  },
) {
  const { label, hint, hintAbove, error, children } = props;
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
      {children(
        {
          id,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy.join(" ") || undefined,
        },
        error ? "border-accent" : "border-border",
      )}
      {note && (
        <p
          id={noteId}
          role={error ? "alert" : undefined}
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
