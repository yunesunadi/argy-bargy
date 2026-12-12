"use client"; // the layout stays put, so the tabs must find the active one here

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useRef } from "react";
import { tabGroups, tabUrl } from "@/lib/profile-tabs";

export function ProfileTabs({ userId }: { userId: number }) {
  // The part of the address below the layout: "answers", or null on Summary.
  const segment = useSelectedLayoutSegment();
  const activeGroup = tabGroups.find((group) =>
    group.tabs.some((tab) => tab.slug === segment),
  );

  // On a phone the row is wider than the screen. Bring the active tab into view.
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const active = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (!row.current || !active) return;
    row.current.scrollLeft =
      active.offsetLeft - (row.current.clientWidth - active.offsetWidth) / 2;
  }, [segment]);

  return (
    <>
      <nav
        ref={row}
        aria-label="Activity"
        // The padding leaves room for the focus ring, which scrolling would cut.
        className="relative -mx-4 mt-3.5 flex gap-1 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {tabGroups.map((group) => {
          const active = group === activeGroup;
          return (
            <Link
              key={group.label}
              href={tabUrl(userId, group.tabs[0].slug)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center rounded-full px-4 ${
                active
                  ? "bg-solid font-semibold text-on-solid"
                  : "font-medium hover:underline"
              }`}
            >
              {group.label}
            </Link>
          );
        })}
      </nav>

      {activeGroup && activeGroup.tabs.length > 1 && (
        <nav aria-label={activeGroup.label} className="mt-1 flex flex-wrap gap-1">
          {activeGroup.tabs.map((tab) => (
            <Link
              key={tab.slug}
              href={tabUrl(userId, tab.slug)}
              aria-current={tab.slug === segment ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-full border-2 px-4 text-[0.9375rem] font-semibold ${
                tab.slug === segment
                  ? "border-border bg-surface"
                  : "border-transparent text-link hover:underline"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
