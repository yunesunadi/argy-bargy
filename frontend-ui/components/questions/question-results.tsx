import {
  ListResults,
  type ListResultsProps,
} from "@/components/lists/list-results";
import { plural } from "@/lib/format";
import { PAGE_SIZE, type QuestionSummary } from "@/lib/question-list";
import { QuestionCard } from "./question-card";

type Props = Pick<
  ListResultsProps<QuestionSummary>,
  "load" | "page" | "hrefFor" | "empty" | "countAsHeading"
> & {
  /** Replaces "7 questions" as the text above the cards. */
  count?: (total: number) => string;
};

/** One page of questions with their count, cards and page numbers. */
export function QuestionResults(props: Props) {
  return (
    <ListResults
      count={(total) => plural(total, "question")}
      {...props}
      what="Questions"
      pageSize={PAGE_SIZE}
      indentPages
    >
      {(question) => (
        <QuestionCard
          question={question}
          titleAs={props.countAsHeading ? "h3" : "h2"}
        />
      )}
    </ListResults>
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
