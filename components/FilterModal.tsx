"use client";

import { useEffect, useRef, useState } from "react";
import { updatePrefs } from "@lib/prefs";
import { statusLabel, type ResolvedLocale } from "@lib/i18n";
import type { Task, SectionRef } from "@lib/types";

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
  const firstFocusableRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState<{ top: number; right: number } | null>(null);

  // Position relative to the filter button if possible, or fallback
  useEffect(() => {
    function updatePosition() {
      const btn = document.querySelector('[aria-label="' + (tr.globalFilter || "Filter") + '"][aria-haspopup="dialog"]') || document.querySelector('button[aria-haspopup="dialog"]');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        setCoords({
          top: rect.bottom + 8,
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

  // Focus management: focus the first interactive element or modal container upon mount
  useEffect(() => {
    firstFocusableRef.current?.focus();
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr.globalFilter || "Filter"}
      style={style}
      className="fixed z-[99999] w-56 rounded-xl border border-line bg-surface p-2 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      ref={menuRef}
    >
      <div className="mb-1 px-2 py-1 text-[11px] font-semibold text-muted flex items-center justify-between">
        <span>{tr.globalFilter || "Filter Category"}</span>
        <button
          ref={firstFocusableRef}
          type="button"
          onClick={onClose}
          className="rounded p-0.5 text-muted hover:bg-surface-2 hover:text-ink transition-colors"
          aria-label="Close filter menu"
        >
          ✕
        </button>
      </div>
      <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
        <button
          type="button"
          onClick={() => {
            updatePrefs({ globalFilter: undefined, ctx: undefined });
            onClose();
          }}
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
                onClick={() => {
                  updatePrefs({ globalFilter: `context:${ctx}`, ctx: undefined });
                  onClose();
                }}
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
                onClick={() => {
                  updatePrefs({ globalFilter: `section:${sec.id}`, ctx: undefined });
                  onClose();
                }}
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
                onClick={() => {
                  updatePrefs({ globalFilter: `tag:${tag}`, ctx: undefined });
                  onClose();
                }}
                className={`w-full rounded-md px-2 py-1 text-left text-xs transition-colors hover:bg-surface-2 truncate ${
                  activeGlobalFilter === `tag:${tag}` ? "font-bold text-accent bg-accent-soft" : "text-ink"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
        {statusList.length > 0 && (
          <div className="mt-1">
            <div className="px-2 py-1 text-[10px] uppercase font-bold text-muted tracking-wider">
              {tr.filterCategoryStatus || tr.status || "Status"}
            </div>
            {statusList.map((status) => (
              <button
                key={`status:${status}`}
                type="button"
                onClick={() => {
                  updatePrefs({ globalFilter: `status:${status}`, ctx: undefined });
                  onClose();
                }}
                className={`w-full rounded-md px-2 py-1 text-left text-xs transition-colors hover:bg-surface-2 truncate ${
                  activeGlobalFilter === `status:${status}` ? "font-bold text-accent bg-accent-soft" : "text-ink"
                }`}
              >
                {statusLabel(status, locale)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
