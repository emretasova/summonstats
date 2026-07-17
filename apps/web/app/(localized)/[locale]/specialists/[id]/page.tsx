import { notFound } from "next/navigation";

import { getDemoSpecialist } from "@web/data/providers/demo-public";
import { SpecialistProfilePage } from "@web/features/specialist/SpecialistViews";
import { pageLocale } from "@/lib/page-locale";

export default async function SpecialistPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const locale = await pageLocale(params);
  const { id } = await params;
  const viewModel = getDemoSpecialist(locale, id);
  if (!viewModel) notFound();
  return <SpecialistProfilePage locale={locale} viewModel={viewModel} />;
}
