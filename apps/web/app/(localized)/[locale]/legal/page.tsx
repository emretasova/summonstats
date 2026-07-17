import { LegalHub } from "@web/features/trust/TrustViews";
import { pageLocale } from "@/lib/page-locale";

export default async function LegalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return <LegalHub locale={locale} />;
}
