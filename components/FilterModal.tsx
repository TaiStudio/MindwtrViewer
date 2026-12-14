"use client";

import { useEffect, useRef, useState } from "react";
import { updatePrefs } from "@lib/prefs";
import { statusLabel, type ResolvedLocale } from "@lib/i18n";
import type { SectionRef } from "@lib/types";

export default function FilterModal({
  locale,
  activeGlobalFilter,
  contextList,
  sectionList,
  tagList,
  statusList,
  onClose,
}: {
  locale: ResolvedLocale;
  activeGlobalFilter: string | undefined;
  contextList: string[];
  sectionList: SectionRef[];
  tagList: string[];
  statusList: string[];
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

  const filteredContexts = contextList.filter(c => !q || c.toLowerCase().includes(q));
  const filteredSections = sectionList.filter(s => !q || s.title.toLowerCase().includes(q));
  const filteredTags = tagList.filter(t => !q || t.toLowerCase().includes(q));
  const filteredStatuses = statusList.filter(s => !q || statusLabel(s, locale).toLowerCase().includes(q));

  const hasActiveFilter = Boolean(activeGlobalFilter);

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
            <p className="text-[10px] text-muted">Select criteria to refine your view</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                updatePrefs({ globalFilter: undefined, ctx: undefined });
              }}
              className="rounded-md bg-surface-2 px-2 py-1 text-[11px] font-medium text-ink hover:bg-accent hover:text-accent-contrast transition-colors"
              title="Clear all active filters"
            >
              Clear all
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
      {(contextList.length + sectionList.length + tagList.length + statusList.length) > 6 && (
        <div className="relative">
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search filters..."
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
      <div className="max-h-80 overflow-y-auto space-y-3.5 pr-1 text-xs">
        {/* All Filters option */}
        <div>
          <button
            type="button"
            onClick={() => {
              updatePrefs({ globalFilter: undefined, ctx: undefined });
            }}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left font-medium transition-all ${
              !activeGlobalFilter
                ? "bg-accent text-accent-contrast shadow-sm"
                : "bg-surface-2/50 text-ink hover:bg-surface-2"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${!activeGlobalFilter ? "bg-accent-contrast" : "bg-muted"}`} />
              {tr.allGlobalFilters || "All Tasks (No filter)"}
            </span>
            {!activeGlobalFilter && <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Active</span>}
          </button>
        </div>

        {/* Contexts */}
        {filteredContexts.length > 0 && (
          <div className="space-y-1.5">
            <div className="px-1 text-[10px] uppercase font-bold text-muted tracking-wider flex items-center justify-between">
              <span>{tr.filterCategoryContext}</span>
              <span className="text-[9px] text-muted/70 font-normal">{filteredContexts.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredContexts.map((ctx) => {
                const isActive = activeGlobalFilter === `context:${ctx}`;
                return (
                  <button
                    key={`context:${ctx}`}
                    type="button"
                    onClick={() => {
                      updatePrefs({ globalFilter: `context:${ctx}`, ctx: undefined });
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all inline-flex items-center gap-1.5 border ${
                      isActive
                        ? "bg-accent text-accent-contrast border-accent shadow-sm font-semibold"
                        : "bg-surface border-line text-ink hover:border-accent/50 hover:bg-surface-2"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-accent-contrast" : "bg-accent"}`} />
                    <span>@{ctx}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sections */}
        {filteredSections.length > 0 && (
          <div className="space-y-1.5">
            <div className="px-1 text-[10px] uppercase font-bold text-muted tracking-wider flex items-center justify-between">
              <span>{tr.filterCategorySection}</span>
              <span className="text-[9px] text-muted/70 font-normal">{filteredSections.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredSections.map((sec) => {
                const isActive = activeGlobalFilter === `section:${sec.id}`;
                return (
                  <button
                    key={`section:${sec.id}`}
                    type="button"
                    onClick={() => {
                      updatePrefs({ globalFilter: `section:${sec.id}`, ctx: undefined });
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all inline-flex items-center gap-1.5 border ${
                      isActive
                        ? "bg-accent text-accent-contrast border-accent shadow-sm font-semibold"
                        : "bg-surface border-line text-ink hover:border-accent/50 hover:bg-surface-2"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-accent-contrast" : "bg-muted"}`} />
                    <span>{sec.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tags */}
        {filteredTags.length > 0 && (
          <div className="space-y-1.5">
            <div className="px-1 text-[10px] uppercase font-bold text-muted tracking-wider flex items-center justify-between">
              <span>{tr.filterCategoryTag}</span>
              <span className="text-[9px] text-muted/70 font-normal">{filteredTags.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredTags.map((tag) => {
                const isActive = activeGlobalFilter === `tag:${tag}`;
                return (
                  <button
                    key={`tag:${tag}`}
                    type="button"
                    onClick={() => {
                      updatePrefs({ globalFilter: `tag:${tag}`, ctx: undefined });
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all inline-flex items-center gap-1.5 border ${
                      isActive
                        ? "bg-accent text-accent-contrast border-accent shadow-sm font-semibold"
                        : "bg-surface border-line text-ink hover:border-accent/50 hover:bg-surface-2"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-accent-contrast" : "bg-amber-500"}`} />
                    <span>#{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Statuses */}
        {filteredStatuses.length > 0 && (
          <div className="space-y-1.5">
            <div className="px-1 text-[10px] uppercase font-bold text-muted tracking-wider flex items-center justify-between">
              <span>{tr.filterCategoryStatus || tr.status || "Status"}</span>
              <span className="text-[9px] text-muted/70 font-normal">{filteredStatuses.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredStatuses.map((status) => {
                const isActive = activeGlobalFilter === `status:${status}`;
                return (
                  <button
                    key={`status:${status}`}
                    type="button"
                    onClick={() => {
                      updatePrefs({ globalFilter: `status:${status}`, ctx: undefined });
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all inline-flex items-center gap-1.5 border ${
                      isActive
                        ? "bg-accent text-accent-contrast border-accent shadow-sm font-semibold"
                        : "bg-surface border-line text-ink hover:border-accent/50 hover:bg-surface-2"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-accent-contrast" : "bg-emerald-500"}`} />
                    <span>{statusLabel(status, locale)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {filteredContexts.length === 0 && filteredSections.length === 0 && filteredTags.length === 0 && filteredStatuses.length === 0 && (
          <div className="py-6 text-center text-xs text-muted">
            No matching filters found.
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="border-t border-line pt-2 text-center text-[10px] text-muted">
        Click any filter badge to apply instantly
      </div>
    </div>
  );
}
