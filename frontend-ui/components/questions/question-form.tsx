"use client"; // holds what the user typed while the server checks it

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { EditorField } from "@/components/editor/editor-field";
import { callServer } from "@/components/forms/call-server";
import { FormProblem } from "@/components/forms/form-problem";
import { buttonStyles } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { type QuestionState, saveQuestion } from "@/lib/actions/questions";
import type { Question } from "@/lib/api/questions";
import { TagPicker } from "./tag-picker";

/** Asks a new question, or edits the one that is given. */
export function QuestionForm({ question }: { question?: Question }) {
  // Next.js keeps this page after leaving it. A new key makes a fresh form, so
  // the posted or cancelled text isn't still there the next time.
  const [formNumber, setFormNumber] = useState(0);
  const router = useRouter();
  const reset = () => setFormNumber(formNumber + 1);

  return (
    <Fields
      key={formNumber}
      question={question}
      onCancel={reset}
      onSaved={(path) => {
        reset();
        router.push(path);
      }}
    />
  );
}

function Fields(props: {
  question?: Question;
  onCancel: () => void;
  onSaved: (path: string) => void;
}) {
  const { question, onCancel, onSaved } = props;
  const form = useRef<HTMLFormElement>(null);

  async function submit(
    _previous: QuestionState,
    data: FormData,
  ): Promise<QuestionState> {
    const result = await callServer(() => saveQuestion(question?.id, data));
    const state: QuestionState = {
      errors: {},
      title: String(data.get("title") ?? ""),
      ...result,
    };
    const { savedTo } = state;
    if (savedTo) startTransition(() => onSaved(savedTo));
    return state;
  }

  const [state, action, pending] = useActionState(submit, {
    errors: {},
    title: question?.title,
  });

  // After a failed submit, take the cursor to the first mistake. Without one,
  // go up to the message.
  useEffect(() => {
    if (!state.message && !state.loggedOut) return;
    const mistake = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (mistake) mistake.focus();
    else window.scrollTo({ top: 0 });
  }, [state]);

  return (
    <>
      {(state.message || state.loggedOut) && (
        <div className="mb-4">
          <FormProblem
            state={state}
            title={question ? "Not saved." : "Not posted."}
            keepsText
          />
        </div>
      )}
      {/* noValidate: the server checks everything, as in the login form. */}
      <form
        ref={form}
        action={action}
        noValidate
        className="flex flex-col gap-6 rounded-card rounded-bl-sm bg-surface p-4 sm:p-6"
      >
        <TextField
          label="Title"
          name="title"
          autoComplete="off"
          hint="Ask it the way you would ask another person."
          hintAbove
          defaultValue={state.title}
          error={state.errors.title}
        />
        <EditorField
          label="Details"
          name="body"
          hint="Include what you tried, and any code or error messages."
          error={state.errors.body}
          defaultValue={question?.body}
        />
        <TagPicker defaultTags={question?.tags} error={state.errors.tags} />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pending}
            className={`${buttonStyles("accent")} min-h-12 px-7 max-sm:flex-1`}
          >
            {question
              ? pending ? "Saving…" : "Save question"
              : pending ? "Posting…" : "Post question"}
          </button>
          {question && (
            <Link
              href={`/questions/${question.id}`}
              onNavigate={onCancel}
              className={`${buttonStyles("outline")} min-h-12 px-7`}
            >
              Cancel
            </Link>
          )}
        </div>
      </form>
    </>
  );
}

export function QuestionFormSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div
        aria-hidden
        className="h-[620px] rounded-card rounded-bl-sm bg-surface motion-safe:animate-pulse"
      />
    </div>
  );
}
