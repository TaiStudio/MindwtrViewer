"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { allTags, filterByGlobal, overallProgress, reviveDates } from "@lib/derive";
import { DEFAULT_CONFIG } from "@lib/defaults";
import { formatClock, formatDateTime, localized, type ResolvedLocale } from "@lib/i18n";
import { updatePrefs, usePrefs } from "@lib/prefs";
import type { AppConfig, DataSet, ReferenceData, Task, ViewId } from "@lib/types";
import BoardView from "./BoardView";
import CalendarView from "./CalendarView";
import ReferencesView from "./ReferencesView";
import RoadmapView from "./RoadmapView";
import SettingsModal from "./SettingsModal";
import TaskModal from "./TaskModal";
import TasksView from "./TasksView";
import { ProgressBar, Ring } from "./ui";

type TabKey = "tabBoard" | "tabCalendar" | "tabRoadmap" | "tabTasks" | "tabReferences";

const EMPTY_REFERENCES: ReferenceData = {
  areas: [],
  people: [],
  projects: [],
  sections: [],
  contexts: [],
};

const VIEWS: { id: ViewId; key: TabKey }[] = [
  { id: "board", key: "tabBoard" },
  { id: "calendar", key: "tabCalendar" },
  { id: "roadmap", key: "tabRoadmap" },
  { id: "tasks", key: "tabTasks" },
  { id: "references", key: "tabReferences" },
];

/** camelCase colour key → kebab-case CSS variable name (textMuted → text-muted). */
function cssVarName(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export default function Viewer({ initialData }: { initialData: DataSet }) {
  const [data, setData] = useState < DataSet | null > (() => ({
    ...initialData,
    tasks: reviveDates(initialData.tasks ?? []),
  }));
  const [error, setError] = useState < string | null > (
    initialData.ok ? null : (initialData.error ?? "error"),
  );
  const [busy, setBusy] = useState(false);
  /** Task opened in the modal (`null` = closed). */
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const prefs = usePrefs();

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/data", { cache: "no-store" });
      const json: DataSet = await res.json();
      if (!json || typeof json !== "object") throw new Error("Invalid payload");
      json.tasks = reviveDates(json.tasks ?? []);
      setData(json);
      setError(json.ok ? null : (json.error ?? "error"));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const refreshMs = data?.config.refreshIntervalMs ?? 4000;

  // keep the view in sync with the files on disk
  useEffect(() => {
    const id = setInterval(() => void load(), refreshMs);
    const onVisibility = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load, refreshMs]);

  const config: AppConfig | undefined = data?.config;
  const showProgress = config?.showProgress ?? true;

  // Languages and themes come from the server, which discovers them on disk.
  const locales = useMemo(() => data?.locales ?? [], [data]);
  const themes = useMemo(() => data?.themes ?? [], [data]);

  const locale: ResolvedLocale =
    locales.find((l) => l.code === (prefs.lang ?? config?.language)) ??
    locales[0];
  const themeId = prefs.theme ?? config?.theme ?? "moderne";
  const view: ViewId = prefs.view ?? "board";

  const theme = useMemo(
    () => themes.find((th) => th.id === themeId) ?? themes[0],
    [themes, themeId],
  );

  const [settingsOpen, setSettingsOpen] = useState(false);

  // apply theme colours + language to the document
  useEffect(() => {
    if (!theme || !locale) return;
    const root = document.documentElement;
    for (const [key, value] of Object.entries(theme.colors)) {
      if (typeof value === "string") root.style.setProperty(`--c-${cssVarName(key)}`, value);
    }
    root.dataset.mode = theme.mode === "dark" ? "dark" : "light";
    root.lang = locale.code;
    root.dir = locale.dir ?? "ltr";
  }, [theme, locale]);

  const allTasks: Task[] = useMemo(() => data?.tasks ?? [], [data]);
  const references = data?.references ?? EMPTY_REFERENCES;
  const contextList = references.contexts;

  const openTask = useCallback((task: Task) => setOpenTaskId(task.id), []);
  // Looked up in `allTasks` so the modal survives a filter change.
  const selectedTask = allTasks.find((t) => t.id === openTaskId) ?? null;

  // Global filter (stored in localStorage) — applies to every view across categories: context, section, tag.
  const activeGlobalFilter = prefs.globalFilter ?? (prefs.ctx ? `context:${prefs.ctx}` : undefined);
  const tasks = useMemo(
    () => filterByGlobal(allTasks, activeGlobalFilter ?? null),
    [allTasks, activeGlobalFilter],
  );

  const sectionList = references.sections;
  const tagList = useMemo(() => allTags(allTasks), [allTasks]);

  const tr = locale.dict;
  const progress = overallProgress(tasks);
  const doneCount = tasks.filter((task) => task.progress >= 1).length;
  const focusedCount = tasks.filter((task) => task.focused).length;
  const siteName = localized(config?.siteName, locale.code, "Mindwtr Viewer");
  const themeName = localized(theme?.name, locale.code, theme?.id ?? "");
  // Tab + group labels can be overridden in data/config.ts (`references` block).
  const refCfg = config?.references ?? DEFAULT_CONFIG.references;
  const referencesLabel = localized(
    refCfg.label ?? undefined,
    locale.code,
    tr.tabReferences,
  );

  const lastUpdate = data?.sources.tasks ?? data?.generatedAt ?? null;
  const lastUpdateDate = lastUpdate ? new Date(lastUpdate) : null;
  // Server clock from the payload — keeps date maths out of the render path.
  const nowMs = Date.parse(data?.generatedAt ?? "");

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[1500px] flex-col overflow-hidden px-4 py-5 sm:px-6">
      {/* ---------------------------- header ---------------------------- */}
      <header className="mb-5 max-h-[65vh] shrink-0 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-ink">{siteName}</h1>
              <p className="text-xs text-muted">{tr.appSubtitle}</p>
            </div>

            {/* tabs */}
            <nav className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 sm:flex-wrap">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  onClick={() => updatePrefs({ view: v.id })}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${view === v.id
                    ? "bg-accent text-accent-contrast"
                    : "text-muted hover:bg-surface-2 hover:text-ink"
                    }`}
                >
                  {v.key === "tabReferences" ? referencesLabel : tr[v.key]}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter button directly to the left of the search bar, with a filter dropdown menu containing context, section, tag categories */}
            <div className="relative group">
              <button
                type="button"
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  activeGlobalFilter
                    ? "border-accent bg-accent-soft text-ink"
                    : "border-line bg-surface text-ink hover:border-accent"
                }`}
                title={tr.globalFilter}
              >
                <span>⚙</span> {/* Or filter icon */}
                <span>{activeGlobalFilter ? activeGlobalFilter.split(":")[1] || activeGlobalFilter : (tr.globalFilter || "Filter")}</span>
              </button>
              <div className="absolute right-0 mt-1 hidden w-56 rounded-xl border border-line bg-surface p-2 shadow-lg group-hover:block z-50">
                <div className="mb-1 px-2 py-1 text-[11px] font-semibold text-muted">
                  {tr.globalFilter || "Filter Category"}
                </div>
                <button
                  type="button"
                  onClick={() => updatePrefs({ globalFilter: undefined, ctx: undefined })}
                  className={`w-full rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-surface-2 ${
                    !activeGlobalFilter ? "font-bold text-accent" : "text-ink"
                  }`}
                >
                  {tr.allGlobalFilters}
                </button>
                {contextList.length > 0 && (
                  <div className="mt-1">
                    <div className="px-2 py-1 text-[10px] uppercase font-bold text-muted tracking-wider">
                      {tr.filterCategoryContext}
                    </div>
                    {contextList.map((ctx) => (
                      <button
                        key={`context:${ctx}`}
                        type="button"
                        onClick={() => updatePrefs({ globalFilter: `context:${ctx}`, ctx: undefined })}
                        className={`w-full rounded-md px-2 py-1 text-left text-xs transition-colors hover:bg-surface-2 truncate ${
                          activeGlobalFilter === `context:${ctx}` ? "font-bold text-accent bg-accent-soft" : "text-ink"
                        }`}
                      >
                        {ctx}
                      </button>
                    ))}
                  </div>
                )}
                {sectionList.length > 0 && (
                  <div className="mt-1">
                    <div className="px-2 py-1 text-[10px] uppercase font-bold text-muted tracking-wider">
                      {tr.filterCategorySection}
                    </div>
                    {sectionList.map((sec) => (
                      <button
                        key={`section:${sec.id}`}
                        type="button"
                        onClick={() => updatePrefs({ globalFilter: `section:${sec.id}`, ctx: undefined })}
                        className={`w-full rounded-md px-2 py-1 text-left text-xs transition-colors hover:bg-surface-2 truncate ${
                          activeGlobalFilter === `section:${sec.id}` ? "font-bold text-accent bg-accent-soft" : "text-ink"
                        }`}
                      >
                        {sec.title}
                      </button>
                    ))}
                  </div>
                )}
                {tagList.length > 0 && (
                  <div className="mt-1">
                    <div className="px-2 py-1 text-[10px] uppercase font-bold text-muted tracking-wider">
                      {tr.filterCategoryTag}
                    </div>
                    {tagList.map((tag) => (
                      <button
                        key={`tag:${tag}`}
                        type="button"
                        onClick={() => updatePrefs({ globalFilter: `tag:${tag}`, ctx: undefined })}
                        className={`w-full rounded-md px-2 py-1 text-left text-xs transition-colors hover:bg-surface-2 truncate ${
                          activeGlobalFilter === `tag:${tag}` ? "font-bold text-accent bg-accent-soft" : "text-ink"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Search Bar placed directly to the right of the filter button */}
            <div className="relative">
              <input
                type="text"
                placeholder={tr.search}
                value={prefs.searchQuery ?? ""}
                onChange={(e) => updatePrefs({ searchQuery: e.target.value })}
                className="w-40 sm:w-52 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-accent placeholder:text-muted"
              />
              {(prefs.searchQuery ?? "").length > 0 && (
                <button
                  onClick={() => updatePrefs({ searchQuery: "" })}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setSettingsOpen(!settingsOpen)}
                aria-haspopup="dialog"
                aria-expanded={settingsOpen}
                aria-label={tr.settings}
                className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink transition-colors hover:border-accent"
                title={tr.settings}
              >
                <span>⚙</span>
                <span>{tr.settings}</span>
              </button>

              {settingsOpen ? (
                <SettingsModal
                  locale={locale}
                  locales={locales}
                  themes={themes}
                  themeId={theme?.id ?? themeId}
                  themeName={themeName}
                  busy={busy}
                  onRefresh={() => {
                    setBusy(true);
                    void load();
                  }}
                  onClose={() => setSettingsOpen(false)}
                />
              ) : null}
            </div>
          </div>
        </div>

        {/* stats */}
        <div className="mt-4">
          <div className="card flex items-center gap-4 rounded-2xl px-4 py-3 w-full">
            <Ring value={progress} size={56} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-ink">{tr.overallProgress}</span>
                <span className="tnum text-xs text-muted">
                  {doneCount}/{tasks.length} {tr.completedTasks}
                </span>
              </div>
              <div className="mt-2">
                <ProgressBar value={progress} />
              </div>
              <div className="mt-1.5 flex items-center gap-3 text-[11px] text-muted">
                <span className="tnum">
                  {tasks.length} {tr.totalTasks}
                </span>
                {focusedCount > 0 ? (
                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-1.5 w-1.5 rounded-full live-dot"
                      style={{ background: "var(--c-warning)" }}
                    />
                    {focusedCount} {tr.focusedToday}
                  </span>
                ) : null}
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--c-ok)" }} />
                  {tr.lastUpdate} {lastUpdateDate ? formatClock(lastUpdateDate, locale) : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ----------------------------- body ----------------------------- */}
      {/* Non-scrolling column: each view owns its header + scroll region. */}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {error ? (
          <div className="mb-4 shrink-0 rounded-2xl border border-bad/40 bg-surface p-4">
            <p className="text-sm font-medium text-bad">{tr.errorTitle}</p>
            <p className="mt-1 break-words text-xs text-muted">{error}</p>
            <p className="mt-1 text-xs text-muted">{tr.errorHint}</p>
          </div>
        ) : null}

        {!data && !error ? (
          <div className="grid shrink-0 place-items-center py-24 text-sm text-muted">{tr.loading}</div>
        ) : null}

        {view === "board" ? (
          <BoardView tasks={tasks} locale={locale} showProgress={showProgress} onOpenTask={openTask} />
        ) : null}
        {view === "calendar" ? (
          <CalendarView
            tasks={tasks}
            locale={locale}
            defaultField={config?.calendar.dateField ?? "updatedAt"}
            showProgress={showProgress}
            onOpenTask={openTask}
          />
        ) : null}
        {view === "roadmap" ? (
          <RoadmapView
            tasks={tasks}
            locale={locale}
            nowMs={Number.isNaN(nowMs) ? 0 : nowMs}
            showProgress={showProgress}
            onOpenTask={openTask}
          />
        ) : null}
        {view === "tasks" ? <TasksView tasks={tasks} locale={locale} showProgress={showProgress} onOpenTask={openTask} /> : null}
        {view === "references" ? (
          <ReferencesView
            tasks={tasks}
            allTasks={allTasks}
            references={references}
            config={refCfg}
            locale={locale}
            activeContext={null}
            onSelectContext={() => {}}
            showProgress={showProgress}
            onOpenTask={openTask}
          />
        ) : null}
      </main>

      <footer className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[11px] text-muted">
        <span>🦊<a href="https://taistudio.fr">Tai Studio</a> | 2021-{new Date().getFullYear()}</span>
        <span className="tnum">
          {tr.lastUpdate} {lastUpdateDate ? formatDateTime(lastUpdateDate, locale) : "—"}
          {" · "}
          {themeName}
        </span>
      </footer>

      {selectedTask ? (
        <TaskModal
          task={selectedTask}
          locale={locale}
          showProgress={showProgress}
          projectTitle={
            selectedTask.projectId
              ? (references.projects.find((p) => p.id === selectedTask.projectId)?.title ?? null)
              : null
          }
          onClose={() => setOpenTaskId(null)}
        />
      ) : null}
    </div>
  );
}
