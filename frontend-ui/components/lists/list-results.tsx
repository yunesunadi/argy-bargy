import { Message } from "@/components/message";
import { MissingDetails } from "@/components/missing-details";
import { ApiError } from "@/lib/api/client";
import type { ListPage } from "@/lib/list-url";
import { EmptyPage } from "./empty-list";
import { Pagination } from "./pagination";

export type ListResultsProps<Item> = {
  load: () => Promise<ListPage<Item>>;
  page: number;
  pageSize: number;
  hrefFor: (page: number) => string;
  /** Names the rows in an error, such as "Questions". */
  what: string;
  /** Turns the total into words, such as "7 questions". */
  count: (total: number) => string;
  /** Makes the count a heading, with the card titles one level below it. */
  countAsHeading?: boolean;
  /** Shown when the whole list is empty. */
  empty: React.ReactNode;
  listStyles?: string;
  indentPages?: boolean;
  /** Shows one row. */
  children: (item: Item) => React.ReactNode;
};

/** One page of any list: its count, cards, page numbers and problems. */
export async function ListResults<Item extends { id: number }>(
  props: ListResultsProps<Item>,
) {
  const { load, page, pageSize, count, listStyles = "flex flex-col gap-3" } = props;

  let result: ListPage<Item>;
  try {
    result = await load();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <div className="mt-5">
        <Message tone="error" title={`${props.what} can't be loaded right now.`}>
          Try again in a minute.
        </Message>
      </div>
    );
  }

  const { items, total, missing } = result;

  return (
    <>
      {props.countAsHeading && total === 0 ? (
        <div className="mt-5" /> // the "nothing here" card has its own heading
      ) : props.countAsHeading ? (
        <h2 className="mt-8 mb-3 text-[1.375rem] leading-tight font-semibold sm:text-[1.625rem]">
          {count(total)}
        </h2>
      ) : (
        <p role="status" className="mt-4 mb-3 font-medium text-muted">
          {count(total)}
        </p>
      )}

      <MissingDetails missing={missing} />

      {items.length > 0 ? (
        <ul className={listStyles}>
          {items.map((item) => (
            <li key={item.id} className="min-w-0">
              {props.children(item)}
            </li>
          ))}
        </ul>
      ) : total > 0 ? (
        <EmptyPage />
      ) : (
        props.empty
      )}

      <Pagination
        current={page}
        last={Math.ceil(total / pageSize)}
        hrefFor={props.hrefFor}
        indent={props.indentPages}
      />
    </>
  );
}
