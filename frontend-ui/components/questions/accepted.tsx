"use client"; // reacts to clicks before the server has answered

import { createContext, useContext, useState } from "react";
import { SmallProblem } from "@/components/forms/small-problem";
import { useInstantChange } from "@/components/forms/use-instant-change";
import { textButtonStyles } from "@/components/ui/button";
import { setAccepted } from "@/lib/actions/answers";
import type { ChangeState } from "@/lib/actions/change";

type Accepted = { answerId: number | null };

// Accepting one answer changes two cards: one gets the badge, another loses it.
// So the list remembers which answer is accepted, and every card asks the list.
const AcceptedContext = createContext<{
  acceptedId: number | null;
  problem: ChangeState;
  /** Whose button was used last, so a problem shows on that card only. */
  clickedId?: number;
  toggle: (answerId: number) => void;
} | null>(null);

/** The list of answers. */
export function AcceptedAnswer(props: {
  accepted: Accepted;
  children: React.ReactNode;
}) {
  const { shown, problem, change } = useInstantChange(props.accepted);
  const [clickedId, setClickedId] = useState<number>();
  const acceptedId = shown.answerId;

  function toggle(answerId: number) {
    const accept = answerId !== acceptedId;
    setClickedId(answerId);
    change({ answerId: accept ? answerId : null }, () =>
      setAccepted(answerId, accept),
    );
  }

  return (
    <AcceptedContext value={{ acceptedId, problem, clickedId, toggle }}>
      <div className="flex flex-col gap-3">{props.children}</div>
    </AcceptedContext>
  );
}

/** The white card around a post. `answerId` is left out for a question. */
export function Bubble(props: { answerId?: number; children: React.ReactNode }) {
  const list = useContext(AcceptedContext);
  const accepted =
    props.answerId !== undefined && list?.acceptedId === props.answerId;

  return (
    <div
      className={`min-w-0 flex-1 rounded-card rounded-bl-sm bg-surface p-4 sm:px-6 sm:py-5 ${
        accepted ? "border-2 border-(--solid)" : ""
      }`}
    >
      {accepted && (
        <p className="mb-3 w-fit rounded-full bg-solid px-3 py-1 text-sm font-semibold text-on-solid">
          Accepted answer
        </p>
      )}
      {props.children}
    </div>
  );
}

/** Only for the person who asked the question. */
export function AcceptButton({ answerId }: { answerId: number }) {
  const list = useContext(AcceptedContext);
  if (!list) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => list.toggle(answerId)}
        className={`${textButtonStyles("link")} min-h-11`}
      >
        {list.acceptedId === answerId ? "Undo accept" : "Accept answer"}
      </button>
      {list.clickedId === answerId && (
        <SmallProblem state={list.problem} title="The accepted answer wasn't changed." />
      )}
    </>
  );
}
