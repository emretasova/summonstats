import { AccountSurface } from "@web/features/account/AccountSurface";
import { pageLocale } from "@/lib/page-locale";
export default async function ExplanationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return <AccountSurface locale={locale} scope="explanations" />;
}
