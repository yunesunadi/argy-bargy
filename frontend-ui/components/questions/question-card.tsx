import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import type { AnswerStats } from "@/lib/api/answers";
import { excerpt } from "@/lib/excerpt";
import { formatDate, plural } from "@/lib/format";
import type { QuestionSummary } from "@/lib/question-list";

export function QuestionCard({
  question,
  titleAs: Title = "h2",
}: {
  question: QuestionSummary;
  titleAs?: "h2" | "h3";
}) {
  const { id, title, body, tags, author, answers, votes, created_at } = question;

  return (
    <article className="flex items-end gap-3">
      <Avatar name={author?.name} className="hidden sm:flex" />
      <div className="min-w-0 flex-1 rounded-card rounded-bl-sm bg-surface px-5 py-4">
        <Title className="text-xl leading-tight font-semibold wrap-anywhere">
          <Link href={`/questions/${id}`} className="hover:underline">
            {title}
          </Link>
        </Title>
        <p className="mt-1 mb-2.5 line-clamp-2 wrap-anywhere text-muted">
          {excerpt(body)}
        </p>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm">
          {answers && <AnswerBadge stats={answers} />}
          {votes && (
            <span>
              <strong className="font-semibold">{votes.upvotes_count}</strong>{" "}
              for,{" "}
              <strong className="font-semibold">{votes.downvotes_count}</strong>{" "}
              against
            </span>
          )}
          {tags.map((tag) => (
            <Link
              key={tag.id}
              href={`/tags/${tag.id}`}
              className="py-1 font-medium text-link hover:underline"
            >
              {tag.name}
            </Link>
          ))}
          <span className="text-muted sm:ml-auto">
            {author ? (
              <Link
                href={`/users/${author.id}`}
                className="font-semibold text-ink hover:underline"
              >
                {author.name}
              </Link>
            ) : (
              "Unknown author"
            )}
            , <time dateTime={created_at}>{formatDate(created_at)}</time>
          </span>
        </div>
      </div>
    </article>
  );
}

function AnswerBadge({ stats }: { stats: AnswerStats }) {
  const style = stats.has_right_answer
    ? "border-(--solid) bg-solid text-on-solid"
    : stats.answers_count > 0
      ? "border-soft bg-soft"
      : "border-accent text-accent";

  return (
    <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${style}`}>
      {plural(stats.answers_count, "answer")}
      {stats.has_right_answer && ", 1 accepted"}
    </span>
  );
}
