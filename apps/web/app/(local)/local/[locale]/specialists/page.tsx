import { pageLocale } from "@/lib/page-locale";
import type { Platform } from "@summonstats/contracts";
import type { LocalPublicRole } from "@/lib/local-riot-data";
import {
  getLocalChampionDirectory,
  getLocalSpecialistBoardView,
} from "@web/data/providers/local-public";
import { LocalDataUnavailable } from "@web/features/local/LocalDataUnavailable";
import { SpecialistBoardPage } from "@web/features/specialist/SpecialistViews";

export default async function LocalSpecialistBoardRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    championId?: string;
    role?: string;
    platform?: string;
  }>;
}) {
  const locale = await pageLocale(params);
  const query = await searchParams;
  const parsedChampionId = Number(query.championId);
  const championId =
    Number.isSafeInteger(parsedChampionId) && parsedChampionId > 0
      ? parsedChampionId
      : undefined;
  const allowedRoles = new Set<LocalPublicRole>([
    "TOP",
    "JUNGLE",
    "MIDDLE",
    "BOTTOM",
    "UTILITY",
  ]);
  const role = allowedRoles.has(query.role as LocalPublicRole)
    ? (query.role as LocalPublicRole)
    : undefined;
  const allowedPlatforms = new Set<Platform>(["EUW1", "KR", "TR1", "NA1"]);
  const platform = allowedPlatforms.has(query.platform as Platform)
    ? (query.platform as Platform)
    : undefined;
  const filters = { championId, role, platform };
  let specialists: Awaited<ReturnType<typeof getLocalSpecialistBoardView>> = [];
  let champions: Awaited<ReturnType<typeof getLocalChampionDirectory>> = [];
  let loadError: unknown;
  try {
    [specialists, champions] = await Promise.all([
      getLocalSpecialistBoardView(locale, filters),
      getLocalChampionDirectory(locale),
    ]);
  } catch (error) {
    loadError = error;
  }
  if (loadError)
    return <LocalDataUnavailable locale={locale} error={loadError} />;
  return (
    <SpecialistBoardPage
      locale={locale}
      specialists={specialists}
      base="/local"
      filterChampions={champions}
      filters={filters}
    />
  );
}
