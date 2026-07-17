import { pageLocale } from "@/lib/page-locale";
import { getLocalChampionDirectory } from "@web/data/providers/local-public";
import { MatchupFinderPage } from "@web/features/matchup/MatchupViews";

export default async function LocalMatchupFinderRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return (
    <MatchupFinderPage
      locale={locale}
      champions={await getLocalChampionDirectory(locale)}
      base="/local"
    />
  );
}
