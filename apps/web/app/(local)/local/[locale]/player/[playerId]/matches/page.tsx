import { getLocalMatchHistoryView } from "@web/data/providers/local-public";
import { MatchHistoryView } from "@web/features/player/PlayerViews";
import { pageLocale } from "@/lib/page-locale";

export default async function LocalPlayerMatchesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; playerId: string }>;
  searchParams: Promise<{ count?: string; cursor?: string }>;
}) {
  const locale = await pageLocale(params);
  const { playerId } = await params;
  const query = await searchParams;
  const requested = Number(query.count ?? "20");
  const count: 10 | 20 | 50 =
    requested === 10 || requested === 50 ? requested : 20;
  const cursor =
    typeof query.cursor === "string" && query.cursor.length <= 160
      ? query.cursor
      : undefined;
  const viewModel = await getLocalMatchHistoryView(
    locale,
    playerId,
    count,
    cursor,
  );
  return (
    <MatchHistoryView locale={locale} viewModel={viewModel} base="/local" />
  );
}
