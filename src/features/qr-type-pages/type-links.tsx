import Link from "next/link";
import { localizePath, type Locale } from "@/i18n/config";
import { qrPageLinks, type QrPageWords } from "@/lib/qr/type-pages";

/**
 * Links to every per-type page, for visitors and for crawlers (internal links are how search
 * engines find and weigh these pages, so the anchors carry the search phrase: "Wi-Fi QR code").
 * The page being viewed (`current`, its unprefixed path) is shown but not linked. A section, not
 * a nav: the site footer (SiteFooter) is the one navigation landmark for these links.
 */
export function TypeLinks({ locale, t, current }: { locale: Locale; t: QrPageWords; current?: string }) {
  return (
    <section aria-labelledby="type-links-heading" className="flex flex-col gap-3 border-t border-border pt-8">
      <h2 id="type-links-heading" className="text-lg font-semibold">
        {t.typePages.allTypes}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {qrPageLinks(t).map(({ path, label }) => {
          const chip = "inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-medium";
          return (
            <li key={path}>
              {path === current ? (
                <span aria-current="page" className={`${chip} border-accent bg-accent-soft`}>
                  {label}
                </span>
              ) : (
                <Link
                  href={localizePath(locale, path)}
                  className={`${chip} border-border bg-surface text-muted transition-colors duration-150 hover:border-foreground/40 hover:text-foreground`}
                >
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
