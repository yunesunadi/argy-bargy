"use client"; // useActionState and the focus effect need the browser

import { useActionState, useEffect, useRef } from "react";
import { Message } from "@/components/message";
import { TextField } from "@/components/ui/text-field";
import { buttonStyles } from "@/components/ui/button";
import { logIn, register, type AuthState } from "@/lib/actions/auth";

const initialState: AuthState = { errors: {}, values: {} };

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(logIn, initialState);
  return (
    <AuthForm
      state={state}
      action={action}
      pending={pending}
      next={next}
      failure="Not logged in."
      button={pending ? "Logging in…" : "Log in"}
    >
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values.email}
        error={state.errors.email}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.errors.password}
      />
    </AuthForm>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(register, initialState);
  return (
    <AuthForm
      state={state}
      action={action}
      pending={pending}
      next={next}
      failure="Account not created."
      button={pending ? "Creating account…" : "Create account"}
    >
      <TextField
        label="Name"
        name="name"
        autoComplete="name"
        hint="Shown next to your questions and answers."
        defaultValue={state.values.name}
        error={state.errors.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values.email}
        error={state.errors.email}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={state.errors.password}
      />
      <TextField
        label="Confirm password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={state.errors.confirm}
      />
    </AuthForm>
  );
}

/** The card, hidden return address, message and button both forms share. */
function AuthForm(props: {
  state: AuthState;
  action: (form: FormData) => void;
  pending: boolean;
  next: string;
  failure: string;
  button: string;
  children: React.ReactNode;
}) {
  const { state, action, pending, next, failure, button, children } = props;
  const form = useRef<HTMLFormElement>(null);

  // After a failed submit, take the cursor to the first mistake.
  useEffect(() => {
    form.current
      ?.querySelector<HTMLInputElement>("[aria-invalid=true]")
      ?.focus();
  }, [state]);

  return (
    <>
      {state.message && (
        <div className="mb-4">
          <Message tone="error" title={failure}>
            {state.message}
          </Message>
        </div>
      )}
      {/* noValidate: the server checks everything, so errors look the same
          everywhere instead of using each browser's own pop-ups. */}
      <form
        ref={form}
        action={action}
        noValidate
        className="flex flex-col gap-4.5 rounded-card rounded-bl-sm bg-surface p-6"
      >
        <input type="hidden" name="next" value={next} />
        {children}
        <button
          type="submit"
          disabled={pending}
          className={`${buttonStyles("accent")} mt-1 min-h-12`}
        >
          {button}
        </button>
      </form>
    </>
  );
}
