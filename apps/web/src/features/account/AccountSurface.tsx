"use client";

import type {
  AccountDeviceList,
  AccountPrivacyRequestAccepted,
  AccountSelf,
  PersonalAnalysisList,
  SavedMatchupList,
  SavedPlayerList,
} from "@summonstats/contracts/v1";
import {
  CapabilityGate,
  EmptyState,
  ErrorSummary,
  InlineState,
  SignedOutGate,
  Skeleton,
} from "@summonstats/ui";
import {
  Download,
  LogOut,
  MonitorSmartphone,
  Save,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import type { Locale } from "@summonstats/contracts";
import { championDirectory } from "@web/data/static/champions";
import {
  endpointForAccountScope,
  safeAccountError,
  type AccountScope,
} from "./account-surface";

type AccountData =
  | AccountDeviceList
  | PersonalAnalysisList
  | SavedMatchupList
  | SavedPlayerList
  | null;
type State =
  | { kind: "loading" }
  | { kind: "signed_out"; safeCode?: string }
  | { kind: "rate_limited"; safeCode?: string }
  | { kind: "unavailable"; safeCode?: string }
  | { kind: "error"; safeCode?: string }
  | { kind: "ready"; account: AccountSelf; data: AccountData };

const labels = {
  en: {
    signedOut: "Sign in to continue",
    signedOutBody: "Private account data is never replaced with fixtures.",
    error: "The private account surface could not be loaded.",
    rate: "Too many account requests. Try again later.",
    empty: "No items are available in this private collection.",
    save: "Save preferences",
    remove: "Remove",
    logout: "Sign out",
    ownership:
      "Riot ownership remains disabled pending separate Riot approval.",
    privateScore: "Private performance review",
    goals: "Improvement goals",
    explanations: "Grounded explanations",
    export: "Request data export",
    deletion: "Request account deletion",
    deleteConfirm: "Type DELETE to confirm permanent account deletion",
    email: "Email",
    verification: "Verification",
    state: "State",
    capabilities: "Capabilities",
    savedContent: "Saved content",
    privacyExport: "Privacy export",
    accountDeletion: "Account deletion",
    quickAccess: "Quick access",
    privacy: "Privacy",
    session: "Session",
    reports: "reports",
    matches: "matches",
    confidence: "confidence",
    pause: "Pause",
    resume: "Resume",
    category: "Category",
    direction: "Direction",
    target: "Target",
    laneExecution: "Lane execution",
    resourceEfficiency: "Resource efficiency",
    visionInformation: "Vision information",
    atLeast: "At least",
    atMost: "At most",
    language: "Language",
    timezone: "Timezone",
    analyticsConsent: "Privacy-conscious analytics",
    productEmailConsent: "Product emails",
    neverConnected: "Never connected",
    revoke: "Revoke",
    unknownValue: "Unsupported state",
    unavailable: "Account services are not enabled",
    unavailableBody:
      "This build has no configured account backend. No fictional account data is shown.",
    misconfigured: "Account configuration needs attention",
    misconfiguredBody:
      "The server rejected its account configuration; private data remains unavailable.",
  },
  tr: {
    signedOut: "Devam etmek için giriş yap",
    signedOutBody:
      "Özel hesap verileri hiçbir zaman fixture ile değiştirilmez.",
    error: "Özel hesap yüzeyi yüklenemedi.",
    rate: "Çok fazla hesap isteği. Daha sonra tekrar dene.",
    empty: "Bu özel koleksiyonda öğe yok.",
    save: "Tercihleri kaydet",
    remove: "Kaldır",
    logout: "Oturumu kapat",
    ownership: "Riot sahipliği ayrı Riot onayı beklenirken kapalı kalır.",
    privateScore: "Özel performans incelemesi",
    goals: "Gelişim hedefleri",
    explanations: "Kanıta bağlı açıklamalar",
    export: "Veri dışa aktarma talebi",
    deletion: "Hesap silme talebi",
    deleteConfirm: "Kalıcı hesap silmeyi onaylamak için DELETE yaz",
    email: "E-posta",
    verification: "Doğrulama",
    state: "Durum",
    capabilities: "Yetenekler",
    savedContent: "Kaydedilen içerik",
    privacyExport: "Gizlilik dışa aktarımı",
    accountDeletion: "Hesap silme",
    quickAccess: "Hızlı erişim",
    privacy: "Gizlilik",
    session: "Oturum",
    reports: "rapor",
    matches: "maç",
    confidence: "güven",
    pause: "Duraklat",
    resume: "Sürdür",
    category: "Kategori",
    direction: "Yön",
    target: "Hedef",
    laneExecution: "Koridor uygulaması",
    resourceEfficiency: "Kaynak verimliliği",
    visionInformation: "Görüş bilgisi",
    atLeast: "En az",
    atMost: "En çok",
    language: "Dil",
    timezone: "Saat dilimi",
    analyticsConsent: "Gizlilik odaklı analiz",
    productEmailConsent: "Ürün e-postaları",
    neverConnected: "Hiç bağlanmadı",
    revoke: "İptal et",
    unknownValue: "Desteklenmeyen durum",
    unavailable: "Hesap servisleri etkin değil",
    unavailableBody:
      "Bu yapıda hesap backend’i yapılandırılmadı. Kurgusal hesap verisi gösterilmez.",
    misconfigured: "Hesap yapılandırması düzeltilmeli",
    misconfiguredBody:
      "Sunucu hesap yapılandırmasını reddetti; özel veriler kapalı kalır.",
  },
} as const;

const accountValueLabels = {
  en: {
    verified: "Verified",
    pending: "Pending",
    active: "Active",
    paused: "Paused",
    completed: "Completed",
    cancelled: "Cancelled",
    requested: "Requested",
    deletion_requested: "Deletion requested",
    deleted: "Deleted",
    saved: "Saved",
    followed: "Followed",
    computed: "Computed",
    suppressed: "Suppressed",
    queued: "Queued",
    processing: "Processing",
    generated: "Generated",
    fallback: "Deterministic fallback",
    failed: "Failed",
    improving: "Improving",
    stable: "Stable",
    declining: "Declining",
    high: "High",
    medium: "Medium",
    low: "Low",
    lane_execution: "Lane execution",
    resource_efficiency: "Resource efficiency",
    vision_information: "Vision information",
    at_least: "At least",
    at_most: "At most",
    positive: "Positive",
    neutral: "Neutral",
    attention: "Attention",
    TOP: "Top",
    JUNGLE: "Jungle",
    MIDDLE: "Middle",
    BOTTOM: "Bottom",
    UTILITY: "Support",
  },
  tr: {
    verified: "Doğrulandı",
    pending: "Bekliyor",
    active: "Aktif",
    paused: "Duraklatıldı",
    completed: "Tamamlandı",
    cancelled: "İptal edildi",
    requested: "Talep edildi",
    deletion_requested: "Silme talep edildi",
    deleted: "Silindi",
    saved: "Kaydedildi",
    followed: "Takip ediliyor",
    computed: "Hesaplandı",
    suppressed: "Bastırıldı",
    queued: "Kuyrukta",
    processing: "İşleniyor",
    generated: "Üretildi",
    fallback: "Deterministik yedek",
    failed: "Başarısız",
    improving: "Gelişiyor",
    stable: "Sabit",
    declining: "Geriliyor",
    high: "Yüksek",
    medium: "Orta",
    low: "Düşük",
    lane_execution: "Koridor uygulaması",
    resource_efficiency: "Kaynak verimliliği",
    vision_information: "Görüş bilgisi",
    at_least: "En az",
    at_most: "En çok",
    positive: "Olumlu",
    neutral: "Nötr",
    attention: "Dikkat",
    TOP: "Üst koridor",
    JUNGLE: "Orman",
    MIDDLE: "Orta koridor",
    BOTTOM: "Alt koridor",
    UTILITY: "Destek",
  },
} as const;

function accountValueLabel(locale: Locale, value: string): string {
  const localized = accountValueLabels[locale] as Record<string, string>;
  return localized[value] ?? labels[locale].unknownValue;
}

function savedMatchupHref(
  locale: Locale,
  championId: number,
  role: string,
  opponentChampionId: number,
): string {
  const champion = championDirectory.find((item) => item.id === championId);
  const opponent = championDirectory.find(
    (item) => item.id === opponentChampionId,
  );
  const roleSlug = role === "UTILITY" ? "support" : role.trim().toLowerCase();
  return champion && opponent
    ? `/${locale}/matchups/${champion.slug}/${roleSlug}/${opponent.slug}`
    : `/${locale}/matchups`;
}

async function readJson(response: Response): Promise<unknown> {
  return response.headers.get("content-type")?.includes("application/json")
    ? response.json()
    : null;
}

async function fetchAccountSurface(scope: AccountScope): Promise<State> {
  try {
    const accountResponse = await fetch("/api/account", { cache: "no-store" });
    if (!accountResponse.ok) {
      const payload = await readJson(accountResponse);
      const upstreamCode =
        payload &&
        typeof payload === "object" &&
        "code" in payload &&
        typeof payload.code === "string"
          ? payload.code
          : null;
      return {
        kind: safeAccountError(accountResponse.status),
        safeCode: upstreamCode ?? `account_${accountResponse.status}`,
      };
    }

    const account = (await accountResponse.json()) as AccountSelf;
    const endpoint = endpointForAccountScope(scope);
    if (!endpoint) return { kind: "ready", account, data: null };

    const collectionResponse = await fetch(endpoint, { cache: "no-store" });
    if (!collectionResponse.ok)
      return {
        kind: safeAccountError(collectionResponse.status),
        safeCode: `account_collection_${collectionResponse.status}`,
      };

    return {
      kind: "ready",
      account,
      data: (await collectionResponse.json()) as AccountData,
    };
  } catch {
    return { kind: "error", safeCode: "account_network_error" };
  }
}

export function AccountSurface({
  locale,
  scope,
}: {
  locale: Locale;
  scope: AccountScope;
}) {
  const copy = labels[locale];
  const [state, setState] = useState<State>({ kind: "loading" });
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchAccountSurface(scope).then((nextState) => {
      if (active) setState(nextState);
    });
    return () => {
      active = false;
    };
  }, [scope]);

  function reload(): Promise<void> {
    setState({ kind: "loading" });
    return fetchAccountSurface(scope).then(setState);
  }

  async function mutate(path: string, init: RequestInit) {
    setPending(true);
    setNotice("");
    try {
      const response = await fetch(path, init);
      if (!response.ok) {
        setNotice(response.status === 429 ? copy.rate : copy.error);
        return null;
      }
      setNotice(locale === "tr" ? "İstek kabul edildi." : "Request accepted.");
      return readJson(response);
    } catch {
      setNotice(copy.error);
      return null;
    } finally {
      setPending(false);
    }
  }

  if (state.kind === "loading")
    return (
      <div className="ss-account-loading" aria-live="polite">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  if (state.kind === "signed_out")
    return (
      <SignedOutGate
        title={copy.signedOut}
        description={copy.signedOutBody}
        action={
          <Link
            className="ss-button ss-button--primary"
            href={`/${locale}/sign-in`}
          >
            {copy.signedOut}
          </Link>
        }
      />
    );
  if (state.kind === "rate_limited")
    return <ErrorSummary title={copy.rate} safeCode={state.safeCode} />;
  if (state.kind === "unavailable") {
    const misconfigured = state.safeCode === "account_misconfigured";
    return (
      <CapabilityGate
        title={misconfigured ? copy.misconfigured : copy.unavailable}
        description={
          misconfigured ? copy.misconfiguredBody : copy.unavailableBody
        }
        safeCode={state.safeCode ?? "account_unavailable"}
      />
    );
  }
  if (state.kind === "error")
    return (
      <ErrorSummary
        title={copy.error}
        safeCode={state.safeCode}
        action={
          <button className="ss-button" onClick={() => void reload()}>
            {locale === "tr" ? "Tekrar dene" : "Retry"}
          </button>
        }
      />
    );

  const { account, data } = state;
  const shared = {
    locale,
    account,
    data,
    pending,
    mutate,
    reload,
  } as const;
  return (
    <div className="ss-account-surface">
      {scope === "overview" ? <Overview {...shared} /> : null}
      {scope === "saved-players" ? <SavedPlayers {...shared} /> : null}
      {scope === "saved-matchups" ? <SavedMatchups {...shared} /> : null}
      {scope === "progress" ? <Analysis {...shared} mode="progress" /> : null}
      {scope === "goals" ? <Analysis {...shared} mode="goals" /> : null}
      {scope === "explanations" ? (
        <Analysis {...shared} mode="explanations" />
      ) : null}
      {scope === "preferences" ? <Preferences {...shared} /> : null}
      {scope === "devices" ? <Devices {...shared} /> : null}
      {scope === "privacy" ? <Privacy {...shared} /> : null}
      <p className="ss-account-notice" aria-live="polite">
        {notice}
      </p>
    </div>
  );
}

type SurfaceProps = {
  locale: Locale;
  account: AccountSelf;
  data: AccountData;
  pending: boolean;
  mutate: (path: string, init: RequestInit) => Promise<unknown>;
  reload: () => Promise<void>;
};

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ss-account-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Overview({ locale, account, mutate, pending }: SurfaceProps) {
  const copy = labels[locale];
  return (
    <div className="ss-account-grid">
      <Panel title={locale === "tr" ? "Hesap özeti" : "Account summary"}>
        <dl className="ss-account-dl">
          <div>
            <dt>{copy.email}</dt>
            <dd>{account.email}</dd>
          </div>
          <div>
            <dt>{copy.verification}</dt>
            <dd>
              {accountValueLabel(
                locale,
                account.emailVerified ? "verified" : "pending",
              )}
            </dd>
          </div>
          <div>
            <dt>{copy.state}</dt>
            <dd>{accountValueLabel(locale, account.lifecycleState)}</dd>
          </div>
        </dl>
      </Panel>
      <Panel title={copy.capabilities}>
        <p>{copy.ownership}</p>
        <ul>
          <li>{copy.savedContent}</li>
          <li>{copy.privacyExport}</li>
          <li>{copy.accountDeletion}</li>
        </ul>
      </Panel>
      <Panel title={copy.quickAccess}>
        <div className="ss-account-links">
          <Link href={`/${locale}/account/saved/players`}>
            {locale === "tr" ? "Kaydedilen oyuncular" : "Saved players"}
          </Link>
          <Link href={`/${locale}/account/progress`}>{copy.privateScore}</Link>
          <Link href={`/${locale}/account/privacy`}>{copy.privacy}</Link>
        </div>
      </Panel>
      <Panel title={copy.session}>
        <button
          className="ss-button"
          disabled={pending}
          onClick={() =>
            void mutate("/api/account/logout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: "{}",
            }).then(() => location.assign(`/${locale}`))
          }
        >
          <LogOut size={16} />
          {copy.logout}
        </button>
      </Panel>
    </div>
  );
}

function SavedPlayers({ locale, data, pending, mutate, reload }: SurfaceProps) {
  const copy = labels[locale];
  const items = (data as SavedPlayerList).items;
  return (
    <Panel title={locale === "tr" ? "Kaydedilen oyuncular" : "Saved players"}>
      {items.length ? (
        <ul className="ss-account-list">
          {items.map((player) => (
            <li key={player.playerId}>
              <div>
                <Link href={`/${locale}/player/${player.playerId}`}>
                  {player.currentRiotId.gameName}#{player.currentRiotId.tagLine}
                </Link>
                <small>
                  {player.platforms.join(", ")} ·{" "}
                  {accountValueLabel(locale, player.relationship)}
                </small>
              </div>
              <button
                className="ss-button ss-button--danger"
                disabled={pending}
                onClick={() =>
                  void mutate(`/api/account/saved-players/${player.playerId}`, {
                    method: "DELETE",
                  }).then(reload)
                }
              >
                {copy.remove}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={copy.empty}
          description={
            locale === "tr"
              ? "Oyuncuları public profil sayfasındaki kaydet eylemiyle ekle."
              : "Add players from the save action on their public profile."
          }
        />
      )}
    </Panel>
  );
}

function SavedMatchups({
  locale,
  data,
  pending,
  mutate,
  reload,
}: SurfaceProps) {
  const copy = labels[locale];
  const items = (data as SavedMatchupList).items;
  return (
    <Panel title={locale === "tr" ? "Kaydedilen eşleşmeler" : "Saved matchups"}>
      {items.length ? (
        <ul className="ss-account-list">
          {items.map((matchup) => (
            <li
              key={`${matchup.championId}:${matchup.role}:${matchup.opponentChampionId}`}
            >
              <div>
                <Link
                  href={savedMatchupHref(
                    locale,
                    matchup.championId,
                    matchup.role,
                    matchup.opponentChampionId,
                  )}
                >
                  {matchup.championId} ·{" "}
                  {accountValueLabel(locale, matchup.role)} ·{" "}
                  {matchup.opponentChampionId}
                </Link>
                <small>
                  {new Intl.DateTimeFormat(locale).format(
                    new Date(matchup.savedAt),
                  )}
                </small>
              </div>
              <button
                className="ss-button ss-button--danger"
                disabled={pending}
                onClick={() =>
                  void mutate(
                    `/api/account/saved-matchups/${matchup.championId}/${matchup.role}/${matchup.opponentChampionId}`,
                    { method: "DELETE" },
                  ).then(reload)
                }
              >
                {copy.remove}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={copy.empty} />
      )}
    </Panel>
  );
}

function Analysis({
  locale,
  data,
  mode,
  pending,
  mutate,
  reload,
}: SurfaceProps & { mode: "progress" | "goals" | "explanations" }) {
  const copy = labels[locale];
  const analysis = data as PersonalAnalysisList;
  if (analysis.availability !== "ready")
    return (
      <CapabilityGate
        title={copy.privateScore}
        description={
          analysis.availability === "requires_verified_riot_ownership"
            ? copy.ownership
            : locale === "tr"
              ? "Benchmark örneklemi yayın eşiğine ulaşmadı."
              : "Benchmark samples have not reached the publication gate."
        }
        safeCode={analysis.availability}
      />
    );
  if (!analysis.items.length) return <EmptyState title={copy.empty} />;
  return (
    <div className="ss-account-analysis-list">
      {analysis.items.map((player) => (
        <Panel
          title={`${player.currentRiotId.gameName}#${player.currentRiotId.tagLine}`}
          key={player.playerId}
        >
          {mode === "progress" ? (
            <>
              <p>
                {copy.privateScore} · {player.reportCount} {copy.reports}
              </p>
              {player.latestScore?.state === "computed" ? (
                <div className="ss-private-score">
                  <strong>{player.latestScore.score.toFixed(1)}</strong>
                  <span>
                    {accountValueLabel(locale, player.latestScore.confidence)}{" "}
                    {copy.confidence} · {player.latestScore.methodologyVersion}
                  </span>
                </div>
              ) : (
                <CapabilityGate
                  title={
                    locale === "tr" ? "Skor gösterilmedi" : "Score withheld"
                  }
                  safeCode={
                    player.latestScore?.state === "suppressed"
                      ? player.latestScore.reason
                      : "no_private_score"
                  }
                />
              )}
              {player.weeklySummaries.map((summary) => (
                <article
                  className="ss-account-evidence"
                  key={summary.summaryId}
                >
                  <strong>
                    {new Intl.DateTimeFormat(locale).format(
                      new Date(summary.periodEnd),
                    )}
                  </strong>
                  <span>
                    {summary.coveredMatches} {copy.matches} ·{" "}
                    {accountValueLabel(locale, summary.overallTrend.state)}
                  </span>
                </article>
              ))}
            </>
          ) : null}
          {mode === "goals" ? (
            <>
              <h3>{copy.goals}</h3>
              {player.goals.length ? (
                <ul className="ss-account-list">
                  {player.goals.map((goal) => (
                    <li key={goal.goalId}>
                      <div>
                        <strong>
                          {accountValueLabel(locale, goal.category)} ·{" "}
                          {accountValueLabel(locale, goal.direction)}{" "}
                          {goal.targetValue}
                        </strong>
                        <small>
                          {accountValueLabel(locale, goal.status)} ·{" "}
                          {goal.windowMatches} {copy.matches}
                        </small>
                      </div>
                      {goal.status === "active" || goal.status === "paused" ? (
                        <button
                          className="ss-button"
                          disabled={pending}
                          onClick={() =>
                            void mutate(
                              `/api/account/analysis/goals/${goal.goalId}`,
                              {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  status:
                                    goal.status === "active"
                                      ? "paused"
                                      : "active",
                                }),
                              },
                            ).then(reload)
                          }
                        >
                          {goal.status === "active" ? copy.pause : copy.resume}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title={copy.empty} />
              )}
              <GoalForm
                playerId={player.playerId}
                locale={locale}
                pending={pending}
                mutate={mutate}
                reload={reload}
              />
            </>
          ) : null}
          {mode === "explanations" ? (
            <>
              <h3>{copy.explanations}</h3>
              <div className="ss-account-evidence-list">
                {player.recentFindings.map((finding) => (
                  <article
                    className="ss-account-evidence"
                    key={finding.findingId}
                  >
                    <strong>
                      {accountValueLabel(locale, finding.category)} ·{" "}
                      {accountValueLabel(locale, finding.severity)}
                    </strong>
                    <span>
                      {Math.round(finding.confidenceValue * 100)}%{" "}
                      {copy.confidence} · {finding.ruleVersion}
                    </span>
                  </article>
                ))}
              </div>
              {player.explanations.length ? (
                player.explanations.map((explanation) => (
                  <article
                    className="ss-account-explanation"
                    key={explanation.explanationId}
                  >
                    <strong>
                      {accountValueLabel(locale, explanation.state)}
                    </strong>
                    {explanation.state === "generated" ||
                    explanation.state === "fallback" ? (
                      <>
                        <p>{explanation.output.summary}</p>
                        {explanation.output.blocks.map((block) => (
                          <div key={block.findingId}>
                            <strong>{block.title}</strong>
                            <p>{block.explanation}</p>
                            <small>{block.uncertainty}</small>
                          </div>
                        ))}
                      </>
                    ) : null}
                  </article>
                ))
              ) : (
                <EmptyState title={copy.empty} />
              )}
              {player.recentFindings.length ? (
                <button
                  className="ss-button ss-button--primary"
                  disabled={pending}
                  onClick={() =>
                    void mutate("/api/account/analysis/explanations", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        reportId: player.recentFindings[0]!.reportId,
                        findingIds: player.recentFindings
                          .slice(0, 3)
                          .map((finding) => finding.findingId),
                        locale,
                        detail: "standard",
                        tone: "supportive",
                      }),
                    }).then(reload)
                  }
                >
                  <Sparkles size={16} />
                  {copy.explanations}
                </button>
              ) : null}
            </>
          ) : null}
        </Panel>
      ))}
    </div>
  );
}

function GoalForm({
  playerId,
  locale,
  pending,
  mutate,
  reload,
}: Pick<SurfaceProps, "locale" | "pending" | "mutate" | "reload"> & {
  playerId: string;
}) {
  const copy = labels[locale];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const accepted = await mutate("/api/account/analysis/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        playerId,
        category: form.get("category"),
        direction: form.get("direction"),
        targetValue: Number(form.get("targetValue")),
        windowMatches: 20,
        minimumSnapshots: 4,
        sourceFindingIds: [],
      }),
    });
    if (accepted) await reload();
  }
  return (
    <form className="ss-account-form" onSubmit={submit}>
      <label>
        {copy.category}
        <select name="category">
          <option value="lane_execution">{copy.laneExecution}</option>
          <option value="resource_efficiency">{copy.resourceEfficiency}</option>
          <option value="vision_information">{copy.visionInformation}</option>
        </select>
      </label>
      <label>
        {copy.direction}
        <select name="direction">
          <option value="at_least">{copy.atLeast}</option>
          <option value="at_most">{copy.atMost}</option>
        </select>
      </label>
      <label>
        {copy.target}
        <input
          name="targetValue"
          type="number"
          min="0"
          max="100"
          step="0.1"
          required
        />
      </label>
      <button className="ss-button ss-button--primary" disabled={pending}>
        <Target size={16} />
        {copy.goals}
      </button>
    </form>
  );
}

function Preferences({
  locale,
  account,
  pending,
  mutate,
  reload,
}: SurfaceProps) {
  const copy = labels[locale];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const accepted = await mutate("/api/account/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale: form.get("locale"),
        timezone: form.get("timezone"),
        analyticsConsent: form.get("analyticsConsent") === "on",
        productEmailConsent: form.get("productEmailConsent") === "on",
      }),
    });
    if (accepted) await reload();
  }
  return (
    <Panel title={locale === "tr" ? "Tercihler" : "Preferences"}>
      <form className="ss-account-form" onSubmit={submit}>
        <label>
          {copy.language}
          <select name="locale" defaultValue={account.preferences.locale}>
            <option value="en">English</option>
            <option value="tr">Türkçe</option>
          </select>
        </label>
        <label>
          {copy.timezone}
          <input
            name="timezone"
            defaultValue={account.preferences.timezone}
            maxLength={64}
            required
          />
        </label>
        <label className="ss-account-check">
          <input
            type="checkbox"
            name="analyticsConsent"
            defaultChecked={account.preferences.analyticsConsent}
          />
          {copy.analyticsConsent}
        </label>
        <label className="ss-account-check">
          <input
            type="checkbox"
            name="productEmailConsent"
            defaultChecked={account.preferences.productEmailConsent}
          />
          {copy.productEmailConsent}
        </label>
        <button className="ss-button ss-button--primary" disabled={pending}>
          <Save size={16} />
          {copy.save}
        </button>
      </form>
    </Panel>
  );
}

function Devices({ locale, data, pending, mutate, reload }: SurfaceProps) {
  const items = (data as AccountDeviceList).items;
  return (
    <Panel title={locale === "tr" ? "Bağlı cihazlar" : "Connected devices"}>
      {items.length ? (
        <ul className="ss-account-list">
          {items.map((device) => (
            <li key={device.deviceId}>
              <div>
                <strong>
                  <MonitorSmartphone size={16} />
                  {device.displayName}
                </strong>
                <small>
                  {device.lastSeenAt
                    ? new Intl.DateTimeFormat(locale, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(device.lastSeenAt))
                    : labels[locale].neverConnected}
                </small>
              </div>
              <button
                className="ss-button ss-button--danger"
                disabled={pending}
                onClick={() =>
                  void mutate(`/api/account/devices/${device.deviceId}`, {
                    method: "DELETE",
                  }).then(reload)
                }
              >
                {labels[locale].revoke}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={labels[locale].empty} />
      )}
    </Panel>
  );
}

function Privacy({ locale, pending, mutate }: SurfaceProps) {
  const copy = labels[locale];
  const [confirmation, setConfirmation] = useState("");
  const [accepted, setAccepted] =
    useState<AccountPrivacyRequestAccepted | null>(null);
  async function request(type: "export" | "delete") {
    const result = await mutate("/api/account/privacy-requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({ requestType: type }),
    });
    if (
      result &&
      typeof result === "object" &&
      "requestId" in result &&
      "requestType" in result &&
      "state" in result &&
      "requestedAt" in result &&
      (result.requestType === "export" || result.requestType === "delete") &&
      result.state === "requested" &&
      typeof result.requestId === "string" &&
      typeof result.requestedAt === "string"
    ) {
      setAccepted(result as AccountPrivacyRequestAccepted);
    }
  }
  return (
    <Panel
      title={locale === "tr" ? "Gizlilik kontrolleri" : "Privacy controls"}
    >
      <p>
        {locale === "tr"
          ? "Dışa aktarma asenkron hazırlanır. Silme oturumları ve cihazları hemen iptal eder."
          : "Exports are prepared asynchronously. Deletion immediately revokes sessions and devices."}
      </p>
      {accepted ? (
        <InlineState
          title={
            locale === "tr"
              ? `${accepted.requestType === "export" ? "Dışa aktarma" : "Silme"} talebi kabul edildi`
              : `${accepted.requestType === "export" ? "Export" : "Deletion"} request accepted`
          }
          description={new Intl.DateTimeFormat(locale, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(accepted.requestedAt))}
          safeCode="privacy_request_accepted"
          live="polite"
        />
      ) : null}
      <div className="ss-account-privacy-actions">
        <button
          className="ss-button"
          disabled={pending}
          onClick={() => void request("export")}
        >
          <Download size={16} />
          {copy.export}
        </button>
        <label>
          {copy.deleteConfirm}
          <input
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
          />
        </label>
        <button
          className="ss-button ss-button--danger"
          disabled={pending || confirmation !== "DELETE"}
          onClick={() => void request("delete")}
        >
          <Trash2 size={16} />
          {copy.deletion}
        </button>
      </div>
    </Panel>
  );
}
