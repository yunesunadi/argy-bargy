import Link from "next/link";
import { Suspense } from "react";
import { AccountMenu } from "./auth/account-menu";
import { NavLinks, NavLinksFallback } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-x-2 gap-y-2 px-4 py-4 sm:px-6 md:gap-x-6">
      <Link
        href="/questions"
        className="py-1.5 font-heading text-[1.625rem] leading-tight font-extrabold"
      >
        Argy-Bargy
      </Link>
      {/* An address like /questions/16 isn't known when the page is built. */}
      <Suspense fallback={<NavLinksFallback />}>
        <NavLinks />
      </Suspense>
      {/* Who is logged in is only known per visitor, so this part streams in
          while the rest of the header shows at once. */}
      <div className="ml-auto flex min-h-11 items-center">
        <Suspense>
          <AccountMenu />
        </Suspense>
      </div>
    </header>
  );
}
