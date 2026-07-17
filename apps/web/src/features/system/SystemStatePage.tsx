"use client";

import {
  Ban,
  Construction,
  SearchX,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import type { Locale } from "@summonstats/contracts";

type SystemStateKind =
  | "not_found"
  | "maintenance"
  | "suppressed"
  | "policy_disabled"
  | "global_error";

const copy = {
  en: {
    not_found: {
      title: "Analytics surface not found",
      description:
        "The requested player, match, champion or page is unavailable.",
      action: "Return to SummonStats",
      code: "route_not_found",
    },
    maintenance: {
      title: "Analytics are temporarily paused",
      description:
        "SummonStats is in a controlled maintenance state. No stale fixture is shown in place of live data.",
      action: "Return to overview",
      code: "maintenance_active",
    },
    suppressed: {
      title: "This record is not available",
      description:
        "The requested record was deleted or suppressed. Identifiers and historical values are not exposed.",
      action: "Start a new search",
      code: "deleted_or_suppressed",
    },
    policy_disabled: {
      title: "This capability is disabled",
      description:
        "A product, policy or approval gate prevents this capability from being used in the current mode.",
      action: "Return to overview",
      code: "policy_disabled",
    },
    global_error: {
      title: "SummonStats could not render safely",
      description:
        "Raw error details were not exposed. Reload the application or return to the overview.",
      action: "Return to overview",
      code: "global_render_failed",
    },
  },
  tr: {
    not_found: {
      title: "Analiz yüzeyi bulunamadı",
      description: "İstenen oyuncu, maç, şampiyon veya sayfa kullanılamıyor.",
      action: "SummonStats’a dön",
      code: "route_not_found",
    },
    maintenance: {
      title: "Analiz geçici olarak duraklatıldı",
      description:
        "SummonStats kontrollü bakım durumunda. Canlı verinin yerine eski fixture gösterilmez.",
      action: "Genel bakışa dön",
      code: "maintenance_active",
    },
    suppressed: {
      title: "Bu kayıt kullanılamıyor",
      description:
        "İstenen kayıt silindi veya bastırıldı. Tanımlayıcılar ve geçmiş değerler gösterilmez.",
      action: "Yeni arama başlat",
      code: "deleted_or_suppressed",
    },
    policy_disabled: {
      title: "Bu yetenek devre dışı",
      description:
        "Ürün, politika veya onay kapısı bu yeteneğin mevcut modda kullanılmasını engelliyor.",
      action: "Genel bakışa dön",
      code: "policy_disabled",
    },
    global_error: {
      title: "SummonStats güvenli biçimde görüntülenemedi",
      description:
        "Ham hata ayrıntıları gösterilmedi. Uygulamayı yenile veya genel bakışa dön.",
      action: "Genel bakışa dön",
      code: "global_render_failed",
    },
  },
} as const;

function pathLocale(pathname: string): Locale {
  return /^(?:\/local)?\/tr(?:\/|$)/u.test(pathname) ? "tr" : "en";
}

function homeFor(pathname: string, locale: Locale): string {
  return pathname.startsWith("/local/") ? `/local/${locale}` : `/${locale}`;
}

function subscribeToBrowserLocation() {
  return () => undefined;
}

const icons = {
  not_found: SearchX,
  maintenance: Construction,
  suppressed: Ban,
  policy_disabled: ShieldAlert,
  global_error: TriangleAlert,
} as const;

export function SystemStatePage({
  kind,
  locale: explicitLocale,
}: {
  kind: SystemStateKind;
  locale?: Locale;
}) {
  const pathname = usePathname() ?? "/en";
  const effectivePathname = useSyncExternalStore(
    subscribeToBrowserLocation,
    () => window.location.pathname,
    () => pathname,
  );
  const locale = explicitLocale ?? pathLocale(effectivePathname);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const labels = copy[locale][kind];
  const Icon = icons[kind];
  return (
    <main
      className="not-found"
      role={kind === "global_error" ? "alert" : "status"}
      aria-live={kind === "global_error" ? "assertive" : "polite"}
    >
      <Icon size={42} aria-hidden="true" />
      <p className="eyebrow accent">SAFE STATE · {labels.code}</p>
      <h1>{labels.title}</h1>
      <p>{labels.description}</p>
      <code className="ss-state__code">{labels.code}</code>
      <Link
        className="ss-button ss-button--primary"
        href={homeFor(effectivePathname, locale)}
      >
        {labels.action}
      </Link>
    </main>
  );
}

export function LocalizedLoadingLabel() {
  const pathname = usePathname() ?? "/en";
  return (
    <span className="sr-only">
      {pathLocale(pathname) === "tr"
        ? "Analiz yüzeyi yükleniyor"
        : "Loading analytics surface"}
    </span>
  );
}
