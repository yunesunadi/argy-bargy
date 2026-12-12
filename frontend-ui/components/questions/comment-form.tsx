"use client"; // holds what the user typed while the server checks it

import { startTransition, useActionState, useId, useState } from "react";
import { callServer } from "@/components/forms/call-server";
import { FormProblem } from "@/components/forms/form-problem";
import { buttonStyles } from "@/components/ui/button";
import type { ChangeState } from "@/lib/actions/change";
import { addComment } from "@/lib/actions/comments";
import type { Entity } from "@/lib/api/interactions";
import { MAX_COMMENT } from "@/lib/post-limits";

export function CommentForm(props: {
  entity: Entity;
  postId: number;
  onClose: () => void;
}) {
  const { entity, postId, onClose } = props;
  // React empties a form after its action, even after a mistake. Keeping the
  // text in state prevents that.
  const [text, setText] = useState("");
  const id = useId();

  async function submit(_previous: ChangeState, form: FormData) {
    const state: ChangeState = await callServer(() =>
      addComment(entity, postId, form),
    );
    if (state.done) startTransition(onClose);
    return state;
  }
  const [state, action, pending] = useActionState(submit, {});

  return (
    <form action={action} className="mt-4 flex flex-col gap-3">
      <FormProblem state={state} title="Not posted." keepsText />
      <div>
        <label htmlFor={id} className="block font-semibold">
          Your comment
        </label>
        <p id={`${id}-hint`} className="mt-0.5 mb-2 text-sm text-muted">
          Plain text, up to {MAX_COMMENT.toLocaleString("en")} characters.
        </p>
        <textarea
          id={id}
          name="body"
          rows={3}
          autoFocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? `${id}-hint ${id}-error` : `${id}-hint`}
          className={`block w-full rounded-card border-2 bg-surface px-4.5 py-3 ${
            state.error ? "border-accent" : "border-border"
          }`}
        />
        {state.error && (
          <p
            id={`${id}-error`}
            role="alert"
            className="mt-1.5 text-[0.9375rem] font-medium text-accent"
          >
            {state.error}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={buttonStyles("solid")}>
          {pending ? "Posting…" : "Post comment"}
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className={buttonStyles("outline")}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
