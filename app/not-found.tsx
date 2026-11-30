import Link from "next/link";

/**
 * 404 page. The root layout reads data/config.ts per request (SEO +
 * `<html lang>`), so `instant = false` there lets this route block instead
 * of being prerendered — no dynamic marker needed here.
 */
export default function NotFound() {
  return (
    <div className="grid flex-1 place-items-center px-6 py-24 text-center">
      <div>
        <p className="text-3xl font-semibold tracking-tight text-ink">404</p>
        <p className="mt-2 text-sm text-muted">Page not found</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg border border-line bg-surface px-4 py-2 text-xs text-muted transition-colors hover:text-ink"
        >
          ←
        </Link>
      </div>
    </div>
  );
}
