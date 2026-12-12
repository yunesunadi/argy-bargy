/** A filled label, such as "Accepted". */
export function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-solid px-2.5 py-0.5 text-sm font-semibold text-on-solid">
      {children}
    </span>
  );
}
