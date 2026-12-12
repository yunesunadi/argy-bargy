"use client";

import { ErrorMessage } from "@/components/error-message";
import "./globals.css";

// Shown when the root layout itself crashes, so it needs its own <html>.
export default function GlobalError(props: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto max-w-[968px] px-6 py-12">
          <ErrorMessage {...props} />
        </main>
      </body>
    </html>
  );
}
