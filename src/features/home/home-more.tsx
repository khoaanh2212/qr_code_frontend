import {
  AppWindow,
  AtSign,
  Barcode,
  Briefcase,
  CalendarDays,
  ChevronDown,
  Contact,
  Download,
  FileText,
  Images,
  Link as LinkIcon,
  ListTree,
  Mail,
  MessageSquare,
  MessageSquareText,
  MousePointerClick,
  Music,
  PenLine,
  Phone,
  Star,
  Ticket,
  Type,
  UtensilsCrossed,
  Video,
  Wifi,
  IdCard,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { HOSTED_PAGES, TYPE_PAGES } from "@/lib/qr/type-pages";
import { faqJsonLd } from "@/features/qr-type-pages/type-guide";

type T = Messages["home"];

/** Part 2 of the home page after qr-code-generator.com's home (DESIGN.md "The Home Exception"). */

/** The three steps, each with its picture of the generator's part it names. */
export function HowItWorks({ t }: { t: T }) {
  const s = t.steps;
  const steps: [LucideIcon, string, string][] = [
    [MousePointerClick, s.step1Title, s.step1],
    [PenLine, s.step2Title, s.step2],
    [Download, s.step3Title, s.step3],
  ];
  return (
    <section aria-labelledby="steps-heading" className="flex flex-col gap-8">
      <header className="flex flex-col items-center gap-2 text-center">
        <h2 id="steps-heading" className="text-3xl font-semibold tracking-tight text-balance">
          {s.title}
        </h2>
        <p className="max-w-prose text-pretty text-muted">{s.intro}</p>
      </header>
      <ol className="grid gap-4 md:grid-cols-3">
        {steps.map(([Icon, title, text], i) => (
          <li key={title} className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface">
            <span aria-hidden="true" className="flex aspect-[16/9] items-center justify-center bg-accent-soft">
              <Icon className="size-14 text-accent" strokeWidth={1.25} />
            </span>
            <span className="flex flex-col gap-2 p-5">
              {/* The order matters here: the number is part of the step. */}
              <span className="flex size-8 items-center justify-center rounded-md bg-accent text-sm font-semibold text-accent-foreground tabular-nums">
                {i + 1}
              </span>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="text-sm text-pretty text-muted">{text}</p>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const STATIC_ICONS: Record<string, LucideIcon> = { url: LinkIcon, text: Type, wifi: Wifi, vcard: Contact, email: Mail, sms: MessageSquare, phone: Phone };
const PAGE_ICONS: Record<string, LucideIcon> = {
  pdf: FileText,
  menu: UtensilsCrossed,
  app: AppWindow,
  contact: IdCard,
  links: ListTree,
  social: AtSign,
  coupon: Ticket,
  event: CalendarDays,
  images: Images,
  audio: Music,
  video: Video,
  business: Briefcase,
  feedback: MessageSquareText,
  rating: Star,
};

/** Every kind of code, as a grid of tiles leading to its page: free static codes, then hosted pages. */
export function TypesGrid({ t, locale }: { t: Pick<Messages, "home" | "typePages" | "hostedPages" | "pages">; locale: Locale }) {
  const g = t.home.types;
  const groups: { title: string; intro: string; tiles: { path: string; label: string; help?: string; Icon: LucideIcon }[] }[] = [
    {
      title: g.staticTitle,
      intro: g.staticIntro,
      tiles: TYPE_PAGES.map(({ slug, type }) => ({ path: `/${slug}`, label: t.typePages.pages[type].linkLabel, Icon: STATIC_ICONS[type] ?? Barcode })),
    },
    {
      title: g.hostedTitle,
      intro: g.hostedIntro,
      tiles: HOSTED_PAGES.map(({ slug, page }) => ({
        path: `/${slug}`,
        label: t.hostedPages.pages[page].linkLabel,
        help: t.pages.types[page].help,
        Icon: PAGE_ICONS[page] ?? FileText,
      })),
    },
  ];
  return (
    <section aria-labelledby="types-heading" className="flex flex-col gap-8">
      <h2 id="types-heading" className="text-center text-3xl font-semibold tracking-tight text-balance">
        {g.title}
      </h2>
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-semibold">{group.title}</h3>
            <p className="text-sm text-pretty text-muted">{group.intro}</p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {group.tiles.map(({ path, label, help, Icon }) => (
              <li key={path}>
                <Link
                  href={localizePath(locale, path)}
                  className="flex h-full min-h-11 items-start gap-3 rounded-lg border border-border bg-surface p-4 transition-colors duration-150 hover:border-foreground/40"
                >
                  <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" strokeWidth={1.75} />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-semibold">{label}</span>
                    {help && <span className="text-xs text-pretty text-muted">{help}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** The home page's questions in three groups, answers in the HTML. */
export function HomeFaq({ t }: { t: T }) {
  const f = t.faq;
  const groups: [string, [string, string][]][] = [
    [f.basics, [[f.q1, f.a1], [f.q2, f.a2], [f.q3, f.a3], [f.q4, f.a4]]],
    [f.design, [[f.q5, f.a5], [f.q6, f.a6], [f.q7, f.a7], [f.q8, f.a8]]],
    [f.printing, [[f.q9, f.a9], [f.q10, f.a10], [f.q11, f.a11], [f.q12, f.a12]]],
  ];
  return (
    <section aria-labelledby="home-faq-heading" className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <JsonLd data={faqJsonLd(groups.flatMap(([, items]) => items))} />
      <h2 id="home-faq-heading" className="text-center text-3xl font-semibold tracking-tight">
        {f.title}
      </h2>
      {groups.map(([title, items]) => (
        <div key={title} className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold">{title}</h3>
          <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
            {items.map(([q, a]) => (
              <details key={q} className="group px-4">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <p className="max-w-prose pb-4 text-pretty text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
