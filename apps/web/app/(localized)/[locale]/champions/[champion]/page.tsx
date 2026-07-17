import { notFound } from "next/navigation";

import { getDemoChampionDirectory } from "@web/data/providers/demo-public";
import { ChampionRoleChooser } from "@web/features/champion/ChampionViews";
import { pageLocale } from "@/lib/page-locale";

export default async function ChampionHub({
  params,
}: {
  params: Promise<{ locale: string; champion: string }>;
}) {
  const locale = await pageLocale(params);
  const { champion } = await params;
  const viewModel = getDemoChampionDirectory(locale).find(
    (item) => item.slug === champion,
  );
  if (!viewModel) notFound();
  return <ChampionRoleChooser locale={locale} champion={viewModel} />;
}
