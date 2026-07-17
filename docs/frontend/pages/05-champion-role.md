# 05 — Champion Directory and Role Analytics

Status: P06/P07 implemented for pinned assets and contracted aggregates

## 1. Sayfanın rolü

Discover a champion and inspect observable role-specific cohort statistics.

## 2. Birincil kullanıcı

A visitor exploring a champion/role or arriving from a match.

## 3. Kullanıcının ana işi

Choose a champion and role, read supported metrics, and open a matchup.

## 4. Route ve locale yapısı

`/{locale}/champions`, `/{champion}` hub, `/{champion}/{role}`, plus loopback
local mirrors.

## 5. Kullanılabilir veri sözleşmeleri

Pinned locale Data Dragon catalog and champion-role statistics with metrics,
sample/confidence/method, scope and matchup links.

## 6. Gösterilemeyecek veya approval-gated bilgiler

Runtime `latest`, arbitrary remote assets, unreviewed mirrors, and uncontracted
build/rune archetypes or recommendation claims.

## 7. Ana bilgi hiyerarşisi

Directory/search → role hub → champion identity/scope → metrics → matchup links
→ capability gate → limitations.

## 8. Bölümler ve sıraları

Index hero, localized search grid, role selector, role hero, cohort metrics,
matchup navigation and build/rune unavailable state.

## 9. Component envanteri

Champion directory client search, game assets/fallback, role indicator, metric
metadata, empty state, capability gate and links.

## 10. Tüm veri ve hata durumları

Catalog ready/fallback, missing art, role valid/invalid, aggregate
fresh/stale/insufficient, not-found and local API unavailable.

## 11. Desktop düzeni

Searchable art grid and wide champion-role hero with dense metrics.

## 12. Tablet düzeni

Reduced directory columns and wrapped role/matchup navigation.

## 13. Mobile düzeni

Single/two-column directory depending width; stable image aspect and no crop
dependency for labels.

## 14. Klavye ve erişilebilirlik davranışı

Search label, headings, link names independent of art, visible focus, and
method metadata through native disclosure.

## 15. EN/TR copy gereksinimleri

Catalog names use Data Dragon locale when available; search, roles, scope,
states and limitations have EN/TR parity.

## 16. SEO/cache/server rendering gereksinimleri

Catalog requests are server-side, pinned and cached; local aggregate reads are
no-store.

## 17. Telemetry gereksinimleri

Champion/role selection may use allowlisted slugs only; no player identifier.

## 18. Görsel referans ve reddedilen yaklaşımlar

Champion atmosphere is controlled; League-client chrome and art-dependent
navigation are rejected.

## 19. Kabul kriterleri

All pinned catalog champions reach a role hub, valid empty cohorts show
insufficient sample rather than 404, and every metric exposes methodology.

## 20. Test matrisi

Catalog parser/locale/version tests, local Nami role browser proof, champion
visual, missing-art visual, axe and invalid route behavior.

## 21. Açık sorular ve ertelenen fikirler

Build/rune archetype and broader filter contracts remain deferred.
