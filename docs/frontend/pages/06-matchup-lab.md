# 06 — Matchup Lab

Status: P08/P09 implemented for contracted statistical observations

## 1. Sayfanın rolü

Construct a canonical champion matchup and separate statistical observations
from future reviewed editorial guidance.

## 2. Birincil kullanıcı

A player preparing to study a champion/role matchup.

## 3. Kullanıcının ana işi

Choose both champions and role, then inspect cohort metrics/build/rune paths.

## 4. Route ve locale yapısı

`/{locale}/matchups`, `/{champion}/{role}/{opponent}`, recognized legacy slug
redirects, and loopback local mirrors.

## 5. Kullanılabilir veri sözleşmeleri

Static allowlisted champions/roles and matchup aggregate with metrics, build
paths, rune pages, sample/method context and limitations.

## 6. Gösterilemeyecek veya approval-gated bilgiler

Unreviewed videos, invented lane plans, “best”/causal claims, arbitrary remote
art, and unsupported filters.

## 7. Ana bilgi hiyerarşisi

Finder → versus identity/scope → save action → statistics → build/runes →
separate editorial empty state → limitations.

## 8. Bölümler ve sıraları

Finder fields/action; detail back link, versus hero, metric grid, observed
cohorts, editorial landmark and limitations.

## 9. Component envanteri

`MatchupFinder`, versus recipe, champion assets, save action, metrics, build/rune
rows, empty states and limitations.

## 10. Tüm veri ve hata durumları

Invalid selection, canonical ready, fresh/stale/insufficient aggregate,
build/rune empty, editorial empty, not-found and local provider failure.

## 11. Desktop düzeni

Balanced versus hero with center scope and multi-column observations.

## 12. Tablet düzeni

Versus remains readable with wrapped controls and stacked observations.

## 13. Mobile düzeni

Champions and scope stack; art cannot obscure selectors or evidence.

## 14. Klavye ve erişilebilirlik davranışı

Native selects, one submit, explicit versus accessible name, labeled asset
groups, separate statistical/editorial landmarks.

## 15. EN/TR copy gereksinimleri

Roles, selected/opponent labels, observed values, causal notice, empty states
and save outcomes are localized.

## 16. SEO/cache/server rendering gereksinimleri

Canonical semantic URLs; known legacy redirect only; local reads no-store.

## 17. Telemetry gereksinimleri

Only allowlisted champion/role slugs and interaction outcome; no Riot/player ID.

## 18. Görsel referans ve reddedilen yaklaşımlar

Controlled versus composition; editorial media is never blended with statistical
evidence or fabricated as a placeholder.

## 19. Kabul kriterleri

Canonical route, provider isolation, sample/method visibility, no causal
language, separate empty editorial section, and safe save action.

## 20. Test matrisi

Finder navigation/no-fallback smoke, local aggregate browser proof, desktop
visual, axe, invalid slug 404 and static-data URL tests.

## 21. Açık sorular ve ertelenen fikirler

Editorial/video provenance and strategic-guide contracts remain deferred.
