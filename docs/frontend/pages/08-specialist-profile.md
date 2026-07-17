# 08 — Specialist Profile

Status: P11 implemented for contracted profile data

## 1. Sayfanın rolü

Explain one observable champion specialist and keep official rank separate.

## 2. Birincil kullanıcı

A visitor arriving from the Specialist Index.

## 3. Kullanıcının ana işi

Inspect specialization context, champion statistics and recent matches.

## 4. Route ve locale yapısı

`/{locale}/specialists/{playerId}` and loopback local mirror.

## 5. Kullanılabilir veri sözleşmeleri

Specialist entry, score/confidence/sample/method, official rank, champion-role
statistics and recent matches.

## 6. Gösterilemeyecek veya approval-gated bilgiler

Player-specific score-component values, verified real-world identity and
general-skill claims.

## 7. Ana bilgi hiyerarşisi

Identity/champion/rank context → score boundary → metrics → component gate →
recent matches → limitations.

## 8. Bölümler ve sıraları

Back link, profile hero, score disclaimer, metrics, breakdown gate, match
sample/empty state and limitations.

## 9. Component envanteri

Champion asset, Specialist Score, confidence badge, metric metadata,
capability/empty states, match rows and limitations.

## 10. Tüm veri ve hata durumları

Ready, stale metrics, recent matches ready/empty, breakdown unavailable,
not-found, suppression and local provider failure.

## 11. Desktop düzeni

Identity and score share a restrained analytics hero.

## 12. Tablet düzeni

Hero wraps without merging rank and score context.

## 13. Mobile düzeni

Stacked identity/score and comparison rows with full labels.

## 14. Klavye ve erişilebilirlik davranışı

Score has accessible text, confidence is localized/textual, and match rows are
fully named links.

## 15. EN/TR copy gereksinimleri

Role, confidence, score boundary, methodology gate, empty state and
limitations have parity.

## 16. SEO/cache/server rendering gereksinimleri

Server-first mapping; local profile no-store; no public PUUID.

## 17. Telemetry gereksinimleri

Route outcome only; no player identifier in general analytics.

## 18. Görsel referans ve reddedilen yaklaşımlar

Champion atmosphere may support identity; celebrity, coaching and skill-ladder
patterns are rejected.

## 19. Kabul kriterleri

Official rank is separate, score language is specialization-only, component
breakdown is gated, and recent-match empty state is explicit.

## 20. Test matrisi

Demo/local provider mapping, route smoke, board-to-profile navigation, axe,
responsive layout and score invariants in backend/statistics packages.

## 21. Açık sorular ve ertelenen fikirler

Component breakdown and verified profile links require new contracts/approval.
