"use client"; // holds what the user typed while the server checks it

import {
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { callServer } from "@/components/forms/call-server";
import { FormProblem } from "@/components/forms/form-problem";
import { Message } from "@/components/message";
import { buttonStyles } from "@/components/ui/button";
import type { ProfileState } from "@/lib/actions/profile";

type Props = {
  title: string;
  intro: string;
  button: string;
  /** Shown after saving. */
  saved: { title: string; text: string };
  action: (form: FormData) => Promise<ProfileState>;
  /** Keeps unsaved text when the visitor leaves and comes back. */
  keepsDraft?: boolean;
  children: (state: ProfileState) => React.ReactNode;
};

/** One card of the edit page. Each has its own errors and save button. */
export function ProfileForm(props: Props) {
  const { keepsDraft = false } = props;
  const [key, setKey] = useState(0);
  const isDraft = useRef(keepsDraft);

  // Next.js hides a page after leaving it, but keeps what is in it. A new key
  // empties the form, so passwords and "saved" messages don't stay behind.
  useLayoutEffect(
    () => () => {
      if (isDraft.current) return;
      isDraft.current = keepsDraft;
      setKey((key) => key + 1);
    },
    [keepsDraft],
  );

  return (
    <Card
      key={key}
      {...props}
      onDraft={(unsaved) => {
        isDraft.current = keepsDraft && unsaved;
      }}
    />
  );
}

function Card(props: Props & { onDraft: (unsaved: boolean) => void }) {
  const { title, intro, button, saved, action, keepsDraft, children, onDraft } =
    props;
  const card = useRef<HTMLElement>(null);
  const [edited, setEdited] = useState(false); // since the last save

  async function submit(_previous: ProfileState, data: FormData) {
    const result = await callServer(() => action(data));
    const state: ProfileState = {
      errors: {},
      ...result,
      // React empties a form after its action, so the text goes back in.
      values: { ...typedText(data), ...("values" in result && result.values) },
    };
    onDraft(!state.done);
    if (state.done) setEdited(false);
    return state;
  }

  const [state, formAction, pending] = useActionState(submit, { errors: {} });

  // Take the cursor to the first mistake, or the card's message into view.
  useEffect(() => {
    const mistake = card.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (mistake) mistake.focus();
    else if (state.done || state.message || state.loggedOut) {
      card.current?.scrollIntoView();
    }
  }, [state]);

  return (
    <section
      ref={card}
      className="scroll-mt-4 rounded-card rounded-bl-sm bg-surface p-4 sm:p-6"
    >
      <h2 className="text-[1.375rem] leading-tight font-semibold sm:text-[1.625rem]">
        {title}
      </h2>
      <p className="mt-1 text-muted">{intro}</p>
      {/* noValidate: the server checks everything, as in the login form. */}
      <form
        action={formAction}
        onInput={() => {
          onDraft(true);
          setEdited(true);
        }}
        noValidate
        className="mt-5 flex flex-col gap-5"
      >
        {state.done && !edited && (
          <Message tone="success" title={saved.title}>
            {saved.text}
          </Message>
        )}
        <FormProblem state={state} title="Not saved." keepsText={keepsDraft} />
        {children(state)}
        <div className="flex">
          <button
            type="submit"
            disabled={pending}
            className={`${buttonStyles("accent")} min-h-12 px-7 max-sm:flex-1`}
          >
            {pending ? "Saving…" : button}
          </button>
        </div>
      </form>
    </section>
  );
}

/** Everything typed except passwords, which are never kept. */
function typedText(data: FormData) {
  const values: Record<string, string> = {};
  for (const [name, value] of data) {
    const isPassword = name.includes("password") || name === "confirm";
    if (typeof value === "string" && !isPassword) values[name] = value;
  }
  return values;
}
