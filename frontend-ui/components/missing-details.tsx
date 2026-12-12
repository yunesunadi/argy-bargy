import { Message } from "./message";

/** Says what couldn't be loaded, or shows nothing when all went well. */
export function MissingDetails({ missing }: { missing: string[] }) {
  if (missing.length === 0) return null;
  return (
    <div className="mb-3">
      <Message tone="warning" title="Some details are missing.">
        We couldn&apos;t load {new Intl.ListFormat("en-GB").format(missing)}.
      </Message>
    </div>
  );
}
