import Link from "next/link";

/** The question's title, linked to the question or to one answer under it. */
export function PostTitle(props: {
  question?: { id: number; title: string };
  answerId?: number;
}) {
  const { question, answerId } = props;
  return (
    <h3 className="text-xl leading-tight font-semibold wrap-anywhere">
      {question ? (
        <Link
          href={`/questions/${question.id}${answerId ? `#answer-${answerId}` : ""}`}
          className="hover:underline"
        >
          {question.title}
        </Link>
      ) : (
        "Question not available"
      )}
    </h3>
  );
}
