import { notFound } from "next/navigation";

import { LocalRiotApiError } from "@/lib/local-riot-data";
import { pageLocale } from "@/lib/page-locale";
import { getLocalMatchupView } from "@web/data/providers/local-public";
import { LocalDataUnavailable } from "@web/features/local/LocalDataUnavailable";
import { MatchupDetailPage } from "@web/features/matchup/MatchupViews";

export default async function LocalMatchupRoute({
  params,
}: {
  params: Promise<{
    locale: string;
    champion: string;
    role: string;
    opponent: string;
  }>;
}) {
  const locale = await pageLocale(params);
  const { champion, role, opponent } = await params;
  let viewModel: Awaited<ReturnType<typeof getLocalMatchupView>> = null;
  let loadError: unknown;
  try {
    viewModel = await getLocalMatchupView(locale, champion, role, opponent);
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
    <MatchupDetailPage locale={locale} viewModel={viewModel} base="/local" />
  );
}
