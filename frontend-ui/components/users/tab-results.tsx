import { EmptyList } from "@/components/lists/empty-list";
import { ListResults } from "@/components/lists/list-results";
import { QuestionResults } from "@/components/questions/question-results";
import { plural } from "@/lib/format";
import { type ListPage, listUrl } from "@/lib/list-url";
import {
  type AnswerSummary,
  type CommentSummary,
  getAcceptedAnswers,
  getBookmarkedQuestions,
  getVotedAnswers,
  getVotedQuestions,
  getWrittenAnswers,
  getWrittenComments,
} from "@/lib/profile-lists";
import { type TabSlug, tabUrl } from "@/lib/profile-tabs";
import {
  getAuthorList,
  PAGE_SIZE,
  type QuestionPage,
} from "@/lib/question-list";
import { AnswerCard } from "./answer-card";
import { CommentCard } from "./comment-card";

type Load<Page> = (userId: number, page: number) => Promise<Page>;

/** What makes one tab different from the others. `shows` picks the card. */
type Tab = {
  count: (total: number) => string;
  /** The title and hint when there is nothing to show. */
  empty: [title: string, hint: string];
} & (
  | { shows: "questions"; load: Load<QuestionPage> }
  | { shows: "answers"; load: Load<ListPage<AnswerSummary>>; showAuthor?: boolean }
  | { shows: "comments"; load: Load<ListPage<CommentSummary>> }
);

const tabs: Record<TabSlug, Tab> = {
  questions: {
    shows: "questions",
    load: getAuthorList,
    count: (total) => plural(total, "question"),
    empty: ["No questions yet", "Questions this person asks show up here."],
  },
  answers: {
    shows: "answers",
    load: getWrittenAnswers,
    count: (total) => plural(total, "answer"),
    empty: ["No answers yet", "Answers this person writes show up here."],
  },
  "question-comments": {
    shows: "comments",
    load: (userId, page) => getWrittenComments(userId, "question", page),
    count: (total) => `${plural(total, "comment")} on questions`,
    empty: ["No comments on questions", "This person's comments show up here."],
  },
  "answer-comments": {
    shows: "comments",
    load: (userId, page) => getWrittenComments(userId, "answer", page),
    count: (total) => `${plural(total, "comment")} on answers`,
    empty: ["No comments on answers", "This person's comments show up here."],
  },
  "question-upvotes": {
    shows: "questions",
    load: (userId, page) => getVotedQuestions(userId, "up", page),
    count: (total) => `${plural(total, "vote")} for questions`,
    empty: ["No votes for questions", "Questions this person votes for show up here."],
  },
  "question-downvotes": {
    shows: "questions",
    load: (userId, page) => getVotedQuestions(userId, "down", page),
    count: (total) => `${plural(total, "vote")} against questions`,
    empty: [
      "No votes against questions",
      "Questions this person votes against show up here.",
    ],
  },
  "answer-upvotes": {
    shows: "answers",
    load: (userId, page) => getVotedAnswers(userId, "up", page),
    showAuthor: true,
    count: (total) => `${plural(total, "vote")} for answers`,
    empty: ["No votes for answers", "Answers this person votes for show up here."],
  },
  "answer-downvotes": {
    shows: "answers",
    load: (userId, page) => getVotedAnswers(userId, "down", page),
    showAuthor: true,
    count: (total) => `${plural(total, "vote")} against answers`,
    empty: [
      "No votes against answers",
      "Answers this person votes against show up here.",
    ],
  },
  bookmarks: {
    shows: "questions",
    load: getBookmarkedQuestions,
    count: (total) => plural(total, "bookmark"),
    empty: ["No bookmarks yet", "Questions this person bookmarks show up here."],
  },
  "right-answers": {
    shows: "answers",
    load: getAcceptedAnswers,
    showAuthor: true,
    count: (total) => `${plural(total, "answer")} accepted by this person`,
    empty: [
      "No accepted answers yet",
      "Answers this person accepts on their own questions show up here.",
    ],
  },
};

/** The list behind any of the ten tabs. */
export function TabResults(props: {
  slug: TabSlug;
  userId: number;
  page: number;
}) {
  const { slug, userId, page } = props;
  const tab = tabs[slug];
  const [title, hint] = tab.empty;

  const shared = {
    page,
    pageSize: PAGE_SIZE,
    count: tab.count,
    countAsHeading: true,
    hrefFor: (target: number) => listUrl(tabUrl(userId, slug), "", target),
    empty: <EmptyList title={title} hint={hint} />,
  };

  switch (tab.shows) {
    case "questions":
      return <QuestionResults {...shared} load={() => tab.load(userId, page)} />;
    case "answers":
      return (
        <ListResults
          {...shared}
          what="Answers"
          load={() => tab.load(userId, page)}
        >
          {(answer) => (
            <AnswerCard answer={answer} showAuthor={tab.showAuthor ?? false} />
          )}
        </ListResults>
      );
    case "comments":
      return (
        <ListResults
          {...shared}
          what="Comments"
          load={() => tab.load(userId, page)}
        >
          {(comment) => <CommentCard comment={comment} />}
        </ListResults>
      );
  }
}
