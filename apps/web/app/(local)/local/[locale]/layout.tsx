import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@web/app-shell/AppShell";
import { getDocumentAttributes, siteMetadata } from "@web/app-shell/document";
import { isLocale } from "@/lib/i18n";

import "@summonstats/ui/styles.css";
import "@web/app-shell/app-shell.css";
import "@web/styles/frontend.css";

export const metadata = siteMetadata;

export default async function LocalRiotLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const documentAttributes = getDocumentAttributes(locale, "local_development");
  return (
    <html {...documentAttributes}>
      <body>
        <AppShell locale={locale} mode="local_development">
          {children}
        </AppShell>
      </body>
    </html>
  );
}
