import { useId, type ReactNode } from "react";

/** A value with no alternative: looks like a select field, without the menu. */
export function ReadOnlyField({
  label,
  value,
  action,
}: {
  label: string;
  value: string;
  /** Rendered under the field, e.g. a way to unlock it. */
  action?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="field flex p-0">
        <input
          id={id}
          type="text"
          readOnly
          value={value}
          className="w-full bg-transparent px-3 py-2 text-sm text-fg outline-none"
        />
      </div>
      {action}
    </div>
  );
}
