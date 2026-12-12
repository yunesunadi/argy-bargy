import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Message } from "@/components/message";
import {
  QuestionForm,
  QuestionFormSkeleton,
} from "@/components/questions/question-form";
import { ApiError } from "@/lib/api/client";
import type { Question } from "@/lib/api/questions";
import { findQuestion } from "@/lib/question-page";
import { loginRequiredUrl } from "@/lib/return-to";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Edit question" };

export default function Page({ params }: PageProps<"/questions/[id]/edit">) {
  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="mb-5 text-[2.5rem] leading-none font-extrabold tracking-tight sm:text-5xl">
        Edit question
      </h1>
      <Suspense fallback={<QuestionFormSkeleton />}>
        {params.then(({ id }) => (
          <EditContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function EditContent({ id }: { id: string }) {
  let question: Question | null;
  try {
    question = await findQuestion(id);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <Message tone="error" title="This question can't be loaded right now.">
        Try again in a minute.
      </Message>
    );
  }
  if (!question) notFound();

  const session = await getSession();
  if (!session) redirect(loginRequiredUrl(`/questions/${question.id}/edit`));
  if (session.userId !== question.author_id) {
    return (
      <Message tone="error" title="This isn't your question.">
        Only the person who asked it can edit it.
      </Message>
    );
  }

  // The key makes a new form after each save. Otherwise a form that Next.js
  // kept would still show the text from before.
  return <QuestionForm key={question.updated_at} question={question} />;
}
