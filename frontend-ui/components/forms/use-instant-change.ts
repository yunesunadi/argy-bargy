import { startTransition, useOptimistic, useState } from "react";
import type { ChangeState } from "@/lib/actions/change";
import { callServer } from "./call-server";

/**
 * Shows a change at once, while the server is still saving it.
 *
 * `fromServer` must be an object: each new version of the page brings a new
 * one, and that is how we notice that it is newer than what we remember.
 */
export function useInstantChange<Value extends object>(fromServer: Value) {
  // What the server agreed to after it made this page.
  const [saved, setSaved] = useState<{ page: Value; value: Value }>();
  const real = saved?.page === fromServer ? saved.value : fromServer;

  // `shown` is our guess while a change is being saved, and `real` otherwise.
  // When saving fails we do nothing: the guess ends and `real` is back.
  const [shown, showGuess] = useOptimistic(real);
  const [problem, setProblem] = useState<ChangeState>({});

  function change(guess: Value, save: () => Promise<ChangeState>) {
    setProblem({});
    startTransition(async () => {
      showGuess(guess);
      const state: ChangeState = await callServer(save);
      // React needs startTransition again after an await.
      startTransition(() => {
        if (state.done) setSaved({ page: fromServer, value: guess });
        else setProblem(state);
      });
    });
  }

  return { shown, problem, change };
}
