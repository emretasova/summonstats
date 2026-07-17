# 04 — Match Detail

Status: P05 implemented for normalized participant, purchase, perk and finding data

## 1. Sayfanın rolü

Explain one Ranked Solo/Duo match through observable facts and evidence-linked
deterministic findings.

## 2. Birincil kullanıcı

A player/profile visitor opening a match.

## 3. Kullanıcının ana işi

Review the focused participant, teams, build/runes and evidence.

## 4. Route ve locale yapısı

`/{locale}/match/{matchId}` and `/local/{locale}/match/{matchId}` with optional
opaque `playerId` focus context.

## 5. Kullanılabilir veri sözleşmeleri

Normalized match detail, participants, item path, perks, structured findings,
limitations and Data Dragon version.

## 6. Gösterilemeyecek veya approval-gated bilgiler

Raw timeline payload, full objective/economy event stream, intent, missed
skillshots, hidden positions/cooldowns, and frontend-generated findings.

## 7. Ana bilgi hiyerarşisi

Result/focused player → teams → purchase/perks → findings/evidence → timeline
gate → related analysis → limitations.

## 8. Bölümler ve sıraları

Back link, result hero, team grid, observed build/runes, finding list, timeline
capability gate, related links, global limitations.

## 9. Component envanteri

Match presenter, champion/item/rune assets, team rows, confidence badge,
finding/evidence/limitation components and safe related navigation.

## 10. Tüm veri ve hata durumları

Focused player found/fallback, purchases/perks available/empty, findings
available/empty, missing art, not-found, suppression and safe API failure.

## 11. Desktop düzeni

Cinematic but data-dense hero, two team columns, paired observed-data panels.

## 12. Tablet düzeni

Teams and observed panels stack while participant comparison remains aligned.

## 13. Mobile düzeni

Single-column participant rows and wrapped asset paths.

## 14. Klavye ve erişilebilirlik davranışı

Team headings, evidence sections, labeled asset groups, meaningful links and no
color-only result/finding state.

## 15. EN/TR copy gereksinimleri

Result, team, role, gold, findings, evidence, limitations and related links are
localized; stable technical codes/versions remain unchanged.

## 16. SEO/cache/server rendering gereksinimleri

Server-first; local detail is no-store and never exposes the Riot key.

## 17. Telemetry gereksinimleri

Only route result and section interaction; no match/player identifier payload.

## 18. Görsel referans ve reddedilen yaklaşımlar

Evidence is primary. Floating AI cards and fabricated event timelines are
rejected.

## 19. Kabul kriterleri

Correct selected participant, duplicate purchases stable, findings tied to
evidence/version, no hidden-state claims, and related safe routes.

## 20. Test matrisi

Focused-player unit regression, demo/local browser path, axe, match visual,
missing assets and no raw identifier inspection.

## 21. Açık sorular ve ertelenen fikirler

Full objective/economy timeline requires a separate schema-first backend plan.
