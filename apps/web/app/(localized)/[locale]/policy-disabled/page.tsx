import { SystemStatePage } from "@web/features/system/SystemStatePage";
import { pageLocale } from "@/lib/page-locale";

export default async function PolicyDisabledPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return <SystemStatePage kind="policy_disabled" locale={locale} />;
}
