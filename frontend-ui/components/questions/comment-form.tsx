"use client"; // holds what the user typed while the server checks it

import { startTransition, useActionState, useState } from "react";
import { callServer } from "@/components/forms/call-server";
import { FormProblem } from "@/components/forms/form-problem";
import { buttonStyles } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-field";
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
      <TextAreaField
        label="Your comment"
        name="body"
        hint={`Plain text, up to ${MAX_COMMENT.toLocaleString("en")} characters.`}
        hintAbove
        rows={3}
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={state.error}
      />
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
