import type { ReactNode } from "react";

import { AccountLayout } from "@web/features/account/AccountLayout";
import { pageLocale } from "@/lib/page-locale";

export const dynamic = "force-dynamic";

export default async function AccountRouteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  return <AccountLayout locale={locale}>{children}</AccountLayout>;
}
