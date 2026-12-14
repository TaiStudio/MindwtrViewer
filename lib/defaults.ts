import type { AppConfig, ReferenceGroupId } from "./types";

/**
 * Fallback configuration. Everything here can be overridden by editing
 * data/config.ts — the file is re-read on every refresh.
 *
 * Note: languages (`lib/i18n/*.ts`) and themes (`lib/themes/*.ts`) are
 * discovered from files, not from this config; it only selects the defaults.
 */
export const DEFAULT_CONFIG: AppConfig = {
  siteName: "Mindwtr Viewer",
  language: "fr",
  theme: "moderne",
  refreshIntervalMs: 4000,
  calendar: { dateField: "updatedAt" },
  seo: {
    /** `null` → use `siteName` as the page title. */
    title: null,
    description: "Calendar, board and roadmap views for data/tasks.json",
    /** `null` → no `<meta name="keywords">`. */
    keywords: null,
    /** `null` → no `metadataBase` / canonical / `og:url`. */
    url: null,
    image: null,
    noindex: false,
  },
  references: {
    /** `null` → use the translated `tabReferences` label from the language files. */
    label: null,
    /** Empty groups and entries without task are hidden by default. */
    hideEmpty: true,
    groups: {
      tasks: { hidden: false, label: null },
      areas: { hidden: false, label: null },
      people: { hidden: false, label: null },
      projects: { hidden: false, label: null },
      sections: { hidden: false, label: null },
      contexts: { hidden: false, label: null },
    },
  },
  /** Master switch: a bar on every task, in every tab. */
  showProgress: true,
  /** Adds reference tasks (`status: "reference"`) and the References tab. */
  showReferenceProgress: false,
  /** Deleted tasks stay out of the views unless you ask for them. */
  hideDeleted: true,
  hideArchived: false,
};

function pick(obj: unknown): Record<string, unknown> {
  return obj && typeof obj === "object" && !Array.isArray(obj)
    ? (obj as Record<string, unknown>)
    : {};
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

/** `null` → absent; string → plain label; object → per-locale label map. */
function label(
  v: unknown,
): string | Record<string, string> | null {
  if (typeof v === "string" && v) return v;
  if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, string>;
  return null;
}

/** `null` → absent; string → plain text; object → per-locale map; else default. */
function text<T extends string | Record<string, string> | null>(
  v: unknown,
  fallback: T,
): T | string | Record<string, string> | null {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, string>;
  if (v === null) return null;
  return fallback;
}

/** Same as {@link text}, but an explicit `null` also falls back to `fallback`. */
function textOrFallback(
  v: unknown,
  fallback: string | Record<string, string>,
): string | Record<string, string> {
  const out = text(v, fallback);
  return out ?? fallback;
}

/** Array of non-empty strings → kept as-is; anything else → fallback. */
function stringList(v: unknown, fallback: string[] | null): string[] | null {
  if (!Array.isArray(v)) return fallback;
  const out = v.filter((s): s is string => typeof s === "string" && s.trim() !== "");
  return out.length ? out : fallback;
}

/** Non-empty string → trimmed; `null`/absent → fallback; other → fallback. */
function nullableText(v: unknown, fallback: string | null): string | null {
  if (typeof v === "string") {
    const trimmed = v.trim();
    return trimmed || fallback;
  }
  return v === null ? null : fallback;
}

function seoConfig(raw: unknown): AppConfig["seo"] {
  const s = pick(raw);
  const def = DEFAULT_CONFIG.seo;
  return {
    title: text(s.title, def.title),
    description: textOrFallback(s.description, def.description ?? ""),
    keywords: stringList(s.keywords, def.keywords),
    url: nullableText(s.url, def.url),
    image: nullableText(s.image, def.image),
    noindex: bool(s.noindex, def.noindex),
  };
}

function groupConfig(raw: unknown): AppConfig["references"]["groups"] {
  const g = pick(raw);
  const out = {} as AppConfig["references"]["groups"];
  for (const id of Object.keys(DEFAULT_CONFIG.references.groups) as ReferenceGroupId[]) {
    const entry = pick(g[id]);
    const def = DEFAULT_CONFIG.references.groups[id];
    out[id] = {
      hidden: bool(entry.hidden, def.hidden),
      label: label(entry.label),
    };
  }
  return out;
}

/**
 * Merge whatever is in data/config.ts over the defaults, so an empty or
 * partial config file never breaks the site.
 */
export function mergeConfig(raw: unknown): AppConfig {
  const cfg = pick(raw);
  const calendar = pick(cfg.calendar);
  const references = pick(cfg.references);

  // Unknown ids are allowed here — discovery (lib/discover.ts) and the Viewer
  // fall back to a known locale/theme when the config names one that's gone.
  const language = (
    typeof cfg.language === "string" && cfg.language ? cfg.language : DEFAULT_CONFIG.language
  ) as AppConfig["language"];
  const theme = (
    typeof cfg.theme === "string" && cfg.theme ? cfg.theme : DEFAULT_CONFIG.theme
  ) as AppConfig["theme"];
  const dateField =
    calendar.dateField === "createdAt" || calendar.dateField === "dueDate"
      ? calendar.dateField
      : "updatedAt";
  const refreshRaw = typeof cfg.refreshIntervalMs === "number" ? cfg.refreshIntervalMs : NaN;

  // Accept both the nested `references.label` and the older top-level
  // `referencesLabel` so an in-flight config keeps working.
  const tabLabel = label(references.label) ?? label(cfg.referencesLabel);

  return {
    siteName:
      typeof cfg.siteName === "string" || (cfg.siteName && typeof cfg.siteName === "object")
        ? (cfg.siteName as AppConfig["siteName"])
        : DEFAULT_CONFIG.siteName,
    language,
    theme,
    refreshIntervalMs:
      Number.isFinite(refreshRaw) && refreshRaw >= 500
        ? Math.min(refreshRaw, 60_000)
        : DEFAULT_CONFIG.refreshIntervalMs,
    calendar: { dateField },
    seo: seoConfig(cfg.seo),
    references: {
      label: tabLabel,
      hideEmpty: bool(references.hideEmpty, DEFAULT_CONFIG.references.hideEmpty),
      groups: groupConfig(references.groups),
    },
    // `showProgress` is the master switch; `showReferenceProgress` only adds
    // reference tasks (and the References tab) on top of it. Each key falls
    // back to its own default — the second one used to alias the first.
    showProgress: bool(cfg.showProgress, DEFAULT_CONFIG.showProgress),
    showReferenceProgress: bool(
      cfg.showReferenceProgress,
      DEFAULT_CONFIG.showReferenceProgress,
    ),
    hideDeleted: bool(cfg.hideDeleted, DEFAULT_CONFIG.hideDeleted),
    hideArchived: bool(cfg.hideArchived, DEFAULT_CONFIG.hideArchived),
  };
}
