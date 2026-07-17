import { getLocalMatchView } from "@web/data/providers/local-public";
import { parseFocusedPlayerId } from "@web/data/state-mapping/match-focus";
import { MatchDetailView } from "@web/features/match/MatchDetailView";
import { pageLocale } from "@/lib/page-locale";

export default async function LocalMatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; matchId: string }>;
  searchParams: Promise<{ playerId?: string | string[] }>;
}) {
  const locale = await pageLocale(params);
  const { matchId } = await params;
  const { playerId } = await searchParams;
  return (
    <MatchDetailView
      locale={locale}
      viewModel={await getLocalMatchView(
        locale,
        matchId,
        parseFocusedPlayerId(playerId),
      )}
      base="/local"
    />
  );
}
