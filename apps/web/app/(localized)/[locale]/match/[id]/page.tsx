import { notFound } from "next/navigation";

import { getDemoMatch } from "@web/data/providers/demo-public";
import { parseFocusedPlayerId } from "@web/data/state-mapping/match-focus";
import { MatchDetailView } from "@web/features/match/MatchDetailView";
import { pageLocale } from "@/lib/page-locale";

export default async function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ playerId?: string | string[] }>;
}) {
  const locale = await pageLocale(params);
  const { id } = await params;
  const { playerId } = await searchParams;
  const viewModel = getDemoMatch(locale, id, parseFocusedPlayerId(playerId));
  if (!viewModel) notFound();
  return <MatchDetailView locale={locale} viewModel={viewModel} />;
}
