# SummonStats Frontend Master Plan

Status: Approved; implemented through FE-8 within documented contract/approval gates
Last updated: 2026-07-17
Primary goal: Build every frontend surface page by page while keeping the entire visual language replaceable without rewriting product logic, data access, or domain behavior.

Current implementation truth and deliberately open gates are tracked in the
[frontend closure matrix](CLOSURE_MATRIX.md). This plan remains the design and
acceptance source; it does not override missing backend contracts, Riot
approval, legal review, or human accessibility evidence.

---

# 1. Planın amacı

SummonStats frontend'i tek bir tasarıma kilitlenmeyecek.

Bugün immersive violet/mint esports yönü kullanılabilir. Yarın daha sade, daha endüstriyel, daha minimal veya tamamen farklı bir tasarım tercih edildiğinde:

- API ve veri sözleşmeleri değişmeyecek.
- Sayfa veri yükleme mantığı değişmeyecek.
- Domain hesaplamaları değişmeyecek.
- Loading/error/empty/gated durumları yeniden yazılmayacak.
- EN/TR içerik sistemi bozulmayacak.
- Yalnızca tema, component skinleri, layout recipe'leri, motion presetleri ve art direction değişecek.

Hedef yapı:

```text
domain/API data
-> page view model
-> semantic page sections
-> layout recipes
-> component recipes
-> design profile/theme
-> rendered UI
```

Tasarım doğrudan API response'larına veya page component içine gömülmeyecek.

---

# 2. Değiştirilebilir frontend için ana prensip

## 2.1 Stable Core / Replaceable Skin

Frontend iki ana bölüme ayrılır:

### Stable Core

Sık değiştirilmemesi gereken parçalar:

- Routes ve locale yapısı.
- Server-side data loading.
- Generated API client kullanımı.
- Data mode kontrolleri.
- Page view model üretimi.
- Domain state ve error mapping.
- Form validation.
- Accessibility davranışı.
- Analytics event sözleşmeleri.
- Güvenlik ve privacy sınırları.
- API field -> UI meaning eşlemesi.
- Test fixture'ları ve temel kabul kriterleri.

### Replaceable Skin

Tasarım değiştiğinde değiştirilebilecek parçalar:

- Renk ve typography.
- Spacing ve density.
- Border, radius ve elevation.
- Header/navigation görünümü.
- Panel ve table skinleri.
- Hero kompozisyonları.
- Champion artwork yerleşimleri.
- Page grid ve section rhythm.
- Scroll hareketleri.
- Background video/görsel yaklaşımı.
- Button/input/tab variant görünümleri.
- Marketing section düzenleri.
- Visual data representation skinleri.

Tasarım değişimi Stable Core'a dokunmadan yapılabilmelidir.

---

# 3. Önerilen frontend katmanları

```text
apps/web
  app/
    [locale]/
      routes...
  src/
    features/
    pages/
    view-models/
    data/
    localization/
    telemetry/

packages/ui
  src/
    tokens/
    themes/
    primitives/
    components/
    layouts/
    motion/
    media/
    charts/
    states/
    recipes/
    design-registry/

packages/static-data
  src/
    asset-manifest/
    version-resolver/
    champion-assets/
    item-assets/
    rune-assets/
    crop-presets/
```

## 3.1 Data layer

Sorumlulukları:

- Server-side generated client kullanımı.
- Demo/local/public/account provider ayrımı.
- API error sınıflandırması.
- Cache/freshness davranışı.
- Client'a yalnızca güvenli, public veya owner-authorized veri aktarma.

UI componentleri doğrudan fetch yapmaz.

## 3.2 View-model layer

Her sayfa için API sözleşmesini presentation-ready ama tasarımdan bağımsız bir modele çevirir.

Örnek:

```ts
type PlayerProfileViewModel = {
  identity: {
    displayRiotId: string;
    platformLabel: string;
    profileIcon: GameAssetDescriptor;
    level: number | null;
  };
  rank: {
    state: "available" | "unranked" | "stale" | "unavailable";
    tierLabel?: string;
    divisionLabel?: string;
    leaguePoints?: number;
    emblem?: GameAssetDescriptor;
  };
  freshness: SourceFreshnessViewModel[];
  summaryMetrics: MetricViewModel[];
  matches: MatchRowViewModel[];
  championPool: ChampionPoolRowViewModel[];
  findings: FindingViewModel[];
  capability: CapabilityViewModel;
};
```

Bu model:

- CSS class içermez.
- Renk adı içermez.
- Grid column bilgisi içermez.
- “purple card” gibi tasarım detayı içermez.
- API secret/internal ID içermez.

## 3.3 Semantic section layer

Her sayfa, anlamı belli section componentlerinden oluşur:

```text
PlayerIdentitySection
PlayerSummarySection
MatchHistorySection
ChampionPoolSection
EvidenceFindingsSection
MatchupPreviewSection
SpecialistPreviewSection
MethodologySection
```

Section componentleri sayfanın ürün anlamını taşır; belirli bir görsel stile bağlı olmaz.

## 3.4 Layout recipe layer

Aynı semantic section farklı tasarım yönlerinde farklı layout recipe kullanabilir.

Örnek recipe'ler:

```text
MarketingSceneLayout
AnalyticsGridLayout
HeroInspectorLayout
DenseTableLayout
SplitEvidenceLayout
VersusLayout
AccountWorkspaceLayout
AdminWorkspaceLayout
```

Bir page section'ın datası ve davranışı korunurken recipe değiştirilebilir.

## 3.5 Component recipe layer

Primitives düşük seviyeli, recipes görünüm kararlarını taşır.

```text
Primitive:
ButtonBase
InputBase
SelectBase
DialogBase
TabsBase
TableBase
TooltipBase

Recipe:
PrimaryAction
QuietAction
DangerAction
SearchControl
FilterControl
DataPanel
RaisedInspector
MetricTile
MatchRow
FindingCard
FeaturePreview
```

Sayfa componentleri raw button stilleri yazmak yerine recipe kullanır.

## 3.6 Design profile layer

Aktif görsel yön tek bir design profile ile seçilir:

```ts
type DesignProfileId =
  "immersive-esports-v1" | "minimal-analytics-v1" | "future-concept";

type DesignProfile = {
  id: DesignProfileId;
  theme: ThemeId;
  density: DensityId;
  componentRecipeSet: ComponentRecipeSetId;
  layoutRecipeSet: LayoutRecipeSetId;
  motionPresetSet: MotionPresetSetId;
  artDirection: ArtDirectionId;
};
```

İlk aktif profile:

```text
immersive-esports-v1
```

Yarın yeni tasarım geldiğinde:

```text
minimal-analytics-v1
```

eklenebilir. Page data veya route mantığı değiştirilmeden profile değiştirilebilir.

Production'da aynı anda bir aktif profile kullanılması yeterlidir. Geliştirme ortamında karşılaştırma için iki profile preview edilebilir.

---

# 4. Token mimarisi

## 4.1 Raw token kullanma yasağı

Page ve feature componentlerinde şu tür değerler doğrudan kullanılmaz:

```css
color: #37f2ae;
border-radius: 8px;
padding: 24px;
transition: 160ms;
```

Bunların yerine semantic token kullanılır:

```css
color: var(--color-action-primary);
border-radius: var(--radius-panel);
padding: var(--space-section-inner);
transition-duration: var(--motion-standard);
```

## 4.2 Token seviyeleri

### Foundation tokens

Ham değerler:

```text
palette
font families
font weights
spacing scale
radius scale
shadow scale
motion duration
breakpoints
z-index scale
```

### Semantic tokens

Ürün anlamı:

```text
--color-bg-canvas
--color-bg-section
--color-bg-panel
--color-bg-raised
--color-text-primary
--color-text-secondary
--color-text-muted
--color-border-subtle
--color-border-strong
--color-action-primary
--color-action-primary-hover
--color-focus
--color-positive
--color-warning
--color-negative
--color-confidence-high
--color-confidence-medium
--color-confidence-low
--color-team-blue
--color-team-red
```

### Component tokens

Component kapsamı:

```text
--button-primary-bg
--button-primary-text
--panel-border
--metric-value-size
--header-height
--hero-overlay-strength
--table-row-height
--finding-accent-width
```

## 4.3 CSS cascade

Önerilen sıra:

```css
@layer reset, foundations, semantics, themes, base, components, utilities, overrides;
```

Theme seçimi:

```html
<html data-design="immersive-esports-v1"></html>
```

Theme değerleri:

```css
[data-design="immersive-esports-v1"] {
  /* semantic token assignments */
}
```

Page componentleri theme adı kontrol etmez.

---

# 5. Typography ve icon sistemi

## 5.1 Typography roles

Font adı yerine role kullanılır:

```text
text-display-xl
text-display-lg
text-page-title
text-section-title
text-panel-title
text-body
text-body-strong
text-label
text-meta
text-tabular
```

Yarın font değiştiğinde component markup değişmemelidir.

## 5.2 Icons

- Tek bir icon contract.
- Icon boyutu semantic role üzerinden.
- Her functional icon accessible label veya görünür label ile gelir.
- Decorative icon `aria-hidden`.
- Riot/League trademark iconları UI chrome olarak kullanılmaz.
- Rank, role ve objective assetleri reviewed manifest üzerinden gelir.

---

# 6. Motion ve scroll sistemi

Behance benzeri hareketli container yapıları frontend planına dahildir, ancak motion page componentlerine gömülmez.

## 6.1 Motion primitives

```text
Reveal
FloatLayer
ParallaxLayer
TiltSurface
ScrollScene
StickyScene
MotionGroup
ReducedMotionBoundary
```

## 6.2 Motion presets

```ts
type MotionPreset =
  | "none"
  | "reveal-soft"
  | "float-subtle"
  | "parallax-slow"
  | "tilt-hero-card"
  | "scene-crossfade"
  | "sticky-story";
```

Page:

```tsx
<FloatLayer preset="tilt-hero-card">
  <PlayerPreview />
</FloatLayer>
```

Fiziksel transform değerleri motion preset katmanında kalır.

## 6.3 Uygulama kuralları

- Motion bilgi taşımak zorunda değildir.
- `prefers-reduced-motion` durumunda bütün scroll/parallax hareketleri kapanır.
- Mobile'da dekoratif layer sayısı azaltılır.
- Scroll-linked animation ana thread'i zorlamamalıdır.
- Sürekli ambient hareket minimumda tutulur.
- FPS düşüşünde içerik ve input davranışı etkilenmez.
- Animation library eklemek zorunlu değildir; Codex mevcut dependency ve performans ihtiyacını incelemelidir.
- CSS + IntersectionObserver yeterliyse yeni bağımlılık eklenmez.

---

# 7. Background video / GIF / animated art sistemi

GIF doğrudan tercih edilmez. Büyük GIF dosyaları ağırdır ve kalite/verim oranı düşüktür.

Önerilen component:

```ts
type AtmosphereMediaProps = {
  kind: "image" | "video" | "gradient";
  desktopSource: MediaDescriptor;
  mobileSource?: MediaDescriptor;
  poster?: ImageDescriptor;
  focalPoint: FocalPoint;
  overlay: "hero-readable" | "soft" | "none";
  priority?: boolean;
  decorative?: boolean;
};
```

Video kuralları:

- Muted.
- Loop.
- Plays inline.
- Kontrol barı yok.
- Poster zorunlu.
- Mobile ve reduced-motion için static fallback.
- Metin okunurluğu için kontrollü overlay.
- Hero dışındaki videolar lazy load.
- Asset byte budget belirlenir.
- Bir sayfada aynı anda birden fazla ağır video çalıştırılmaz.
- Video başarısız olduğunda sayfa normal görselle tam kullanılabilir.

Tasarım değiştiğinde `AtmosphereMedia` aynı contract ile farklı media yaklaşımına geçirilebilir.

---

# 8. Static asset sistemi

Production static asset source of truth resmi Riot Data Dragon'dur.

`noxelisdev/LoL_DDragon`:

- Referans/mirror ve araştırma kaynağı olabilir.
- Browser runtime için doğrudan dependency olmaz.
- `latest` klasörüne otomatik bağlanılmaz.
- Unreviewed wallpaper/logo/extra asset production'da kullanılmaz.

Shared asset descriptor:

```ts
type GameAssetDescriptor = {
  source: "riot_data_dragon" | "reviewed_extra" | "summonstats_original";
  url: string;
  width: number;
  height: number;
  version?: string;
  locale?: "en_US" | "tr_TR";
  alt: string;
  rightsReview: "official_ddragon" | "reviewed";
};
```

Shared components:

```text
ChampionArtwork
ChampionIcon
ItemIcon
RuneIcon
SpellIcon
ProfileIcon
RankIcon
RoleIcon
ObjectiveIcon
AssetFallback
```

---

# 9. Content ve localization sistemi

Marketing copy, button label ve açıklamalar JSX içine dağınık yazılmaz.

```text
apps/web/src/localization/
  en/
  tr/
```

Content keys:

```text
home.hero.title
home.hero.description
home.features.playerAnalytics.title
home.features.matchupLab.title
home.features.specialists.title
player.findings.confidence.high
dataState.stale.title
```

Long-form editorial page copy structured block olarak tutulur.

Design değiştiğinde copy aynı kalabilir; yeni tasarım için copy varyantı gerekiyorsa locale sözleşmesi bozulmadan yeni content profile oluşturulur.

---

# 10. State architecture

Her data surface şu durumları desteklemelidir:

```text
idle
loading
refreshing
queued
running
fresh
stale
empty
not_found
invalid_input
rate_limited
upstream_unavailable
insufficient_sample
partial
deleted_or_suppressed
policy_disabled
capability_gated
unauthorized
signed_out
demo
local_development
error
```

State görünümü shared componentlerden gelir:

```text
DataStateBanner
InlineState
PanelState
EmptyState
ErrorSummary
RefreshProgress
CapabilityGate
SignedOutGate
Skeleton
```

Yeni tasarım geldiğinde state contract aynı kalır, yalnızca recipe değişir.

---

# 11. Responsive architecture

Responsive davranış page component içinde rastgele breakpoint classlarıyla çözülmemelidir.

Layout recipe responsive kuralları taşır:

```text
Desktop: 12 columns
Tablet: 8 columns
Mobile: 4 columns
```

Shared responsive patterns:

```text
StackOnMobile
CollapseToDisclosure
TableToComparisonRows
StickyToFlow
HeroArtToBackdrop
InspectorToDrawer
NavToCompact
```

Test viewports:

```text
360
390
768
1024
1280
1440
200% zoom
long Turkish content
long valid Riot ID content
```

---

# 12. Development-only Design Lab

Yeni tasarımları hızlı entegre etmek için bir design preview yüzeyi gereklidir.

Codex repository'yi inceleyerek en güvenli implementation biçimini seçmelidir. Storybook zorunlu değildir.

Önerilen yetenekler:

- Development-only route veya mevcut test harness içinde design lab.
- Production'da fiziksel olarak kapalı veya 404.
- Theme/design profile selector.
- Light/dark değil; SummonStats design profile karşılaştırması.
- Bütün primitives.
- Bütün component recipe'leri.
- Loading/error/empty/stale/gated örnekleri.
- Long Turkish copy.
- Missing art.
- Reduced motion.
- Desktop/tablet/mobile preview.
- Homepage hero scene preview.
- Dense table preview.
- Match row and finding preview.
- Accessibility labels.

Yeni tasarım önce bu alanda hazırlanır; sonra sayfalara uygulanır.

---

# 13. Page inventory

Aşağıdaki envanter hedef frontend yüzeylerinin tamamını kapsar.

## PHASE 0 — Foundation

### F00 — Design architecture and registry

Amaç:

- Token/theme/design profile sistemi.
- Design registry.
- Recipe boundaries.
- Stable core / replaceable skin ayrımı.
- Design Lab altyapısı.

### F01 — Core primitives

- Button
- IconButton
- Link
- Input
- SearchInput
- Select
- Checkbox
- Radio
- Switch
- Tabs
- Badge
- Tooltip
- Popover
- Dialog
- Drawer
- Menu
- Pagination
- Progress
- Skeleton
- Table primitives
- Form field/error summary

### F02 — Data and gaming components

- Riot ID search
- Region selector
- Champion artwork/icon
- Item/rune/spell icons
- Rank emblem
- Role indicator
- Metric cell
- Sample/confidence badge
- Freshness indicator
- Data label
- Match row
- Build path
- Rune comparison
- Finding/evidence block
- Specialist score component
- Video preview
- Versus selector
- Data-state components

### F03 — Global app shell

- Desktop header.
- Global navigation.
- Global search behavior.
- Language switcher.
- Signed-out/sign-in area.
- Account navigation state.
- Mobile compact header.
- Mobile primary navigation.
- Footer.
- Demo/local/policy banner placement.
- Skip links and focus flow.

### F04 — Motion and atmosphere foundation

- Atmosphere media.
- Scroll scenes.
- Float/parallax presets.
- Reduced-motion fallback.
- Mobile simplification.
- Performance budgets.

---

## PHASE 1 — Public discovery and onboarding

### P01 — Signed-out homepage

Route:

```text
/en
/tr
```

First-time user sees:

1. Global navigation.
2. `Public analytics — no sign-in required` disclosure.
3. Product promise.
4. Platform + Riot ID search.
5. Animated/atmospheric champion hero background.
6. Floating player/matchup/specialist/finding previews.
7. Public Player Analytics story section.
8. Matchup Learning Lab story section.
9. Specialist Discovery story section.
10. Evidence and methodology trust section.
11. Final compact search CTA.
12. Required non-endorsement footer.

Scroll behavior:

- Hero cards use subtle depth/parallax.
- Feature sections can use sticky scene or horizontal visual transition.
- Content remains linear and usable without motion.
- Mobile uses static stacked previews.

### P02 — Search resolution and refresh flow

Includes:

- Search form validation.
- Unicode Riot ID.
- Platform requirement.
- Resolve pending.
- Refresh queued/running.
- Polling status.
- Cached/stale result.
- Not found.
- Rate limit.
- Upstream unavailable.
- Suppressed/deleted.
- Demo/local disclosure.
- Retry and safe navigation.

Bu deneyim homepage ve global search tarafından ortak kullanılır.

### P03 — Public player profile

Sections:

1. Identity/rank/freshness header.
2. Save/follow distinction.
3. Metric summary.
4. Performance narrative:
   `Riot facts -> SummonStats findings -> practice focus`.
5. Match history.
6. Champion pool.
7. Role distribution.
8. Mastery.
9. Trends.
10. Public deterministic findings.
11. Build/rune summaries.
12. Matchup opportunities.
13. Specialist suggestions.
14. Methodology and freshness details.

Detailed private score is not shown without approved ownership.

### P04 — Player match history view

Could be a dedicated route or profile subview depending on existing routing.

Requirements:

- 10/20/50 where available.
- Filters that contracts support.
- Result, champion, role, KDA, items, duration, patch.
- Stale/partial timeline states.
- Cursor pagination.
- Mobile comparison rows.
- Match detail navigation.

### P05 — Match detail

Sections:

1. Cinematic result header.
2. Match metadata and source state.
3. Participant overview.
4. Player-focused summary.
5. Item build path.
6. Rune configuration.
7. Evidence timeline.
8. Objective/combat/economy facts.
9. Deterministic findings attached to evidence.
10. Benchmark context.
11. Confidence and limitations.
12. Related matchup/champion links.

No hidden intent, enemy cooldown, unseen state or invented event.

### P06 — Champion directory

Amaç:

- Champion discovery.
- Search/filter.
- Role availability.
- Current static-data state.
- Navigate to champion-role intelligence.

This route is optional only if existing product navigation already resolves champion discovery elsewhere; Codex must inspect.

### P07 — Champion + role intelligence

Sections:

1. Immersive champion hero.
2. Role selector.
3. Patch, rank, region filters.
4. Snapshot metrics.
5. Build archetypes.
6. Item paths.
7. Rune archetypes.
8. Matchup matrix.
9. Lane/opponent highlights.
10. Specialist list.
11. Sample/confidence/fallback methodology.
12. Missing/sparse cohort handling.

### P08 — Matchup finder

Amaç:

- Own champion.
- Opponent champion.
- Role.
- Region/rank/patch scope.
- Recent/saved matchups where authorized.
- Navigate to matchup detail.

### P09 — Matchup Lab detail

Sections:

1. Versus hero composition.
2. Statistical overview.
3. Sample/cohort/patch/confidence.
4. Early lane plan.
5. Mid-game transition.
6. Late-game considerations.
7. Pros and cons.
8. Build/rune differences.
9. High-elo video and stream clips.
10. Specialist examples.
11. Editorial labeling.
12. Evidence limitations.

Statistical and editorial sections are visually and semantically separate.

Video source ingestion/discovery is a separate product/data task. UI must show unavailable/empty state rather than fabricated videos.

### P10 — Specialist leaderboard

Sections:

- Champion/role/platform/region filters.
- Category filter.
- Confidence filter.
- Sort.
- Official rank context.
- Specialist Score.
- Score components preview.
- Activity state.
- Sample.
- Method version.
- Pagination/cursor.
- Methodology disclosure.

Never label as world's best or general skill.

### P11 — Specialist profile

Sections:

1. Champion atmosphere header.
2. Public Riot identity.
3. Official rank context.
4. Specialization category.
5. Score and confidence.
6. Component breakdown.
7. Champion share/activity.
8. Archetypes/builds/runes.
9. Matchup examples.
10. Recent eligible matches.
11. Optional manually verified links.
12. Verification/source/method limitations.

### P12 — Methodology hub

Pages/sections:

- Data labels explained.
- Freshness.
- Samples and confidence.
- Specialist Score.
- Matchup/build/rune statistics.
- Deterministic findings.
- AI explanation boundary.
- Privacy/deletion.
- Data sources.
- Version history.

### P13 — Legal and trust surfaces

- Terms.
- Privacy.
- Riot disclaimer.
- Data deletion instructions/contact.
- Cookie/analytics disclosure if applicable.
- Accessibility statement.
- Status/availability explanation where required.

### P14 — System states

Shared routes/surfaces:

- 404.
- 500-safe error.
- Maintenance/upstream outage.
- Unsupported locale redirect behavior.
- Disabled feature.
- Deleted/suppressed resource.
- No JavaScript graceful baseline where practical.

---

## PHASE 2 — Authentication and connected user

These surfaces remain fail-closed until configured gates are ready.

### A01 — Sign-in

- Email magic link state.
- Disabled/misconfigured state.
- Sent/check-email state.
- Expired/invalid state.
- Privacy and Terms.
- No Riot ownership implication.

### A02 — Account overview

- Application identity.
- Locale/timezone.
- Saved content summary.
- Ownership capability state.
- Devices.
- Privacy actions.
- Signed-out, loading, disabled and error states.

### A03 — Saved players

- List.
- Remove.
- Navigate to public profile.
- Saved/followed distinction.
- Empty state.

### A04 — Saved matchups

- List.
- Filter.
- Remove.
- Navigate to Matchup Lab.
- Empty state.

### A05 — Personal progress

Owner-only and gated:

- Analysis availability.
- Private Performance Score.
- Category components.
- Trends.
- Repeated patterns.
- Weekly summary.
- Evidence and limitations.
- Missing ownership/benchmark state.

### A06 — Goals

- Goal list.
- Create from allowlisted category/behavior.
- Rolling window.
- Progress.
- State changes.
- Achievement evidence is server-controlled.
- No client-written score/current value.

### A07 — AI explanations

Owner-only and gated:

- Explanation request using eligible findings.
- Pending/running/completed/fallback/failed states.
- Evidence references first.
- Locale/tone/detail controls only.
- No arbitrary prompt UI.
- AI is not fact authority.

### A08 — Preferences

- Locale.
- Timezone.
- Consent preferences.
- Safe save/error/rate-limit states.

### A09 — Devices and sessions

- Current session.
- Active devices.
- Revoke.
- Logout.
- No credential/public-key material.

### A10 — Privacy, export and deletion

- Request export.
- Request deletion.
- Request accepted/progress/failure/expired export.
- Download authorized artifact.
- Confirmation and irreversible action pattern.
- Rate-limited/unavailable state.
- Clear distinction between app account deletion and Riot data suppression request.

---

## PHASE 3 — Internal operations

### O01 — Admin shell

- Server-authorized navigation.
- Role-aware access.
- No decorative gaming hero.
- Dense workspace.
- Audit-safe mutation patterns.

### O02 — Operations dashboard

- API/worker health summaries.
- Queue depth.
- Source freshness.
- Riot budget status.
- DLQ summary.
- Projection lag.
- No sensitive identifiers.

### O03 — Jobs and refresh operations

- Search/filter jobs.
- Status.
- Safe error class.
- Replay/repair actions where authorized.
- Confirmation and audit.

### O04 — Dead-letter review

- Opaque DLQ IDs.
- Safe metadata.
- Authorized replay.
- No raw error/payload leakage.

### O05 — Configuration and feature flags

- Versioned configuration.
- Current/effective date.
- Diff preview.
- Confirmation.
- Audit trail.
- Approval-gated capability cannot be enabled by UI alone when code gate is literal-disabled.

### O06 — Verification review

- Manual-only professional/creator verification.
- Consent/evidence state.
- Review/expiry/revoke/appeal.
- Minimized private evidence.
- No automated identity matching.

### O07 — Audit log

- Actor role.
- Operation.
- Safe subject.
- Timestamp.
- Version.
- Filters.
- No secrets/raw identifiers.

### O08 — Methodology/configuration review

- Specialist config versions.
- Analysis versions.
- AI provider policy status.
- Calibration evidence references.
- Activation blockers.

---

## PHASE 4 — Companion review and future surfaces

### C01 — Companion review fixture

- Persistent review-only label.
- Riot approval pending.
- No network/native implication.
- Approved own-state fields only.
- Zero-to-three alternatives.
- Disabled capability states.
- EN/TR.

### C02 — Future second-screen web

Only after approval:

- Connection state.
- Own state.
- Safe/tempo/aggressive alternatives.
- Manual self/team controls.
- Staleness.
- Device revocation.
- No enemy cooldown/location memory.

### E01 — Expansion capability page

Internal/read-only:

- Region rollout wave.
- Activation blockers.
- Verification disabled state.
- Monetization disabled state.
- Analytics store decision state.

No checkout or entitlement UI before approval.

---

# 14. Route strategy

Codex existing route tree'yi incelemelidir. Bu plan route isimlerini zorla yeniden yazmaz.

Kurallar:

- English canonical, Turkish first-class.
- Opaque public IDs authoritative.
- Display slugs optional.
- Public SEO routes server-rendered.
- Account/admin no-store.
- `/local/{locale}` yüzeyleri ayrı bir tasarım fork'u olmamalı; shared page/section/view-model kullanmalı.
- Demo/local/public farkı data state ve disclosure üzerinden görünmeli.
- Aynı sayfanın demo ve real sürümü ayrı component ağacına dönüşmemeli.
- Admin ayrı app olmayacak; web içindeki protected routes.

---

# 15. Component ownership rules

## `packages/ui`

Buraya konur:

- Domain-agnostic primitives.
- Token/theme system.
- Generic layouts.
- Motion/media primitives.
- Data-state primitives.
- Reusable gaming asset components.
- Generic metric/table/chart patterns.

## `apps/web/src/features`

Buraya konur:

- Player-specific components.
- Match-specific components.
- Champion/matchup/specialist feature components.
- Account/admin sections.
- Feature-specific view models.
- Feature-specific interaction logic.

## Page route files

Burada yalnızca:

- Route params.
- Locale.
- Server loader.
- Metadata.
- Page composition.
- Error boundaries.

Bulunur.

Page route içinde:

- Complex mapping.
- Raw API response formatting.
- Hard-coded theme colors.
- Business calculation.
- Large client state.
- Direct remote asset URL construction.

Olmaz.

---

# 16. Design change protocol

Yarın yeni bir tasarım geldiğinde şu işlem uygulanır:

## Step 1 — Design brief

Yeni dosya:

```text
docs/frontend/designs/[design-id].md
```

İçerik:

- References.
- Adopt.
- Reject.
- Palette.
- Typography.
- Geometry.
- Density.
- Motion.
- Art direction.
- Page examples.
- Accessibility risks.
- Asset policy.

## Step 2 — New design profile

Eski profile silinmez:

```text
immersive-esports-v1
minimal-analytics-v1
```

## Step 3 — Design Lab

- Primitives.
- Recipes.
- States.
- Homepage scene.
- Dense analytics.
- Mobile.
- Turkish copy.

Yeni profile ile test edilir.

## Step 4 — Page migration

Sayfalar sırayla yeni profile geçirilir veya global registry ile preview edilir.

## Step 5 — Visual approval

- Side-by-side screenshots.
- Responsive.
- Reduced motion.
- Missing asset.
- State coverage.
- Accessibility.

## Step 6 — Activation

Approved profile active design yapılır.

## Step 7 — Cleanup

Eski design profile yalnızca:

- Migration tamamlandıysa.
- Rollback gerekmiyorsa.
- Visual tests yenilendiyse.
- Documentation güncellendiyse.

kaldırılır.

---

# 17. Implementation phases

Codex tüm siteyi tek commit/tek plan adımıyla yeniden yazmamalıdır.

## Milestone FE-0 — Repository audit

Deliverables:

- Current route map.
- Current UI component inventory.
- Current styles/tokens inventory.
- Duplicated visual logic.
- Direct DDragon URL usage.
- Current server/client boundaries.
- Current test coverage.
- Migration risk report.

No implementation.

## Milestone FE-1 — Replaceable design foundation

Deliverables:

- Theme/design profile contract.
- Semantic tokens.
- Component recipe strategy.
- Design registry.
- Motion/media boundaries.
- Design Lab plan or implementation.
- Compatibility with current pages.

Existing pages should remain functional.

## Milestone FE-2 — App shell and state system

Deliverables:

- Header/nav/footer.
- Search shell.
- Language.
- Mobile nav.
- Data state components.
- Demo/local disclosure.
- Accessibility.

## Milestone FE-3 — Signed-out homepage

Deliverables:

- Immersive hero.
- Search.
- Atmosphere media.
- Floating/scroll containers.
- Three product pillars.
- Trust/methodology.
- Mobile/reduced motion.

## Milestone FE-4 — Public analytics core

Order:

1. Player profile.
2. Match history.
3. Match detail.
4. Champion directory/role intelligence.
5. Matchup finder/detail.
6. Specialist leaderboard/profile.
7. Methodology/legal/system states.

## Milestone FE-5 — Account surfaces

Implement visuals and fail-closed states without activating unavailable capabilities.

## Milestone FE-6 — Admin surfaces

Dense operational system.

## Milestone FE-7 — Companion review

Review-only styling and states.

## Milestone FE-8 — Final consistency pass

- Cross-page consistency.
- Performance.
- Accessibility.
- Visual regression.
- Dead code.
- Documentation.
- Bundle/assets.
- SEO.
- Browser support.

---

# 18. Test strategy for replaceable design

## Contract tests

- View models accept current generated contract types.
- No raw restricted fields.
- State mapping exhaustive.
- Component props remain stable across profiles.

## Unit tests

- Token/profile registry validation.
- Unsupported profile rejection.
- Asset resolver.
- Motion reduced fallback.
- View-model formatting.
- State mappings.

## Browser/E2E

Critical flows:

1. Homepage -> search -> refresh -> profile.
2. Profile -> match -> evidence.
3. Champion -> matchup.
4. Specialists -> profile.
5. Signed-out account gate.
6. Demo/local disclosure.
7. Error/stale/rate limit/not found.
8. EN/TR.

## Accessibility

- Axe.
- Keyboard.
- Focus.
- Live regions.
- Reduced motion.
- Contrast.
- Table semantics.
- 200% zoom.
- Long Turkish content.

## Visual regression

For each active design profile:

- Homepage desktop/mobile.
- Player profile desktop/mobile.
- Match detail.
- Champion.
- Matchup.
- Specialist leaderboard.
- Account disabled.
- Admin dense state.
- Loading.
- Empty.
- Error.
- Missing art.
- Reduced motion static frame.

Visual snapshots are not blindly updated.

## Performance

- LCP hero media.
- CLS from art.
- Scroll animation FPS.
- Main-thread blocking.
- Image/video byte budget.
- JS bundle changes.
- Route-level client component growth.

---

# 19. Definition of Ready

A page implementation is ready only when:

- Purpose is approved.
- Data contract is known.
- View model is defined.
- Section order is approved.
- Gated/unsupported content is listed.
- Desktop/mobile layout recipe is selected.
- Design profile behavior is defined.
- All states are listed.
- Motion behavior and reduced fallback are known.
- Acceptance criteria are written.

---

# 20. Definition of Done

A page is done only when:

- Stable Core and Replaceable Skin boundary is respected.
- No raw visual constants leak into page feature code.
- EN/TR parity exists.
- Data/source/confidence labels are correct.
- Demo/local/public/account gates are preserved.
- All required states render.
- Responsive viewports pass.
- Accessibility checks pass.
- Reduced motion works.
- Missing media does not break the page.
- Relevant tests pass.
- Visual snapshots are reviewed.
- Documentation reflects reality.
- Future design profile can reuse the same view model and sections.

---

# 21. Codex Plan Mode master prompt

Aşağıdaki metin repository kökünde Codex Plan Mode'a verilmelidir.

```text
Rolün:
SummonStats monoreposunda çalışan kıdemli bir frontend architect, design-system engineer ve gaming product UX planner'sın.

Şu anda kesinlikle PLAN MODE içindesin.

Bu turda:
- hiçbir dosyayı değiştirme,
- kod yazma,
- package ekleme,
- migration oluşturma,
- snapshot güncelleme,
- otomatik düzeltme yapma.

Önce repository'yi ve dokümantasyonu incele. Daha sonra uygulanabilir, dosya bazlı ve aşamalı bir frontend master implementation planı üret.

Ana hedef:
SummonStats'ın bütün frontend yüzeylerini docs/frontend/FRONTEND_MASTER_PLAN.md içinde tanımlanan sıra ve mimariye göre inşa etmek.

En önemli mimari şart:
Frontend'in ürün/data davranışı ile görsel tasarımı birbirinden ayrılmalıdır.

Bugünkü tasarım:
immersive-esports-v1

Yarın tamamen farklı bir görsel tasarım geldiğinde:
- routes,
- API loaders,
- generated contracts,
- page view models,
- state mapping,
- localization,
- accessibility behavior,
- analytics events,
- security/privacy boundaries

yeniden yazılmadan yeni tasarım entegre edilebilmelidir.

Zorunlu kaynaklar:
- PRODUCT_SPEC.md
- FRONTEND_DESIGN_SYSTEM.md
- ARCHITECTURE.md
- API_AND_DATA_SOURCES.md
- DATA_MODEL.md
- IMPLEMENTATION_ROADMAP.md
- IMPLEMENTATION_STATUS.md
- DECISIONS.md
- RIOT_COMPLIANCE.md
- SECURITY_AND_PRIVACY.md
- TESTING_STRATEGY.md
- docs/frontend/FRONTEND_EXECUTION_SYSTEM.md
- docs/frontend/FRONTEND_VISION.md
- docs/frontend/FRONTEND_MASTER_PLAN.md

Önce şu incelemeleri yap:

1. Mevcut route tree
- English/Turkish routes
- demo routes
- local real-data routes
- account routes
- admin routes
- legal routes
- companion review app

2. Mevcut frontend mimarisi
- layouts
- server components
- client components
- loaders/providers
- generated API client usage
- localization
- styles
- packages/ui
- fixtures
- visual assets
- Data Dragon helpers

3. Mevcut tasarım borcu
- hard-coded colors
- hard-coded spacing/radius
- page-specific button/input variants
- duplicated card/panel CSS
- duplicated responsive behavior
- direct DDragon URL construction
- raw API-to-JSX mapping
- theme-dependent page markup
- motion logic embedded in pages

4. Mevcut testler
- unit
- contract
- browser/E2E
- accessibility
- visual
- responsive
- build
- generated-client drift

Planın kesinlikle koruması gereken sınırlar:

- Browser'a PUUID, secret, restricted identifier veya raw Riot DTO taşıma.
- Page component içine Specialist Score, Performance Score, benchmark veya analysis hesabı koyma.
- Demo ve real data arasında fallback oluşturma.
- Local developer-key yüzeyini public mode'a dönüştürme.
- RSO, AI provider, companion, verification, monetization veya region capability gate'lerini aktive etme.
- Mevcut OpenAPI/generated SDK sözleşmesini UI kolaylığı için uydurma alanlarla genişletme.
- Official rank ile SummonStats calculations'ı karıştırma.
- League client veya Behance referansını birebir kopyalama.
- Noxelis LoL_DDragon repository'sini automatic production source yapma.
- Official Data Dragon asset version/locale/fallback davranışını kaybetme.
- Admin'i ayrı bir app'e taşıma.
- Bütün siteyi tek büyük rewrite olarak planlama.

Hedef frontend katmanları:

domain/API data
-> page view models
-> semantic page sections
-> layout recipes
-> component recipes
-> design profile/theme
-> rendered UI

Tasarım değiştirilebilirliği için planında mutlaka şunları değerlendir:

- semantic CSS token layers
- design profile registry
- theme-independent component contracts
- layout recipes
- component recipes
- motion presets
- AtmosphereMedia boundary
- Static asset manifest/resolver
- development-only Design Lab
- stable view models
- shared exhaustive data-state system
- responsive layout recipes
- EN/TR content contracts
- visual regression per design profile
- phased migration and rollback

Önemli:
Yeni bir dependency veya Storybook önermeden önce mevcut toolchain'in yeterli olup olmadığını incele.
CSS + existing utilities + current test harness yeterliyse gereksiz package ekleme.
Yeni dependency gerekiyorsa alternatifleri, maliyeti ve neden zorunlu olduğunu açıkla.

Plan çıktısını şu yapıda ver:

A. Executive assessment
- mevcut frontend'in durumu
- master plana göre en büyük farklar
- reuse edilebilecek yapılar
- en riskli alanlar

B. Current route and page inventory
Her route için:
- path
- locale
- data mode
- current component
- data loader/provider
- current state coverage
- test coverage
- target master-plan page ID

C. Current component/style inventory
- packages/ui
- app-level shared components
- feature components
- tokens
- global CSS
- repeated patterns
- replacement candidates

D. Proposed target architecture
- exact folder/package boundaries
- server/client boundary
- view-model structure
- design registry
- token architecture
- component recipes
- layout recipes
- motion/media
- static assets
- state system
- localization

E. Design replaceability proof
Somut olarak açıkla:
- immersive-esports-v1 yerine başka bir profile nasıl eklenir
- hangi dosyalar değişir
- hangi dosyalar değişmez
- bir page'in yeni profile geçirilmesi nasıl olur
- rollback nasıl olur
- visual comparison nasıl yapılır

F. Page-by-page plan
FRONTEND_MASTER_PLAN'daki her page ID için:
- mevcut durum
- hedef UX
- kullanılacak gerçek data contracts
- gated/unsupported content
- semantic sections
- view model
- shared components
- layout recipe
- motion/media
- responsive behavior
- a11y
- loading/error/empty states
- files to create/update/delete
- tests
- dependencies
- risks
- acceptance criteria

G. Milestone implementation plan
Şu sıra korunmalı:
FE-0 audit
FE-1 replaceable design foundation
FE-2 app shell/state system
FE-3 signed-out homepage
FE-4 public analytics
FE-5 account
FE-6 admin
FE-7 companion review
FE-8 consistency/performance closure

Her milestone:
- küçük ve geri alınabilir adımlar
- expected diff scope
- validation commands
- exit criteria
- rollback point

H. File-by-file change map
Her dosya için:
- path
- create/update/delete
- reason
- imports/dependencies
- migration strategy
- risk
- tests

I. Testing plan
- unit
- contract
- generated SDK
- E2E
- accessibility
- visual
- responsive
- performance
- reduced motion
- missing assets
- EN/TR
- exact pnpm commands

J. Open decisions
Sadece repository ve doküman incelemesiyle çözülemeyen, gerçekten product/design owner kararı isteyen konular.
Her soru için:
- neden karar gerekiyor
- seçenekler
- tavsiyen
- planı bloke edip etmediği

K. Things this plan will not change
- backend/domain formulas
- approval gates
- privacy/security boundaries
- external release state
- data source authority

Plan sonunda implementation yapma.
Önce bana planı sun ve onay bekle.

İlk implementasyon planını tüm sayfaları bir defada kodlamak şeklinde değil, önce FE-0 ve FE-1 için ayrıntılı; sonraki milestone'lar için bağımlılıkları net bir roadmap şeklinde üret.
```

---

# 22. Codex implementation prompt after plan approval

Plan onaylandıktan sonra ilk olarak yalnızca FE-0/FE-1 uygulanmalıdır.

```text
Onaylanan master planın yalnızca FE-0 ve FE-1 kapsamını uygula.

Kurallar:
- Onaylanmayan sonraki sayfa çalışmalarına başlama.
- Mevcut sayfaları kırmadan foundation kur.
- Stable Core / Replaceable Skin ayrımını koru.
- Page route ve data loader'ları gereksiz değiştirme.
- Raw visual constantları page componentlerden çıkarırken semantik token kullan.
- Theme/design profile contractını typed ve fail-fast yap.
- Existing dependencies yeterliyse yeni dependency ekleme.
- Design Lab production'da erişilebilir olmamalı.
- Demo/local/public/account gate'lerini koru.
- Official Data Dragon canonical source sınırını koru.
- Her küçük adımın ardından ilgili testleri çalıştır.
- Snapshotları körlemesine güncelleme.
- İş sonunda:
  - değişen dosyalar,
  - kurulan mimari,
  - test sonuçları,
  - kalan riskler,
  - FE-2'ye geçiş için hazır/bloke durumunu
  özetle.
```

---

# 23. İlk owner review kararları

Codex planından önce tasarım sahibi olarak şu varsayımlar geçici kabul edilebilir:

- İlk active profile: `immersive-esports-v1`.
- Primary accent: mint.
- Core analytics surfaces: ink/graphite.
- Homepage/champion/matchup: controlled violet atmosphere.
- Account/admin: low-decoration dense dark UI.
- Homepage may use one optimized looping background video with poster.
- Scroll-reactive floating cards allowed.
- Reduced-motion and mobile use static/simplified composition.
- Official Data Dragon canonical.
- Noxelis repository reference/mirror only.
- No heavy glassmorphism.
- Restrained radii.
- Evidence before interpretation before action.

Bu kararlar design profile içinde bulunacağı için daha sonra değiştirilebilir.
