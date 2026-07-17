import { Search, ShieldCheck } from "lucide-react";
import { CapabilityGate } from "@summonstats/ui";

import { readLocalRiotWebConfig } from "@/lib/local-riot-data";

import { resolvePlayerAction } from "./actions";

export default async function LocalRiotHome({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  let unavailable: string | null = null;
  try {
    readLocalRiotWebConfig();
  } catch (error) {
    unavailable =
      error instanceof Error ? error.message : "Local mode is unavailable.";
  }
  const tr = locale === "tr";
  return (
    <main className="page-width inner-page">
      <section className="ss-local-hero">
        <div>
          <p className="eyebrow accent">LOCAL RIOT INGESTION</p>
          <h1>{tr ? "Yerel oyuncu analizi" : "Local player analysis"}</h1>
          <p>
            {tr
              ? "Developer key yalnızca server-side worker tarafından kullanılır. Sonuçlar PostgreSQL'e normalize edilir."
              : "The developer key is used only by the server-side worker. Results are normalized into PostgreSQL."}
          </p>
        </div>
      </section>
      {unavailable ? (
        <CapabilityGate
          title={tr ? "Yerel mod kapalı" : "Local mode is disabled"}
          description={
            tr
              ? "Yerel web yapılandırması tamamlanmadan gerçek veri araması yapılmaz. Fixture fallback yoktur."
              : "Real-data search stays unavailable until local web configuration is complete. There is no fixture fallback."
          }
          safeCode="local_configuration_unavailable"
          action={
            <code>
              LOCAL_RIOT_WEB_MODE=enabled ·
              SUMMONSTATS_API_BASE_URL=http://127.0.0.1:3001
            </code>
          }
        />
      ) : (
        <section className="ss-local-search" id="local-player-search">
          <div className="ss-local-search__heading">
            <Search />
            <h2>{tr ? "Riot ID ara" : "Search Riot ID"}</h2>
          </div>
          <form action={resolvePlayerAction} className="ss-local-form">
            <input type="hidden" name="locale" value={locale} />
            <label>
              {tr ? "Platform" : "Platform"}
              <select name="platform" defaultValue="TR1" required>
                <option value="EUW1">EUW</option>
                <option value="KR">KR</option>
                <option value="TR1">TR</option>
                <option value="NA1">NA</option>
              </select>
            </label>
            <label>
              Game name
              <input name="gameName" minLength={3} maxLength={16} required />
            </label>
            <label>
              Tag line
              <input name="tagLine" minLength={3} maxLength={5} required />
            </label>
            <button className="ss-button ss-button--primary" type="submit">
              <Search size={16} /> {tr ? "Analizi başlat" : "Start analysis"}
            </button>
          </form>
          <div className="ss-local-proof">
            <ShieldCheck size={17} />
            <span>
              {tr
                ? "Queue 420 · fixture fallback yok"
                : "Queue 420 · no fixture fallback"}
            </span>
          </div>
        </section>
      )}
    </main>
  );
}
