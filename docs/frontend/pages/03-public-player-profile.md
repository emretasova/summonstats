# 03 — Player Profile and Match History

Status: P03/P04 implemented for contracted data

## 1. Sayfanın rolü

Present an opaque public player identity, official context, supported metrics,
and navigable Ranked Solo/Duo history.

## 2. Birincil kullanıcı

A visitor reviewing a searched player.

## 3. Kullanıcının ana işi

Understand current rank/freshness and open a relevant match or full history.

## 4. Route ve locale yapısı

`/{locale}/player/{playerId}`, its `/matches` child, and equivalent loopback
`/local` mirrors.

## 5. Kullanılabilir veri sözleşmeleri

Player summary, first/cursor match pages, optional Specialist projection, and
pinned asset descriptors mapped to frontend view models.

## 6. Gösterilemeyecek veya approval-gated bilgiler

PUUID, raw DTO, hidden MMR, unsupported mastery/trends/build aggregates, and
frontend-computed score/findings.

## 7. Ana bilgi hiyerarşisi

Identity/rank/freshness → specialization boundary → metrics → matches → gated
extended analytics → limitations.

## 8. Bölümler ve sıraları

Back link, refresh state, profile hero/save action, score/gate, metric grid,
recent matches, history pagination, limitations.

## 9. Component envanteri

Profile presenter, game assets, confidence/freshness, metric metadata, match
rows, save action, empty/capability states, pagination links.

## 10. Tüm veri ve hata durumları

Fresh/stale/refreshing, ranked/unranked, score ready/unavailable, match
ready/empty/partial, invalid cursor, not-found, suppression, and safe API error.

## 11. Desktop düzeni

Wide identity/action hero, metric grid, dense comparison rows.

## 12. Tablet düzeni

Identity/actions wrap; match rows preserve comparison order.

## 13. Mobile düzeni

Stacked identity/actions and single-column rows without document overflow.

## 14. Klavye ve erişilebilirlik davranışı

Linked rows have clear result/champion context, source details are native
disclosures, and save/refresh status is announced.

## 15. EN/TR copy gereksinimleri

Rank fallback, freshness, save/refresh, confidence, roles, empty states and
limitations are localized.

## 16. SEO/cache/server rendering gereksinimleri

Server-first view-model mapping; local data is no-store and never indexed.

## 17. Telemetry gereksinimleri

Route outcome and action type only; opaque player ID is excluded from generic
telemetry.

## 18. Görsel referans ve reddedilen yaklaşımlar

Official rank and Specialist Score are visually distinct. Celebrity/skill-
ladder treatment and hidden-state narratives are rejected.

## 19. Kabul kriterleri

No restricted identifier, correct focused-player links/CS, cursor/empty states,
localized save action, and explicit unsupported sections.

## 20. Test matrisi

Demo/local mapping unit tests, focused match regression, EN/TR smoke, profile
visual, responsive widths, axe, and BFF save failure/ready behavior.

## 21. Açık sorular ve ertelenen fikirler

Mastery, trends and player aggregate contracts remain deferred.
