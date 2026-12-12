import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Next.js keeps a form's page after leaving it. Put `key` on the form: a new
 * key makes a fresh one, so saved or cancelled text isn't there the next time.
 */
export function useFreshForm() {
  const [key, setKey] = useState(0);
  const router = useRouter();
  const reset = () => setKey(key + 1);

  function leaveTo(path: string) {
    reset();
    router.push(path);
  }
  return { key, reset, leaveTo };
}
