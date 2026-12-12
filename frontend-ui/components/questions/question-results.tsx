import { EmptyPage } from "@/components/lists/empty-list";
import { Pagination } from "@/components/lists/pagination";
import { Message } from "@/components/message";
import { MissingDetails } from "@/components/missing-details";
import { ApiError } from "@/lib/api/client";
import { plural } from "@/lib/format";
import { PAGE_SIZE, type QuestionPage } from "@/lib/question-list";
import { QuestionCard } from "./question-card";

/** One page of questions with their count, cards and page numbers. */
export async function QuestionResults(props: {
  load: () => Promise<QuestionPage>;
  page: number;
  hrefFor: (page: number) => string;
  /** Shown when there are no questions at all. */
  empty: React.ReactNode;
  /** Makes the count a heading, with the question titles one level below it. */
  countAsHeading?: boolean;
}) {
  const { load, page, hrefFor, empty, countAsHeading } = props;

  let result: QuestionPage;
  try {
    result = await load();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <div className="mt-5">
        <Message tone="error" title="Questions can't be loaded right now.">
          Try again in a minute.
        </Message>
      </div>
    );
  }

  const { questions, total, missing } = result;

  return (
    <>
      {countAsHeading ? (
        <h2 className="mt-8 mb-3 text-[1.375rem] leading-tight font-semibold sm:text-[1.625rem]">
          {plural(total, "question")}
        </h2>
      ) : (
        <p role="status" className="mt-4 mb-3 font-medium text-muted">
          {plural(total, "question")}
        </p>
      )}

      <MissingDetails missing={missing} />

      {questions.length > 0 ? (
        <div className="flex flex-col gap-3">
          {questions.map((question) => (
            <QuestionCard
              key={question.id}
              question={question}
              titleAs={countAsHeading ? "h3" : "h2"}
            />
          ))}
        </div>
      ) : total > 0 ? (
        <EmptyPage />
      ) : (
        empty
      )}

      <Pagination
        current={page}
        last={Math.ceil(total / PAGE_SIZE)}
        hrefFor={hrefFor}
        indent
      />
    </>
  );
}

export function QuestionResultsSkeleton() {
  return (
    <div role="status">
      <p className="mt-4 mb-3 font-medium text-muted">Loading questions…</p>
      <div aria-hidden className="flex flex-col gap-3 motion-safe:animate-pulse">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-36 rounded-card rounded-bl-sm bg-surface sm:ml-12"
          />
        ))}
      </div>
    </div>
  );
}
