import { notFound } from "next/navigation";

import {
  isLegalDocument,
  LegalDocumentPage,
} from "@web/features/trust/TrustViews";
import { pageLocale } from "@/lib/page-locale";

export default async function LegalDocumentRoute({
  params,
}: {
  params: Promise<{ locale: string; document: string }>;
}) {
  const locale = await pageLocale(params);
  const { document } = await params;
  if (!isLegalDocument(document)) notFound();
  return <LegalDocumentPage locale={locale} document={document} />;
}
