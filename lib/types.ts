// Shared types for the viewer.

import type { ResolvedLocale } from "./i18n/locale";

// `LanguageId` / `ThemeId` are the literal unions behind `language` and
// `theme` in `data/config.ts`: one entry per file of the folder, named
// without its extension. Add a line when you drop a new file in
// `lib/i18n/` or `lib/themes/`.

/** Locale codes — one per file in `lib/i18n/`, without extension (`fr`, `en`, `de`, …). */
export type LanguageId =
  | "ar"
  | "cs"
  | "de"
  | "el"
  | "en"
  | "es"
  | "fa"
  | "fr"
  | "he"
  | "hu"
  | "it"
  | "ja"
  | "nl"
  | "pl"
  | "pt"
  | "ro"
  | "ru"
  | "sv"
  | "th"
  | "tr"
  | "uk"
  | "zh";

/** Theme ids — one per file in `lib/themes/`, without extension (`moderne`, `minuit`, …). */
export type ThemeId =
  | "abysse-teal"
  | "acier-bleu"
  | "ambre"
  | "ambre-solaire"
  | "aurore"
  | "automne"
  | "azur"
  | "cafe-mocha"
  | "cosmos"
  | "cyberpunk"
  | "editorial-light"
  | "electro-violet"
  | "encre-porcelaine"
  | "foret-alpine"
  | "hiver-glace"
  | "laiton-vieux"
  | "lavande"
  | "matrix-green"
  | "menthe"
  | "minuit"
  | "moderne"
  | "monochrome-dark"
  | "monokai"
  | "neon-purple"
  | "nordique"
  | "obsidian"
  | "papier"
  | "parchemin"
  | "safran"
  | "smaragde"
  | "sunset-coral"
  | "terracotta"
  | "vin-rouge"
  | "violette"
  | "zen-jardin";

/**
 * Locale code (`"fr"`, `"en"`, `"de"`, …) — one per file in `lib/i18n/`.
 * `language` in `data/config.ts` autocompletes against it.
 */
export type Lang = LanguageId;

/** Raw checklist item as stored in tasks.json */
export interface RawChecklistItem {
  id: string;
  title: string;
  isCompleted?: boolean;
}

/** Raw attachment as stored in tasks.json */
export interface RawAttachment {
  id: string;
  kind?: string;
  title?: string;
  uri?: string;
  cloudKey?: string;
  deletedAt?: string | null;
  size?: number;
}

/** Raw task exactly as it comes from data/tasks.json (unknown fields are kept). */
export interface RawTask {
  id: string;
  title: string;
  status?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  /** Due date (`"2026-11-22"` or a full ISO timestamp). */
  dueDate?: string | null;
  projectId?: string;
  sectionId?: string;
  areaId?: string;
  assignedTo?: string;
  deletedAt?: string | null;
  archivedAt?: string | null;
  tags?: string[];
  contexts?: unknown[];
  checklist?: RawChecklistItem[];
  attachments?: RawAttachment[];
  order?: number;
  orderNum?: number;
  taskMode?: string;
  isFocusedToday?: boolean;
  rev?: number;
  [key: string]: unknown;
}

/** A normalized, UI-ready task. */
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  projectId: string | null;
  /** Section inside the project (tasks.json `sectionId`). */
  sectionId: string | null;
  /** Area the task belongs to directly (tasks.json `areaId`). */
  areaId: string | null;
  /** Person the task is assigned to (tasks.json `assignedTo`, a name). */
  assignedTo: string | null;
  /** Context tokens, e.g. `["@craft", "@mob"]`. */
  contexts: string[];
  tags: string[];
  focused: boolean;
  /** Soft-deleted (`deletedAt`) / archived (`archivedAt`) — shown or hidden
   *  according to the `hideDeleted` / `hideArchived` config flags. */
  deleted: boolean;
  archived: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
  /** Due date (`dueDate` in tasks.json) — `null` when the task has none. */
  dueDate: Date | null;
  order: number;
  checklist: { id: string; title: string; completed: boolean }[];
  attachments: Attachment[];
  /** 0..1 — checklist completion when a checklist exists, else status-based. */
  progress: number;
}

/** A normalized attachment (`kind`: `"file"` | `"link"` | …). */
export interface Attachment {
  id: string;
  title: string;
  /** Raw `uri` — may be empty for files stored under `public/`. */
  uri: string;
  kind: string;
  /** Path inside `public/`, e.g. `attachments/<id>.png`. */
  cloudKey: string | null;
  /** Soft-deleted (`deletedAt`) — never shown. */
  deleted: boolean;
  /** Bytes, when known. */
  size: number | null;
}

/* ------------------------------ references ----------------------------- */

/** `areas[]` from tasks.json. */
export interface AreaRef {
  id: string;
  name: string;
  color: string | null;
  order: number;
}

/** `people[]` from tasks.json. */
export interface PersonRef {
  id: string;
  name: string;
  order: number;
}

/** `projects[]` from tasks.json. */
export interface ProjectRef {
  id: string;
  title: string;
  areaId: string | null;
  areaTitle: string | null;
  color: string | null;
  status: string | null;
  order: number;
}

/** `sections[]` from tasks.json. */
export interface SectionRef {
  id: string;
  title: string;
  projectId: string | null;
  order: number;
}

/** Everything the "References" tab renders. */
export interface ReferenceData {
  areas: AreaRef[];
  people: PersonRef[];
  projects: ProjectRef[];
  sections: SectionRef[];
  /** Context tokens = `settings.taxonomy.contexts` ∪ contexts used by tasks. */
  contexts: string[];
}

export interface ThemeColors {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  shadow?: string;
}

/** A theme as resolved at runtime (id + full palette). */
export interface ThemeDef {
  id: string;
  /** Plain string or a map keyed by locale code (`{ "fr": "…", "en": "…" }`). */
  name: string | Record<string, string>;
  mode?: "light" | "dark";
  colors: ThemeColors;
}

/**
 * What a file in `lib/themes/` exports. Only `colors` is required — `id`
 * defaults to the file name and the palette falls back to the default one.
 *
 * ```ts
 * import type { ThemeInput } from "@lib/types";
 * const neon: ThemeInput = { name: "Néon", mode: "dark", colors: { bg: "#05050a" } };
 * export default neon;
 * ```
 */
export interface ThemeInput {
  id?: string;
  name?: string | Record<string, string>;
  mode?: "light" | "dark";
  colors: Partial<ThemeColors>;
}

/**
 * `seo` block of data/config.ts — the `<head>` tags produced by
 * `generateMetadata` in `app/layout.tsx`. Values may be a plain string or a
 * map keyed by locale code, like `siteName`; the locale used server-side is
 * `language`.
 */
export interface SeoConfig {
  /** `<title>`. `null` → falls back to `siteName`. */
  title: string | Record<string, string> | null;
  /** `<meta name="description">`. `null` → the default description. */
  description: string | Record<string, string> | null;
  /** `<meta name="keywords">`. `null` → no keywords tag. */
  keywords: string[] | null;
  /**
   * Absolute site URL (e.g. `https://example.com`). Sets `metadataBase`,
   * the canonical URL and `og:url`. `null` → none.
   */
  url: string | null;
  /** Image for Open Graph / Twitter cards (absolute, or relative to `url`). */
  image: string | null;
  /** `true` → `<meta name="robots" content="noindex, nofollow">`. */
  noindex: boolean;
}

export interface AppConfig {
  siteName: string | Record<string, string>;
  /** Default locale code — must match a file in `lib/i18n/`. */
  language: Lang;
  /** Default theme id — must match a file in `lib/themes/`. */
  theme: ThemeId;
  /** Polling interval (ms) used to re-read data/tasks.json & data/config.ts */
  refreshIntervalMs: number;
  /**
   * Which date puts a task on a calendar day. `dueDate` is also selected
   * automatically while the filter menu sorts by due date.
   */
  calendar: { dateField: CalendarDateField };
  /** `<head>` SEO tags — see {@link SeoConfig}. */
  seo: SeoConfig;
  /** Presentation of the "Références" tab — see `ReferencesConfig`. */
  references: ReferencesConfig;
  /**
   * Master switch: a progress bar on **every** task, in every tab (board,
   * calendar, roadmap, tasks) and in the task modal — default: `true`.
   */
  showProgress: boolean;
  /**
   * Adds the bars on tasks with status `reference`, and inside the
   * References tab — default: `false`.
   */
  showReferenceProgress: boolean;
  /** Hide tasks carrying `deletedAt` (default: show them, as before). */
  hideDeleted: boolean;
  /** Hide tasks carrying `archivedAt`. */
  hideArchived: boolean;
}

/** Every key optional, recursively — helper for {@link UserConfig}. */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

/**
 * What `data/config.ts` exports (default export): any subset of
 * {@link AppConfig}. Missing fields fall back to `DEFAULT_CONFIG`
 * (`lib/defaults.ts`), so a nearly empty file is valid.
 *
 * ```ts
 * import type { UserConfig } from "@lib/types";
 * const config: UserConfig = { theme: "minuit" };
 * export default config;
 * ```
 */
export type UserConfig = DeepPartial<AppConfig>;

/** Identifiers of the groups shown in the "Références" tab. */
export type ReferenceGroupId =
  | "tasks"
  | "areas"
  | "people"
  | "projects"
  | "sections"
  | "contexts";

/** Per-group switch: hide it, and/or override its translated label. */
export interface ReferenceGroupConfig {
  /** Force-hide the group, whatever it contains. */
  hidden: boolean;
  /** `null` → use the translated label from the language files. */
  label: string | Record<string, string> | null;
}

/** `references` block of data/config.ts. */
export interface ReferencesConfig {
  /** Tab label. `null` → translated `tabReferences`. */
  label: string | Record<string, string> | null;
  /**
   * Hide empty groups, and inside a group hide every entry with no task.
   * `false` shows everything, even a group with zero entries.
   */
  hideEmpty: boolean;
  groups: Record<ReferenceGroupId, ReferenceGroupConfig>;
}

/** Main navigation tabs. */
export type ViewId = "board" | "calendar" | "roadmap" | "tasks" | "references";

/** Dates a calendar day can be built from. */
export type CalendarDateField = "createdAt" | "updatedAt" | "dueDate";

/** Categories offered by the global filter menu. */
export type FilterCategory = "context" | "section" | "tag" | "project" | "status";

/**
 * The active global filters: several values per category (OR inside a
 * category), every present category must match (AND across categories).
 * Absent key (or empty array) = category not filtered.
 */
export type Filters = Partial<Record<FilterCategory, string[]>>;

/** Ordering chosen in the global filter menu. */
export type SortMode = "default" | "dueAsc" | "dueDesc";

/** What the client receives from the API. */
export interface DataSet {
  ok: boolean;
  error?: string;
  tasks: Task[];
  config: AppConfig;
  /** Languages discovered in `lib/i18n/`. */
  locales: ResolvedLocale[];
  /** Themes discovered in `lib/themes/`. */
  themes: ThemeDef[];
  /** Areas / people / projects / sections / contexts from tasks.json. */
  references: ReferenceData;
  /** ISO timestamps of the source files, for the "last updated" hint. */
  sources: { tasks: string | null; config: string | null };
  /** ISO time of this response. */
  generatedAt: string;
}
