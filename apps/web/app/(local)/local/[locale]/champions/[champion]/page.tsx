import { notFound } from "next/navigation";

import { getLocalChampionDirectory } from "@web/data/providers/local-public";
import { ChampionRoleChooser } from "@web/features/champion/ChampionViews";
import { pageLocale } from "@/lib/page-locale";

export default async function LocalChampionHubRoute({
  params,
}: {
  params: Promise<{ locale: string; champion: string }>;
}) {
  const locale = await pageLocale(params);
  const { champion } = await params;
  const viewModel = (await getLocalChampionDirectory(locale)).find(
    (item) => item.slug === champion,
  );
  if (!viewModel) notFound();
  return (
    <ChampionRoleChooser locale={locale} champion={viewModel} base="/local" />
  );
}
