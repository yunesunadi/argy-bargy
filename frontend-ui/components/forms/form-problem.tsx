import Link from "next/link";
import { Message } from "@/components/message";

type Props = {
  state: { message?: string; loggedOut?: boolean };
  /** What didn't happen, such as "Not posted." */
  title: string;
  /** Says that the text wasn't lost. Leave out when there is no text. */
  keepsText?: boolean;
};

/** Why a change failed, or nothing when there was no problem. */
export function FormProblem({ state, title, keepsText }: Props) {
  const kept = keepsText && "Your text is still here. ";
  if (state.loggedOut) {
    return (
      <Message tone="error" title="You're logged out.">
        {kept}
        <Link
          href="/login"
          target="_blank"
          className="font-semibold text-link underline"
        >
          Log in in a new tab
        </Link>
        , then come back and try again.
      </Message>
    );
  }
  if (!state.message) return null;
  return (
    <Message tone="error" title={title}>
      {state.message} {kept}
    </Message>
  );
}
