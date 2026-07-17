import { notFound } from "next/navigation";

import { getDemoChampionRole } from "@web/data/providers/demo-public";
import { ChampionRolePage } from "@web/features/champion/ChampionViews";
import { pageLocale } from "@/lib/page-locale";

export default async function ChampionRoleRoute({
  params,
}: {
  params: Promise<{ locale: string; champion: string; role: string }>;
}) {
  const locale = await pageLocale(params);
  const { champion, role } = await params;
  const viewModel = getDemoChampionRole(locale, champion, role);
  if (!viewModel) notFound();
  return <ChampionRolePage locale={locale} viewModel={viewModel} />;
}
