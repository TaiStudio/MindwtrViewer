"use client";

import { useEffect, useRef, useState } from "react";
import { updatePrefs } from "@lib/prefs";
import { localized, type ResolvedLocale } from "@lib/i18n";
import type { ThemeDef } from "@lib/types";

export default function SettingsModal({
  locale,
  locales,
  themes,
  themeId,
  themeName,
  busy,
  onRefresh,
  onClose,
}: {
  locale: ResolvedLocale;
  locales: ResolvedLocale[];
  themes: ThemeDef[];
  themeId: string;
  themeName: string;
  busy: boolean;
  onRefresh: () => void;
  onClose: () => void;
}) {
  const tr = locale.dict;
  const menuRef = useRef<HTMLDivElement>(null);
  const firstFocusableRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState<{ top: number; right: number } | null>(null);

  // Position relative to the settings button if possible, or fallback
  useEffect(() => {
    function updatePosition() {
      const btn = document.querySelector('[aria-label="' + tr.settings + '"][aria-haspopup="dialog"]') || document.querySelector('button[aria-haspopup="dialog"]');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        setCoords({
          top: rect.bottom + 8,
          right: Math.max(16, window.innerWidth - rect.right),
        });
      } else {
        setCoords({
          top: 70,
          right: 24,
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
  }, [tr.settings]);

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

  const style = coords ? { top: `${coords.top}px`, right: `${coords.right}px` } : { top: '70px', right: '24px' };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr.settings}
      style={style}
      className="fixed z-[99999] w-80 sm:w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      ref={menuRef}
    >
      <div className="flex items-center justify-between pb-3 border-b border-line mb-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{tr.settings}</h2>
        <button
          ref={firstFocusableRef}
          type="button"
          className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-ink transition-colors"
          onClick={onClose}
          aria-label="Close settings"
        >
          ✕
        </button>
      </div>

      <div className="max-h-72 overflow-y-auto space-y-4 pr-1">
        {/* Language Selection */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block">
            {locale.name === "English" ? "Language" : tr.settings} / Language
          </label>
          <select
            className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink outline-none focus:border-accent"
            value={locale.code}
            onChange={(e) => updatePrefs({ lang: e.target.value as ResolvedLocale["code"] })}
          >
            {locales.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        {/* Theme Selection */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block">
            Theme
          </label>
          <select
            className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink outline-none focus:border-accent"
            value={themeId}
            onChange={(e) => updatePrefs({ theme: e.target.value })}
          >
            {themes.map((th) => {
              const name = typeof th.name === "string" ? th.name : localized(th.name, locale.code, th.id);
              return (
                <option key={th.id} value={th.id}>
                  {name}
                </option>
              );
            })}
          </select>
        </div>

        {/* Refresh */}
        <div className="pt-2 border-t border-line">
          <button
            onClick={() => {
              onRefresh();
            }}
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:border-accent disabled:opacity-60"
          >
            <span
              className="h-2 w-2 rounded-full live-dot"
              style={{ background: busy ? "var(--c-warning)" : "var(--c-success)" }}
            />
            {busy ? tr.refreshing : (tr.refresh || "Actualiser")}
          </button>
        </div>
      </div>
    </div>
  );
}
