"use client"; // opens and closes the comment box and the editor

import Link from "next/link";
import { useState } from "react";
import { DeleteButton } from "@/components/forms/delete-button";
import { textButtonStyles } from "@/components/ui/button";
import { deleteAnswer } from "@/lib/actions/answers";
import { deleteQuestion } from "@/lib/actions/questions";
import type { Entity } from "@/lib/api/interactions";
import { AcceptButton } from "./accepted";
import { EditAnswer } from "./answer-form";
import { CommentForm } from "./comment-form";

type Props = {
  entity: Entity;
  post: { id: number; body: string };
  /** Only decides which buttons to show. The backend checks it for real. */
  own: boolean;
  canAccept: boolean;
  /** The post itself, which the server has already made. */
  children: React.ReactNode;
};

type Mode = "reading" | "commenting" | "editing";

/** What a logged-in user can do with a question or answer. */
export function PostControls(props: Props) {
  const { entity, post, own, canAccept, children } = props;
  const [mode, setMode] = useState<Mode>("reading");
  // Closing a box puts the keyboard focus back on the button that opened it.
  const [closed, setClosed] = useState<Mode>();

  function close() {
    setClosed(mode);
    setMode("reading");
  }

  const buttonClass = `${textButtonStyles("link")} min-h-11`;
  return (
    <>
      {/* Hidden, not removed: the vote buttons inside remember the new vote. */}
      <div hidden={mode === "editing"}>{children}</div>
      {mode === "editing" && (
        <EditAnswer answerId={post.id} markdown={post.body} onClose={close} />
      )}
      {mode === "commenting" && (
        <CommentForm entity={entity} postId={post.id} onClose={close} />
      )}
      {mode === "reading" && (
        <div className="mt-2 -mb-2 flex flex-wrap items-center gap-x-6">
          {canAccept && <AcceptButton answerId={post.id} />}
          <button
            type="button"
            autoFocus={closed === "commenting"}
            onClick={() => setMode("commenting")}
            className={buttonClass}
          >
            Add a comment
          </button>
          {own && entity === "question" && (
            <>
              <Link href={`/questions/${post.id}/edit`} className={buttonClass}>
                Edit question
              </Link>
              <DeleteButton
                thing="question"
                warning="Its answers, comments, votes and bookmarks are deleted too."
                action={() => deleteQuestion(post.id)}
              />
            </>
          )}
          {own && entity === "answer" && (
            <>
              <button
                type="button"
                autoFocus={closed === "editing"}
                onClick={() => setMode("editing")}
                className={buttonClass}
              >
                Edit answer
              </button>
              <DeleteButton
                thing="answer"
                warning="Its comments and votes are deleted too."
                action={() => deleteAnswer(post.id)}
              />
            </>
          )}
        </div>
      )}
    </>
  );
}
