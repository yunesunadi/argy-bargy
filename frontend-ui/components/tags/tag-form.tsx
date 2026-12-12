"use client"; // holds what the user typed while the server checks it

import Link from "next/link";
import { startTransition, useActionState, useRef } from "react";
import { callServer } from "@/components/forms/call-server";
import { FormProblem } from "@/components/forms/form-problem";
import { useFreshForm } from "@/components/forms/use-fresh-form";
import { useShowProblem } from "@/components/forms/use-show-problem";
import { buttonStyles } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/text-field";
import { saveTag, type TagState } from "@/lib/actions/tags";
import type { Tag } from "@/lib/api/tags";
import { MAX_TAG_DESCRIPTION } from "@/lib/post-limits";

type State = TagState & { name?: string; description?: string };

/** Creates a tag, or edits the description of the one that is given. */
export function TagForm({ tag }: { tag?: Tag }) {
  const { key, reset, leaveTo } = useFreshForm();
  return <Fields key={key} tag={tag} onCancel={reset} onSaved={leaveTo} />;
}

function Fields(props: {
  tag?: Tag;
  onCancel: () => void;
  onSaved: (path: string) => void;
}) {
  const { tag, onCancel, onSaved } = props;
  const form = useRef<HTMLFormElement>(null);

  async function submit(_previous: State, data: FormData): Promise<State> {
    const result = await callServer(() => saveTag(tag?.id, data));
    const state: State = {
      errors: {},
      // React empties a form after its action, so the text goes back in.
      name: String(data.get("name") ?? ""),
      description: String(data.get("description") ?? ""),
      ...result,
    };
    const { savedTo } = state;
    if (savedTo) startTransition(() => onSaved(savedTo));
    return state;
  }

  const [state, action, pending] = useActionState<State, FormData>(submit, {
    errors: {},
    description: tag?.description,
  });
  useShowProblem(form, state);

  return (
    <>
      {(state.message || state.loggedOut) && (
        <div className="mb-4">
          <FormProblem
            state={state}
            title={tag ? "Not saved." : "Not created."}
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
        {!tag && (
          <TextField
            label="Name"
            name="name"
            autoComplete="off"
            autoCapitalize="none"
            hint="Short and lowercase, like machine-learning. You can't change it later."
            hintAbove
            defaultValue={state.name}
            error={
              state.errors.name && (
                <>
                  {state.errors.name}{" "}
                  {state.existing && (
                    <Link
                      href={`/tags/${state.existing.id}`}
                      className="font-semibold text-link underline"
                    >
                      See {state.existing.name}
                    </Link>
                  )}
                </>
              )
            }
          />
        )}
        <TextAreaField
          label="Description"
          name="description"
          rows={4}
          hint={`Say what belongs under this tag. Up to ${MAX_TAG_DESCRIPTION} characters.`}
          hintAbove
          defaultValue={state.description}
          error={state.errors.description}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pending}
            className={`${buttonStyles("accent")} min-h-12 px-7 max-sm:flex-1`}
          >
            {tag
              ? pending ? "Saving…" : "Save description"
              : pending ? "Creating…" : "Create tag"}
          </button>
          <Link
            href={tag ? `/tags/${tag.id}` : "/tags"}
            onNavigate={onCancel}
            className={`${buttonStyles("outline")} min-h-12 px-7`}
          >
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}

export function TagFormSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div
        aria-hidden
        className="h-80 rounded-card rounded-bl-sm bg-surface motion-safe:animate-pulse"
      />
    </div>
  );
}
