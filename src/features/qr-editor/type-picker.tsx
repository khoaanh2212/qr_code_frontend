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
import NextLink from "next/link";
import type { MouseEvent } from "react";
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
// white, the chosen type filled in Navy with a white edge (3:1 against the frame).
const TAB =
  "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-md px-3 text-sm font-semibold tracking-wide whitespace-nowrap text-white/85 uppercase transition-colors duration-150 hover:bg-white/10 hover:text-white aria-[current=page]:bg-navy aria-[current=page]:text-white aria-[current=page]:ring-1 aria-[current=page]:ring-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/**
 * QR types as links: each type is a page ("/vi/ma-qr-wifi"; the home page for a type without
 * one), so a type is chosen by following its link, never by arrowing through a group (a radio
 * that loads a page on change surprises keyboard users). `onPick` runs first and may keep the
 * visitor on this page (a type of the page being viewed).
 */
export function TypePicker({
  t,
  types,
  value,
  hrefs,
  onPick,
}: {
  t: Messages["generator"];
  types: QrType[];
  value: string;
  /** Each type's localized page. */
  hrefs: Readonly<Record<string, string>>;
  onPick: (type: string, event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <nav aria-label={t.typesLabel}>
      {/* Phones scroll the strip sideways (no orphan row), wider screens wrap it. */}
      <ul className="-my-1 flex snap-x gap-1 overflow-x-auto py-1 sm:flex-wrap sm:overflow-visible">
        {types.map(({ type }) => {
          const Icon = lookup<LucideIcon>(ICONS, type) ?? QrCode;
          return (
            <li key={type} className="flex">
              <NextLink
                href={hrefs[type]}
                scroll={false}
                aria-current={value === type ? "page" : undefined}
                onClick={(e) => onPick(type, e)}
                className={TAB}
              >
                <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                <span>{lookup<string>(t.types, type) ?? type}</span>
              </NextLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
