import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Message } from "@/components/message";
import { TagForm, TagFormSkeleton } from "@/components/tags/tag-form";
import { ApiError } from "@/lib/api/client";
import type { TagWithOwner } from "@/lib/api/tags";
import { findTag } from "@/lib/find-tag";
import { loginRequiredUrl } from "@/lib/return-to";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Edit tag" };

export default function Page({ params }: PageProps<"/tags/[id]/edit">) {
  return (
    <div className="mx-auto max-w-[760px]">
      <Suspense fallback={<TagFormSkeleton />}>
        {params.then(({ id }) => (
          <EditContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function EditContent({ id }: { id: string }) {
  let tag: TagWithOwner | null;
  try {
    tag = await findTag(id);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <Message tone="error" title="This tag can't be loaded right now.">
        Try again in a minute.
      </Message>
    );
  }
  if (!tag) notFound();

  const session = await getSession();
  if (!session) redirect(loginRequiredUrl(`/tags/${tag.id}/edit`));

  return (
    <>
      <h1 className="mb-5 text-[2.5rem] leading-none font-extrabold tracking-tight wrap-anywhere sm:text-5xl">
        Edit {tag.name}
      </h1>
      {session.userId === tag.user_id ? (
        // The key makes a new form after each save, with the new text.
        <TagForm key={tag.updated_at} tag={tag} />
      ) : (
        <Message tone="error" title="This isn't your tag.">
          Only the person who created it can edit it.
        </Message>
      )}
    </>
  );
}
