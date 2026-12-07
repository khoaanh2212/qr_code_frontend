"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { plural } from "@/i18n/plural";
import type { CodeStats } from "@/lib/api/types";
import { countryName } from "./breakdown";
import { WORLD_PATHS, WORLD_VIEWBOX } from "./world-paths";

/** No scans, then four steps of Azure from light to Navy: one hue, light to dark. */
const FILLS = ["#e7e5e4", "#b9d5f5", "#7fb3ee", "#0b72d9", "#0b3a6e"] as const;

/**
 * A country's colour step for `scans` out of the most scans in one country: 0 for none, then 1-4
 * on a square-root scale, so a country with one scan still shows next to one with thousands.
 */
export function mapLevel(scans: number, max: number): number {
  if (scans <= 0 || max <= 0) return 0;
  return Math.max(1, Math.ceil(Math.sqrt(scans / max) * 4));
}

/**
 * Scans per country on a world map (after QR TIGER's scan map). Hovering or tapping a country
 * names it with its scans. The same numbers are in the country list beside it, so the shapes are
 * hidden from assistive technology and the figure only says what it shows.
 */
export function ScanMap({ t, locale, entries }: { t: Messages["codes"]; locale: Locale; entries: CodeStats["countries"] }) {
  const i = t.insights;
  const [tip, setTip] = useState<{ code: string; x: number; y: number } | null>(null);
  const scans = useMemo(() => new Map(entries.filter((e) => Object.hasOwn(WORLD_PATHS, e.value)).map((e) => [e.value, e.scans])), [entries]);
  const max = Math.max(0, ...scans.values());
  // The shapes depend on the data only: moving the pointer re-renders the tip, not 174 paths.
  const shapes = useMemo(
    () =>
      Object.entries(WORLD_PATHS).map(([code, d]) => {
        const level = mapLevel(scans.get(code) ?? 0, max);
        // A thin surface line keeps neighbours with the same step apart.
        return <path key={code} d={d} data-country={code} data-level={level} fill={FILLS[level]} stroke="var(--surface)" strokeWidth={0.5} />;
      }),
    [scans, max],
  );

  // One listener for the whole map; a tap shows the same as hovering does.
  const point = (e: React.MouseEvent<SVGSVGElement>) => {
    const code = e.target instanceof Element ? e.target.getAttribute("data-country") : null;
    const box = e.currentTarget.parentElement?.getBoundingClientRect();
    setTip(code && box ? { code, x: e.clientX - box.left, y: e.clientY - box.top } : null);
  };

  return (
    <figure aria-label={i.mapLabel} className="flex flex-col gap-3">
      <div className="relative">
        <svg
          viewBox={WORLD_VIEWBOX}
          aria-hidden="true"
          // Hovering a country dims the others.
          className="block h-auto w-full [&_path]:transition-opacity [&_path]:duration-100 [&:has(path:hover)_path:not(:hover)]:opacity-70"
          onMouseOver={point}
          onMouseMove={point}
          onClick={point}
          onMouseLeave={() => setTip(null)}
        >
          {shapes}
        </svg>
        {tip && (
          <div
            className="pointer-events-none absolute z-10 -translate-y-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shadow-sm"
            // Beside the pointer, on the side with room.
            style={{ top: tip.y - 8, ...(tip.x < 240 ? { left: tip.x + 8 } : { right: `calc(100% - ${tip.x - 8}px)` }) }}
          >
            {countryName(tip.code, locale, t.unknown)}: {plural(locale, t.list.scans, scans.get(tip.code) ?? 0)}
          </div>
        )}
      </div>
      <div aria-hidden="true" className="flex items-center gap-2 text-xs text-muted">
        <span>{i.mapFewer}</span>
        <span className="flex">
          {FILLS.slice(1).map((fill) => (
            <span key={fill} className="h-2.5 w-6 first:rounded-l-[2px] last:rounded-r-[2px]" style={{ background: fill }} />
          ))}
        </span>
        <span>{i.mapMore}</span>
        <span className="tabular-nums">({new Intl.NumberFormat(locale).format(max)})</span>
      </div>
    </figure>
  );
}
