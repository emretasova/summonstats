# 10 — Admin Workspace

Status: O01-O08 contract gated; no admin route is created

## 1. Sayfanın rolü

Future server-authorized operations workspace.

## 2. Birincil kullanıcı

An explicitly authorized SummonStats operator.

## 3. Kullanıcının ana işi

Inspect health/budgets/jobs/DLQ/config/verification/audit/method gates safely.

## 4. Route ve locale yapısı

Future `/admin/*` without locale URL segment; locale comes from authorized user
preference.

## 5. Kullanılabilir veri sözleşmeleri

Only a known-ID privacy DLQ replay mutation exists today; it is insufficient
for a discoverable admin UI.

## 6. Gösterilemeyecek veya approval-gated bilgiler

All admin identity/authz, health, queue, job list/detail, generic DLQ,
configuration, verification, audit and methodology reads.

## 7. Ana bilgi hiyerarşisi

Authorization boundary must precede dense operational navigation and content.

## 8. Bölümler ve sıraları

Future authorized shell → status summary → operation table → detail/action →
audit evidence.

## 9. Component envanteri

Future `AdminWorkspaceLayout`, dense tables, filters, confirmation dialogs,
safe state panels and audit details.

## 10. Tüm veri ve hata durumları

Unauthorized, forbidden, loading, stale, partial, rate-limited, dependency
outage, empty, success and conflict will be required per contract.

## 11. Desktop düzeni

Dense sidebar/table workspace, not an immersive hero.

## 12. Tablet düzeni

Collapsible navigation and horizontally safe data tables.

## 13. Mobile düzeni

Read-first compact views; dangerous operations may be desktop-restricted only
if a reviewed requirement justifies it.

## 14. Klavye ve erişilebilirlik davranışı

Future tables, dialogs, live operation results and destructive confirmations
must be fully keyboard/screen-reader operable.

## 15. EN/TR copy gereksinimleri

UI follows operator preference; stable operational codes remain untranslated.

## 16. SEO/cache/server rendering gereksinimleri

Noindex, no-store, server authorization before rendering or data fetch.

## 17. Telemetry gereksinimleri

Every mutation requires audited actor/action/target/reason through backend
contracts; browser telemetry cannot substitute for audit records.

## 18. Görsel referans ve reddedilen yaklaşımlar

Dense core analytics profile; promo art, client-only authorization and literal-
disabled flags that UI can enable are rejected.

## 19. Kabul kriterleri

No route before O01 authz and its page-specific read contracts exist.

## 20. Test matrisi

Future authorization, no-store, RBAC, mutation confirmation, audit, contract,
browser, axe, load and replay tests.

## 21. Açık sorular ve ertelenen fikirler

All O01-O08 contracts and operator authorization design are open backend/
security work, not frontend placeholders.
