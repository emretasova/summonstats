import { notFound } from "next/navigation";

import { getDemoPlayer } from "@web/data/providers/demo-public";
import { PlayerProfileView } from "@web/features/player/PlayerViews";
import { pageLocale } from "@/lib/page-locale";

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const locale = await pageLocale(params);
  const { id } = await params;
  const viewModel = getDemoPlayer(locale, id);
  if (!viewModel) notFound();
  return <PlayerProfileView locale={locale} viewModel={viewModel} />;
}
