import Link from "next/link";
import { SurfaceStateView } from "@summonstats/ui";

import { getLocalRefreshStatus } from "@/lib/local-riot-data";
import { mapRefreshStatus } from "@web/data/state-mapping/refresh-status";

export default async function LocalStatusPage({
  params,
}: {
  params: Promise<{ locale: string; statusId: string }>;
}) {
  const { locale, statusId } = await params;
  const status = await getLocalRefreshStatus(statusId);
  const pending = status.state === "queued" || status.state === "running";
  const tr = locale === "tr";
  const state = mapRefreshStatus(status);
  const failureCode = status.error?.code;
  const failureCopy =
    failureCode === "riot_key_rejected"
      ? tr
        ? "Developer key Riot tarafından reddedildi veya süresi doldu. .env.local içindeki RIOT_API_KEY değerini yenileyip tekrar deneyin."
        : "The developer key was rejected or expired. Renew RIOT_API_KEY in .env.local and try again."
      : failureCode === "riot_player_not_found"
        ? tr
          ? "Bu platformda Riot ID bulunamadı. Platform, oyun adı ve etiketi kontrol edin."
          : "The Riot ID was not found on this platform. Check the platform, game name and tag line."
        : failureCode === "riot_rate_limited"
          ? tr
            ? "Riot hız sınırına ulaşıldı. Kısa bir süre sonra yeniden deneyin."
            : "The Riot rate limit was reached. Try again shortly."
          : failureCode === "riot_upstream_unavailable"
            ? tr
              ? "Riot servisi geçici olarak kullanılamıyor. Daha sonra yeniden deneyin."
              : "The Riot service is temporarily unavailable. Try again later."
            : tr
              ? "Worker görevi güvenli biçimde tamamlanamadı. Local servis logunu kontrol edin."
              : "The worker task could not complete safely. Check the local service log.";
  const labels = {
    queued: tr ? "Yenileme kuyruğa alındı" : "Refresh queued",
    running: tr ? "Riot verisi işleniyor" : "Riot data is being processed",
    not_found: tr
      ? "Yenileme durumu artık mevcut değil"
      : "Refresh status is no longer available",
    error: failureCopy,
  };
  return (
    <main className="page-width inner-page">
      {pending ? <meta httpEquiv="refresh" content="2" /> : null}
      <section className="ss-local-status">
        <p className="eyebrow accent">{status.statusId}</p>
        <p>
          {tr ? "Güncellendi" : "Updated"}{" "}
          {new Date(status.updatedAt).toLocaleString(locale)}
        </p>
        <SurfaceStateView state={state} labels={labels}>
          {(readyStatus) =>
            readyStatus.resourceId ? (
              <Link
                className="ss-button ss-button--primary"
                href={`/local/${locale}/player/${readyStatus.resourceId}`}
              >
                {tr ? "Oyuncuyu aç" : "Open player"}
              </Link>
            ) : (
              <p>
                {tr
                  ? "Oyuncu kaynağı oluşturulmadı."
                  : "No player resource was produced."}
              </p>
            )
          }
        </SurfaceStateView>
        {pending ? (
          <p>
            {tr
              ? "Worker çalışırken sayfa otomatik yenilenir."
              : "This page refreshes automatically while the worker is running."}
          </p>
        ) : null}
      </section>
    </main>
  );
}
