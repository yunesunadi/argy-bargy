import type { Metadata } from "next";
import { Suspense } from "react";
import { ApiError } from "@/lib/api/client";
import { getQuestionCount } from "@/lib/api/questions";

export const metadata: Metadata = { title: "Questions" };

// Step 3 adds the list itself. The count is here to prove the backend connection.
export default function QuestionsPage() {
  return (
    <>
      <h1 className="text-5xl leading-none font-extrabold tracking-tight">
        Questions
      </h1>
      <Suspense
        fallback={<p className="mt-4 font-medium text-muted">Counting…</p>}
      >
        <QuestionCount />
      </Suspense>
    </>
  );
}

async function QuestionCount() {
  let message: string;
  try {
    const count = await getQuestionCount();
    message = count === 1 ? "1 question" : `${count} questions`;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    message = "The question count can't be loaded right now.";
  }

  return <p className="mt-4 font-medium text-muted">{message}</p>;
}
