"use client"; // opens a dialog

import { useActionState, useId, useLayoutEffect, useRef } from "react";
import { buttonStyles, textButtonStyles } from "@/components/ui/button";
import type { ChangeState } from "@/lib/actions/change";
import { callServer } from "./call-server";
import { FormProblem } from "./form-problem";

type Props = {
  /** What gets deleted: "question", "answer" or "comment". */
  thing: string;
  /** What else disappears with it. */
  warning: string;
  /** A Server Action that already knows which row to delete. */
  action: () => Promise<ChangeState>;
  /** Shows only "Delete", for places with little room. */
  short?: boolean;
};

/** Asks before deleting. The item disappears when the page refreshes. */
export function DeleteButton({ thing, warning, action, short }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [state, submit, pending] = useActionState<ChangeState>(
    () => callServer(action),
    {},
  );

  // Next.js keeps recent pages hidden. Close the dialog when that happens, so
  // it isn't still open when the visitor comes back.
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label={short ? `Delete your ${thing}` : undefined}
        onClick={() => {
          dialog.current?.showModal();
          cancel.current?.focus(); // pressing Enter twice must not delete
        }}
        className={`${textButtonStyles("accent")} ${short ? "min-h-7" : "min-h-11"}`}
      >
        {short ? "Delete" : `Delete ${thing}`}
      </button>
      {/* showModal() keeps the focus inside and lets Escape close it. */}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-[460px] rounded-card rounded-bl-sm bg-surface p-6 text-base whitespace-normal text-ink backdrop:bg-scrim"
      >
        <h2 id={titleId} className="mb-2 text-2xl leading-tight font-semibold">
          Delete this {thing}?
        </h2>
        <p className="mb-5">{warning} You can&apos;t undo this.</p>
        {(state.message || state.loggedOut) && (
          <div className="mb-5">
            <FormProblem state={state} title="Not deleted." />
          </div>
        )}
        <form action={submit} className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pending}
            className={buttonStyles("accent")}
          >
            {pending ? "Deleting…" : `Delete ${thing}`}
          </button>
          <button
            ref={cancel}
            type="button"
            onClick={() => dialog.current?.close()}
            className={buttonStyles("outline")}
          >
            Cancel
          </button>
        </form>
      </dialog>
    </>
  );
}
