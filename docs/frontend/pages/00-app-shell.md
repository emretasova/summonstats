# 00 — App Shell and Foundation

Status: F00-F04 implemented; human accessibility and media-rights review remain

## 1. Sayfanın rolü

All frontend surfaces share one locale-correct, data-mode-aware shell and a
replaceable design foundation.

## 2. Birincil kullanıcı

Demo visitors, local developers, account users, and component reviewers.

## 3. Kullanıcının ana işi

Identify the data mode, navigate, search, change locale, and reach content by
keyboard without visual or provider ambiguity.

## 4. Route ve locale yapısı

`/{en,tr}`, `/local/{en,tr}`, account subroutes, and development-only
`/__design`. Production returns 404 for Design Lab.

## 5. Kullanılabilir veri sözleşmeleri

Locale, data mode, account BFF result, typed design profile, reviewed media
descriptors, and pinned static-data descriptors.

## 6. Gösterilemeyecek veya approval-gated bilgiler

Secrets, PUUIDs, raw Riot DTOs, private fixtures, review-only public production
media, and unapproved account/companion/admin capabilities.

## 7. Ana bilgi hiyerarşisi

Disclosure, header/navigation, page content, policy note when applicable, Riot
notice, footer navigation.

## 8. Bölümler ve sıraları

Skip link → data disclosure → header → main → policy slot → footer.

## 9. Component envanteri

Design registry, semantic tokens, controls, disclosures, data recipes,
`AppShell`, `BrandLogo`, `AtmosphereMedia`, state components, and layout recipes.

## 10. Tüm veri ve hata durumları

The exhaustive `SurfaceState` union covers ready/fresh/stale/refreshing,
loading/queued/running, empty/insufficient, all safe errors, authorization, and
capability gates.

## 11. Desktop düzeni

Centered header navigation, separate actions, max-width content, and dense
analytics recipes.

## 12. Tablet düzeni

Compact header, mobile menu, single-column recipe fallback where required.

## 13. Mobile düzeni

Static media, collapsed navigation, 44 px-equivalent targets, no horizontal
document overflow.

## 14. Klavye ve erişilebilirlik davranışı

Skip link, landmarks, localized labels, native controls, focus-visible, live
states, reduced motion, and art-independent content.

## 15. EN/TR copy gereksinimleri

Navigation, disclosures, state copy, accessible names, and footer notices have
typed EN/TR parity; technical safe codes remain stable.

## 16. SEO/cache/server rendering gereksinimleri

Shell is server-first. Design Lab is noindex and production-inaccessible.
Account/local pages retain their no-store/dynamic boundaries.

## 17. Telemetry gereksinimleri

Typed no-op-by-default events contain no Riot ID, player ID, email, PUUID, or
restricted identifier.

## 18. Görsel referans ve reddedilen yaklaşımlar

See [immersive-esports-v1](../designs/immersive-esports-v1.md). League-client
imitation, heavy glass, arbitrary remote art, and theme-dependent route logic
are rejected.

## 19. Kabul kriterleri

The active profile is fail-fast; preview profiles cannot reach production;
demo/local/account remain explicit; all content works without motion/art.

## 20. Test matrisi

Registry/UI/static-data unit tests, production Design Lab 404, EN/TR smoke,
keyboard, axe, responsive widths, missing-art and media-budget browser tests.

## 21. Açık sorular ve ertelenen fikirler

Manual assistive-technology review and review-only media rights are open. See
[closure matrix](../CLOSURE_MATRIX.md).
