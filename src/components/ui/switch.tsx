"use client";

import { useId, type Ref } from "react";

/**
 * An on/off setting that takes effect at once (WAI-ARIA switch): one `<button role="switch">`
 * holding the track and the label, so the row toggles it (pointer and speech control alike) and
 * is at least a 44px target. The optional help line sits below, outside the button, and
 * describes it: inside, its words would be visible text missing from the control's name
 * (WCAG 2.5.3 Label in Name).
 */
export function Switch({
  label,
  help,
  checked,
  onChange,
  onLocked,
  ref,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /**
   * Set while the setting is not available: the switch reads as disabled (aria-disabled, dimmed)
   * but stays focusable, and a click runs this instead (to say why, and how to get it).
   */
  onLocked?: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  const helpId = useId();
  return (
    <div className="flex flex-col gap-0.5">
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-disabled={onLocked ? true : undefined}
        aria-describedby={help ? helpId : undefined}
        onClick={() => (onLocked ? onLocked() : onChange(!checked))}
        className="group flex min-h-11 cursor-pointer items-center gap-3 text-left focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent ${onLocked ? "opacity-50" : ""} ${
            checked ? "border-accent bg-accent" : "border-control bg-foreground/10"
          }`}
        >
          <span
            className={`inline-block size-5 rounded-full bg-white shadow-sm transition-transform duration-150 motion-reduce:transition-none ${
              checked ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </span>
        <span className="text-sm font-medium">{label}</span>
      </button>
      {help && (
        // Indented past the track (w-11 + gap-3), under the label it explains.
        <span id={helpId} className="pl-14 text-xs text-pretty text-muted">
          {help}
        </span>
      )}
    </div>
  );
}
