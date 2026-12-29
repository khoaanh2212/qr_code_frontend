import type { Locale } from "@/i18n/config";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";

/** Response shapes of the Go API (see its README and bruno/ collection). */

export interface User {
  id: string;
  email: string;
  display_name: string;
  role: "user" | "admin";
  email_verified: boolean;
  /** False for an account created through Google: it sets a password through the reset email. */
  has_password: boolean;
  created_at: string;
  /** The language of the account's emails and the pages they link to. */
  language: Locale;
}

/** A linked login (Google). The provider's own user id is never sent. */
export interface Identity {
  provider: "google";
  email: string;
  created_at: string;
  last_used_at: string | null;
}

export interface Workspace {
  id: string;
  /** Empty for a personal workspace. */
  name: string;
  plan: string;
  personal: boolean;
  role: WorkspaceRole;
  created_at: string;
  /** A personal workspace's owner (backend PLAN item 66b); null otherwise. Older APIs leave it out. */
  owner?: WorkspaceOwner | null;
}

export type WorkspaceRole = "owner" | "admin" | "editor" | "viewer";

/** Who owns a personal workspace, as its members see them. */
export interface WorkspaceOwner {
  email: string;
  display_name: string;
}

/** What a plan allows a workspace (backend PLAN item 60). */
export interface PlanLimits {
  codes: number;
  /** null: unlimited. */
  scans_per_month: number | null;
  members: number;
  storage_bytes: number;
  templates: number;
  scan_retention_months: number;
  api_requests_per_month: number;
}

/** What a workspace uses of its plan; scans since the 1st (UTC), from the daily rollup. */
export interface WorkspaceUsage {
  codes: number;
  storage_bytes: number;
  templates: number;
  members: number;
  scans_this_month: number;
  /** Requests made with API keys this month (backend PLAN item 67); older APIs leave it out. */
  api_requests_this_month?: number;
  /** Scans of all the workspace's codes this UTC week (from Monday); older APIs leave it out. */
  scans_this_week?: number;
  /** The Monday that week started, "YYYY-MM-DD" (UTC); sent with `scans_this_week`. */
  week_start?: string;
}

/** A workspace's API key as its owner and admins see it (backend PLAN item 67): never its secret. */
export interface ApiKey {
  id: string;
  name: string;
  role: "editor" | "viewer";
  /** The 8 characters after "pqr_", to tell keys apart. */
  prefix: string;
  created_by_email?: string;
  created_at: string;
  last_used_at: string | null;
}

/** A webhook endpoint (backend PLAN item 70); its signing secret only comes with the create response. */
export interface Webhook {
  id: string;
  url: string;
  enabled: boolean;
  created_at: string;
  /** Failed attempts since the last success. */
  consecutive_failures: number;
  last_attempt_at: string | null;
  /** The HTTP status of the last attempt, 0 when the server did not answer. */
  last_status: number | null;
  disabled_at: string | null;
}

/** A plan as GET /v1/plans lists it: its prices in US cents, null when not sold for that period. */
export interface PlanOffer {
  plan: string;
  price_month_usd_cents: number | null;
  price_year_usd_cents: number | null;
  limits: PlanLimits;
}

export type BillingPeriod = "month" | "year";

/** A workspace's Polar subscription (backend PLAN item 69a). */
export interface Subscription {
  plan: string;
  /** null for a Polar product the API no longer knows. */
  period: BillingPeriod | null;
  /** Polar's status: active, trialing and past_due are live; a newer API may send others. */
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

/** GET /v1/workspaces/{wid}: the workspace with its plan's limits, its usage and its subscription. */
export interface WorkspaceDetail extends Workspace {
  limits: PlanLimits;
  usage: WorkspaceUsage;
  /** null when the workspace never subscribed; older APIs leave it out. */
  subscription?: Subscription | null;
}

export interface MeResponse {
  user: User;
  /** Sent by GET /v1/me only. */
  identities?: Identity[];
  /** Sent by GET /v1/me only; the personal workspace first. */
  workspaces?: Workspace[];
}

/** Image options of a dynamic code; unset values take the renderer's defaults. */
export interface CodeDesign {
  fg?: string;
  /** "#rrggbb", or "transparent" (nothing painted; colors are checked against white). */
  bg?: string;
  ecc?: "L" | "M" | "Q" | "H";
  margin?: number;
  module?: string;
  eye?: string;
  frame?: string;
  frame_text?: string;
  eye_frame?: string;
  eye_ball?: string;
  eye_color?: string;
  eye_ball_color?: string;
  frame_color?: string;
  logo_icon?: string;
  /** An image the workspace uploaded, drawn over the center; never with logo_icon. */
  logo_upload_id?: string;
  /** "linear" or "radial": the modules run from `fg` to `fg2`, or through `gradient_stops`. */
  gradient?: string;
  fg2?: string;
  /** Linear only, 0-359; absent means 0. */
  gradient_angle?: number;
  /** Two to five colors with offsets in percent; replaces `fg`/`fg2` in the gradient. */
  gradient_stops?: { offset: number; color: string }[];
}

export type CodeStatus = "active" | "paused" | "locked";

/** A named design of a workspace, applied to codes by copying it. */
export interface DesignTemplate {
  id: string;
  name: string;
  design: CodeDesign;
  created_at: string;
  updated_at: string;
}

/** A dynamic code: a short link that redirects to target_url. */
export type CodeKind = "redirect" | "page";

/** A hosted page's two colors. */
export interface PageTheme {
  primary: string;
  button: string;
}

/**
 * A page code's page: its type, colors and content, and the frame every type shares (cover,
 * welcome screen, share, one button, social channels), which the web editor keeps as saved.
 */
/** A visitor's answer on a feedback or rating page (backend PLAN item 26b). `comment`, `name` and `email` are the visitor's text: show them as text. */
export interface Submission {
  id: number;
  rating: number;
  comment: string;
  /** One of the page's categories, and the contact details the visitor left; "" when not given. */
  category: string;
  name: string;
  email: string;
  created_at: string;
}

/** A page of a code's submissions, newest first; the summary counts them all. */
export interface SubmissionsPage {
  summary: { count: number; average: number; ratings: [number, number, number, number, number] };
  submissions: Submission[];
  next_cursor: string | null;
}

export interface CodePage {
  type: string;
  theme: PageTheme;
  content: Record<string, unknown>;
  cover_upload_id?: string;
  welcome_upload_id?: string;
  share?: boolean;
  button?: { label: string; url: string };
  socials?: { network: string; username?: string; url?: string }[];
}

export interface DynamicCode {
  id: string;
  short_code: string;
  /** What the code's image encodes. */
  short_url: string;
  name: string;
  /** What a scan gets: a redirect to `target_url`, or a hosted page (backend PLAN item 23). */
  kind: CodeKind;
  /** Empty for a page code. */
  target_url: string;
  /** A page code's page as it was sent (upload ids included); null for a redirect and in lists. */
  page: CodePage | null;
  design: CodeDesign;
  status: CodeStatus;
  /** The folder the code is in (backend PLAN item 54); null when it is in none. */
  folder_id: string | null;
  /** Campaign details (backend PLAN item 55); always present, every field null when not set. */
  campaign: Campaign;
  /** The owner gets a daily email about new answers (backend PLAN item 73d); an older API sends none. */
  submission_digest?: boolean;
  created_at: string;
  updated_at: string;
}

/** Where a code is shown: print media, digital media, or "other" with the customer's own label. */
export type CampaignMedium =
  | "poster"
  | "flyer"
  | "brochure"
  | "business_card"
  | "packaging"
  | "product_label"
  | "magazine"
  | "newspaper"
  | "billboard"
  | "signage"
  | "menu"
  | "sticker"
  | "website"
  | "email"
  | "social_media"
  | "presentation"
  | "video"
  | "other";

/**
 * Notes on when and where a code is used; they never change where it leads. Dates are calendar
 * days (`YYYY-MM-DD`, no time zone). `medium_other` is set exactly when `medium` is "other".
 */
export interface Campaign {
  start_date: string | null;
  end_date: string | null;
  print_run: number | null;
  medium: CampaignMedium | null;
  medium_other: string | null;
}

/** A folder that groups a workspace's codes; `code_count` is the number of live codes in it. */
export interface Folder {
  id: string;
  name: string;
  code_count: number;
  created_at: string;
  updated_at: string;
}

export interface CodeEnvelope {
  code: DynamicCode;
}

/** 201 of `POST .../codes/imports` (backend PLAN item 43c): one import, every code it created. */
export interface CodeImportResult {
  import: { id: string; row_count: number; created_at: string };
  codes: DynamicCode[];
}

/** One refused cell of an import (422 `import_invalid`); `row` counts the header as row 1. */
export interface ImportRowProblem {
  row: number;
  field: string;
  message: string;
}

/** The body of a 422 `import_invalid`: at most 100 problems, `truncated` when there were more. */
export interface ImportInvalid {
  rows: ImportRowProblem[];
  truncated: boolean;
}

/** A code as GET /v1/workspaces/{wid}/codes lists it: with its all-time scans. */
export interface ListedCode extends DynamicCode {
  scans_total: number;
}

/** Orders of the codes list (backend PLAN item 50). */
export type CodeSort = "newest" | "oldest" | "name" | "scans";

/**
 * A page of codes. `next_cursor` continues the same query only (same `q`, `status`, `folder`, `sort`);
 * null on the last page.
 */
export interface CodesPage {
  codes: ListedCode[];
  next_cursor: string | null;
}

/** POST /v1/workspaces/{wid}/codes/bulk (backend PLAN items 51, 54): up to 100 ids; `move` also takes `folder_id`. */
export type BulkAction = "pause" | "resume" | "delete" | "move";

/** What a bulk request did to one code; `code` is the changed code after a pause, resume or move. */
export interface BulkResult {
  id: string;
  result: "ok" | "not_found" | "locked" | "email_not_verified" | "failed" | "folder_not_found";
  code?: DynamicCode;
}

export interface BulkResponse {
  results: BulkResult[];
}

export interface CountEntry {
  value: string;
  scans: number;
}

/** How the series of a stats answer is grouped (backend PLAN, item 56). */
export type StatsBucket = "day" | "week" | "month";

/** One table of a statistics export (GET .../stats/export?dataset=). */
export type StatsDataset = "series" | "countries" | "cities" | "devices" | "os" | "browsers" | "links";

/** A city scans came from; `country` is ISO 3166 alpha-2, "" when unknown (names repeat across countries). */
export interface CityEntry {
  value: string;
  country: string;
  scans: number;
}

/**
 * A code's scans over a range of UTC days. `daily` lists every day whatever the bucket; `series`
 * lists every bucket asked for (weeks from Monday, calendar months, cut to the range).
 */
export interface CodeStats {
  from: string;
  to: string;
  scans: number;
  bucket: StatsBucket;
  /** What `unique_scans` of a point of `series` counts: weeks and months add up the days. */
  unique_scans_kind: "distinct_per_day" | "sum_of_daily";
  series: { from: string; to: string; scans: number; unique_scans: number }[];
  daily: { day: string; scans: number; unique_scans: number }[];
  countries: CountEntry[];
  /** The most scanned cities; empty unless the edge reports cities (backend SCAN_CITY_HEADER). */
  cities: CityEntry[];
  devices: CountEntry[];
  os: CountEntry[];
  browsers: CountEntry[];
  /** A page code's clicks per link, most clicked first; empty for a redirect. */
  link_clicks: { url: string; clicks: number }[];
}

/** A second login step the account has (backend model.MFAMethod), in the API's order. */
export type MfaMethod = "totp" | "passkey" | "recovery_code";

/** POST /v1/auth/login: either the session is open, or a second step is needed. */
export type LoginResponse = { user: User; mfa_required?: undefined } | { mfa_required: true; methods: MfaMethod[] };

/** GET /v1/auth/login/mfa: the login waiting for its second step. */
export interface PendingLogin {
  methods: MfaMethod[];
  expires_at: string;
}

/**
 * WebAuthn options as go-webauthn sends them ({publicKey: ...}, already in the JSON form);
 * `publicKey` goes to the browser API. Request options for a login, creation options to add one.
 */
export interface WebAuthnOptions<T = PublicKeyCredentialRequestOptionsJSON> {
  publicKey: T;
}

/** POST /v1/auth/login/mfa */
export type MfaLoginStep =
  | { method: "totp" | "recovery_code"; code: string }
  | { method: "passkey"; assertion: AuthenticationResponseJSON };

/** A passkey of the account (GET /v1/me/mfa). */
export interface AccountPasskey {
  id: string;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

/** GET /v1/me/mfa and every change: the account's second steps. */
export interface MfaStatus {
  enabled: boolean;
  totp: boolean;
  passkeys: AccountPasskey[];
  recovery_codes_left: number;
}

/** A change to the second steps; `recovery_codes` only when it turned two-step verification on. */
export interface MfaChange {
  mfa: MfaStatus;
  recovery_codes?: string[];
}

/** POST /v1/me/mfa/totp: a pending authenticator-app setup (shown once). */
export interface TotpSetup {
  secret: string;
  uri: string;
  expires_at: string;
}

/** POST /v1/me/mfa/passkeys/options */
export interface PasskeyCreation {
  token: string;
  passkey: WebAuthnOptions<PublicKeyCredentialCreationOptionsJSON>;
}

/** POST /v1/me/mfa/passkeys */
export interface NewPasskey {
  token: string;
  attestation: RegistrationResponseJSON;
  name: string;
}

/** A file a workspace uploaded (hosted pages, logos); `url` is on the files host. */
export interface Upload {
  id: string;
  kind: "image" | "pdf" | "audio";
  content_type: string;
  size_bytes: number;
  width?: number;
  height?: number;
  url: string;
  created_at: string;
}
