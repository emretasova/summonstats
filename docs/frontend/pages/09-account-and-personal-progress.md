# 09 — Account and Personal Progress

Status: A01-A10 presentation implemented; managed activation remains gated

## 1. Sayfanın rolü

Manage application-account data, saved public analytics, private gated analysis,
preferences, devices and privacy requests.

## 2. Birincil kullanıcı

An application user with a managed authenticated session.

## 3. Kullanıcının ana işi

Sign in, manage saved content/settings/security/privacy, and view private
analysis only when ownership/benchmark gates pass.

## 4. Route ve locale yapısı

`/{locale}/sign-in`, account overview, saved players/matchups, progress, goals,
explanations, preferences, devices and privacy subroutes.

## 5. Kullanılabilir veri sözleşmeleri

Account self/preferences, saved content, personal analysis/goals/explanations,
devices/logout, privacy request accepted response and export download.

## 6. Gösterilemeyecek veya approval-gated bilgiler

Private fixtures, credentials/public keys, PUUID, ownership without approved
RSO, private analysis without ownership/benchmark gates, arbitrary AI prompts,
and privacy progress without a status-read contract.

## 7. Ana bilgi hiyerarşisi

Private-account boundary → section navigation → BFF state → route-owned data →
mutation result/evidence.

## 8. Bölümler ve sıraları

Account hero, navigation, unavailable/signed-out/ready state, route-specific
collection/form, live mutation notice.

## 9. Component envanteri

`AccountLayout`, route-scoped `AccountSurface`, sign-in form, BFF state mapping,
capability/signed-out/error/empty states, confirmation and form controls.

## 10. Tüm veri ve hata durumları

Disabled, misconfigured, loading, signed-out, unauthorized, ready, empty,
rate-limited, mutation error/success, ownership/benchmark gated, score
computed/suppressed, explanation queued/processing/generated/fallback/failed,
and privacy request accepted.

## 11. Desktop düzeni

Dense two-column workspace with persistent section navigation.

## 12. Tablet düzeni

Navigation and route content stack while actions remain grouped.

## 13. Mobile düzeni

Single column with readable confirmations and no hidden security state.

## 14. Klavye ve erişilebilirlik davranışı

Native forms, live notices, explicit destructive confirmation, focus-visible,
state headings, and no color-only status.

## 15. EN/TR copy gereksinimleri

Navigation, form labels/options, API enum allowlist labels, state messages and
actions are localized; unknown server enum values are not rendered raw.

## 16. SEO/cache/server rendering gereksinimleri

All account routes are force-dynamic/no-store and call only the exact same-
origin BFF allowlist.

## 17. Telemetry gereksinimleri

No email, player ID, request ID, goal content or private finding in generic
telemetry; only coarse route/outcome events.

## 18. Görsel referans ve reddedilen yaklaşımlar

Low-decoration private workspace. Promo art, ownership implication, client-
written scores/achievement and arbitrary prompt boxes are rejected.

## 19. Kabul kriterleri

Disabled BFF fails closed with no fictional data; mocked network contract can
render ready UI; public save is primary; auth/privacy security boundaries stay
unchanged.

## 20. Test matrisi

BFF/config/origin/cookie unit and contract tests, disabled EN/TR smoke/axe,
mocked-ready smoke/axe/visual, mutation mapping and privacy worker tests.

## 21. Açık sorular ve ertelenen fikirler

Transactional email, managed sessions, RSO ownership and privacy-status reads
are required for full activation/evidence.
