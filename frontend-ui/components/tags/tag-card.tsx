import Link from "next/link";
import type { Tag } from "@/lib/api/tags";

export function TagCard({ tag }: { tag: Tag }) {
  return (
    <li className="min-w-0 rounded-card bg-surface px-5 py-4">
      <h2 className="text-xl leading-tight font-semibold wrap-anywhere">
        <Link href={`/tags/${tag.id}`} className="text-link hover:underline">
          {tag.name}
        </Link>
      </h2>
      <p className="mt-1 line-clamp-3 text-[0.9375rem] wrap-anywhere text-muted">
        {tag.description}
      </p>
    </li>
  );
}
