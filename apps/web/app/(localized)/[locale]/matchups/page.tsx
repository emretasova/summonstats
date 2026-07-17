import { getDemoChampionDirectory } from "@web/data/providers/demo-public";
import { MatchupFinderPage } from "@web/features/matchup/MatchupViews";
import { pageLocale } from "@/lib/page-locale";

export default async function MatchupsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return (
    <MatchupFinderPage
      locale={locale}
      champions={getDemoChampionDirectory(locale)}
    />
  );
}
