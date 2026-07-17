import { getDemoSpecialists } from "@web/data/providers/demo-public";
import { SpecialistBoardPage } from "@web/features/specialist/SpecialistViews";
import { pageLocale } from "@/lib/page-locale";

export default async function SpecialistsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return (
    <SpecialistBoardPage
      locale={locale}
      specialists={getDemoSpecialists(locale)}
    />
  );
}
