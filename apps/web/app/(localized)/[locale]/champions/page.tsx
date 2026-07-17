import { getDemoChampionDirectory } from "@web/data/providers/demo-public";
import { ChampionDirectoryPage } from "@web/features/champion/ChampionViews";
import { pageLocale } from "@/lib/page-locale";

export default async function ChampionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return (
    <ChampionDirectoryPage
      locale={locale}
      champions={getDemoChampionDirectory(locale)}
    />
  );
}
