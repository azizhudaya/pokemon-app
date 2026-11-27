import { X } from "lucide-react";

export function CloseButton({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={`${label} (Esc)`}
      className="flex size-8 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-void hover:text-fg"
    >
      <X size={18} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
