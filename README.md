# ProofQR – Frontend

Customer web app of ProofQR, the honest QR code generator, built with Next.js 16 (App Router, Cache Components),
React 19, TypeScript and Tailwind CSS 4. It talks to the Go API in `qrcode_generator_backend`.

## Getting started

Requires Node 22+ and pnpm.

```bash
pnpm install
cp .env.example .env.local     # API and site origins
pnpm dev                       # http://localhost:3000
```

Run the API locally with `make up` in the backend repository; it serves http://localhost:8080 and
already allows http://localhost:3000 (`CORS_ALLOWED_ORIGINS`).

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm check` | ESLint, TypeScript and unit tests |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm build` / `pnpm start` | Production build and server |

## Languages

English, Tiếng Việt, Español, Deutsch, Français, Português. English lives at the root (`/`,
`/login`); every other language has a prefix (`/vi`, `/vi/login`). Internally every route is under
`src/app/[lang]`: `src/proxy.ts` rewrites unprefixed URLs to `/en/...` and redirects `/en/...` to
the unprefixed URL, so each page has one URL. There is no redirect based on `Accept-Language`:
pages stay cacheable and crawlers see what they asked for; visitors pick a language with the
switcher. Public pages carry `hreflang` alternates (`x-default` = English) and the sitemap lists
every language.

Translations live in `src/i18n/messages/<locale>.ts`. English (`en.ts`) is the reference: the
other files must have exactly its keys (`satisfies Messages`, checked by `tsc`) and the same
`{placeholders}` (checked by a unit test). Server components read them with `getMessages()`;
client components receive the part they need as props.

The global 404 page has no route and so no locale on the server: it renders English and switches
to the language of the URL in the browser, with its few texts in `src/i18n/not-found.ts`.

> The `es`, `de`, `fr` and `pt` texts were written without a native speaker's review. Have them
> reviewed before launch.

To add a language: add it to `LOCALES` and `LOCALE_NAMES` in `src/i18n/config.ts`, add
`src/i18n/messages/<locale>.ts`, and register it in `src/i18n/messages/index.ts`.

## Site structure

Public pages and the logged-in app are two root layouts in one repository and one domain:

| | `src/app/[lang]/(marketing)` | `src/app/[lang]/(private)` |
|---|---|---|
| Paths (any language prefix) | `/`, per-type pages, pricing, legal | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/report`, `/app/...` |
| Rendering | Prerendered, cached at the CDN | Per request |
| Login | Never required | Required under `/app` |
| CSP | `script-src 'self' 'unsafe-inline'` (Next.js inline payload; a nonce cannot live in cached HTML) | `script-src 'nonce-…' 'strict-dynamic'`, fresh per request |
| API client | `publicApi` (no cookies) | `sessionApi` (session cookie) |
| Indexing | Indexed, in the sitemap | `noindex`, disallowed in robots.txt |

Two root layouts are deliberate: navigating between them is always a full page load, so a page
never keeps the other surface's CSP after a client-side navigation.

```
src/
  app/
    [lang]/
      (marketing)/     public pages, root layout, prerendered per language
      (private)/       root layout rendered per request (nonce)
        (auth)/        login, register, password reset, email verification
        app/           /app/... – the logged-in app
    global-not-found.tsx
    robots.ts, sitemap.ts
  proxy.ts             language routing, CSP per surface, noindex and no-store for private pages
  i18n/                locales, message catalogs, hreflang helpers
  features/            one folder per feature (auth, dashboard, qr-editor, ...)
  lib/                 API client, config, security (CSP), navigation (return_to)
  components/          design system and the shared <html> document
  styles/              global CSS (Tailwind)
```

Rules (enforced by ESLint where possible):

- Route files are never imported; shared code lives in `features`, `lib` and `components`, so the
  two surfaces can move to separate deployments (e.g. `app.<domain>`) by moving folders.
- Marketing pages never import `sessionApi` or `src/features/auth` and never render user-supplied
  content: they share an origin with the app, so script running there could call the API as the
  logged-in user. For the same reason, any analytics on marketing pages should be first-party
  and loaded from `'self'`.
- No `dangerouslySetInnerHTML`.
- `return_to` values go through `safeReturnTo` (no open redirects, mirrors the backend rule).

## Security headers

Every response: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy`,
`Cross-Origin-Opener-Policy: same-origin`. HSTS is set at the edge (Cloudflare). The CSP is built in
`src/lib/security/csp.ts` and set in `src/proxy.ts`.

## Configuration

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Origin of the API. Required for production builds. |
| `NEXT_PUBLIC_SITE_URL` | Public origin of this site (canonical URLs, sitemap). Required for production builds. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key (sign-up, resend, forgot password). Required for production builds; empty locally. |

`NEXT_PUBLIC_*` values are inlined into the browser bundle at build time: never put secrets there.

## Docker

One image serves both the public pages and `/app` (they are one Next.js app with two root layouts;
see "Site structure"). The `Dockerfile` builds the standalone server (`output: "standalone"`) and
runs it on distroless Node 22 as a non-root user, with a healthcheck on `/robots.txt`.

The `NEXT_PUBLIC_*` values are build arguments, so build one image per environment:

```sh
docker build -t proofqr-web \
  --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 \
  --build-arg NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA .

docker run --rm -p 127.0.0.1:3000:3000 --read-only \
  --tmpfs /app/.next/cache:uid=65532,gid=65532 --tmpfs /tmp \
  --cap-drop ALL --security-opt no-new-privileges:true proofqr-web
```

The root filesystem can be read-only; Next.js only writes its cache to `/app/.next/cache`.
To run it next to the API, use `make up-web` in the backend repository: its compose `web` service
builds this `Dockerfile` with local values.
Where it runs in production (VPS next to the API, or a managed host) is decided with the backend's
deploy item (backend `docs/PLAN.md`, Phase 1 item 11).

## Roadmap

1. ~~Generator on the home page~~ Done (`src/features/qr-editor`): type forms built from
   `GET /v1/qr/types`, live preview (GET for plain content, POST for Wi-Fi, vCard and logos, so
   secrets never land in URLs), contrast check, logo upload, PNG/SVG download.
2. ~~Auth pages~~ Done (`src/features/auth`): sign-up with Turnstile and a check-email screen,
   login with `return_to`, email verification and password reset (tokens read from the URL
   fragment, then removed), forgot password, logout. Sign-up sends the page's language, and the
   profile page has an "Email language" choice (saved on change): emails and the pages they link
   to follow it (backend PLAN item 71).
3. ~~Account pages~~ Done (`src/features/account`, `/app/account`): profile and display name,
   password change, account deletion, logged-in devices. Not in the API yet (backend PLAN):
   email change, personal data export, time zone, usage counters.
4. ~~Per-type public pages~~ Done (`src/features/qr-type-pages`, one route folder per slug, `src/lib/qr/type-pages.ts`):
   `/url-qr-code`, `/text-qr-code`, `/wifi-qr-code`, `/vcard-qr-code`, `/email-qr-code`,
   `/sms-qr-code`, `/phone-qr-code` in every language, each opening the generator on its type.
   Below it, server-rendered text that is specific to the type (the generator renders in the
   browser, so this is what search engines read): how-to steps, two paragraphs of details, four
   questions. Linked from the home page and the footer of every public page with "Wi-Fi QR code"
   style anchors, and listed in the sitemap. Slugs are English in every language and never change
   once published (a rename needs a 308 redirect). Copy rules: claims must match what the API
   does (static content, nothing stored, no scan tracking); check facts in the backend encoders.
   Structured data (JSON-LD) done: `FAQPage` on every per-type page and the home FAQ,
   `Organization` and `WebSite` on the home page, emitted by `src/components/json-ld.tsx` (the one
   sanctioned `dangerouslySetInnerHTML`: catalog and config data only, `<`, `>`, `&` escaped).
   The home page meta description is 120-160 characters in every language (a test checks it).
   Later, once Search Console has data: localized slugs.
5. ~~Google login~~ Done (backend items 18-21): "Continue with Google" on login and sign-up
   (`src/features/auth/google.tsx`, a link to the API, shown when `NEXT_PUBLIC_GOOGLE_LOGIN=true`),
   the failed-login message, and login methods on `/app/account/security` (password set or not,
   linked Google, unlink while a password remains, set a password by email). An account without a
   password confirms its deletion with Google (`intent=reauth`, back to
   `/app/account/security?delete=confirm`). Linking Google from the account page is not offered:
   a different Google address would log in to another account.
6. ~~Dynamic codes~~ Done (backend items 35-37, `src/features/codes`): the dashboard at `/app`
   lists the current workspace's codes; `/app/codes/new` creates one (Turnstile), prefilled when
   the generator's "Track scans" switch (website and social types) hands over the destination and colors through
   sessionStorage, and its Download then creates the code by itself (after sign-up or login when
   nobody is signed in, like qr-code-generator.com); `/app/codes/{id}` shows the code image and short link (copy, PNG/SVG download),
   edits destination and name, pauses and resumes, shows 30 days of scans as a bar chart (with a
   table view) plus top countries and devices, and deletes after a confirmation. Locked codes are
   read-only. Custom date ranges come later; team workspaces came with item 32.
7. ~~QR styles~~ Done (backend item 42, `src/features/qr-editor/style-picker.tsx`): pattern,
   eye shape and frame with a caption, as radio cards with small drawings, in the generator's
   design panel, the new-code form, and a "Design" section on a code's page. Only options that
   differ from the plain look are sent, so plain GET URLs (and their CDN copies) are unchanged.
   Choosing a frame fills in the localized caption and keeps the margin at 2 or more. A caption
   of the user's own is rendered by `POST /v1/me/qr/render` with the session (the only session
   call on a public page, see the ESLint exception); signed out, the caption asks to sign in.
8. ~~Eye parts and colors~~ Done (backend item 45): outer and inner eye shapes (for all eyes or
   each one), own colors for the eyes and the frame, three more patterns. Pairs the API refuses
   are disabled in the picker; stored designs with the old `eye` shorthand load as ring + center.
9. ~~Decorative frames~~ Done (backend item 46): speech bubbles, ribbon, phone, bag, cup, arrow and
   corner brackets in the frame picker, with small drawings of each.
10. ~~Built-in icons, JPG and PDF~~ Done (backend item 47): "Or pick an icon" under the logo upload
    (eight icons, exclusive with an uploaded logo, error correction locked to H), and JPG and PDF
    next to PNG and SVG in the generator and on a code's page.
11. ~~Design templates~~ Done (backend item 48, `src/features/templates`): "Apply a template" and
    "Save as template" in the new-code form, a code's Design section and the generator (the
    generator reads the session only when the templates section is opened; signed out, it offers
    sign-in), plus `/app/templates` with previews, rename and delete. Applying copies the design.
12. ~~Restaurant frames~~ Done (backend item 49): beer, chef's hat, cloche, takeaway cup, menu and
    receipt, as a "Restaurants & cafés" group in the frame picker.
13. ~~Abuse reports~~ Done (backend item 38, `src/features/report`): `/report` takes a short link
    (the whole link or its 8-character code; `?code=` prefills it), a reason and optional details,
    with Turnstile, and sends `POST /v1/reports` without cookies. It promises a review, not an
    outcome (reports never switch a code off). Linked from the public footer and from the short
    link's notice pages.
14. ~~Codes list~~ Done (backend PLAN items 50-52, `src/features/codes/list`): the dashboard lists
    codes with a thumbnail, status, scans, short link (copy), destination and a menu (download
    PNG/SVG, pause/resume, delete). Search (accent-insensitive, pasted links match), status
    filter and order (newest, oldest, name, most scanned) are sent to the API (`q`, `status`,
    `sort`; search after typing pauses), with "Load more" through the API's cursor; the count
    reads "50+" while more pages remain (the API sends no total). List or grid layout,
    remembered in this browser. Bulk pause, resume and delete go through
    `POST .../codes/bulk` in requests of up to 100 codes (one confirmation for deletes); each
    code's result is applied, the codes not changed stay selected, and the bulk limit (3
    requests a minute) is reported with the wait. Reusable parts live in `src/components/ui`
    (see its README).
15. ~~Two-step verification~~ Done (backend PLAN items 29-33). Login step (`src/features/auth/verify-login.tsx`,
    `/login/verify`): after a right password (or the Google callback) on an account with two-step
    verification, the page reads the pending login (`GET /v1/auth/login/mfa`, so it also works
    after the Google redirect and a reload) and offers the methods the account has: authenticator
    app code (first when present), passkey (`@simplewebauthn/browser`) and recovery code, with the
    others under "Other ways to verify". An expired or used-up login sends the person back to log
    in, keeping `return_to`. Settings (`src/features/account/two-step.tsx`, on
    `/app/account/security`): authenticator setup with a QR code drawn by our own API (POST, so the
    secret never lands in a URL) and the key as text, passkeys (add with a name, remove), recovery
    codes shown once (copy, download as text), new codes, and turning it off (each factor is
    removed; the API has no single "off"). Every change asks for the password again (or Google for
    an account without one) when the API's 5-minute step-up has lapsed, then runs again; creating
    a passkey asks for a second click instead, as the browser wants a fresh gesture.
16. ~~Custom short link~~ Done (backend PLAN item 53, `src/features/codes/slug-editor.tsx`): on a
    dynamic code's page, "Edit link" sets the end of the short link (4-40 lowercase letters,
    digits and single hyphens) through `PATCH .../codes/{id}` (`short_code`). The origin is shown
    as a fixed prefix, a generated code opens with an empty field and a custom one is prefilled
    and selected. The page warns that printed codes keep working (old links redirect forever) and
    states the limits (3 changes per code, 50 custom links per workspace), mirrored in
    `slug-rules.ts`; taken, refused and over-limit links get translated errors. Enter saves,
    Escape cancels, and the code image is redrawn after a change.
17. ~~Folders~~ Done (backend PLAN item 54, `src/features/codes/folders`): codes are grouped into
    flat folders (at most 100 per workspace, names of 1-60 characters, limits mirrored in
    `folders/rules.ts`). The dashboard filters by folder through `?folder=` (all codes, "No folder"
    or one folder, each with its code count): a column beside the list from the `lg` breakpoint, a
    panel opened from the toolbar below it (item 20). The choice lives in the list's query state like status and
    order, so it is not remembered across page loads; a folder deleted elsewhere (the API answers
    200 with no codes for it, so an empty first page under a folder filter makes the app check the folder
    list) falls back to all codes with a note instead of an error. Editors create, rename and delete folders (inline name
    form with translated errors for a taken name, the limit and an invalid name; deleting asks for a
    confirmation that says the codes are kept) and move codes: "Move to folder…" in a code's menu,
    "Move to folder" in the selection bar (bulk requests of up to 100 codes, per-code results
    reported, codes not moved stay selected) and a folder select on the code's page. Viewers can
    filter but see no folder or move controls. Folder names are rendered as text and long ones are
    cut with the full name in a tooltip.
18. ~~Campaign details~~ Done (backend PLAN item 55, `src/features/codes/campaign`): a "Campaign
    details" section on the code's page, between Status and Folder: start and end date, print run
    and medium (12 print and 5 digital media in a grouped select, or "Other" with a label of up to
    40 characters). They are notes that never change where the code leads. Everyone in the
    workspace reads them; editors of an unlocked code get "Add details" / "Edit details", which
    swaps the list for a form (native date pickers, a numeric text field for the print run, the
    label question only for "Other", "Remove all details" behind a confirmation). The form sends
    the whole campaign (the API replaces it; `null` when every field is empty), nothing when
    nothing changed, and checks the same rules as the server first (`campaign/rules.ts`: dates
    between 2000 and 2100, end not before start, print run 1 to 100,000,000, label without line
    breaks or invisible characters); the API's `campaign.<field>` refusals land on their field. A
    code locked meanwhile is reloaded and the section turns read-only. Dates are calendar days:
    they are formatted in UTC so they never shift with the reader's time zone, and numbers follow
    the locale. The label is rendered as text. `Select` gained option groups (`<optgroup>`) and a
    stacked label for forms.
19. Deployment (with backend work item 11). Planned with it: render the QR type catalog on the
    server so the generator is in the prerendered HTML instead of a skeleton (better LCP and first
    input). It needs a server-side API URL (e.g. `API_INTERNAL_URL=http://api:8080` in compose),
    a fallback to today's browser fetch when the API is unreachable at build or render time
    (without caching the failure), and a cache lifetime for the catalog (how long a new backend
    type may take to appear). Proposed in the 2026-11-24 review, postponed by decision. The production Docker image is ready ("Docker"
   above) and runs locally next to the API with the backend's `make up-web`; where it runs in
   production is still open.
20. ~~Codes list layout~~ Done (`src/features/codes/list`, `src/features/app-shell`): the list
    follows the layout the established QR generators share, in ProofQR's own identity. From the
    `lg` breakpoint the folders are a column pinned to the left edge of the viewport and the codes
    a centered column beside it (`features/app-shell/app-frame.tsx` chooses the frame: the full
    width for the list, the centered column for every other page). Below `lg` the column is a panel
    opened with "Filters" (a native `<dialog>`, `components/ui/drawer.tsx`), which also carries
    the status filter the toolbar drops on phones; this replaces the folder select of item 17.
    Each card shows its scan count as its figure (a link to the code's statistics), shortcuts to
    statistics, destination and design (the insights page of item 22, and the content and design pages of item 23; the code's
    page jumps there once it has loaded), "Change" beside the destination and a download button
    on the thumbnail. On phones the card stacks with the code large in the middle, "New dynamic
    code" and "Manage templates" shrink to their icons, the search takes a row of its own, an
    active selection is pinned to the bottom edge, and the layout is always the list. Viewers and
    locked codes get no shortcuts into the forms. Not built: the workspace overview and weekly
    scans tiles of the reference layout, which need a backend endpoint first.
21. ~~Create flow~~ Done (`src/features/codes/code-form.tsx`, `list/ready-dialog.tsx`): "New dynamic
    code" is two steps, after the flow the established QR generators share: the destination (and
    a name), then the design beside a live preview. The preview draws the design on a sample
    link (the code's own short link exists only once it is created) through the public render
    API, on white, with "Reset the design". The actions sit in a bar fixed to the bottom edge at
    every width ("Next: design" and "Create with the default design" on the first step, "Back"
    and "Create dynamic code" on the second); below `lg` the preview comes first and the bar
    carries a thumbnail that jumps to it. The code is created by the last button only, so leaving
    earlier leaves nothing behind (unlike the reference, which saves at the content step). An
    address the API refuses brings the first step back with the message on its field. After
    creating, the list opens with `?ready={id}` and greets the code in a dialog (the code large
    on white, its short link, PNG and SVG downloads, a link to its design); the parameter is
    dropped from the address at once. Not built: a type gallery as the first step, which waits
    for hosted page types (backend PLAN items 22-28); the design groups keep the order of the
    shared style picker (colors, pattern, corners, frame, icon) rather than the reference's.
22. ~~Insights page~~ Done (`src/features/codes/insights`, `/app/codes/{id}/insights`): a code's
    scans have a page of their own, after the insights page of the established QR generators.
    On top: what the code is (status, name, creation date, destination, "Edit code"), two
    figures (total and unique scans, the latter with how it is counted) and the code on white
    with its short link; the code sits to the right from `lg` and below the figures under it.
    Then the scans of a period: last 7, 30 (the default) or 90 days or a custom span of up to 366
    days, grouped by day, week (from Monday) or month. Grouping happens in the browser from the
    API's days (`insights/range.ts`), so it asks the API for nothing; a group's unique count is
    the sum of its days'. A stacked bar chart (unique in Signal Blue, repeated in its tint, with
    a legend and a table behind it) and ranked lists: countries, cities, devices, operating
    systems, browsers. Cities (backend PLAN item 56) show under their country's name, since
    names repeat across countries; the list is left out while the API reports none (it needs
    the backend's `SCAN_CITY_HEADER`), and the other lists then sit two by two. A page code's link clicks follow
    as a full-width list (the 8 most clicked, scheme left out) once its links were clicked.
    "Download CSV" is a menu of six tables (scans over time in the grouping shown, countries, cities, devices,
    operating systems, browsers, plus a page code's link clicks once its links were clicked),
    each downloaded from the API's export
    (`GET .../stats/export`, `exportCodeStats`): the API escapes formula-like cells and limits
    downloads per account, and the headings are English in every language. The code's page keeps
    destination, design, status, folder and deletion and links to its insights; the list's scan
    count and statistics icon lead there (the `#scans` anchor is gone). Not built, needing the
    backend first: resetting scans. Campaign details moved here with item 23.
23. ~~Pages of a code~~ Done (`src/features/codes/pages`, `insights/code-header.tsx`): the single
    page that held everything about a code is split as the established QR generators split it.
    The insights page is the code's home (`/app/codes/{id}` leads there): its header carries the
    status, name, creation date, folder and destination, "Edit content", "Download" (the download
    dialog of item 21) and a menu of the rest: "Edit design", "Edit short link" (a dialog),
    "Move to folder" (the folder dialog), pause or resume, delete (a confirmation); the campaign
    details sit under it. Content (`/edit`: destination and name) and design (`/design`: the
    options beside a live drawing of the code itself) are pages of their own with the action
    bar of item 21 ("Save changes"). The list's row menu also gets "Edit short link", and its
    shortcuts lead to these pages. Viewers get the download only; a locked code keeps its
    download and deletion, and its edit pages show why they are read-only.
24. ~~Design outputs~~ Done (backend PLAN item 57, `src/features/qr-editor/color-fields.tsx`): the
    colors of the generator, the new-code form and a code's design page are one group of fields.
    "Fill" is a segmented choice of solid, linear gradient or radial gradient; a gradient adds an
    end color, and a linear one an angle (0-359°, sent only when not 0). A solid fill sends no
    gradient options, so plain GET URLs and their CDN copies are unchanged. A stored design with
    more than two gradient colors (`gradient_stops`, which the API takes on POST and in a design
    only, so such a design always renders with POST) shows its first and last colors with a note;
    editing either color replaces the stops with those two. "Transparent background" sends
    `bg=transparent`, keeps the chosen color for when it is turned off, checks every color
    (gradient colors included) against white paper as the API does, and draws the previews over
    a light checkerboard (`transparency-grid` in `globals.css`). Downloads gain EPS (generator,
    the code's download dialog and its menu in the list); a format the design rules out stays
    selectable but says why and disables the download: JPG with a transparent background, EPS
    with an uploaded logo (built-in icons are fine). The generator's "Track scans" switch hands the
    gradient and transparency over, and the API's refusals of `gradient`, `fg2`,
    `gradient_angle` and `gradient_stops` land with the colors.
25. ~~Social presets~~ Done (backend PLAN item 58, `src/lib/qr/social.ts`,
    `src/features/codes/destination*.ts(x)`): Instagram, Facebook, TikTok, YouTube and WhatsApp
    profiles from a username (WhatsApp: a phone number with its country code and an optional
    opening message), for static and dynamic codes. The generator shows the API's `social` type
    with its own icon, network names, a username rule per network, and the link the username
    leads to; the message field is WhatsApp's only and is never sent for another network, and a
    WhatsApp preset renders with POST like Wi-Fi and vCard (a phone number and a personal message
    stay out of URLs and logs; public profiles keep the cacheable GET). A
    dynamic code's destination is "Website" or "Social profile" (a segmented choice in the create
    wizard and on the content page; both keep their input while switching): a preset is sent as
    `social`, and the API stores the link it builds. The API answers only `target_url`, so the
    content page opens a link as a preset only when it is exactly a link the API builds from
    valid parts (`parseSocialUrl`), and saves nothing while the preset still builds the stored
    link. `social.ts` copies the API's rules (each network's alphabet and length, a letter or digit
    required, WhatsApp separators dropped, the message's 500 characters without control or bidi
    characters, its length once escaped like Go's `QueryEscape`) so mistakes are shown at their
    field before any call; the API's `social.*` refusals land on the same fields.
26. ~~Uploaded logos, GIF and SVG~~ Done (backend PLAN item 22b, `src/features/uploads`): the
    generator's logo accepts GIF (the first frame is drawn) and SVG (the API draws it into
    pixels) next to PNG and JPEG, checked by their bytes first. The new-code form and a code's
    design page get "Upload logo": the file goes to the workspace's files
    (`POST .../uploads`, `FormData`, no JSON type), and the design keeps `logo_upload_id`. The
    preview draws the stored, re-encoded pixels (fetched from the files host without
    credentials, so an SVG previews as the code will look); a saved logo is found again with
    `GET .../uploads/{id}`. An image outside 16-1024 px is refused before it is used, and the
    API's refusals (type, size, quota, verification, a busy server) are said in words. An
    uploaded logo and a built-in icon replace each other. The private CSP allows the files host
    (`NEXT_PUBLIC_FILES_URL`, required for production builds) in `img-src` and `connect-src`;
    the marketing pages never list it. Not built: deleting a logo from the workspace's files
    (the API refuses while a code or template uses it), and template thumbnails with their
    uploaded logo.
27. ~~Compact generator~~ Done (`src/features/qr-editor`): the home and per-type generator is one
    bounded card, laid out after the reference product but in ProofQR's own style. QR types are a
    straight tab strip on the generator's blue frame (after the reference, 2026-12-02), and content and design are numbered steps beside the preview. The design
    options sit in tabs (Frame, Logo, Color & Shape, after the reference); only the open tab is drawn, and a
    field the API refuses opens its tab. The home page dropped from about 2,200 px to about
    1,500 px tall at desktop width, leaving room below the generator for SEO content (not
    written yet: how-to steps, FAQ).
28. Hosted pages in "New code" (backend PLAN item 27b, `src/features/pages`): the first step
    starts with what the code opens. Laid out after qr-code-generator.com's create page (2026-11-28):
    the chosen type on top as a card with its name, help and fields, a sticky phone beside it
    (the page's sample or live preview, or the address a redirect opens), then "Or pick another
    type" over a two-column grid of every type; pointing at or focusing a card peeks at its
    sample. Page types are values `page:<type>`, so the hosted social page never collides with
    the social profile preset. The choices: a website, a social profile, or one of
    the pages ProofQR hosts (from `GET /v1/page-types`; the types whose required fields need an
    upload wait for item 27c). A page type's content editor is drawn from the type's field
    schema (text, long text, links, phone, email, dates and times, weekdays, time zones,
    networks, and lists of those with add and remove), with the page's two colors. Beside it a
    phone frame shows the type's sample (`GET /v1/page-types/{type}/sample`, framed from the API)
    until the required fields are filled, then the API's preview of the page itself
    (POST `.../pages/preview`, drawn as sandboxed `srcdoc`) once typing pauses. Missing fields and
    the API's refusals (`page.content.links[0].url`) show at their field, and the form returns to
    it. The code is created with `page` instead of `target_url`. The private CSP frames the API
    and the two video players previews embed (`frame-src`); public pages still frame nothing.
    Uploads (item 27c): a page's image, PDF or MP3 field is a file picker. The file is checked
    against its kind's limit (10 MB, 20 MB, 20 MB), uploaded to the workspace's files (the API
    decides the type from the bytes), kept as its upload id, and shown as a thumbnail from the
    files host or by kind and size; the private CSP's `media-src` lets previews play a page's
    sound. A file replaced or removed before the code is saved stays unused in the workspace's
    files until the API's janitor deletes it (7 days). A list item can hold a list of its own (a menu's sections of dishes, each with Add
    and Remove); blank items are left out at every depth, and a refusal's path is mapped back
    level by level. A page code's content page (`/app/codes/{id}/edit`) opens its saved page in
    the same editor (`PageEditor`), filled from `page` on GET of the code; the type stays, the
    page's frame (cover, button, social channels) is sent back as saved, and only a changed page
    or name is sent. Viewers and a locked code see it disabled and without a preview (previews
    are for editors). Lists and the code's header name a page code's destination "Hosted page".
    The public generator offers only the free static types (2026-12-02, after the reference);
    hosted page types have their own public pages, which show what the page is, the API's sample
    in a phone frame (the marketing CSP frames only `{api}/v1/page-types/`, sandboxed) and
    "Create this page for free", which opens "New code" on that type (the type travels in the
    sessionStorage hand-off, checked against `GET /v1/page-types` there). A website or social profile has a
    "Track scans" switch instead of the old "Make it dynamic" link: on, Download (no format or
    size options) makes a tracked (dynamic) code with the same content and look: a signed-in
    browser goes to "New code", which creates it once the bot check passes; otherwise the
    generator gives way to a sign-up prompt with the code in view, and sign-up or login returns
    to "New code" (`return_to`). A social profile opens as its preset. A video page's player
    stays blank in the live preview (the sandboxed frame runs no script, nor do frames inside it);
    the type's sample and the page itself play it.
29. Legal pages, consent and cookie notice (backend PLAN item 59b, `src/features/legal`):
    `/privacy` and `/terms` in the six languages (text in `src/i18n/messages/legal`, loaded by
    those pages only; drafts until a lawyer reviews them), in the sitemap; both footers link them
    and carry "QR Code is a registered trademark of DENSO WAVE INCORPORATED.". Sign-up says that
    creating an account (and "Continue with Google") accepts both, and sends `terms_version`
    (`TERMS_VERSION` in `src/lib/legal.ts`): it must equal the API's `TERMS_VERSION`, or the
    API refuses sign-ups, so change both and the text in the same deploy. A first-visit cookie
    notice (after qr-code-generator.com's) says every cookie is strictly necessary, links to
    `/privacy#cookies` and is remembered in this browser. `PRIVACY_EMAIL` is a placeholder until
    the domain is registered.
30. ~~Plan and usage~~ Done (backend PLAN item 61, `src/features/account/plan-usage.tsx`): an
    account tab "Plan & usage" (`/app/account/plan`) with the workspace's plan and one meter per
    limit from `GET /v1/workspaces/{wid}` (codes, scans this month, file storage, templates,
    members); only the limits the API enforces (codes, storage, templates) say "limit reached".
    Where the API refuses for a limit (`code_limit_reached`, `template_limit_reached`,
    `storage_quota_exceeded`), the message is followed by a link to that page (`PlanLink`), and
    the paid plans are bought there (item 31).
    The codes list's folder column ends with a plan Overview (after qr-code-generator.com's;
    `src/features/codes/list/plan-overview.tsx`, also in the phone filters drawer): codes and
    this month's scans against the plan, the plan, "Renews in / Ends in" with a bar of the period
    left that turns amber (`--caution`) with a warning icon in the last 7 days or when a
    cancelled plan ends, and Upgrade (free) or Manage plan.
31. Pricing page, part one (backend PLAN item 63, `src/features/pricing`): `/pricing` in the six
    languages after qr-code-generator.com's pricing (three paid cards, the middle one most
    popular, then the free plan), linked from the marketing header (footer on narrow screens) and
    the plan and usage page. Plans and their monthly USD prices (`price_month_usd_cents`; user's
    decision 2026-12-03: USD only, the payOS/VietQR checkout was removed) come from
    `GET /v1/plans`: the server renders them into the page (revalidated every five minutes) and
    the browser loads them when the build had no API. ~~Polar checkout~~ Done (backend PLAN item
    69b, `src/features/account/billing.tsx`): a Monthly/Yearly switch per card (yearly price and
    floored saving), JSON-LD with one offer per period; each card links to
    `/app/account/plan?buy=<plan>&period=<month|year>`, where owners and admins confirm the plan,
    price and rules before `POST /v1/workspaces/{wid}/checkout` sends them to Polar. The plan page
    shows the subscription with "Manage subscription" (Polar's portal) and, back from Polar with
    `?checkout=done`, reads the workspace every 2 s for up to 20 s until the webhook lands.

32. ~~Teams~~ Done (backend PLAN item 66b, `src/features/team`, `src/features/app-shell/workspace-switcher.tsx`):
    an account that belongs to more than one workspace picks the one it works in from a select in
    the app's masthead (remembered per browser; the API authorizes every request). Codes,
    templates, plan and team all follow that choice; switching on a code's page goes back to the
    list. `/app/account/team` lists the members (owners and admins change the role of members
    below them and remove them, everyone but the owner can leave), invites by email with a role,
    and lists open invitations to revoke. The email's link `/invite#token=…` shows who invites
    whom where and joins the workspace; a signed-out visitor goes through login first, the token
    waiting in this tab's sessionStorage (never in a URL), cleared on use, "Not now" and logout.
33. ~~API keys~~ Done (backend PLAN item 67b, `src/features/account/api-keys.tsx`): `/app/account/api`
    lets the owner and admins of the current workspace create keys (name, read-and-write or
    read-only), after a password (or Google) confirmation when the API asks for one; the secret
    is shown once with a copy button and a `curl` example, then only its prefix. Keys are listed
    with who created them and when they were last used, and revoked after a confirmation. A
    plan without API requests links to the pricing page; the plan page shows the month's API
    requests. The step-up panel is shared with two-step verification (`step-up.tsx`).
34. ~~CSV import~~ Done (backend PLAN item 43c, `src/features/codes/import`): "Import from CSV" next
    to "New dynamic code" (hidden from viewers) opens `/app/codes/import`: a template to download
    (`public/downloads/codes-import.csv`, served outside the locale routes, see the proxy's
    matcher), the columns with what each holds and which are required, the limits (1 to 1,000
    rows, 2 MB), a file picker and Turnstile. The file is checked before upload (present, `.csv`,
    at most 2 MB) and sent as `FormData` (`file`, `captcha_token`). All or nothing: on success the
    page says how many codes were created and downloads their short links (CSV) and their images
    (PNG or SVG in a ZIP) with the session, like the other file downloads (`requestBlob` +
    `saveBlob`); on `import_invalid` it lists the refused rows (row, column and the API's English
    message, the first 100 with a note when cut). A refused file shows a translated alert with the
    API's reason below it; `code_limit_reached` adds the plan link. Every failure takes a new
    captcha token.
35. ~~Barcodes~~ Done (backend PLAN item 44d, `src/features/barcode`): `/barcode-generator` in the
    six languages (in the sitemap, linked from the footer and from the generator's GS1 product
    type) makes EAN-13, UPC-A and GS1-128 barcodes with `GET /v1/barcode/render`. A separate page,
    not a type pill, because a barcode has no QR design and needs its own search page; it reuses the
    generator's pills, field components (GS1-128 takes the `gs1` type's fields and texts), live
    preview and download controls (PNG and SVG only, the size is the width, at least 226 px). Digits
    and lengths are hinted in the browser; the API checks the check digits and its field errors show
    at the field. A larger GS1-128 minimum is read from the API's 422 and raises the size control.
36. ~~Webhooks~~ Done (backend PLAN item 70b, `src/features/account/webhooks.tsx`): a Webhooks
    section under the API keys on `/app/account/api`, shown to owners and admins on a plan with API
    requests. Adding an https endpoint shows its `whsec_` signing secret once, with how to check the
    `ProofQR-Signature` header; the list shows each endpoint's state, last delivery (HTTP status or
    no answer) and failure streak; an active endpoint can send a test `ping`; deleting asks first.
    A test that finds the endpoint disabled marks it so in the list.
37. ~~Hosted page types' public pages, batch 1~~ Done (`src/features/qr-type-pages/hosted-page.tsx`,
    `HOSTED_PAGES` in `src/lib/qr/type-pages.ts`): `/pdf-qr-code`, `/menu-qr-code`, `/app-qr-code`,
    `/business-card-qr-code`, `/links-qr-code`, `/social-media-qr-code` in the six languages, for the
    searches with buying intent that a static generator cannot answer. Each shows the type's API
    sample in a phone frame with the free-account link (the generator's `PagePromo`), then the same
    guide as the QR types' pages (steps, details, four questions), from `hostedPages` in the
    catalogs. They join the per-type links, the footer column and the sitemap. Copy follows the
    backend's page types (limits, supported networks, store redirect); check `internal/page`
    before changing a claim.
38. ~~Hosted page types' public pages, batch 2~~ Done: `/coupon-qr-code`, `/event-qr-code`,
    `/image-gallery-qr-code`, `/audio-qr-code`, `/video-qr-code`, `/business-qr-code` in the six
    languages. FAQ answers may link to another per-type page with `[anchor](/path)` (rendered by
    `withLinks` in `type-guide.tsx`; a test keeps every such path a published page); the business
    card, vCard, links and social pages now link to each other.
39. ~~Answers of feedback and rating pages~~ Done (backend PLAN item 26b,
    `src/features/codes/submissions`): an Answers section at the end of a feedback or rating code's
    insights page: the average, the spread of ratings from 1 to 5 and the answers, newest first,
    50 at a time with "Show more" (the summary comes with the first page only). Editors delete an
    answer for good after a confirmation; the summary is recomputed from the exact counts. Comments
    are visitors' text and are only ever rendered as text. With it come the public pages
    `/feedback-qr-code` and `/rating-qr-code` (`HOSTED_PAGES`), in the six languages.
40. ~~Pricing page after qr-code-generator.com~~ Done (user's decision, 2026-12-01; DESIGN.md "The
    Pricing Exception"): plan cards with a tinted header block (name in capitals, tagline), the
    monthly price (2026-12-03: USD, no yearly switch or saving pill until yearly prices
    exist), a Signal Blue button on every plan, limits as value boxes, then the free plan, an
    Enterprise band that opens an email to `SALES_EMAIL` (a placeholder in `src/lib/site.ts`,
    like `PRIVACY_EMAIL`), and three billing questions (the prepaid-renewal ones went with
    payOS on 2026-12-03). Their logo, fonts, wording and illustrations are not used.
41. ~~Home page after qr-code-generator.com, part 1~~ Done (user's decision, 2026-12-01; DESIGN.md
    "The Home Exception", `src/features/home`): the generator on a full-width Ink band under a small
    capital title, three promises that are true today (no user counts or customer logos: there are
    none), six print ideas that lead to their per-type pages (a sideways row on phones), the basics
    for newcomers, and a Signal Blue band to sign up. Part 2: the three steps, the types grid and the
    grouped questions.
42. ~~Home page after qr-code-generator.com, part 2~~ Done: the three steps, a grid of every
    per-type page (free static codes, then the hosted pages, with their icons) in place of the
    chip list, and twelve questions in three groups. Copy follows the code: a logo switches the
    code to the highest error correction (there is no logo-size warning), EPS refuses uploaded
    logos and JPG has no transparency, scans per plan come from `plan_limits`. The types' icons
    come from one map (`src/components/type-icons.ts`) for the generator, the opens picker and
    the home grid, one distinct icon per type.
43. ~~Scan map by country~~ Done (user's request 2026-12-07, after QR TIGER's scan map): the
    code insights show scans per country on a world map in four steps of Azure, with the country
    and its scans on hover or tap; the numbers stay in the country list. Shapes are Natural Earth
    1:110m projected once by `scripts/world-paths.mjs` into `world-paths.ts` (no map library at
    runtime, loaded only when a code has scans). Very small countries (Singapore, Hong Kong) are
    not on a 1:110m map and appear in the list only.
44. ~~GS1 page and the social tab~~ Done (user's request 2026-12-07): the GS1 tab has its own page
    (`/gs1-qr-code`, vi `/ma-qr-gs1`) like the other static types; the single-profile social tab
    opens the social media page, which leads with the generator on the Navy band above the paid
    page of channels. Only FAQ answers turn "[anchor](/path)" into links (a test enforces it).
45. ~~Home SEO for "free QR code generator"~~ Done (user's request 2026-12-07, after a look at
    QRCG, QRCode Monkey, QR Chimp and TQRCG): title without the paid "scan tracking" in six
    languages, a WebApplication (free Offer, no ratings: there are none) in the home JSON-LD, three
    sections (why ProofQR, static vs dynamic table, printing tips) and the FAQ from 12 to 19
    questions; about 1,830 words (was 1,260). Blog still waits for the deploy and Search Console.
