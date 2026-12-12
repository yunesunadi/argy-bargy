import Link from "next/link";
import { Suspense } from "react";
import { Message } from "@/components/message";
import { Pagination } from "@/components/pagination";
import { buttonStyles } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { plural } from "@/lib/format";
import {
  getQuestionList,
  PAGE_SIZE,
  type QuestionView,
} from "@/lib/question-list";
import { QuestionCard } from "./question-card";
import { SearchForm } from "./search-form";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Props = { view: QuestionView; searchParams: SearchParams };

const paths = { all: "/questions", unanswered: "/questions/unanswered" };

/** The shared page behind the All and Unanswered tabs. */
export function QuestionListPage({ view, searchParams }: Props) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight">
          Questions
        </h1>
        <Link href="/questions/ask" className={buttonStyles("accent")}>
          Ask a question
        </Link>
      </div>

      {/* The URL is only known once a visitor arrives, so everything that
          reads searchParams waits inside Suspense. */}
      <Suspense fallback={<Toolbar view={view} search="" />}>
        <ToolbarFromUrl view={view} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results view={view} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ToolbarFromUrl({ view, searchParams }: Props) {
  const { search } = readParams(await searchParams);
  return <Toolbar view={view} search={search} />;
}

function Toolbar({ view, search }: { view: QuestionView; search: string }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <SearchForm action={paths[view]} value={search} />
      <nav aria-label="Question filters" className="flex gap-2">
        <Tab label="All" view="all" current={view} search={search} />
        <Tab label="Unanswered" view="unanswered" current={view} search={search} />
      </nav>
    </div>
  );
}

function Tab(props: {
  label: string;
  view: QuestionView;
  current: QuestionView;
  search: string;
}) {
  const active = props.view === props.current;
  return (
    <Link
      href={listUrl(props.view, props.search)}
      aria-current={active ? "page" : undefined}
      className={`flex h-12 items-center rounded-full border-2 px-5 font-semibold ${
        active
          ? "border-(--solid) bg-solid text-on-solid"
          : "border-border bg-surface"
      }`}
    >
      {props.label}
    </Link>
  );
}

async function Results({ view, searchParams }: Props) {
  const { search, page } = readParams(await searchParams);

  let list: Awaited<ReturnType<typeof getQuestionList>>;
  try {
    list = await getQuestionList(view, search, page);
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

  const { questions, total, missing } = list;

  return (
    <>
      <p role="status" className="mt-4 mb-3 font-medium text-muted">
        {plural(total, "question")}
      </p>

      {missing.length > 0 && (
        <div className="mb-3">
          <Message tone="warning" title="Some details are missing.">
            We couldn&apos;t load {joinWords(missing)}.
          </Message>
        </div>
      )}

      {questions.length > 0 ? (
        <div className="flex flex-col gap-3">
          {questions.map((question) => (
            <QuestionCard key={question.id} question={question} />
          ))}
        </div>
      ) : (
        <EmptyList view={view} search={search} total={total} />
      )}

      <Pagination
        current={page}
        last={Math.ceil(total / PAGE_SIZE)}
        hrefFor={(target) => listUrl(view, search, target)}
      />
    </>
  );
}

function EmptyList(props: { view: QuestionView; search: string; total: number }) {
  let title = "No questions yet";
  let hint = "Be the first to ask one.";

  if (props.total > 0) {
    title = "There's nothing on this page";
    hint = "Choose one of the pages below.";
  } else if (props.search) {
    title = "Nobody has raised that yet";
    hint = "Try fewer words, or ask it yourself.";
  } else if (props.view === "unanswered") {
    title = "Every question has an answer";
    hint = "Switch to All to read them.";
  }

  return (
    <div className="rounded-card bg-surface px-5 py-7">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-muted">{hint}</p>
    </div>
  );
}

function ResultsSkeleton() {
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

/** Anyone can type anything in the URL, so fall back to safe values. */
function readParams(params: Awaited<SearchParams>) {
  const search = [params.search].flat()[0]?.trim() ?? "";
  const page = Number([params.page].flat()[0]);
  const valid = Number.isInteger(page) && page >= 1 && page <= 1_000_000;
  return { search, page: valid ? page : 1 };
}

function listUrl(view: QuestionView, search: string, page = 1) {
  const query = new URLSearchParams();
  if (search) query.set("search", search);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `${paths[view]}?${query}` : paths[view];
}

function joinWords(words: string[]) {
  return new Intl.ListFormat("en-GB").format(words);
}
