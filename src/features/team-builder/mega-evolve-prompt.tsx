"use client";

import { useId, useRef } from "react";
import { useModalDialog } from "@/components/ui/hooks/use-modal-dialog";

interface MegaEvolvePromptProps {
  baseName: string;
  megaName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asked right after a species is given its own Mega Stone. */
export function MegaEvolvePrompt({ baseName, megaName, onConfirm, onCancel }: MegaEvolvePromptProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useModalDialog(panelRef, onCancel, confirmRef);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center bg-fg/25 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        ref={panelRef}
        className="panel w-full max-w-md p-5 shadow-[0_24px_64px_rgba(0,0,0,0.18)] animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className="label-strong">
          Mega Evolve {baseName} into {megaName}?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-fg-dim">
          Its types, stats and ability change, and the Mega Stone stays locked until you revert.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn">
            Keep base form
          </button>
          <button ref={confirmRef} type="button" onClick={onConfirm} className="btn btn-primary">
            Mega Evolve
          </button>
        </div>
      </div>
    </div>
  );
}
