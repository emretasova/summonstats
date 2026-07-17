# 02 — Search and Refresh

Status: P02 implemented; sanitized expired-key-specific guidance remains open

## 1. Sayfanın rolü

Resolve a platform plus Riot ID and make asynchronous refresh state explicit.

## 2. Birincil kullanıcı

Demo visitor or local developer using a Riot developer key.

## 3. Kullanıcının ana işi

Submit a valid identity, follow refresh progress, and reach the resolved player.

## 4. Route ve locale yapısı

Homepage/global anchors and `/local/{locale}/status/{statusId}`.

## 5. Kullanılabilir veri sözleşmeleri

`PlayerResolveRequest`, `PlayerRefreshAccepted`, and `RefreshJobStatus` through
the server-only local API client.

## 6. Gösterilemeyecek veya approval-gated bilgiler

PUUID, raw Riot errors, API key, active-shard guessing, browser-to-Riot calls,
and production use of developer-key routes.

## 7. Ana bilgi hiyerarşisi

Mode/platform/identity → validation → queue status → safe outcome/action.

## 8. Bölümler ve sıraları

Search fields, field error summary, accepted state, polling state, safe failure,
retry/back navigation.

## 9. Component envanteri

Search recipe, native select/search input, form error, refresh banner, safe
state panels, and status route mapper.

## 10. Tüm veri ve hata durumları

Invalid Unicode format, queued, running, succeeded, failed, expired, stale,
not-found, rate-limited, upstream unavailable, suppressed, contract mismatch,
and generic fail-closed.

## 11. Desktop düzeni

Platform and Riot ID share one focused row; status uses readable wide panel.

## 12. Tablet düzeni

Controls may wrap while keeping submit last.

## 13. Mobile düzeni

Fields stack and status/actions remain full-width and keyboard reachable.

## 14. Klavye ve erişilebilirlik davranışı

Native labels, `aria-invalid`, error association, polite polling updates, and
assertive final failures.

## 15. EN/TR copy gereksinimleri

Validation and all safe status explanations have locale parity; safe codes do
not change by locale.

## 16. SEO/cache/server rendering gereksinimleri

Status is no-store/dynamic. Local routes are production-forbidden.

## 17. Telemetry gereksinimleri

Only identifier-free state transitions and platform may be emitted.

## 18. Görsel referans ve reddedilen yaklaşımlar

Status is evidence-first, not a decorative progress animation. Raw upstream
messages and fixture fallback are rejected.

## 19. Kabul kriterleri

Demo only resolves its fixture; local only uses worker/API; errors never switch
provider or expose upstream payloads.

## 20. Test matrisi

Unicode parser unit tests, refresh-state mapping tests, local route smoke, safe
failure browser states, and queue/worker contract tests.

## 21. Açık sorular ve ertelenen fikirler

Add a distinct expired-development-key explanation only after a real sanitized
expiry response is captured.
