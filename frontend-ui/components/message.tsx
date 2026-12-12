const tones = {
  info: { border: "border-link", text: "text-link" },
  success: { border: "border-success", text: "text-success" },
  warning: { border: "border-warning", text: "text-warning" },
  error: { border: "border-accent", text: "text-accent" },
};

export function Message({
  tone,
  title,
  children,
}: {
  tone: keyof typeof tones;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <p
      role="status"
      className={`rounded-[14px] border-2 bg-surface px-4.5 py-3 ${tones[tone].border}`}
    >
      <strong className={`font-semibold ${tones[tone].text}`}>{title}</strong>{" "}
      {children}
    </p>
  );
}
