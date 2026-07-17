import { CapabilityGate } from "@summonstats/ui";

import type { Locale } from "@summonstats/contracts";
import { LocalRiotApiError } from "@/lib/local-riot-data";

function safeCode(error: unknown): string {
  if (!(error instanceof LocalRiotApiError)) return "local_data_unavailable";
  if (error.status === 429) return "local_rate_limited";
  if (error.status === 502) return "local_contract_mismatch";
  if (error.status === 503) return "local_api_unavailable";
  return "local_data_unavailable";
}

export function LocalDataUnavailable({
  locale,
  error,
}: {
  locale: Locale;
  error: unknown;
}) {
  const tr = locale === "tr";
  const rateLimited =
    error instanceof LocalRiotApiError && error.status === 429;
  return (
    <main className="page-width inner-page ss-public-page">
      <CapabilityGate
        title={
          rateLimited
            ? tr
              ? "Yerel istek bütçesi doldu"
              : "Local request budget is exhausted"
            : tr
              ? "Yerel analytics verisi kullanılamıyor"
              : "Local analytics data is unavailable"
        }
        description={
          rateLimited
            ? tr
              ? "Riot ve worker bütçesi yenilendikten sonra tekrar deneyin."
              : "Try again after the Riot and worker request budget resets."
            : tr
              ? "API ve worker çalışıyor olmalı; bu yüzey fixture verisine geri dönmez."
              : "The API and worker must be running; this surface never falls back to fixtures."
        }
        safeCode={safeCode(error)}
      />
    </main>
  );
}
