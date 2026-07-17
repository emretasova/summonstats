import { notFound } from "next/navigation";

import { LocalRiotApiError } from "@/lib/local-riot-data";
import { pageLocale } from "@/lib/page-locale";
import { getLocalChampionRoleView } from "@web/data/providers/local-public";
import { ChampionRolePage } from "@web/features/champion/ChampionViews";
import { LocalDataUnavailable } from "@web/features/local/LocalDataUnavailable";

export default async function LocalChampionRoleRoute({
  params,
}: {
  params: Promise<{ locale: string; champion: string; role: string }>;
}) {
  const locale = await pageLocale(params);
  const { champion, role } = await params;
  let viewModel: Awaited<ReturnType<typeof getLocalChampionRoleView>> = null;
  let loadError: unknown;
  try {
    viewModel = await getLocalChampionRoleView(locale, champion, role);
  } catch (error) {
    loadError = error;
  }
  if (loadError) {
    if (loadError instanceof LocalRiotApiError && loadError.status === 404)
      notFound();
    return <LocalDataUnavailable locale={locale} error={loadError} />;
  }
  if (!viewModel) notFound();
  return (
    <ChampionRolePage locale={locale} viewModel={viewModel} base="/local" />
  );
}
