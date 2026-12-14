import type { UserConfig } from "@lib/types";

/**
 * Viewer configuration — edit and save, the next refresh picks it up.
 *
 * Every field is optional: anything omitted falls back to `DEFAULT_CONFIG`
 * (`lib/defaults.ts`). `?` completion in your editor shows what's available.
 * `language` and `theme` complete against the files in `lib/i18n/` and
 * `lib/themes/` — the `LanguageId` / `ThemeId` unions in `lib/types.ts`.
 */
const config: UserConfig = {
  siteName: "Mindwtr Viewer",
  language: "fr",
  theme: "moderne",
  refreshIntervalMs: 4000,
  calendar: {
    dateField: "updatedAt",
  },
  /** `<head>` SEO tags (title, description, Open Graph…) — see `SeoConfig`. */
  seo: {
    /** `null` → the `siteName` is used as `<title>`. String or { fr: …, en: … }. */
    title: null,
    description: "Calendar, board and roadmap views for data/tasks.json",
    /** `null` → no `<meta name="keywords">`. e.g. ["mindwtr", "viewer", "tasks"]. */
    keywords: null,
    /** Absolute site URL, e.g. "https://example.com" → canonical + og:url. */
    url: null,
    /** Open Graph / Twitter image, e.g. "/og.png" or "https://…/og.png". */
    image: null,
    /** `true` → `<meta name="robots" content="noindex, nofollow">`. */
    noindex: false,
  },
  references: {
    label: null,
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
  /** Master switch: a progress bar on every task, in every tab. */
  showProgress: true,
  /** Adds the bars on tasks with status `reference` + in the References tab. */
  showReferenceProgress: false,
  hideDeleted: true,
  hideArchived: false,
};

export default config;
