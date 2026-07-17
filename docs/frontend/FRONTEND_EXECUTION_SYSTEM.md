# SummonStats Frontend Execution System

Status: Approved page-by-page frontend workflow
Last updated: 2026-07-17

## 1. Amaç

Bu belge SummonStats arayüzünün rastgele ekranlar halinde değil, aynı ürün dili ve teknik sınırlar içinde sayfa sayfa yeniden inşa edilmesini tanımlar.

Her sayfa şu sırayla ilerler:

```text
ürün amacı
-> mevcut kod ve veri sözleşmesi incelemesi
-> sayfa spesifikasyonu
-> görsel yön ve bilgi hiyerarşisi
-> kullanıcı onayı
-> Codex Plan Mode
-> plan incelemesi
-> kontrollü uygulama
-> test ve görsel doğrulama
-> dokümantasyon güncellemesi
```

Codex, onaylanan sayfa spesifikasyonundan bağımsız tasarım kararları üretmez. Mevcut backend, sözleşme, güvenlik ve release gate sınırlarını gevşetmez.

---

## 2. Kaynak önceliği

Bir karar çakıştığında aşağıdaki sıra kullanılır:

1. Riot uyumluluğu, güvenlik ve privacy sınırları.
2. `PRODUCT_SPEC.md` ve kabul edilmiş `DECISIONS.md`.
3. `ARCHITECTURE.md`, API sözleşmeleri ve gerçek veri yetenekleri.
4. `FRONTEND_DESIGN_SYSTEM.md`.
5. `IMPLEMENTATION_ROADMAP.md` ve `IMPLEMENTATION_STATUS.md`.
6. Onaylanan sayfa spesifikasyonu.
7. Proje sohbetlerindeki görsel tercihler ve referanslar.
8. Mevcut uygulama ayrıntıları.

Mevcut kod sadece “şu anda nasıl yapıldığına” dair kanıttır; kullanıcı tarafından onaylanan yeni tasarım yönünün üzerinde değildir. Buna karşılık yeni tasarım, veri sözleşmelerini veya approval gate'leri uydurarak aşamaz.

---

## 3. Tasarım kuzeyi

SummonStats şu karakteri taşımalıdır:

- Koyu, göz yormayan, yüksek kontrastlı ama neon kalabalığına dönüşmeyen.
- Modern esports analiz ürünü; generic SaaS dashboard veya AI chat arayüzü değil.
- DPM.LOL benzeri veri yoğunluğu ve modernlikten ilham alan, fakat onu kopyalamayan özgün yapı.
- Fazla yuvarlak kartlar, iri pill butonlar ve her içeriği ayrı kutuya alma alışkanlığından kaçınan.
- Hiyerarşiyi öncelikle boşluk, tipografi, ince çizgiler, yüzey farkı ve hizalama ile kuran.
- Champion atmosferini kontrollü kullanan; League istemcisini taklit etmeyen.
- “Veriyi keşfet” ile “bu veriye göre ne çalışmalısın?” katmanlarını birlikte sunan.
- Kanıtı önce, çıkarımı sonra, aksiyonu üçüncü sırada gösteren.
- AI açıklamasını veri kaynağı değil, doğrulanmış bulguya bağlı yardımcı açıklama olarak sunan.
- Giriş yapmamış ziyaretçi ile bağlı kullanıcı deneyimini açık biçimde ayıran.
- İngilizce ve Türkçe için eşit kalitede, responsive ve erişilebilir.

### Görsel dil

- Ana yüzeyler: düşük parlaklıklı ink/graphite tonları.
- Sınırlar: tek piksellik, düşük kontrastlı ama fark edilebilir.
- Radius: küçük ve kontrollü; panel ve butonlarda aşırı yumuşaklık yok.
- Accent: tek ana etkileşim rengi ve sınırlı semantik renkler.
- Gradient: yalnızca champion hero, video atmosferi veya küçük vurgu bölgelerinde.
- Buton: birincil eylem dışında düşük görsel ağırlık.
- Veri: tabular numbers, sıkı hizalama, sample/confidence/freshness görünürlüğü.
- Animasyon: kısa geri bildirim; devamlı ambient hareket yok.
- Arka plan video: içerik okunurluğunu bozmayan, sessiz ve kontrollü atmosfer katmanı.

---

## 4. Frontend çalışma alanı

Önerilen dokümantasyon yapısı:

```text
docs/frontend/
  FRONTEND_EXECUTION_SYSTEM.md
  FRONTEND_VISION.md
  CLOSURE_MATRIX.md
  PAGE_MAP.md
  PAGE_SPEC_TEMPLATE.md
  designs/
    immersive-esports-v1.md
  pages/
    00-app-shell.md
    01-public-home.md
    02-search-and-refresh.md
    03-public-player-profile.md
    04-match-detail.md
    05-champion-role.md
    06-matchup-lab.md
    07-specialist-leaderboard.md
    08-specialist-profile.md
    09-account-and-personal-progress.md
    10-admin.md
    11-companion-review.md
  reviews/
    visual-decisions.md
    deferred-ideas.md
```

`pages/FOUNDATION.md`, `PUBLIC.md`, `ACCOUNT.md`, and
`OPERATIONS_AND_FUTURE.md` remain concise ID indexes. The numbered page files
carry the required 21-section implementation specifications.

Bu yapı mevcut kök dokümanların yerine geçmez. Sayfa seviyesindeki tasarım ve uygulama kararlarını onların altında organize eder.

---

## 5. Sayfa sırası

### Faz A — Temel sistem

#### 00. App shell ve tasarım foundation

- Global header ve navigasyon.
- Global Riot ID + platform araması.
- Renk, tipografi, spacing, border, radius ve elevation tokenları.
- Buton, input, select, tabs, tooltip, badge ve panel primitives.
- Container/grid sistemi.
- Demo/local/disabled/stale data-state bannerları.
- Desktop, tablet ve mobile navigasyon.
- EN/TR locale davranışı.
- Loading/skeleton/error/empty state standardı.

Bu faz tamamlanmadan sayfa bazlı büyük implementasyon yapılmaz.

### Faz B — Public MVP

#### 01. Giriş yapmamış kullanıcı ana sayfası

Ürünün ne olduğunu, hangi veriyi sunduğunu ve kullanıcının ilk olarak ne yapacağını anlatır. Ana görev Riot ID aramasıdır. Ürün vitrini, public analytics ve matchup/video öğrenme değerini gösterir; kişisel analiz varmış gibi davranmaz.

#### 02. Arama, çözümleme ve refresh durumları

Platform + `GameName#TagLine`, Unicode, validation, queued refresh, polling, stale, not-found, rate-limit, upstream failure, deleted ve policy-disabled durumları.

#### 03. Public oyuncu profili

Kimlik/rank/mastery/freshness, son 20 maç, champion-role dağılımı, trendler, build/rune özetleri ve güvenilir public bulgular.

#### 04. Maç detayı

Sonuç, katılımcılar, timeline evidence, item path, rune/build, deterministic findings, benchmark context, confidence ve limitations.

#### 05. Champion + role sayfası

Champion atmosferi, role tabs, patch/region/rank filtreleri, build/rune archetype, matchup matrix ve specialist listesi.

#### 06. Matchup Lab

İstatistiksel kanıt, lane planı, pros/cons, aşama bazlı oyun planı, item/rune tercihleri, yüksek elo video/yayın kesitleri ve editorial içerik. Statistical ve editorial bölümler görsel olarak ayrılır.

#### 07. Specialist leaderboard

Yoğun filtre/sort yapısı, Specialist Score bileşenleri, confidence, platform ve official rank context. Genel skill veya “dünyanın en iyisi” dili kullanılmaz.

#### 08. Specialist profili

Champion specialization, score breakdown, activity, archetypes, güçlü matchup örnekleri ve opsiyonel doğrulanmış bağlantılar.

### Faz C — Bağlı kullanıcı ve operasyon

#### 09. Account + personal progress

Saved players/matchups, preferences, devices, privacy, export/deletion ve yalnızca sahiplik/benchmark gate'leri sağlandığında private progress/score/goal yüzeyleri.

#### 10. Admin

Dekoratif hero yerine yoğun operasyon ekranı; configuration, jobs, DLQ, audit, verification ve feature flags.

#### 11. Companion review surface

Sadece review fixture. Native, relay, pairing ve Riot approval durumları açıkça disabled görünür. In-game overlay izlenimi vermez.

---

## 6. Her sayfa için zorunlu spesifikasyon

Her `docs/frontend/pages/*.md` dosyası aşağıdaki başlıkları içerir:

```text
1. Sayfanın rolü
2. Birincil kullanıcı
3. Kullanıcının ana işi
4. Route ve locale yapısı
5. Kullanılabilir veri sözleşmeleri
6. Gösterilemeyecek veya approval-gated bilgiler
7. Ana bilgi hiyerarşisi
8. Bölümler ve sıraları
9. Component envanteri
10. Tüm veri ve hata durumları
11. Desktop düzeni
12. Tablet düzeni
13. Mobile düzeni
14. Klavye ve erişilebilirlik davranışı
15. EN/TR copy gereksinimleri
16. SEO/cache/server rendering gereksinimleri
17. Telemetry gereksinimleri
18. Görsel referans ve reddedilen yaklaşımlar
19. Kabul kriterleri
20. Test matrisi
21. Açık sorular ve ertelenen fikirler
```

### State matrisi

Her veri alanı için en az şu durumlar ele alınır:

- loading
- fresh
- stale
- empty
- insufficient sample
- queued/running refresh
- rate limited
- upstream unavailable
- invalid input
- not found
- deleted/suppressed
- policy disabled
- demo/local development
- unauthorized/signed out
- capability gated

### Veri etiketi

Gösterilen veri uygun şekilde etiketlenir:

- Riot fact
- SummonStats calculation
- Approximate
- Editorial
- AI explanation

---

## 7. Tek sayfalık çalışma döngüsü

### A. Ürün ve mevcut durum incelemesi

Sayfanın mevcut route'u, componentleri, fixture/veri loader'ı, API/SDK sözleşmeleri, testleri ve responsive davranışı bulunur. Önceki tasarımın korunacak ve kaldırılacak parçaları listelenir.

### B. Sayfa tasarım brifi

Kod yazmadan önce aşağıdakiler kararlaştırılır:

- Sayfanın tek cümlelik amacı.
- İlk 5 saniyede kullanıcının göreceği şey.
- Birincil CTA.
- En önemli üç veri veya karar.
- İçerik yoğunluğu.
- Hangi bölümlerin ilk viewport'ta bulunacağı.
- Hangi içeriklerin progressive disclosure ile açılacağı.
- Mobil öncelik sırası.
- Tasarımda özellikle kaçınılacak kalıplar.

### C. Wireframe ve görsel yön

Önce low-fidelity bilgi hiyerarşisi, sonra high-fidelity görsel oluşturulur. Görsel onaylanmadan Codex'e implementasyon yaptırılmaz.

### D. Codex Plan Mode

Codex yalnızca repository'yi inceler ve uygulanabilir plan çıkarır. Plan onaylanmadan dosya değiştirmez.

### E. Plan incelemesi

Plan şu açılardan kontrol edilir:

- Ürün spesifikasyonuyla uyum.
- Mevcut veri sözleşmelerini kullanması.
- Approval-gated özelliği aktifleştirmemesi.
- Shared UI ile sayfa bileşenlerini doğru ayırması.
- EN/TR ve responsive kapsamı.
- Loading/error/empty state kapsamı.
- Test ve visual baseline etkisi.
- Gereksiz backend/schema değişikliği önermemesi.
- Büyük tek seferlik rewrite yerine küçük ve geri alınabilir adımlar önermesi.

### F. Uygulama

Codex plan modundan çıkarılır ve sadece onaylanan plan uygulanır. Her adım küçük diff, net sorumluluk ve test edilebilir sonuç üretir.

### G. Doğrulama

Sayfanın kapsamına göre en az:

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:browser
pnpm build
```

Sözleşme veya generated client etkileniyorsa:

```powershell
pnpm test:contract
pnpm test:api-client
pnpm api:generated:check
```

Veri/schema/worker etkileniyorsa ilgili database, Riot ve worker testleri ayrıca çalıştırılır.

### H. Kapanış

- Visual regression çıktısı incelenir.
- Desktop/tablet/mobile gözden geçirilir.
- EN/TR parity kontrol edilir.
- `IMPLEMENTATION_STATUS.md` yalnızca gerçek durum kadar güncellenir.
- Yeni karar kalıcı ise `DECISIONS.md` veya frontend review kaydına eklenir.
- Ertelenen fikirler `deferred-ideas.md` içine taşınır.

---

## 8. Definition of Ready

Bir sayfa Codex implementasyonuna hazır sayılır ancak:

- Sayfa amacı onaylanmışsa.
- Route ve veri kaynakları biliniyorsa.
- Kullanılabilir/gated alanlar ayrılmışsa.
- Section sırası belirlenmişse.
- Desktop ve mobile hiyerarşisi tanımlanmışsa.
- Görsel yön onaylanmışsa.
- State matrisi çıkarılmışsa.
- Kabul kriterleri yazılmışsa.

---

## 9. Definition of Done

Bir sayfa tamamlanmış sayılır ancak:

- Onaylanan tasarım ve bilgi hiyerarşisi uygulanmışsa.
- Mevcut güvenlik, privacy ve data-mode sınırları korunmuşsa.
- Demo/local/public ayrımı bozulmamışsa.
- EN/TR kritik akışları eşdeğerse.
- Loading/error/empty/stale/gated durumları görünürse.
- Klavye, focus, contrast ve reduced-motion gereksinimleri sağlanmışsa.
- 360, 390, 768, 1024, 1280 ve 1440 genişlikleri kontrol edilmişse.
- İlgili unit/contract/browser/visual testleri geçmişse.
- Kodda kullanılmayan eski sayfa parçaları kontrollü biçimde kaldırılmışsa.
- Dokümantasyon gerçeği yansıtacak şekilde güncellenmişse.

---

## 10. Codex Plan Mode ana promptu

Aşağıdaki prompt her sayfada sayfa adı ve spesifikasyon yolu değiştirilerek kullanılır:

```text
Rolün: SummonStats monoreposunda çalışan kıdemli bir frontend mimarı ve uygulama planlayıcısısın.

Şu anda PLAN MODE içindesin. Bu turda hiçbir dosyayı değiştirme, kod yazma, migration oluşturma, package ekleme veya otomatik düzeltme yapma. Önce repository'yi incele ve uygulanabilir plan üret.

Hedef sayfa:
[PAGE_NAME]

Onaylanmış sayfa spesifikasyonu:
[PAGE_SPEC_PATH]

Öncelikli proje kaynakları:
- PRODUCT_SPEC.md
- FRONTEND_DESIGN_SYSTEM.md
- ARCHITECTURE.md
- IMPLEMENTATION_ROADMAP.md
- IMPLEMENTATION_STATUS.md
- DECISIONS.md
- RIOT_COMPLIANCE.md
- SECURITY_AND_PRIVACY.md
- TESTING_STRATEGY.md
- ilgili API/contracts/data-model dokümanları
- docs/frontend/FRONTEND_EXECUTION_SYSTEM.md
- hedef sayfa spesifikasyonu

İncelemen gerekenler:
1. Mevcut route, layout, component, style, fixture/provider, loader ve test dosyaları.
2. packages/ui içinde yeniden kullanılabilecek veya genişletilmesi gereken primitives.
3. Sayfanın kullandığı gerçek TypeScript/OpenAPI sözleşmeleri.
4. Demo, local development, public, account ve approval-gated data mode sınırları.
5. İngilizce/Türkçe locale yapısı.
6. Mevcut responsive, accessibility ve visual test kapsamı.
7. Hedef tasarıma geçerken kaldırılacak eski UI parçaları.

Zorunlu sınırlar:
- Backend gerçeğinde olmayan veri veya endpoint uydurma.
- PUUID, secret veya restricted identifier'ı client tarafına taşıma.
- Demo ve real-data provider arasında fallback oluşturma.
- Approval-gated RSO, AI, companion, verification, monetization veya region özelliklerini aktive etme.
- Skor/analiz mantığını page component içine koyma.
- League istemcisini veya başka bir tracker'ı birebir kopyalama.
- Büyük ve gerekçesiz monorepo refactor'ı önerme.
- Kullanıcının onayladığı bilgi hiyerarşisini değiştirme.

Çıktını şu başlıklarla ver:

A. Mevcut durum
- İlgili route ve dosyalar
- Mevcut veri akışı
- Yeniden kullanılabilir componentler
- Mevcut testler

B. Gap analizi
- Onaylanan spesifikasyon ile mevcut uygulama arasındaki farklar
- Eksik state'ler
- Responsive/a11y eksikleri
- Teknik borç ve kaldırılacak parçalar

C. Önerilen component mimarisi
- Shared UI primitives
- Page-level sections
- Server/client component sınırı
- State ve data mapping
- Locale/copy yaklaşımı

D. Dosya bazlı değişiklik planı
Her dosya için:
- dosya yolu
- create/update/delete
- değişiklik amacı
- bağımlılıklar
- risk

E. Uygulama sırası
Küçük, bağımsız ve geri alınabilir adımlar halinde numaralı sıra.

F. Test planı
- unit
- contract
- browser/E2E
- accessibility
- visual regression
- responsive viewports
- çalıştırılacak pnpm komutları

G. Riskler ve koruma önlemleri
- data mode
- security/privacy
- policy/release gate
- performance
- localization
- regression

H. Kabul kriterleri
Kullanıcının tarayıcıda doğrulayabileceği net sonuçlar.

Plan sonunda şu iki listeyi ayrıca ver:
1. Bu planın değiştirmeyeceği şeyler
2. Uygulamaya geçmeden önce kullanıcı kararına ihtiyaç duyan gerçek belirsizlikler

Belirsizlik repository veya doküman incelemesiyle çözülebiliyorsa soru sorma; önce incele. Yalnızca tasarım sahibinin kararını gerçekten gerektiren konuları açık soru olarak bırak.
```

---

## 11. Codex uygulama promptu

Plan onaylandıktan sonra plan modundan çıkıp şu mesaj kullanılır:

```text
Onaylanan planı uygula.

Kurallar:
- Yalnızca onaylanan dosya ve kapsam içinde çalış.
- Plan dışı mimari değişiklik yapma.
- Backend sözleşmesinde olmayan alan üretme.
- Demo/local/public/account gate'lerini koru.
- Shared primitives ile page-specific componentleri plandaki gibi ayır.
- EN/TR eşdeğerliğini koru.
- Tüm loading/error/empty/stale/gated durumlarını uygula.
- Erişilebilir semantic HTML, görünür focus ve reduced-motion desteğini koru.
- Her önemli adımdan sonra ilgili testleri çalıştır ve hataları düzelt.
- Visual snapshot değişikliklerini bilinçli biçimde üret; mevcut snapshotları körlemesine güncelleme.
- İş sonunda değişen dosyaları, uygulanan adımları, test sonuçlarını ve kalan riskleri özetle.
- Gerçekten tamamlanmamış işi IMPLEMENTATION_STATUS.md içinde tamamlanmış gösterme.
```

---

## 12. İlk uygulanacak kapsam

İlk çalışma bir sayfa değil, küçük bir foundation paketi olmalıdır:

```text
00 — App shell + core visual primitives
```

Ardından:

```text
01 — Giriş yapmamış kullanıcı ana sayfası
```

Bu sıra, sonraki profil, match, champion, matchup ve specialist sayfalarının aynı header, grid, input, button, panel, data label, state banner ve responsive kurallarını kullanmasını sağlar.

Ana sayfa için hedef:

- İlk viewport'ta güçlü ama sakin marka atmosferi.
- Birincil görev olarak platform + Riot ID araması.
- Arka plan video/görselin içerik hiyerarşisini bozmaması.
- Üç ürün ayağı: player analytics, matchup learning, specialist/video discovery.
- Uydurma kişisel öneri veya giriş yapılmış dashboard görünümü olmaması.
- Gerçek veri rakamları hazır değilse pazarlama metriği uydurmamak.
- Alt bölümlerde veri örneği, methodology trust ve public keşif.
- Daha az kutu, daha net yatay bölüm ayrımı ve daha kontrollü CTA kullanımı.
