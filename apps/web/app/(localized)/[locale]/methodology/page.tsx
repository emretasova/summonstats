import { MethodologyPage } from "@web/features/trust/TrustViews";
import { pageLocale } from "@/lib/page-locale";

export default async function MethodologyRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return <MethodologyPage locale={locale} />;
}
