import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Message } from "@/components/message";
import {
  DetailsForm,
  EmailForm,
  PasswordForm,
} from "@/components/users/edit-forms";
import { ApiError } from "@/lib/api/client";
import { getOwnUser, type OwnUser } from "@/lib/api/users";
import { loginRequiredUrl } from "@/lib/return-to";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Edit profile" };

export default function Page() {
  return (
    <div className="mx-auto max-w-[760px]">
      <Suspense fallback={<EditSkeleton />}>
        <EditContent />
      </Suspense>
    </div>
  );
}

async function EditContent() {
  const session = await getSession();
  if (!session) redirect(loginRequiredUrl("/profile/edit"));

  let user: OwnUser;
  try {
    user = await getOwnUser(session.token);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <>
        <Heading />
        <Message tone="error" title="Your profile can't be loaded right now.">
          Try again in a minute.
        </Message>
      </>
    );
  }

  const { id, email, name, position, location, about_me, website, github, x } = user;
  return (
    <>
      <Heading>
        <Link
          href={`/users/${id}`}
          className="inline-flex min-h-11 items-center font-semibold text-link hover:underline"
        >
          See my profile
        </Link>
      </Heading>
      {/* The key makes new forms when someone else logs in. */}
      <div key={id} className="flex flex-col gap-3">
        <DetailsForm
          details={{ name, position, location, about_me, website, github, x }}
        />
        <EmailForm email={email} />
        <PasswordForm />
      </div>
    </>
  );
}

function Heading({ children }: { children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <h1 className="text-[2.5rem] leading-none font-extrabold tracking-tight sm:text-5xl">
        Edit profile
      </h1>
      {children}
    </div>
  );
}

function EditSkeleton() {
  return (
    <div role="status">
      <Heading />
      <span className="sr-only">Loading…</span>
      <div
        aria-hidden
        className="h-[46rem] rounded-card rounded-bl-sm bg-surface motion-safe:animate-pulse"
      />
    </div>
  );
}
