/** A team-wide rule broken: pointed out, never blocked. */
export function TeamWarning({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-warn/30 bg-warn/5 px-4 py-3 text-caption text-warn"
    >
      {children}
    </div>
  );
}
