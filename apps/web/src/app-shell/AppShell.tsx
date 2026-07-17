import type { UiDataMode } from "@summonstats/static-data";
import { BrandLogo } from "@summonstats/ui";
import {
  BarChart3,
  BookOpenText,
  FlaskConical,
  Menu,
  Search,
  ShieldCheck,
  Swords,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { Locale } from "@summonstats/contracts";
import { getCopy } from "@/lib/i18n";

type ShellMode = Extract<UiDataMode, "demo" | "local_development" | "public">;

function getShellCopy(locale: Locale) {
  const tr = locale === "tr";
  return {
    skip: tr ? "Ana içeriğe geç" : "Skip to main content",
    home: tr ? "SummonStats ana sayfa" : "SummonStats home",
    primary: tr ? "Ana navigasyon" : "Primary navigation",
    mobile: tr ? "Mobil navigasyon" : "Mobile navigation",
    menu: tr ? "Menüyü aç" : "Open menu",
    search: tr ? "Oyuncu ara" : "Search players",
    language: tr ? "Dili değiştir" : "Change language",
    demo: tr
      ? "DEMO VERİ · RIOT API BAĞLANTISI YOK"
      : "DEMO DATA · RIOT API NOT CONNECTED",
    local: tr
      ? "YEREL GELİŞTİRME · GERÇEK RIOT VERİSİ · PUBLIC DEĞİL"
      : "LOCAL DEVELOPMENT · REAL RIOT DATA · NOT PUBLIC",
    public: tr ? "PUBLIC RIOT VERİSİ" : "PUBLIC RIOT DATA",
    evidence: tr ? "Tahmin yerine kanıt." : "Evidence over guesswork.",
    riotPolicy: tr ? "Riot politikası" : "Riot policy",
    localNotice: tr
      ? "Bu yüzey yalnız yerel geliştirme içindir ve developer key ile public olarak açılamaz."
      : "This surface is for local development only and cannot be exposed publicly with a developer key.",
  };
}

function DisclosureBanner({
  mode,
  locale,
}: {
  mode: ShellMode;
  locale: Locale;
}) {
  const shell = getShellCopy(locale);
  const label =
    mode === "demo"
      ? shell.demo
      : mode === "local_development"
        ? shell.local
        : shell.public;
  return (
    <div className={`ss-disclosure ss-disclosure--${mode}`} role="status">
      {mode === "local_development" ? (
        <FlaskConical size={15} aria-hidden="true" />
      ) : (
        <span className="ss-disclosure__pulse" aria-hidden="true" />
      )}
      <span>{label}</span>
    </div>
  );
}

function ShellNav({
  locale,
  mode,
  mobile = false,
}: {
  locale: Locale;
  mode: ShellMode;
  mobile?: boolean;
}) {
  const t = getCopy(locale);
  const shell = getShellCopy(locale);
  const prefix =
    mode === "local_development" ? `/local/${locale}` : `/${locale}`;
  const links =
    mode === "local_development"
      ? [
          { href: prefix, label: t.nav.home, icon: BarChart3 },
          {
            href: `${prefix}/champions`,
            label: t.nav.champions,
            icon: Swords,
          },
          {
            href: `${prefix}/matchups`,
            label: locale === "tr" ? "Eşleşmeler" : "Matchups",
            icon: ShieldCheck,
          },
          {
            href: `${prefix}/specialists`,
            label: t.nav.specialists,
            icon: BookOpenText,
          },
        ]
      : [
          { href: prefix, label: t.nav.home, icon: BarChart3 },
          {
            href: `${prefix}/champions`,
            label: t.nav.champions,
            icon: Swords,
          },
          {
            href: `${prefix}/specialists`,
            label: t.nav.specialists,
            icon: ShieldCheck,
          },
          {
            href: `${prefix}/methodology`,
            label: t.nav.methodology,
            icon: BookOpenText,
          },
        ];
  const searchHref = `${prefix}${mode === "local_development" ? "#local-player-search" : "#player-search"}`;
  const visibleLinks = mobile
    ? [{ href: searchHref, label: shell.search, icon: Search }, ...links]
    : links;
  return (
    <nav
      className={mobile ? "ss-shell-nav ss-shell-nav--mobile" : "ss-shell-nav"}
      aria-label={mobile ? shell.mobile : shell.primary}
    >
      {visibleLinks.map(({ href, label, icon: Icon }) => (
        <Link href={href} key={href}>
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({
  locale,
  mode,
  children,
}: {
  locale: Locale;
  mode: ShellMode;
  children: ReactNode;
}) {
  const t = getCopy(locale);
  const shell = getShellCopy(locale);
  const otherLocale = locale === "en" ? "tr" : "en";
  const homeHref =
    mode === "local_development" ? `/local/${locale}` : `/${locale}`;
  const otherHome =
    mode === "local_development" ? `/local/${otherLocale}` : `/${otherLocale}`;
  const searchHref = `${homeHref}${mode === "local_development" ? "#local-player-search" : "#player-search"}`;

  return (
    <div className="ss-app-shell">
      <a className="ss-skip-link" href="#main-content">
        {shell.skip}
      </a>
      <DisclosureBanner mode={mode} locale={locale} />
      <header className="ss-site-header">
        <Link
          className="ss-shell-brand"
          href={homeHref}
          aria-label={shell.home}
        >
          <BrandLogo />
          {mode === "local_development" ? <span>Local</span> : null}
        </Link>
        <ShellNav locale={locale} mode={mode} />
        <div className="ss-shell-actions">
          <Link
            className="ss-shell-icon-action"
            href={searchHref}
            aria-label={shell.search}
          >
            <Search size={18} aria-hidden="true" />
          </Link>
          {mode !== "local_development" ? (
            <Link
              className="ss-shell-icon-action"
              href={`/${locale}/account`}
              aria-label={t.nav.account}
            >
              <UserRound size={18} aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            className="ss-shell-locale"
            href={otherHome}
            hrefLang={otherLocale}
            lang={otherLocale}
            aria-label={`${shell.language}: ${otherLocale.toUpperCase()}`}
          >
            {otherLocale.toUpperCase()}
          </Link>
          <details className="ss-mobile-menu">
            <summary aria-label={shell.menu}>
              <Menu size={20} aria-hidden="true" />
            </summary>
            <ShellNav locale={locale} mode={mode} mobile />
          </details>
        </div>
      </header>
      <div id="main-content" tabIndex={-1}>
        {children}
      </div>
      {mode === "local_development" ? (
        <aside className="ss-policy-notice" role="note">
          <ShieldCheck size={17} aria-hidden="true" />
          {shell.localNotice}
        </aside>
      ) : null}
      <footer className="ss-site-footer">
        <div className="ss-footer-brand">
          <BrandLogo />
          <p>{shell.evidence}</p>
        </div>
        <p className="ss-footer-disclaimer">{t.legal.riot}</p>
        <nav
          aria-label={locale === "tr" ? "Alt navigasyon" : "Footer navigation"}
        >
          <Link
            href={
              mode === "local_development" ? homeHref : `/${locale}/methodology`
            }
          >
            {mode === "local_development" ? t.nav.home : t.nav.methodology}
          </Link>
          <a
            href="https://developer.riotgames.com/docs/lol"
            target="_blank"
            rel="noreferrer"
          >
            {shell.riotPolicy}
          </a>
        </nav>
      </footer>
    </div>
  );
}
