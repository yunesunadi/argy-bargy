import { Suspense } from "react";
import { Message } from "@/components/message";
import { ProfileHeader } from "@/components/users/profile-header";
import { ProfileTabs } from "@/components/users/profile-tabs";
import { ApiError } from "@/lib/api/client";
import type { User } from "@/lib/api/users";
import { findUser } from "@/lib/find-user";
import { getSession } from "@/lib/session";

/**
 * The frame around every page of one profile. It stays in place while the
 * visitor switches tabs: only `children`, the page inside it, changes.
 */
export default function Layout({ params, children }: LayoutProps<"/users/[id]">) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      {params.then(({ id }) => (
        <Profile id={id}>{children}</Profile>
      ))}
    </Suspense>
  );
}

async function Profile(props: { id: string; children: React.ReactNode }) {
  let user: User | null;
  try {
    user = await findUser(props.id);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <Message tone="error" title="This profile can't be loaded right now.">
        Try again in a minute.
      </Message>
    );
  }
  if (!user) return props.children; // the page then shows "not found"
  const session = await getSession();

  return (
    <>
      <ProfileHeader user={user} isOwn={session?.userId === user.id} />
      <ProfileTabs userId={user.id} />
      {props.children}
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status">
      <p className="mb-5 font-medium text-muted">Loading profile…</p>
      <div
        aria-hidden
        className="h-44 rounded-card rounded-bl-sm bg-surface motion-safe:animate-pulse"
      />
    </div>
  );
}
