# 07 — Specialist Leaderboard

Status: P10 implemented for contracted board filters

## 1. Sayfanın rolü

Discover observable champion specialization without presenting a skill ladder.

## 2. Birincil kullanıcı

A visitor searching for champion specialists.

## 3. Kullanıcının ana işi

Filter by contracted dimensions and open a specialist profile.

## 4. Route ve locale yapısı

`/{locale}/specialists` and loopback `/local/{locale}/specialists`.

## 5. Kullanılabilir veri sözleşmeleri

Specialist board entries with opaque player, champion, role, platform, score,
confidence, sample, observed win rate, method and official rank context.

## 6. Gösterilemeyecek veya approval-gated bilgiler

General-skill/best-player claims and category/confidence/sort controls not
present in the API contract.

## 7. Ana bilgi hiyerarşisi

Boundary explanation → contracted filters → ranked presentation rows → method
weights and rank exclusion.

## 8. Bölümler ve sıraları

Hero, filter form/contract note, board/empty state, methodology strip.

## 9. Component envanteri

Filter controls, specialist table, champion assets, badges, score ring,
confidence labels and empty state.

## 10. Tüm veri ve hata durumları

Board ready/empty, valid/invalid filter, cursor where supplied, local API
unavailable and not-found navigation.

## 11. Desktop düzeni

Dense aligned comparison rows and compact filter bar.

## 12. Tablet düzeni

Filter wrapping and scroll-safe comparison layout.

## 13. Mobile düzeni

Rows reflow without removing sample/confidence/platform/method boundaries.

## 14. Klavye ve erişilebilirlik davranışı

Native filters, row links with full identity/champion context, non-color-only
confidence, and stable focus.

## 15. EN/TR copy gereksinimleri

Filters, roles, method weights, observations and empty states are localized.

## 16. SEO/cache/server rendering gereksinimleri

Server-first provider mapping; local board is no-store.

## 17. Telemetry gereksinimleri

Allowlisted filter values and result state only; opaque player IDs excluded.

## 18. Görsel referans ve reddedilen yaklaşımlar

Data table/list treatment; celebrity cards, “world best,” MMR/Elo and paid-coach
marketplace patterns are rejected.

## 19. Kabul kriterleri

No nonfunctional controls; platform, confidence, sample, method and official
rank context visible; wording is specialization-only.

## 20. Test matrisi

Provider tests, local filter routes, EN/TR smoke, specialist visual, axe and
empty board state.

## 21. Açık sorular ve ertelenen fikirler

Additional sorting/category/confidence filters require API contract work.
