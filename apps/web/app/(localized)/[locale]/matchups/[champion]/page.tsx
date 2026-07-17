import { notFound, redirect } from "next/navigation";

import { pageLocale } from "@/lib/page-locale";

export default async function LegacyMatchupPage({
  params,
}: {
  params: Promise<{ locale: string; champion: string }>;
}) {
  const locale = await pageLocale(params);
  const { champion } = await params;
  if (champion === "ahri-vs-syndra")
    redirect(`/${locale}/matchups/ahri/middle/syndra`);
  notFound();
}
