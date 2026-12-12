"use client"; // usePathname only works in a Client Component

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/questions", label: "Questions" },
  { href: "/tags", label: "Tags" },
  { href: "/users", label: "Users" },
];

export function NavLinks() {
  return <Links pathname={usePathname()} />;
}

/** The links before the address is known: the same, with none highlighted. */
export function NavLinksFallback() {
  return <Links pathname="" />;
}

function Links({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Main" className="order-last flex w-full gap-1 md:order-none md:w-auto">
      {links.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full px-4 ${
              active ? "bg-surface font-semibold" : "font-medium hover:underline"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
