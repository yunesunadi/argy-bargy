import Link from "next/link";
import type { ChangeState } from "@/lib/actions/change";

/** Why a small button didn't work, on its own line below the buttons. */
export function SmallProblem({
  state,
  title,
}: {
  state: ChangeState;
  /** What didn't happen, such as "Your vote wasn't saved." */
  title: string;
}) {
  if (!state.message && !state.loggedOut) return null;
  return (
    <p
      role="alert"
      className="order-last basis-full text-[0.9375rem] font-medium text-accent"
    >
      {title}{" "}
      {state.loggedOut ? (
        <>
          You&apos;re logged out.{" "}
          <Link href="/login" target="_blank" className="underline">
            Log in in a new tab
          </Link>
          , then try again.
        </>
      ) : (
        state.message
      )}
    </p>
  );
}
