import { notFound } from "next/navigation";

import { LocalRiotApiError } from "@/lib/local-riot-data";
import { pageLocale } from "@/lib/page-locale";
import { getLocalSpecialistProfileView } from "@web/data/providers/local-public";
import { LocalDataUnavailable } from "@web/features/local/LocalDataUnavailable";
import { SpecialistProfilePage } from "@web/features/specialist/SpecialistViews";

export default async function LocalSpecialistProfileRoute({
  params,
}: {
  params: Promise<{ locale: string; playerId: string }>;
}) {
  const locale = await pageLocale(params);
  const { playerId } = await params;
  let viewModel: Awaited<
    ReturnType<typeof getLocalSpecialistProfileView>
  > | null = null;
  let loadError: unknown;
  try {
    viewModel = await getLocalSpecialistProfileView(locale, playerId);
  } catch (error) {
    loadError = error;
  }
  if (loadError) {
    if (loadError instanceof LocalRiotApiError && loadError.status === 404)
      notFound();
    return <LocalDataUnavailable locale={locale} error={loadError} />;
  }
  if (!viewModel) notFound();
  return (
    <SpecialistProfilePage
      locale={locale}
      viewModel={viewModel}
      base="/local"
    />
  );
}
