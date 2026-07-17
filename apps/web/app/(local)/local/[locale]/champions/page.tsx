import { getLocalChampionDirectory } from "@web/data/providers/local-public";
import { ChampionDirectoryPage } from "@web/features/champion/ChampionViews";
import { pageLocale } from "@/lib/page-locale";

export default async function LocalChampionDirectoryRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return (
    <ChampionDirectoryPage
      locale={locale}
      champions={await getLocalChampionDirectory(locale)}
      base="/local"
    />
  );
}
