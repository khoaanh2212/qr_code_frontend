"use client";

import {
  AtSign,
  Barcode,
  Contact,
  Link,
  Mail,
  MessageSquare,
  Phone,
  QrCode,
  Type,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import type { Messages } from "@/i18n/messages";
import type { QrType } from "@/lib/qr/types";
import { lookup } from "./fields";

const ICONS: Record<string, LucideIcon> = {
  url: Link,
  text: Type,
  wifi: Wifi,
  vcard: Contact,
  email: Mail,
  sms: MessageSquare,
  phone: Phone,
  social: AtSign,
  gs1: Barcode,
};

export const PILL =
  "inline-flex min-h-11 shrink-0 cursor-pointer snap-start items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium whitespace-nowrap text-muted transition-colors duration-150 hover:border-foreground/40 hover:text-foreground has-checked:border-accent has-checked:bg-accent-soft has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

// A straight tab strip on the generator's blue frame, after qr-code-generator.com: capitals in
// white, the chosen type filled in Navy with a white edge (3:1 against the frame). Radios underneath, so arrow keys move between types.
const TAB =
  "inline-flex min-h-11 shrink-0 cursor-pointer snap-start items-center gap-2 rounded-md px-3 text-sm font-semibold tracking-wide whitespace-nowrap text-white/85 uppercase transition-colors duration-150 hover:bg-white/10 hover:text-white has-checked:bg-navy has-checked:text-white has-checked:ring-1 has-checked:ring-white/70 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white";

/** QR type as a radio group: arrow keys move between types, as users of radios expect. */
export function TypePicker({
  t,
  types,
  value,
  onChange,
}: {
  t: Messages["generator"];
  types: QrType[];
  value: string;
  onChange: (type: string) => void;
}) {
  return (
    // min-w-0: a fieldset is min-content wide by default, which would stretch the page to the
    // width of the scrolling row on phones.
    <fieldset className="min-w-0">
      <legend className="sr-only">{t.typesLabel}</legend>
      {/* Phones scroll the strip sideways (no orphan row), wider screens wrap it.
          `relative` keeps the visually hidden radios inside the scroller, not the page. */}
      <div className="relative -my-1 flex snap-x gap-1 overflow-x-auto py-1 sm:flex-wrap sm:overflow-visible">
        {types.map(({ type }) => {
          const Icon = lookup<LucideIcon>(ICONS, type) ?? QrCode;
          return (
            <label key={type} className={TAB}>
              <input
                type="radio"
                name="qr-type"
                value={type}
                checked={value === type}
                onChange={() => onChange(type)}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
              <span>{lookup<string>(t.types, type) ?? type}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
