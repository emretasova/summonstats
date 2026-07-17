import { getLocalPlayerView } from "@web/data/providers/local-public";
import { PlayerProfileView } from "@web/features/player/PlayerViews";
import { pageLocale } from "@/lib/page-locale";
import { resolvePlayerAction } from "../../actions";

export default async function LocalPlayerPage({
  params,
}: {
  params: Promise<{ locale: string; playerId: string }>;
}) {
  const locale = await pageLocale(params);
  const { playerId } = await params;
  return (
    <PlayerProfileView
      locale={locale}
      viewModel={await getLocalPlayerView(locale, playerId)}
      refreshAction={resolvePlayerAction}
    />
  );
}
