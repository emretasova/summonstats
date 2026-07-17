import type { Locale } from "@summonstats/contracts";
import { notFound } from "next/navigation";

import { isLocale } from "./i18n";

export async function pageLocale(
  params: Promise<{ locale: string }>,
): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}
