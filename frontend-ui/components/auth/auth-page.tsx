import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Message } from "@/components/message";
import { authUrl, safeReturnPath } from "@/lib/return-to";
import { getSession } from "@/lib/session";
import { LoginForm, RegisterForm } from "./auth-form";

type Props = {
  page: "login" | "register";
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** The shared page behind /login and /register. */
export function AuthPage({ page, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-[440px]">
      <h1 className="mb-5 text-[2.5rem] leading-none font-extrabold tracking-tight sm:text-5xl">
        {page === "login" ? "Log in" : "Register"}
      </h1>
      <Suspense fallback={<FormSkeleton />}>
        <AuthContent page={page} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AuthContent({ page, searchParams }: Props) {
  const params = await searchParams;
  const next = safeReturnPath(params.next);
  if (await getSession()) redirect(next);

  if (page === "register") {
    return (
      <>
        <RegisterForm next={next} />
        <OtherPage question="Already have an account?" href={authUrl("/login", next)}>
          Log in
        </OtherPage>
      </>
    );
  }

  return (
    <>
      {/* Pages that need a login send people here with ?required=1. */}
      {params.required && (
        <div className="mb-4">
          <Message tone="info" title="Log in first.">
            Then we&apos;ll take you back to where you were.
          </Message>
        </div>
      )}
      <LoginForm next={next} />
      <OtherPage question="New here?" href={authUrl("/register", next)}>
        Create an account
      </OtherPage>
    </>
  );
}

function OtherPage(props: {
  question: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <p className="mt-4 text-muted">
      {props.question}{" "}
      <Link href={props.href} className="font-semibold text-link hover:underline">
        {props.children}
      </Link>
    </p>
  );
}

function FormSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div
        aria-hidden
        className="h-72 rounded-card rounded-bl-sm bg-surface motion-safe:animate-pulse"
      />
    </div>
  );
}
