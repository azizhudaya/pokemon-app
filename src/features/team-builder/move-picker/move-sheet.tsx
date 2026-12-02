"use client";

/** Phone presentation of the picker: a modal bottom sheet. */
import type { ReactNode } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";

interface MoveSheetProps {
  /** "2/4", shown next to the title. */
  count: string;
  onClose: () => void;
  children: ReactNode;
}

export function MoveSheet({ count, onClose, children }: MoveSheetProps) {
  return (
    <BottomSheet
      label="Moves"
      testId="move-sheet"
      onClose={onClose}
      heading={
        <>
          Moves <span className="mono text-[13px] font-medium text-fg-muted">{count}</span>
        </>
      }
    >
      {children}
    </BottomSheet>
  );
}
