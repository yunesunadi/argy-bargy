import Link from "next/link";
import { VoteCount } from "@/components/questions/vote-count";
import { Badge } from "@/components/ui/badge";
import { excerpt } from "@/lib/excerpt";
import { formatDate } from "@/lib/format";
import type { AnswerSummary } from "@/lib/profile-lists";
import { PostTitle } from "./post-title";

export function AnswerCard({
  answer,
  showAuthor,
}: {
  answer: AnswerSummary;
  showAuthor: boolean;
}) {
  const { author, votes, created_at } = answer;

  return (
    <article className="rounded-card rounded-bl-sm bg-surface px-5 py-4">
      <PostTitle question={answer.question} answerId={answer.id} />
      <p className="mt-1 mb-2.5 line-clamp-2 wrap-anywhere text-muted">
        {excerpt(answer.body)}
      </p>
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm">
        {answer.accepted && <Badge>Accepted</Badge>}
        {votes && <VoteCount votes={votes} />}
        <span className="text-muted sm:ml-auto">
          {showAuthor && (
            <>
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
              ,{" "}
            </>
          )}
          <time dateTime={created_at}>{formatDate(created_at)}</time>
        </span>
      </div>
    </article>
  );
}
