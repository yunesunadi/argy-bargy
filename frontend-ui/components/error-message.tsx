"use client";

import { useEffect } from "react";
import { buttonStyles } from "./ui/button";

export function ErrorMessage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight">
        This page couldn&apos;t load
      </h1>
      <p className="mt-3 mb-6 text-muted">
        Something went wrong on our side. Trying again often fixes it.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className={buttonStyles("solid")}
      >
        Try again
      </button>
    </>
  );
}
