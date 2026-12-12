"use client"; // holds what the user typed while the server checks it

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { EditorField } from "@/components/editor/editor-field";
import { Message } from "@/components/message";
import { buttonStyles } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { askQuestion, type AskState } from "@/lib/actions/questions";
import { TagPicker } from "./tag-picker";

export function AskForm() {
  // Next.js keeps this page after leaving it. A new key makes a new, empty
  // form, so the posted question isn't still there the next time.
  const [formNumber, setFormNumber] = useState(0);
  const router = useRouter();

  return (
    <Fields
      key={formNumber}
      onPosted={(path) => {
        setFormNumber(formNumber + 1);
        router.push(path);
      }}
    />
  );
}

function Fields({ onPosted }: { onPosted: (path: string) => void }) {
  const form = useRef<HTMLFormElement>(null);

  async function submit(previous: AskState, data: FormData): Promise<AskState> {
    try {
      const state = await askQuestion(previous, data);
      const { postedTo } = state;
      if (postedTo) startTransition(() => onPosted(postedTo));
      return state;
    } catch (error) {
      unstable_rethrow(error);
      // Our server never answered. Without this, the error page would replace
      // the form and everything typed in it.
      return {
        message:
          "We couldn't reach the server. Your text is still here, so check your connection and try again.",
        errors: {},
        title: String(data.get("title") ?? ""),
      };
    }
  }

  const [state, action, pending] = useActionState(submit, { errors: {} });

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
      {state.loggedOut ? (
        <div className="mb-4">
          <Message tone="error" title="You're logged out.">
            Your text is still here.{" "}
            <Link
              href="/login"
              target="_blank"
              className="font-semibold text-link underline"
            >
              Log in in a new tab
            </Link>
            , then come back and post.
          </Message>
        </div>
      ) : (
        state.message && (
          <div className="mb-4">
            <Message tone="error" title="Not posted.">
              {state.message}
            </Message>
          </div>
        )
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
        />
        <TagPicker error={state.errors.tags} />
        <button
          type="submit"
          disabled={pending}
          className={`${buttonStyles("accent")} min-h-12 px-7 sm:self-start`}
        >
          {pending ? "Posting…" : "Post question"}
        </button>
      </form>
    </>
  );
}
