import { type RefObject, useEffect } from "react";

/**
 * After a failed submit, takes the cursor to the first mistake. Without one,
 * goes up to the message. `state` must be a new object after every submit.
 */
export function useShowProblem(
  form: RefObject<HTMLFormElement | null>,
  state: { message?: string; loggedOut?: boolean },
) {
  useEffect(() => {
    if (!state.message && !state.loggedOut) return;
    const mistake = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (mistake) mistake.focus();
    else window.scrollTo({ top: 0 });
  }, [form, state]);
}
