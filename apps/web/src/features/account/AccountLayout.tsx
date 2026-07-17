import Link from "next/link";
import type { ReactNode } from "react";

import type { Locale } from "@summonstats/contracts";

const routes = [
  ["", "Overview", "Genel bakış"],
  ["saved/players", "Saved players", "Kaydedilen oyuncular"],
  ["saved/matchups", "Saved matchups", "Kaydedilen eşleşmeler"],
  ["progress", "Progress", "İlerleme"],
  ["goals", "Goals", "Hedefler"],
  ["explanations", "Explanations", "Açıklamalar"],
  ["preferences", "Preferences", "Tercihler"],
  ["devices", "Devices", "Cihazlar"],
  ["privacy", "Privacy", "Gizlilik"],
] as const;

export function AccountLayout({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const tr = locale === "tr";
  return (
    <main className="page-width ss-account-page">
      <header className="ss-account-hero">
        <p className="eyebrow accent">
          {tr ? "ÖZEL UYGULAMA HESABI" : "PRIVATE APPLICATION ACCOUNT"}
        </p>
        <h1>{tr ? "SummonStats hesabın" : "Your SummonStats account"}</h1>
        <p>
          {tr
            ? "Tercihlerini, kaydettiğin public analizleri ve gizlilik taleplerini yönet. Bir oyuncuyu kaydetmek Riot hesabı sahipliğini kanıtlamaz."
            : "Manage preferences, saved public analytics and privacy requests. Saving a player never proves Riot account ownership."}
        </p>
      </header>
      <div className="ss-account-workspace">
        <nav aria-label={tr ? "Hesap alanları" : "Account sections"}>
          {routes.map(([path, en, trLabel]) => (
            <Link
              href={`/${locale}/account${path ? `/${path}` : ""}`}
              key={path}
            >
              {tr ? trLabel : en}
            </Link>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </main>
  );
}
