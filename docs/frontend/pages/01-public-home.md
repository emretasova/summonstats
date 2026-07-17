# 01 — Signed-out Public Home

Status: P01 implemented for explicit demo and loopback local modes

## 1. Sayfanın rolü

Explain public analytics and make Riot ID plus platform search the primary task.

## 2. Birincil kullanıcı

A signed-out visitor or owner testing real data locally.

## 3. Kullanıcının ana işi

Understand the product boundary and start a player search.

## 4. Route ve locale yapısı

`/en`, `/tr`; valid non-production loopback configuration redirects to the
matching `/local/{locale}` entry.

## 5. Kullanılabilir veri sözleşmeleri

Typed demo homepage view model or local search configuration. Providers are
selected explicitly and never fall back.

## 6. Gösterilemeyecek veya approval-gated bilgiler

Public live Riot data, private recommendations, invented product metrics,
ownership claims, and unreviewed public media.

## 7. Ana bilgi hiyerarşisi

Product promise → primary search → evidence preview → three product pillars →
method trust → compact final search.

## 8. Bölümler ve sıraları

Atmosphere hero, search, trust strip, analytics/matchup/specialist scenes,
methodology proof, final CTA.

## 9. Component envanteri

`HomePageView`, `DemoPlayerSearch`, shared shell, metric and specialist recipes,
poster media, and disclosure banner.

## 10. Tüm veri ve hata durumları

Demo ready, local configured/disabled, invalid search, no fixture match, and
policy/production-disabled states.

## 11. Desktop düzeni

Asymmetric hero with readable poster background and floating data preview.

## 12. Tablet düzeni

Static two-stage composition with search before preview.

## 13. Mobile düzeni

Single column, no video request, search first, decorative layers reduced.

## 14. Klavye ve erişilebilirlik davranışı

Search labels/errors are associated, primary button follows fields, decoration
is hidden, and the whole page remains linear without motion.

## 15. EN/TR copy gereksinimleri

All promises, controls, disclosures, trust text, and errors have locale parity.

## 16. SEO/cache/server rendering gereksinimleri

Server-rendered demo/local choice; demo remains noindex until public activation.

## 17. Telemetry gereksinimleri

Only mode/platform/form outcome may be recorded; Riot ID and player identifiers
are forbidden.

## 18. Görsel referans ve reddedilen yaklaşımlar

One restrained atmosphere scene; no signed-in dashboard fiction, metric vanity,
or autoplay dependency.

## 19. Kabul kriterleri

EN/TR, mobile static fallback, one primary CTA, explicit data mode, and no
invented metric/fixture fallback.

## 20. Test matrisi

EN/TR search smoke, invalid Riot ID, desktop/mobile visuals, axe, keyboard,
media-request budget, and local disclosure.

## 21. Açık sorular ve ertelenen fikirler

Public activation and review-media rights remain external gates.
