import {
  Accessibility,
  Bot,
  Database,
  FileText,
  Scale,
  ShieldCheck,
  TimerReset,
} from "lucide-react";
import Link from "next/link";

import type { Locale } from "@summonstats/contracts";
import { getPublicCopy } from "@web/localization/public-copy";

const documents = [
  "terms",
  "privacy",
  "data-deletion",
  "accessibility",
] as const;
export type LegalDocument = (typeof documents)[number];

export function isLegalDocument(value: string): value is LegalDocument {
  return documents.includes(value as LegalDocument);
}

export function MethodologyPage({ locale }: { locale: Locale }) {
  const copy = getPublicCopy(locale);
  const sections = [
    {
      id: "sources",
      icon: Database,
      title: copy.trust.sources,
      body:
        locale === "tr"
          ? "ACCOUNT-V1 Riot ID çözümlemesi; SUMMONER-V4, LEAGUE-V4 ve MASTERY-V4 platform rotaları; MATCH-V5 bölgesel rotaları; sabitlenmiş Data Dragon statik verisi."
          : "ACCOUNT-V1 resolves Riot IDs; platform routes serve SUMMONER-V4, LEAGUE-V4 and MASTERY-V4; regional routes serve MATCH-V5; pinned Data Dragon serves static data.",
    },
    {
      id: "freshness",
      icon: TimerReset,
      title: copy.trust.freshness,
      body:
        locale === "tr"
          ? "Fresh, stale, refreshing, pending, unavailable ve disabled durumları kaynağa göre ayrı tutulur."
          : "Fresh, stale, refreshing, pending, unavailable and disabled are tracked per source.",
    },
    {
      id: "scores",
      icon: Scale,
      title: copy.trust.scores,
      body:
        locale === "tr"
          ? "Uzmanlık Skoru şampiyon bağlılığını açıklar; resmî rank skora girmez. Özel Performance Score minimum benchmark eşiği olmadan gösterilmez."
          : "Specialist Score describes champion specialization; official rank is excluded. Private Performance Score stays suppressed until benchmark gates pass.",
    },
    {
      id: "findings",
      icon: ShieldCheck,
      title: copy.trust.findings,
      body:
        locale === "tr"
          ? "Deterministik kurallar normalize gerçekleri değerlendirir ve her bulguyu kanıt, güven, tekrar sayısı, kural sürümü ve sınırlamalarla bağlar."
          : "Deterministic rules evaluate normalized facts and bind every finding to evidence, confidence, repeat count, rule version and limitations.",
    },
    {
      id: "ai",
      icon: Bot,
      title: copy.trust.ai,
      body:
        locale === "tr"
          ? "AI gerçek, skor veya zaman damgası hesaplamaz. Yalnız doğrulanmış yapılandırılmış bulguları şema kontrollü biçimde açıklar."
          : "AI never calculates facts, scores or timestamps. It only explains validated structured findings through a strict schema.",
    },
  ];
  return (
    <main className="page-width inner-page ss-public-page ss-methodology-page">
      <header className="ss-index-hero">
        <p className="eyebrow accent">METHODS · VERSIONED</p>
        <h1>{copy.trust.methodologyTitle}</h1>
        <p>{copy.trust.methodologyCopy}</p>
      </header>
      <nav
        className="ss-anchor-nav"
        aria-label={
          locale === "tr" ? "Metodoloji bölümleri" : "Methodology sections"
        }
      >
        {sections.map((section) => (
          <a href={`#${section.id}`} key={section.id}>
            {section.title}
          </a>
        ))}
      </nav>
      {sections.map(({ id, icon: Icon, title, body }) => (
        <section className="ss-method-section" id={id} key={id}>
          <Icon aria-hidden="true" />
          <div>
            <h2>{title}</h2>
            <p>{body}</p>
            <dl>
              <div>
                <dt>{copy.common.method}</dt>
                <dd>
                  {id === "scores"
                    ? "specialist-v1"
                    : id === "findings"
                      ? "analysis-rules.v1"
                      : "source-contract-v1"}
                </dd>
              </div>
              <div>
                <dt>{copy.common.updated}</dt>
                <dd>2026-07-16</dd>
              </div>
            </dl>
          </div>
        </section>
      ))}
    </main>
  );
}

const legalBody = {
  en: {
    terms: [
      "SummonStats is an analytics product built from observable data.",
      "The service must not be used to infer hidden MMR, identity, intent or unavailable game state.",
      "Production availability remains subject to Riot approval and owner/legal review.",
    ],
    privacy: [
      "Application authentication and Riot-account ownership are separate relationships.",
      "Public interfaces use opaque SummonStats player identifiers.",
      "Secrets, PUUIDs and restricted identifiers are not rendered in browser interfaces.",
    ],
    "data-deletion": [
      "Verified Riot identifiers can be submitted through the documented privacy process.",
      "Deletion suppresses the identifier first, purges direct records and schedules aggregate rebuilding.",
      "Application-account deletion immediately revokes sessions and devices before asynchronous purge work completes.",
    ],
    accessibility: [
      "SummonStats targets WCAG 2.2 AA for critical flows.",
      "Keyboard access, visible focus, landmarks, reduced motion and EN/TR parity are tested automatically.",
      "Manual screen-reader and 200% zoom review remains part of release approval.",
    ],
  },
  tr: {
    terms: [
      "SummonStats gözlemlenebilir verilerden oluşan bir analiz ürünüdür.",
      "Hizmet gizli MMR, kimlik, niyet veya erişilemeyen oyun durumunu çıkarmak için kullanılamaz.",
      "Production erişimi Riot onayı ile sahip/hukuk incelemesine bağlıdır.",
    ],
    privacy: [
      "Uygulama kimlik doğrulaması ve Riot hesabı sahipliği ayrı ilişkilerdir.",
      "Public arayüzler opak SummonStats oyuncu kimlikleri kullanır.",
      "Secret, PUUID ve kısıtlı kimlikler tarayıcı arayüzlerinde gösterilmez.",
    ],
    "data-deletion": [
      "Doğrulanmış Riot kimlikleri belgelenmiş gizlilik süreciyle iletilebilir.",
      "Silme önce kimliği bastırır, doğrudan kayıtları temizler ve aggregate yeniden üretimini planlar.",
      "Uygulama hesabı silme, asenkron temizleme bitmeden oturumları ve cihazları hemen iptal eder.",
    ],
    accessibility: [
      "SummonStats kritik akışlarda WCAG 2.2 AA hedefler.",
      "Klavye erişimi, görünür focus, landmark, reduced motion ve EN/TR eşliği otomatik test edilir.",
      "Manuel ekran okuyucu ve %200 zoom incelemesi yayın onayının parçasıdır.",
    ],
  },
} as const;

export function LegalHub({ locale }: { locale: Locale }) {
  const copy = getPublicCopy(locale);
  const labels = {
    terms: copy.trust.terms,
    privacy: copy.trust.privacy,
    "data-deletion": copy.trust.deletion,
    accessibility: copy.trust.accessibility,
  };
  const icons = {
    terms: FileText,
    privacy: ShieldCheck,
    "data-deletion": Scale,
    accessibility: Accessibility,
  };
  return (
    <main className="page-width inner-page ss-public-page">
      <header className="ss-index-hero">
        <p className="eyebrow accent">TRUST CENTER</p>
        <h1>{locale === "tr" ? "Hukuk ve güven" : "Legal and trust"}</h1>
        <p>{copy.trust.legalDraft}</p>
      </header>
      <div className="ss-legal-card-grid">
        {documents.map((document) => {
          const Icon = icons[document];
          return (
            <Link href={`/${locale}/legal/${document}`} key={document}>
              <Icon />
              <h2>{labels[document]}</h2>
              <p>{legalBody[locale][document][0]}</p>
            </Link>
          );
        })}
      </div>
    </main>
  );
}

export function LegalDocumentPage({
  locale,
  document,
}: {
  locale: Locale;
  document: LegalDocument;
}) {
  const copy = getPublicCopy(locale);
  const labels = {
    terms: copy.trust.terms,
    privacy: copy.trust.privacy,
    "data-deletion": copy.trust.deletion,
    accessibility: copy.trust.accessibility,
  };
  return (
    <main className="page-width inner-page ss-public-page ss-legal-document">
      <Link className="ss-back-link" href={`/${locale}/legal`}>
        {locale === "tr" ? "Hukuk merkezi" : "Legal hub"}
      </Link>
      <header className="ss-index-hero">
        <p className="eyebrow accent">{copy.trust.legalDraft}</p>
        <h1>{labels[document]}</h1>
      </header>
      <article>
        {legalBody[locale][document].map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <hr />
        <p>
          {locale === "tr"
            ? "Bu metin nihai hukuk tavsiyesi değildir ve yayın öncesinde sahip/hukuk incelemesi gerektirir."
            : "This is not final legal advice and requires owner/legal review before publication."}
        </p>
      </article>
      <aside className="ss-riot-notice">
        SummonStats is not endorsed by Riot Games and does not reflect the views
        or opinions of Riot Games or anyone officially involved in producing or
        managing Riot Games properties. Riot Games and all associated properties
        are trademarks or registered trademarks of Riot Games, Inc.
      </aside>
    </main>
  );
}
