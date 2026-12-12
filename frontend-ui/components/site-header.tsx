import Link from "next/link";
import { NavLinks } from "./nav-links";
import { buttonStyles } from "./ui/button";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-x-2 gap-y-2 px-4 py-4 sm:px-6 md:gap-x-6">
      <Link
        href="/questions"
        className="py-1.5 font-heading text-[1.625rem] leading-tight font-extrabold"
      >
        Argy-Bargy
      </Link>
      <NavLinks />
      <div className="ml-auto flex items-center">
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center px-3 font-medium hover:underline"
        >
          Log in
        </Link>
        <Link href="/register" className={buttonStyles("solid")}>
          Register
        </Link>
      </div>
    </header>
  );
}
