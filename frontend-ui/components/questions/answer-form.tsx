"use client"; // holds what the user typed while the server checks it

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { EditorField } from "@/components/editor/editor-field";
import { callServer } from "@/components/forms/call-server";
import { FormProblem } from "@/components/forms/form-problem";
import { buttonStyles } from "@/components/ui/button";
import { type AnswerState, postAnswer, saveAnswer } from "@/lib/actions/answers";

/** The box at the bottom of the question page. */
export function NewAnswer({ questionId }: { questionId: number }) {
  // A new key makes a new, empty form after posting.
  const [formNumber, setFormNumber] = useState(0);
  const [postedId, setPostedId] = useState<number>();
  const shownId = useRef<number>(undefined);

  // Answers are sorted by score, so the new one can be anywhere in the list.
  useEffect(() => {
    if (postedId === undefined || shownId.current === postedId) return;
    shownId.current = postedId;
    const answer = document.getElementById(`answer-${postedId}`);
    answer?.focus({ preventScroll: true });
    answer?.scrollIntoView({ block: "center" });
  }, [postedId]);

  return (
    <div className="rounded-card rounded-bl-sm bg-surface p-4 sm:p-6">
      <AnswerForm
        key={formNumber}
        action={(form) => postAnswer(questionId, form)}
        label="Make your case"
        hint="Say why it works, and include any code."
        problem="Not posted."
        button="Post answer"
        pendingButton="Posting…"
        onDone={({ answerId }) => {
          setFormNumber(formNumber + 1);
          setPostedId(answerId);
        }}
      />
    </div>
  );
}

/** Takes the place of an answer while its author edits it. */
export function EditAnswer(props: {
  answerId: number;
  markdown: string;
  onClose: () => void;
}) {
  const { answerId, markdown, onClose } = props;
  return (
    <AnswerForm
      action={(form) => saveAnswer(answerId, form)}
      label="Edit your answer"
      hint="Everyone sees the new version as soon as you save."
      problem="Not saved."
      button="Save answer"
      pendingButton="Saving…"
      markdown={markdown}
      onDone={onClose}
      onCancel={onClose}
    />
  );
}

function AnswerForm(props: {
  action: (form: FormData) => Promise<AnswerState>;
  label: string;
  hint: string;
  problem: string;
  button: string;
  pendingButton: string;
  /** The answer as it is now. Left out for a new one. */
  markdown?: string;
  onDone: (state: AnswerState) => void;
  onCancel?: () => void;
}) {
  const { markdown, onDone, onCancel } = props;

  async function submit(_previous: AnswerState, form: FormData) {
    const state: AnswerState = await callServer(() => props.action(form));
    // React needs startTransition again after an await. This makes the form
    // close in the same moment as the new version of the page appears.
    if (state.done) startTransition(() => onDone(state));
    return state;
  }
  const [state, action, pending] = useActionState(submit, {});

  return (
    <form action={action} className="flex flex-col gap-5">
      <FormProblem state={state} title={props.problem} keepsText />
      <EditorField
        label={props.label}
        name="body"
        hint={props.hint}
        error={state.error}
        defaultValue={markdown}
        autoFocus={markdown !== undefined}
      />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={buttonStyles("accent")}>
          {pending ? props.pendingButton : props.button}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className={buttonStyles("outline")}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
