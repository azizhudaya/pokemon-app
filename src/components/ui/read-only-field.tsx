import { useId, type ReactNode } from "react";
import { Lock } from "lucide-react";

/**
 * A value the player can't change here: a disabled field with a lock, and
 * optionally why. The cursor stays the plain arrow, not "not allowed".
 */
export function ReadOnlyField({
  label,
  value,
  note,
  action,
}: {
  label: string;
  value: string;
  /** Why it can't be changed, shown under the field. */
  note?: string;
  /** Rendered under the field, e.g. a way to unlock it. */
  action?: ReactNode;
}) {
  const id = useId();
  const noteId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="field field-locked flex items-center p-0">
        <input
          id={id}
          type="text"
          disabled
          readOnly
          value={value}
          aria-describedby={note ? noteId : undefined}
          className="w-full min-w-0 cursor-default truncate bg-transparent px-3 py-2 text-sm text-fg-dim opacity-100 outline-none [-webkit-text-fill-color:currentColor]"
        />
        <Lock size={13} strokeWidth={2} aria-hidden className="mr-3 shrink-0 text-fg-muted" />
      </div>
      {note ? (
        <p id={noteId} className="text-caption text-fg-muted">
          {note}
        </p>
      ) : null}
      {action}
    </div>
  );
}
