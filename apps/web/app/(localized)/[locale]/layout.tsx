import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@web/app-shell/AppShell";
import {
  getConfiguredDataMode,
  getDocumentAttributes,
  siteMetadata,
} from "@web/app-shell/document";
import { isLocale, locales } from "@/lib/i18n";

import "@summonstats/ui/styles.css";
import "@web/app-shell/app-shell.css";
import "@web/styles/frontend.css";

export const metadata = siteMetadata;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dataMode = getConfiguredDataMode("demo");
  const shellMode = dataMode === "public" ? "public" : "demo";
  const documentAttributes = getDocumentAttributes(locale, dataMode);
  return (
    <html {...documentAttributes}>
      <body>
        <AppShell locale={locale} mode={shellMode}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
