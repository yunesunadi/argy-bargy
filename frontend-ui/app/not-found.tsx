import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <title>Page not found | Argy-Bargy</title>
      <h1 className="text-4xl font-extrabold tracking-tight">
        This page doesn&apos;t exist
      </h1>
      <p className="mt-3 mb-6 text-muted">
        It may have been deleted, or the address may be wrong.
      </p>
      <Link href="/questions" className={buttonStyles("solid")}>
        Go to questions
      </Link>
    </>
  );
}
