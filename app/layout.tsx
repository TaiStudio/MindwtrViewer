import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cache } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { loadConfig } from "@lib/data";
import { localized } from "@lib/i18n";
import "./globals.css";

/**
 * The root layout reads data/config.ts on every request (SEO tags +
 * `<html lang>`), so it blocks instead of being part of the static shell —
 * same opt-out as `app/page.tsx`.
 */
export const instant = false;

/** Read once per request — shared by `generateMetadata` and the layout. */
const getConfig = cache(loadConfig);

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * SEO tags come from the `seo` block of data/config.ts, re-read on every
 * request so an edit shows up without a restart. `null` fields fall back to
 * the defaults (`siteName`, default description) or are simply omitted.
 */
export async function generateMetadata(): Promise<Metadata> {
  const config = await getConfig();
  const { seo } = config;
  const lang = config.language;

  const siteName = localized(config.siteName, lang, "Mindwtr Viewer");
  const title = localized(seo.title ?? undefined, lang, siteName);
  const description = localized(seo.description ?? undefined, lang, "");

  const url = seo.url?.trim() || null;
  const image = seo.image?.trim() || null;
  // A hand-typed `url` must never break the page: only keep it if it parses.
  let metadataBase: URL | null = null;
  if (url) {
    try {
      metadataBase = new URL(url);
    } catch {
      metadataBase = null;
    }
  }

  // A relative image needs `metadataBase` to resolve — skip it otherwise
  // (Next errors on relative URL-based fields without one).
  const absoluteImage =
    image && (metadataBase || /^https?:\/\//i.test(image)) ? image : null;

  return {
    ...(metadataBase ? { metadataBase } : {}),
    title,
    ...(description ? { description } : {}),
    ...(seo.keywords?.length ? { keywords: seo.keywords } : {}),
    ...(metadataBase ? { alternates: { canonical: url } } : {}),
    ...(seo.noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      title,
      ...(description ? { description } : {}),
      siteName,
      ...(metadataBase ? { url } : {}),
      ...(absoluteImage ? { images: [{ url: absoluteImage }] } : {}),
    },
    ...(absoluteImage
      ? {
          twitter: {
            card: "summary_large_image" as const,
            title,
            ...(description ? { description } : {}),
            images: [absoluteImage],
          },
        }
      : {}),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const config = await getConfig();
  return (
    <html
      lang={config.language}
      data-mode="light"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
