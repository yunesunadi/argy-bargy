import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyList } from "@/components/lists/empty-list";
import { ListResults } from "@/components/lists/list-results";
import { SearchForm } from "@/components/lists/search-form";
import { UserCard } from "@/components/users/user-card";
import { plural } from "@/lib/format";
import { listUrl, readListParams } from "@/lib/list-url";
import { getUserList, USERS_PER_PAGE } from "@/lib/user-list";

export const metadata: Metadata = { title: "Users" };

const gridStyles = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

type Props = PageProps<"/users">;

export default function Page({ searchParams }: Props) {
  return (
    <>
      <h1 className="text-5xl leading-none font-extrabold tracking-tight">
        Users
      </h1>
      <p className="mt-3 max-w-[62ch]">
        Everyone who asks and answers here, newest members first.
      </p>

      <Suspense fallback={<UserSearch value="" />}>
        {searchParams.then((params) => (
          <UserSearch value={readListParams(params).search} />
        ))}
      </Suspense>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function UserSearch({ value }: { value: string }) {
  return (
    <div className="mt-5 flex">
      <SearchForm
        action="/users"
        value={value}
        label="Search users by name"
        placeholder="Search by name"
      />
    </div>
  );
}

async function Results({ searchParams }: Pick<Props, "searchParams">) {
  const { search, page } = readListParams(await searchParams);
  return (
    <ListResults
      load={() => getUserList(search, page)}
      page={page}
      pageSize={USERS_PER_PAGE}
      hrefFor={(target) => listUrl("/users", search, target)}
      what="Users"
      count={(total) => plural(total, "user")}
      empty={
        search ? (
          <EmptyList title="Nobody has that name" hint="Try a shorter word." />
        ) : (
          <EmptyList title="No users yet" hint="Register to be the first." />
        )
      }
      listStyles={gridStyles}
    >
      {(user) => <UserCard user={user} />}
    </ListResults>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status">
      <p className="mt-4 mb-3 font-medium text-muted">Loading users…</p>
      <div aria-hidden className={`${gridStyles} motion-safe:animate-pulse`}>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-26 rounded-card bg-surface" />
        ))}
      </div>
    </div>
  );
}
