import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Message } from "@/components/message";
import { MissingDetails } from "@/components/missing-details";
import { AcceptedAnswer } from "@/components/questions/accepted";
import { NewAnswer } from "@/components/questions/answer-form";
import { PostCard, type Viewer } from "@/components/questions/post-card";
import { ScrollToLinkedAnswer } from "@/components/questions/scroll-to-linked-answer";
import { buttonStyles } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import type { Question } from "@/lib/api/questions";
import { plural } from "@/lib/format";
import {
  type Bookmarks,
  findQuestion,
  getAnswersWithDetails,
  getQuestionDetails,
} from "@/lib/question-page";
import { authUrl } from "@/lib/return-to";
import { getSession } from "@/lib/session";

type Props = PageProps<"/questions/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const question = await findQuestion(id);
    return { title: question?.title ?? "Question not found" };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { title: "Question" }; // the page itself shows the problem
  }
}

/** [id] in the folder name matches any question: /questions/16 gives id "16". */
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<QuestionSkeleton />}>
      {params.then(({ id }) => (
        <QuestionContent id={id} />
      ))}
    </Suspense>
  );
}

async function QuestionContent({ id }: { id: string }) {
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

  // Two separate Suspense boundaries, so each part appears as soon as it is
  // ready. Until then the question shows without its votes and comments.
  return (
    <>
      <h1 className="mb-5 text-[1.75rem] leading-[1.1] font-extrabold tracking-tight wrap-anywhere sm:text-[2.5rem]">
        {question.title}
      </h1>
      <Suspense fallback={<QuestionCard question={question} />}>
        <QuestionWithDetails question={question} />
      </Suspense>
      <Suspense fallback={<AnswersSkeleton />}>
        <Answers question={question} />
      </Suspense>
      {/* Outside Answers, so a half-written answer survives when the list
          changes or can't be loaded. */}
      <Suspense>
        <AnswerBox questionId={question.id} />
      </Suspense>
    </>
  );
}

async function QuestionWithDetails({ question }: { question: Question }) {
  const viewer = await getViewer(question.id);
  const { details, bookmarks, missing } = await getQuestionDetails(
    question,
    viewer.userId,
  );
  return (
    <>
      <MissingDetails missing={missing} />
      <QuestionCard
        question={question}
        details={details}
        bookmarks={bookmarks}
        viewer={viewer}
      />
    </>
  );
}

async function getViewer(questionId: number): Promise<Viewer> {
  const session = await getSession();
  return { userId: session?.userId ?? null, questionId };
}

function QuestionCard({
  question,
  details,
  bookmarks,
  viewer,
}: {
  question: Question;
  details?: React.ComponentProps<typeof PostCard>["details"];
  bookmarks?: Bookmarks;
  viewer?: Viewer;
}) {
  return (
    <PostCard
      label="Question"
      entity="question"
      post={question}
      details={details}
      viewer={viewer}
      bookmarks={bookmarks}
    >
      {question.tags.map((tag) => (
        <Link
          key={tag.id}
          href={`/tags/${tag.id}`}
          className="py-1 font-medium text-link hover:underline"
        >
          {tag.name}
        </Link>
      ))}
    </PostCard>
  );
}

async function Answers({ question }: { question: Question }) {
  const viewer = await getViewer(question.id);
  let result: Awaited<ReturnType<typeof getAnswersWithDetails>>;
  try {
    result = await getAnswersWithDetails(question.id, viewer.userId);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <div className="mt-8">
        <Message tone="error" title="Answers can't be loaded right now.">
          Try again in a minute.
        </Message>
      </div>
    );
  }

  const { answers, acceptedId, missing } = result;
  if (answers.length === 0) {
    return (
      <section className="mt-8 rounded-card bg-surface px-5 py-7">
        <h2 className="text-xl font-semibold">No answers yet</h2>
        <p className="mt-1 text-muted">Nobody has argued either side so far.</p>
      </section>
    );
  }

  return (
    <section className="mt-8">
      <h2 className="mb-3 text-[1.375rem] leading-tight font-semibold sm:text-[1.625rem]">
        {plural(answers.length, "answer")}
      </h2>
      <MissingDetails missing={missing} />
      <AcceptedAnswer accepted={{ answerId: acceptedId ?? null }}>
        {answers.map((answer) => (
          <PostCard
            key={answer.id}
            label={`Answer by ${answer.author?.name ?? "unknown author"}`}
            entity="answer"
            post={answer}
            details={answer}
            viewer={viewer}
            canAccept={
              acceptedId !== undefined && viewer.userId === question.author_id
            }
          />
        ))}
      </AcceptedAnswer>
      <ScrollToLinkedAnswer />
    </section>
  );
}

async function AnswerBox({ questionId }: { questionId: number }) {
  const session = await getSession();
  if (session) {
    return (
      <section className="mt-8">
        <h2 className="mb-3 text-[1.375rem] leading-tight font-semibold sm:text-[1.625rem]">
          Your answer
        </h2>
        {/* The key keeps one user's draft away from the next user. */}
        <NewAnswer key={session.userId} questionId={questionId} />
      </section>
    );
  }

  const here = `/questions/${questionId}`;
  return (
    <section className="mt-8 rounded-card bg-surface px-5 py-7 sm:px-6">
      <h2 className="text-xl font-semibold">Got an answer?</h2>
      <p className="mt-1 mb-4 text-muted">
        Log in to post it. You&apos;ll come straight back to this question.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href={authUrl("/login", here)} className={buttonStyles("accent")}>
          Log in
        </Link>
        <Link href={authUrl("/register", here)} className={buttonStyles("outline")}>
          Register
        </Link>
      </div>
    </section>
  );
}

function QuestionSkeleton() {
  return (
    <div role="status">
      <p className="mb-5 font-medium text-muted">Loading question…</p>
      <div
        aria-hidden
        className="h-64 rounded-card rounded-bl-sm bg-surface motion-safe:animate-pulse sm:ml-12"
      />
    </div>
  );
}

function AnswersSkeleton() {
  return (
    <div role="status" className="mt-8">
      <p className="mb-3 font-medium text-muted">Loading answers…</p>
      <div aria-hidden className="flex flex-col gap-3 motion-safe:animate-pulse">
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className="h-36 rounded-card rounded-bl-sm bg-surface sm:ml-12"
          />
        ))}
      </div>
    </div>
  );
}
