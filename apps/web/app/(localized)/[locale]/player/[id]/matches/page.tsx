import { notFound } from "next/navigation";

import { getDemoMatchHistory } from "@web/data/providers/demo-public";
import { MatchHistoryView } from "@web/features/player/PlayerViews";
import { pageLocale } from "@/lib/page-locale";

export default async function PlayerMatchesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ count?: string }>;
}) {
  const locale = await pageLocale(params);
  const { id } = await params;
  const requested = Number((await searchParams).count ?? "20");
  const count: 10 | 20 | 50 =
    requested === 10 || requested === 50 ? requested : 20;
  const viewModel = getDemoMatchHistory(locale, id, count);
  if (!viewModel) notFound();
  return <MatchHistoryView locale={locale} viewModel={viewModel} />;
}
