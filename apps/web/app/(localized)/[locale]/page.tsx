import { redirect } from "next/navigation";

import { HomePageView } from "@web/features/home/HomePageView";
import { getDemoHome } from "@web/data/providers/demo-public";
import { isLocalRiotWebConfigured } from "@/lib/local-riot-config";
import { pageLocale } from "@/lib/page-locale";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  if (isLocalRiotWebConfigured()) redirect(`/local/${locale}`);
  return <HomePageView locale={locale} viewModel={getDemoHome(locale)} />;
}
