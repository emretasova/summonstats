import { notFound } from "next/navigation";

import { getDemoMatchup } from "@web/data/providers/demo-public";
import { MatchupDetailPage } from "@web/features/matchup/MatchupViews";
import { pageLocale } from "@/lib/page-locale";

export default async function MatchupRoute({
  params,
}: {
  params: Promise<{
    locale: string;
    champion: string;
    role: string;
    opponent: string;
  }>;
}) {
  const locale = await pageLocale(params);
  const { champion, role, opponent } = await params;
  const viewModel = getDemoMatchup(locale, champion, role, opponent);
  if (!viewModel) notFound();
  return <MatchupDetailPage locale={locale} viewModel={viewModel} />;
}
