---
name: ProofQR
description: An honest QR code generator whose interface reads like a print proof.
colors:
  paper: "#fafaf9"
  ink: "#1c1917"
  ink-muted: "#57534e"
  rule: "#d6d3d1"
  control-edge: "#78716c"
  sheet: "#ffffff"
  signal-blue: "#0b72d9"
  on-signal: "#ffffff"
  signal-blue-strong: "#095cb0"
  signal-wash: "#e8f1fb"
  navy: "#0b3a6e"
  masthead: "#e8eff7"
  stop-red: "#b91c1c"
  caution-amber: "#92400e"
  caution-bar: "#f59e0b"
  paper-dark: "#0c0a09"
  ink-dark: "#f5f5f4"
  ink-muted-dark: "#a8a29e"
  rule-dark: "#44403c"
  control-edge-dark: "#8a837c"
  sheet-dark: "#1c1917"
  signal-blue-dark: "#38bdf8"
  on-signal-dark: "#082f49"
  signal-wash-dark: "#0c2238"
  masthead-dark: "#121a22"
  stop-red-dark: "#fca5a5"
  caution-amber-dark: "#fcd34d"
typography:
  display:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
  title:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.55
  body:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  caption:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
  spec:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
    fontFeature: "\"tnum\""
rounded:
  proof: "2px"
  control: "6px"
  panel: "8px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "32px"
  2xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.on-signal}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "44px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "44px"
  type-tile:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.panel}"
    padding: "12px 8px"
  type-tile-selected:
    backgroundColor: "{colors.signal-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "12px 8px"
  segment-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    padding: "0 16px"
    height: "44px"
  panel:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.panel}"
    padding: "20px"
  masthead:
    backgroundColor: "{colors.masthead}"
    textColor: "{colors.ink}"
    height: "68px"
---

# Design System: ProofQR

## Overview

**Creative North Star: "The Print Proof"**

Everything this product makes ends up printed: on a menu, a table tent, a shop window, a business
card. The interface is the proof sheet that comes before the print run. A proof is trusted because
it is exact: it shows precisely what will be printed, its size and format, and it never shows
something that will not come out right. That is the standard every screen is held to.

The voice is assured and professional. Calm warm paper instead of cold grey, deep ink for text, one
signal color for action and readiness, precise numbers in a monospaced spec line. Controls are the
standard ones of the web, drawn firmly: clear borders, generous touch targets, unmistakable states.
Personality lives in exact details, never in decoration: the crop marks around the preview, the
spec line under it, a themed caret and text selection. The visual world rejects the free-tool
category look outright: no ad banners, pop-ups, blinking upgrade buttons or fake countdowns, and no
decorative purple gradients, glassmorphism or neon glow.

**Key Characteristics:**
- Warm paper ground, deep ink text, one signal blue for action and state.
- Standard web controls, firm borders (3:1 or better), 44 px touch targets on phones.
- Flat surfaces separated by rules and tone; shadows only for what floats above content.
- A proof frame with crop marks whose color carries the state of what it holds.
- Exact measurements in a monospaced, tabular spec voice.

## Colors

A restrained warm-stone palette with a single blue signal; every color has a light and a dark value
and both are tokens.

### Primary
- **Signal Blue** (`signal-blue`, dark `signal-blue-dark`): the only accent. Primary buttons, the
  selected type tile's border, focus rings, text selection, the caret, checkbox and slider fill,
  the "saved" check. It means "act here" or "this is ready".
- **On Signal** (`on-signal`, dark `on-signal-dark`): text and icons placed on Signal Blue.
- **Signal Wash** (`signal-wash`, dark `signal-wash-dark`): the quiet fill of a selected tile; the
  only tinted surface.

**Light only.** Since 2026-11-27 the app has one theme, light: following the system's dark mode made
it look too dark (user decision). The `*-dark` tokens below are kept for an opt-in dark theme later;
nothing uses them now, and `:root` declares `color-scheme: light`.

### Neutral
- **Paper** (`paper`, dark `paper-dark`): the page ground. Warm, never pure white.
- **Sheet** (`sheet`, dark `sheet-dark`): panels, inputs and tiles that sit on the paper.
- **Masthead** (`masthead`, dark `masthead-dark`): the header band, a blue-tinted paper that gives
  the shell its color without competing with the signal.
- **Ink** (`ink`, dark `ink-dark`): headings, body text, values.
- **Ink Muted** (`ink-muted`, dark `ink-muted-dark`): help text, captions, the spec line; 6:1 or
  better on paper.
- **Rule** (`rule`, dark `rule-dark`): dividers and panel outlines; structure, not interaction.
- **Control Edge** (`control-edge`, dark `control-edge-dark`): borders of anything you can type
  into or press; 3:1 against the sheet (WCAG 1.4.11).

### State
- **Stop Red** (`stop-red`, dark `stop-red-dark`): errors at a field, a refused download, invalid
  borders, the crop marks of a proof that failed.
- **Caution Amber** (`caution-amber`, dark `caution-amber-dark`): blocked but recoverable (low
  contrast, incomplete content) and the crop marks of a proof that cannot print yet.

### Named Rules
**The One Signal Rule.** Signal Blue is the only accent. As text it sits on Paper or Sheet only (4.5:1);
on Signal Wash or the Masthead it is for icons and edges (3:1). It marks the primary action of an area and
state, never decoration; there is at most one blue button in view per area.

**The Two Edges Rule.** Rule color outlines structure; Control Edge outlines what responds to
input. A border that looks interactive must be interactive.

**The Paper Rule.** The QR code always sits on white. A proof is never shown on a dark tile.

**The Pricing Exception (user's decision, 2026-12-01).** `/pricing` follows qr-code-generator.com's
pricing look, in ProofQR's own colours: each plan card has a tinted header block (Signal Blue Soft on
the most popular plan, a 4% ink tint on the others), every plan's button is Signal Blue, the yearly
saving (when yearly prices return) is a soft-blue pill, and the Enterprise note is a Signal Blue band with white text. Nothing
else on the site takes these tints; their logo, fonts, wording and illustrations are never used.

**The Home Exception (user's decision, 2026-12-01).** The home page follows qr-code-generator.com's
home the same way: the generator sits on a full-width Navy band (2026-12-02: Ink read as too dark) (`mx-[calc(50%-50vw)]`), inside a Paper card, under a small capital
title in Signal Blue Dark, with three promises below it; use cases are Signal Blue Soft tiles; the
call to sign up is a Signal Blue band with a white button. (2026-12-02, after the reference's header:) the
site header sits on the Navy band in white at the top of the home page and turns into the light
Masthead over the first 6rem of scrolling (a CSS scroll timeline; without one it stays light); the
band carries cover art of soft shapes two shades lighter than Navy, drawn from ProofQR's own marks
(crop corner, rounded finder ring, starburst, pills) (2026-12-07, user's request: the per-type pages
put their title and generator on the same band, `HeroBand`, with the header on it too; the mobile page types put their sample there on a Paper card); the generator (home and per-type pages) is a
Navy Soft (`#1f5089`) frame holding a straight tab strip of the free types (capitals in white, the
chosen one filled Navy with a white edge) over a white card. Header account links are pills everywhere: "Log in" outlined in the text colour, "Sign up"
filled Signal Blue. The generator keeps its white panel, so
the QR code still sits on white. No user counts, customer logos or photos: there are none to show.

**The Footer Exception (user's decision, 2026-12-02).** The public footer follows qr-code-generator.com's
footer layout: a full-width Signal Blue Strong band (the reference's brand-blue footer; Ink read as
too dark), the mark (white centre) and promise on the left, short link columns with small white
capital titles (static codes; hosted pages in two sub-columns; product and legal
stacked in one column), links in white at 85%, and the QR Code trademark notice under a faint rule.
No social icons, badges or language picker: there are no accounts or certifications to show, and the
header already carries the language.

## Typography

**Body Font:** Geist (with Arial, Helvetica, sans-serif), self-hosted through `next/font`.
**Label/Mono Font:** Geist Mono, for hex values, sizes and the spec line only.

**Character:** one well-tuned sans carries every role, as a working tool should; the mono face is
reserved for measured values, so a number set in mono always means "exact".

### Hierarchy
- **Display** (600, 1.875rem, 1.2, tracking -0.025em, balanced): the page title, once per page.
- **Headline** (600, 1.5rem, 1.33): titles of auth and account pages.
- **Title** (600, 1.125rem, 1.55): section headings inside a tool (Content, Design, Preview,
  Download).
- **Body** (400, 1rem, 1.5): input values and running text; intros capped at 65ch and wrapped with
  `text-wrap: pretty`.
- **Label** (500, 0.875rem, 1.43): field labels, tile labels, buttons in compact places.
- **Caption** (400, 0.75rem, 1.33): help text and field errors under inputs.
- **Spec** (Geist Mono 400, 0.75rem, tabular numerals): measurements and codes (`PNG · 1024 × 1024 px`,
  `#0B72D9`).

### Named Rules
**The Measured Mono Rule.** Monospace appears only for values that are measured or exact (sizes,
colors, codes). Never for headings, labels or decoration.

**The Fixed Scale Rule.** Sizes are fixed rem steps (ratio about 1.2); no fluid clamp() type in the
product.

## Layout

A single centered column of 72rem (`max-w-6xl`) with a 16px gutter on public pages. Tool pages use a
two-column grid on large screens: the work on the left, the proof on the right in a 22rem column
that stays in view (sticky, 24px from the top); the gap between columns is 40px. On phones
everything stacks in task order: type row, content, design, proof, with a bottom bar that brings
the proof and its download into reach when it is off screen. Breakpoints: 640px (`sm`) and 1024px
(`lg`). Rhythm: 8px for grouped items, 16px inside a section, 32px between sections, 40px between
columns. Known drift: auth and account pages still use a 64rem container (`max-w-5xl`); move them
to 72rem when they are designed.

The codes list is the one page that spans the viewport (an app shell): from 1024px a 15rem column
pinned to the left edge holds the folders, separated by a Rule line, and stays in view while the
codes scroll; the codes sit in a centered 56rem column (`max-w-4xl`) in the remaining width, and
the masthead spans the viewport with them. Below 1024px the column becomes a panel that slides in
from the left over a dimmed page (a modal `<dialog>`, 20rem wide at most, never the full width, so
the page stays visible behind it); it opens from "Filters" in the toolbar and closes on a choice,
Escape, its close button or a tap outside. Every other app page keeps the centered column.

A code's card in the list reads left to right: selection, the code on white with a download disc
on its corner, name and facts, then shortcuts above the scan count. The count is the card's one
large figure (the title size, tabular numerals), set in Ink with its unit in muted text beside it.
Below 640px the same parts stack and the code grows to 9rem on a tinted panel in the middle.

A guided flow (creating a code) names its steps in a row under the title: a numbered disc and a
label each, the current one in Signal Blue, the others outlined. Its actions live in a bar fixed to
the bottom edge at every width (Surface, a Rule line above, the primary action last), and the page
keeps room below so nothing ends under it. The design step is the tool-page grid: options left, the
proof right in the 22rem column that stays in view; below 1024px the proof comes first and the bar
shows it as a 44px thumbnail that jumps back to it.

A report page (a code's insights) is built from Surface panels with a Rule outline and 20px
padding, 16px apart: what the thing is, then its figures, then its charts two abreast from 1024px.
A figure is the display size with tabular numerals under a muted label. Charts use Signal Blue for
the main series and its 35% tint for the secondary one, never a second hue; every chart has its
numbers as a table behind a toggle.

## Elevation & Depth

Flat by default. Surfaces separate by tone (paper, sheet, masthead) and by a 1px rule, not by
shadow. Shadows exist only for layers that float above content and must read as detached.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 8px 24px rgb(0 0 0 / 0.12)`): menus and popovers (the language menu).
- **Dock** (`box-shadow: 0 -4px 16px rgb(0 0 0 / 0.08)`): the bar fixed to the bottom of the phone
  screen.

### Named Rules
**The Float-Only Rule.** A shadow means "this sits above the page". Panels, tiles, inputs and
buttons never carry one.

## Shapes

Gently rounded, never pill-shaped. Controls (inputs, buttons, segmented toggles) use 6px; panels and
type tiles use 8px; the white tile behind the QR code uses 2px, so the code reads as a printed
square. Borders are 1px; crop marks are 2px L-shapes, 16px on each arm, at the four corners of the
proof.

## Components

### Buttons
Firm and unambiguous.
- **Shape:** gently rounded (6px).
- **Primary:** Signal Blue fill, On Signal text, 600 weight, 48px tall, with a leading icon when it
  starts a file action (download). One per area.
- **Secondary:** sheet fill, Control Edge border, ink text, 44px tall; hover adds a 5% ink tint.
- **Hover / Focus / Disabled:** a Signal Blue fill darkens to Signal Blue Strong on hover (opacity would take white text below
  4.5:1), other buttons lower opacity to 90% (150ms); focus shows a 2px Signal Blue
  outline offset 2px; disabled drops to 40% opacity with a not-allowed cursor, and the reason is
  always written next to it.

### Type Tiles
The row of QR types: icon above label, the familiar pattern of the category.
- **Style:** sheet fill, Rule border, Ink Muted label, 20px Lucide icon at 1.75 stroke.
- **Selected:** Signal Blue border, Signal Wash fill, Ink label. Native radios underneath, so arrow
  keys move between types.
- **Phones:** one horizontally scrolling row with snap points; seven equal columns from 640px.

### Inputs / Fields
- **Style:** sheet fill, Control Edge border, 6px radius, 44px tall, 1rem text.
- **Focus:** the global 2px Signal Blue outline; the caret is Signal Blue.
- **Error:** Stop Red border and a Stop Red caption under the field saying exactly what is wrong;
  shown once, at the field, after the user leaves it.
- **Help:** an Ink Muted caption under the field, linked with `aria-describedby`.

### Segmented Toggle
Two or three mutually exclusive options (PNG / SVG): a Control Edge outline around 44px segments;
the selected segment is Ink filled with Paper text, set in the spec voice.

### Navigation
- **Masthead:** the blue-tinted band at the top; product name left, language menu and account
  links right, every target 44px tall.
- **Language menu:** a disclosure (languages icon, current language, chevron) opening a Float list
  of real links, each in its own language.

### Brand mark
The ProofQR mark is the proof frame in miniature: a QR finder pattern (7 × 7 modules, one-module
ring, 3 × 3 centre) whose centre is Signal Blue, inside four crop marks.
- **Component:** `LogoMark` / `Logo` (mark + name, 600 weight, tight tracking) in
  `src/components/brand/logo.tsx`; ink follows `currentColor`, gaps are transparent, so it works on
  paper and dark grounds. Headers show the full logo; it links home (public) or to the dashboard
  (app).
- **Files:** `src/app/icon.svg` and `src/app/favicon.ico` (paper tile; crop marks drawn 20% heavier
  so they survive 16 px), `src/app/apple-icon.tsx` (180 px),
  `src/app/[lang]/(marketing)/opengraph-image.tsx` (1200 × 630, mark + name + the page's promise in
  its language).
- **Rules:** never redraw it as a scannable code, never add modules, keep the blue centre the only
  color, and keep it at least 16 px (the crop marks drop below that).

### Print Proof (signature)
The preview of the code.
- A square frame up to 18rem with four crop marks. The marks carry state: Ink at 40% when the code
  is ready to print, Caution Amber when the content is incomplete, invalid or too low in contrast,
  Stop Red when the server refused it.
- Inside, the code on a white tile (2px radius). While a newer render loads, the current image
  dims to 50%. A code that cannot print is never shown; a QR outline icon takes its place.
- Under it, the spec line (format · size in px) in the spec voice, then one status line that says
  what is missing or wrong, naming the field.

## Do's and Don'ts

### Do:
- **Do** keep Signal Blue for the primary action and for state; one blue button per area.
- **Do** outline every control with Control Edge (`#78716c` / `#8a837c`) and every structure with Rule.
- **Do** make touch targets at least 44px tall on phones.
- **Do** set measured values (sizes, hex colors, codes) in Geist Mono with tabular numerals.
- **Do** show the QR code on white, framed by crop marks that tell its state.
- **Do** theme the browser's own surfaces: text selection, caret, focus ring, `accent-color`.
- **Do** keep transitions between 150 and 250ms and for state changes only; respect reduced motion.

### Don't:
- **Don't** use the free-tool category look: no ad banners, pop-ups, blinking "Upgrade" buttons or fake countdowns.
- **Don't** use decorative purple gradients, glassmorphism or neon glow. The one blur in the system is the phone bar's backdrop, there for legibility over scrolling content.
- **Don't** put shadows on panels, tiles, inputs or buttons; shadows are for floating layers only.
- **Don't** show a QR code that cannot be printed or scanned, even dimmed.
- **Don't** use monospace for headings, labels or as a "technical" costume.
- **Don't** add a second accent color or tint surfaces other than the selected tile.
