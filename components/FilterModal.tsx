"use client";

import { useEffect, useRef, useState } from "react";
import { updatePrefs } from "@lib/prefs";
import { statusLabel, type ResolvedLocale } from "@lib/i18n";
import type {
  FilterCategory,
  Filters,
  ProjectRef,
  SectionRef,
  SortMode,
} from "@lib/types";

/** Order of the category blocks inside the menu. */
const CATEGORIES: FilterCategory[] = ["context", "section", "tag", "project", "status"];

/** Sort choices — `sortMode` value → dictionary key. */
const SORTS: { mode: SortMode; key: "sortDefault" | "sortDueAsc" | "sortDueDesc" }[] = [
  { mode: "default", key: "sortDefault" },
  { mode: "dueAsc", key: "sortDueAsc" },
  { mode: "dueDesc", key: "sortDueDesc" },
];

interface Option {
  value: string;
  label: string;
  dot: string;
}

export default function FilterModal({
  locale,
  filters,
  sortMode,
  contextList,
  sectionList,
  tagList,
  statusList,
  projectList,
  onClose,
}: {
  locale: ResolvedLocale;
  /** Active filters, one value per category. */
  filters: Filters;
  sortMode: SortMode;
  contextList: string[];
  sectionList: SectionRef[];
  tagList: string[];
  statusList: string[];
  projectList: ProjectRef[];
  onClose: () => void;
}) {
  const tr = locale.dict;
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [coords, setCoords] = useState<{ top: number; right: number } | null>(null);
  const [query, setQuery] = useState("");

  // Position relative to the filter button if possible, or fallback
  useEffect(() => {
    function updatePosition() {
      const btn = document.querySelector('[aria-label="' + (tr.globalFilter || "Filter") + '"][aria-haspopup="dialog"]') || document.querySelector('button[aria-haspopup="dialog"]');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        setCoords({
          top: rect.bottom + 10,
          right: Math.max(16, window.innerWidth - rect.right),
        });
      } else {
        setCoords({
          top: 70,
          right: 200,
        });
      }
    }
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [tr.globalFilter]);

  // Focus search input on mount
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Keyboard navigation: Escape key to close, Tab trapping
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      } else if (event.key === "Tab") {
        if (!menuRef.current) return;
        const focusableElements = menuRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement?.focus();
            event.preventDefault();
          }
        } else {
          if (document.activeElement === lastElement) {
            firstElement?.focus();
            event.preventDefault();
          }
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  const style = coords ? { top: `${coords.top}px`, right: `${coords.right}px` } : { top: '70px', right: '200px' };

  const q = query.toLowerCase().trim();

  /** One block per category, ready to render (empty blocks are dropped). */
  const groups = (() => {
    const match = (value: string) => !q || value.toLowerCase().includes(q);

    const labelFor = (category: FilterCategory): string => {
      switch (category) {
        case "context":
          return tr.filterCategoryContext;
        case "section":
          return tr.filterCategorySection;
        case "tag":
          return tr.filterCategoryTag;
        case "project":
          return tr.filterCategoryProject;
        case "status":
          return tr.filterCategoryStatus || tr.status || "Status";
      }
    };

    const optionsFor = (category: FilterCategory): Option[] => {
      switch (category) {
        case "context":
          return contextList.filter(match).map((c) => ({ value: c, label: `@${c}`, dot: "bg-accent" }));
        case "section":
          return sectionList
            .filter((s) => match(s.title))
            .map((s) => ({ value: s.id, label: s.title, dot: "bg-muted" }));
        case "tag":
          return tagList.filter(match).map((t) => ({ value: t, label: `#${t}`, dot: "bg-amber-500" }));
        case "project":
          return projectList
            .filter((p) => match(p.title))
            .map((p) => ({ value: p.id, label: p.title, dot: "bg-sky-500" }));
        case "status":
          return statusList
            .filter((s) => match(statusLabel(s, locale)))
            .map((s) => ({ value: s, label: statusLabel(s, locale), dot: "bg-emerald-500" }));
      }
    };

    return CATEGORIES.map((category) => {
      const options = optionsFor(category);
      return options.length ? { category, label: labelFor(category), options } : null;
    }).filter((group): group is { category: FilterCategory; label: string; options: Option[] } =>
      Boolean(group),
    );
  })();

  /** Set (or unset, when already selected) the value of one category. */
  function toggle(category: FilterCategory, value: string) {
    const next: Filters = { ...filters };
    if (next[category] === value) delete next[category];
    else next[category] = value;
    // `filters` wins over the legacy single-filter prefs on the next render.
    updatePrefs({ filters: next, globalFilter: undefined, ctx: undefined });
  }

  function clearAll() {
    updatePrefs({ filters: {}, globalFilter: undefined, ctx: undefined, sortMode: "default" });
  }

  const activeCount = CATEGORIES.filter((c) => Boolean(filters[c])).length;
  const hasActiveFilter = activeCount > 0;
  const hasActiveSort = sortMode !== "default";
  const somethingActive = hasActiveFilter || hasActiveSort;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr.globalFilter || "Filter"}
      style={style}
      className="fixed z-[99999] w-80 sm:w-96 rounded-2xl border border-line bg-surface p-3.5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 flex flex-col gap-3"
      ref={menuRef}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
          </div>
          <div>
            <h2 className="text-xs font-bold text-ink">{tr.globalFilter || "Filter Tasks"}</h2>
            <p className="text-[10px] text-muted">{tr.filterModalHint}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {somethingActive && (
            <button
              type="button"
              onClick={clearAll}
              className="rounded-md bg-surface-2 px-2 py-1 text-[11px] font-medium text-ink hover:bg-accent hover:text-accent-contrast transition-colors"
              title={tr.filterClearAll}
            >
              {tr.filterClearAll}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-ink transition-colors"
            aria-label="Close filter menu"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Quick Search inside modal if lists are long */}
      {(contextList.length + sectionList.length + tagList.length + statusList.length + projectList.length) > 6 && (
        <div className="relative">
          <input
            ref={searchInputRef}
            type="text"
            placeholder={tr.filterSearch}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs text-ink outline-none focus:border-accent placeholder:text-muted transition-colors"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-ink"
            >
              ✕
            </button>
          )}
        </div>
      )}

      {/* Options Container with Custom Scrollbar */}
      <div className="max-h-[26rem] overflow-y-auto space-y-3.5 pr-1 text-xs">
        {/* No filter option */}
        <div>
          <button
            type="button"
            onClick={() => {
              updatePrefs({ filters: {}, globalFilter: undefined, ctx: undefined });
            }}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left font-medium transition-all ${
              !hasActiveFilter
                ? "bg-accent text-accent-contrast shadow-sm"
                : "bg-surface-2/50 text-ink hover:bg-surface-2"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${!hasActiveFilter ? "bg-accent-contrast" : "bg-muted"}`} />
              {tr.allGlobalFilters}
            </span>
            {!hasActiveFilter && <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Active</span>}
          </button>
        </div>

        {groups.map(({ category, label, options }) => {
          const activeValue = filters[category];
          return (
            <div key={category} className="space-y-1.5">
              <div className="px-1 text-[10px] uppercase font-bold text-muted tracking-wider flex items-center justify-between">
                <span>{label}</span>
                <span className="text-[9px] text-muted/70 font-normal">
                  {activeValue ? `1 / ${options.length}` : options.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {options.map((option) => {
                  const isActive = activeValue === option.value;
                  return (
                    <button
                      key={`${category}:${option.value}`}
                      type="button"
                      onClick={() => toggle(category, option.value)}
                      aria-pressed={isActive}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all inline-flex items-center gap-1.5 border ${
                        isActive
                          ? "bg-accent text-accent-contrast border-accent shadow-sm font-semibold"
                          : "bg-surface border-line text-ink hover:border-accent/50 hover:bg-surface-2"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-accent-contrast" : option.dot}`} />
                      <span className="max-w-[14rem] truncate">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Sort by due date */}
        <div className="space-y-1.5 border-t border-line pt-3">
          <div className="px-1 text-[10px] uppercase font-bold text-muted tracking-wider flex items-center justify-between">
            <span>{tr.filterSort}</span>
            {hasActiveSort ? (
              <span className="text-[9px] font-semibold uppercase text-accent">{tr.filterActive}</span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SORTS.map(({ mode, key }) => {
              const isActive = sortMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updatePrefs({ sortMode: mode })}
                  aria-pressed={isActive}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all inline-flex items-center gap-1.5 border ${
                    isActive
                      ? "bg-accent text-accent-contrast border-accent shadow-sm font-semibold"
                      : "bg-surface border-line text-ink hover:border-accent/50 hover:bg-surface-2"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-accent-contrast" : "bg-violet-500"}`} />
                  <span>{tr[key]}</span>
                </button>
              );
            })}
          </div>
          {hasActiveSort ? (
            <p className="px-1 text-[10px] text-muted">{tr.sortDueHint}</p>
          ) : null}
        </div>

        {groups.length === 0 && (
          <div className="py-6 text-center text-xs text-muted">
            {tr.filterNoMatch}
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="border-t border-line pt-2 text-center text-[10px] text-muted">
        {tr.filterFooterHint}
      </div>
    </div>
  );
}
