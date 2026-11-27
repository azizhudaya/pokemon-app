import type { ReactNode } from "react";

interface PanelProps {
  label: string;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Panel({
  label,
  meta,
  children,
  className = "",
  bodyClassName = "",
}: PanelProps) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-header">
        <h2 className="label-strong">{label}</h2>
        {meta ? <span className="text-caption text-fg-muted">{meta}</span> : null}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
