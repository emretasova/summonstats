# Owner Actions

Bu belge, Codex teknik uygulamaya devam ederken proje sahibinin paralel olarak tamamlayacağı dış servis, onay ve operasyon adımlarını izler. Gerçek anahtarları, bağlantı dizelerini veya erişim belirteçlerini bu dosyaya, issue'lara, sohbet mesajlarına ya da Git geçmişine yazmayın.

## Şimdi: güvenli yerel Riot geliştirmesi

- [x] [Riot Developer Portal](https://developer.riotgames.com/) hesabında bir development API key oluştur.
- [x] Anahtarı yalnızca `apps/worker/.env.local` dosyasındaki `RIOT_API_KEY` değişkenine koy. Bu dosya Git tarafından yok sayılır; anahtarı `.env.example` dosyasına koyma.
- [x] Yerel PostgreSQL ve Redis çalıştır. Varsayılan geliştirme adresleri `postgresql://localhost:5432/summonstats` ve `redis://localhost:6379/0` olabilir; gerçek parolalı değerleri yalnızca `.env.local` içinde tut.
- [x] PostgreSQL üzerinde boş bir `summonstats` geliştirme veritabanı oluştur ve migration komutunu çalıştırmadan önce bağlantının yalnızca yerel/geliştirme verisine ait olduğunu kontrol et.
- [x] Yerel gerçek-veri ekranlarında kullanılan Riot ID'lerin ve test kapsamının sana ait veya makul geliştirme/test amaçlı olduğundan emin ol.
- [ ] Developer key yenilendiğinde yalnızca server-side `RIOT_API_KEY` değerini değiştir; tarayıcıya veya `NEXT_PUBLIC_*` değişkenine hiçbir zaman koyma.

### Bir defalık yerel kurulum

1. API için `apps/api/.env.local` oluştur:

   ```dotenv
   NODE_ENV=development
   PORT=3001
   API_HOST=127.0.0.1
   RIOT_DATA_MODE=local_development
   DATABASE_URL=postgresql://localhost:5432/summonstats
   REDIS_URL=redis://localhost:6379/0
   ACCOUNT_DATA_MODE=disabled
   ACCOUNT_RATE_LIMIT_MODE=disabled
   ```

2. Web için `apps/web/.env.local` oluştur:

   ```dotenv
   NEXT_PUBLIC_DATA_MODE=demo
   LOCAL_RIOT_WEB_MODE=enabled
   SUMMONSTATS_API_BASE_URL=http://127.0.0.1:3001
   AUTH_MODE=disabled
   ACCOUNT_BFF_MODE=disabled
   ```

   Gerçek Riot verisi yalnızca `/local/en` ve `/local/tr` rotalarında görünür. Demo rotaları fixture olarak ayrı kalır.

3. İki bağımsız 32-byte anahtar üret. Her komutun çıktısını yalnızca worker `.env.local` dosyasındaki ilgili alana kopyala:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

4. Worker için `apps/worker/.env.local` oluştur. Yer tutucuları kendi değerlerinle değiştir:

   ```dotenv
   NODE_ENV=development
   RIOT_DATA_MODE=local_development
   DATABASE_URL=postgresql://localhost:5432/summonstats
   REDIS_URL=redis://localhost:6379/0
   RIOT_API_KEY=BURAYA_DEVELOPER_KEY
   RIOT_LOCAL_MATCH_COUNT=20
   RIOT_RAW_STORAGE_PATH=.local-data/riot-raw
   RIOT_IDENTITY_CURRENT_KEY_VERSION=1
   RIOT_IDENTITY_ENCRYPTION_KEY=ILK_BASE64_ANAHTAR
   RIOT_IDENTITY_LOOKUP_KEY=IKINCI_BASE64_ANAHTAR
   PRIVACY_WORKER_MODE=disabled
   AI_EXPLANATION_MODE=disabled
   ```

5. PostgreSQL ve Redis çalışırken migration'ları uygula. İlk komutta bağlantı değerini yalnızca mevcut PowerShell oturumuna ver:

   ```powershell
   $env:DATABASE_URL='postgresql://localhost:5432/summonstats'
   pnpm db:migrate
   pnpm dev:riot-local
   ```

6. Tarayıcıda `http://localhost:3000/local/tr` veya `http://localhost:3000/local/en` aç. API health endpoint'i `http://127.0.0.1:3001/v1/system/health` local modda `dataMode: local_development` döndürmelidir.

2026-07-16 yerel servis sonucu: migration `0012` dahil tüm migration'lar uygulandı; API/web loopback, Redis/BullMQ ve developer credential doğrulandı. Sana ait ilk EUW hesabı PUUID-only akışta başarıyla işlendi; 20 Ranked Solo/Duo maç, mastery, timeline ve aggregate projeksiyonları opak kimliklerle okunabildi. İlk başarısız denemelerde görülen güncel SUMMONER-V4 ve mastery-level sözleşme farkları kod, migration ve regresyon testleriyle düzeltildi. Riot ID, PUUID, ham payload veya secret bu belgeye ya da Git'e yazılmadı.

Bu dosyalardaki `BURAYA_...` yer tutucularını gerçek secret ile repoda değiştirme; yalnızca Git tarafından yok sayılan `.env.local` kopyalarında değiştir.

Development key geçicidir ve public alpha/beta sunmak için kullanılamaz. Bu yerel mod yalnızca loopback üzerinde, görünür bir `local development` etiketiyle çalışacaktır. Doğrulama: **2026-07-16**. Sınıflandırma: **confirmed / release gate**. Yeniden doğrulama: anahtar türü, Portal rehberi veya public erişim planı değiştiğinde. Resmî kaynak: [Riot Developer Portal key guidance](https://developer.riotgames.com/docs/portal).

### Production geçişi hakkında önemli not

Yerelde doğrulanan Riot endpoint, normalizasyon, aggregate ve public sözleşme kodu production için yeniden yazılmayacak. Ancak public geçiş **yalnızca `RIOT_API_KEY` değerini değiştirmek değildir**. Production key onayından sonra ayrıca production runtime seçicisi, managed PostgreSQL/Redis/private object storage/KMS, gözlemleme ve alarm kuralları, legal/privacy yayını, fixture-fallback engeli ve release kontrol listesi etkinleştirilecek. Bu kapılar tamamlandığında anahtar türü değişecek; ürün mantığı ve public API sözleşmeleri aynı kalacak.

## Yakında: domain ve Riot production başvurusu

- [x] Domain satın alındı.
- [ ] Domaini kontrol ettiğin DNS hesabını ve registrar kurtarma yöntemini güvenli hale getir; MFA aç.
- [ ] Riot ürün kaydında domaini doğrula.
- [ ] Başvuru materyaline İngilizce ve Türkçe ekran görüntüleri, ürün açıklaması, veri akışı, queue `420` kapsamı, saklama/silme yaklaşımı ve özellik envanterini ekle.
- [ ] Production API key başvurusunu gönder.
- [ ] Başvuru sonucunu ve Riot tarafından incelenen özellik listesini `docs/IMPLEMENTATION_STATUS.md` için tarih ve referans numarasıyla kaydet; gizli yazışma içeriğini veya anahtarı repoya koyma.

Public gerçek-veri sürümü production key onayı olmadan açılmayacaktır. Doğrulama: **2026-07-16**. Sınıflandırma: **confirmed / public-launch gate**. Yeniden doğrulama: production başvurusu gönderilmeden ve her public sürümden hemen önce. Resmî kaynak: [Riot Developer Portal key guidance](https://developer.riotgames.com/docs/portal).

## Altyapı hesapları

Her sağlayıcıda MFA, ayrı production/development projeleri, en az yetki ve faturalama uyarıları kullan.

### Vercel

- [ ] Domaini Vercel projesine bağla; şimdilik public deployment oluşturmak zorunda değilsin.
- [ ] Preview ve production environment değişkenlerini ayır.
- [ ] Web projesine hiçbir server-side Riot, database, Redis, storage veya AI anahtarı ekleme; yalnızca gerekli server runtime değişkenlerini kullan.

### Supabase

- [ ] Geliştirme ve production için ayrı PostgreSQL projeleri oluştur.
- [ ] Private object-storage bucket'ları oluştur: `riot-raw` ve `account-exports`.
- [ ] Bucket'ları public yapma; service-role anahtarını yalnızca API/worker secret store'unda sakla.
- [ ] Point-in-time recovery/backup, bağlantı havuzu ve veri bölgesi seçeneklerini kaydet.

### Railway

- [ ] Ayrı API ve worker servisleri oluştur.
- [ ] Managed Redis oluştur veya onaylı başka bir Redis sağlayıcısı seç.
- [ ] Development/staging ve production ortamlarını ayır.
- [ ] Health check, restart policy, deploy concurrency ve harcama uyarılarını yapılandır.

### Sentry ve PostHog

- [ ] Ayrı development ve production projeleri oluştur.
- [ ] PUUID, Riot ID, e-posta, cookie, authorization header, API key, raw Riot payload ve URL query değerlerini toplamayan redaction kurallarını etkinleştir.
- [ ] Session replay'i varsayılan kapalı tut; açmadan önce privacy incelemesi yap.

### Transactional email

- [ ] Resend veya eşdeğer sağlayıcı hesabı oluştur.
- [ ] Gönderici domaininde SPF, DKIM ve DMARC yapılandır.
- [ ] Magic-link gönderen adresini doğrula.
- [ ] Development ve production anahtarlarını ayır.

## Anahtar ve secret yönetimi

- [ ] Restricted Riot identifiers için en az bir 32-byte AES-256-GCM anahtarı oluştur ve sürüm numarası ata.
- [ ] Lookup işlemleri için ayrı, kalıcı ve yüksek entropili HMAC anahtarı oluştur.
- [ ] Eski şifreleme anahtarlarını rotasyon süresince decrypt-only tut; HMAC anahtarını plansız değiştirme çünkü lookup sürekliliğini bozar.
- [ ] Anahtarları KMS veya sağlayıcı secret store'unda sakla; repoya, Notion/Slack mesajına veya bu dosyaya yazma.
- [ ] Secret rotasyon sahibi, takvimi ve acil iptal prosedürünü belirle.

## Hukuk, gizlilik ve Riot uyumu

- [ ] Terms of Service için şirket/kişi adı, yargı alanı ve destek adresini belirle.
- [ ] Privacy Policy için veri sorumlusu iletişimi, silme/export kanalı ve saklama sürelerini doğrula.
- [ ] `privacy@<domain>` veya eşdeğer bir silme iletişim adresi oluştur.
- [ ] Riot non-endorsement metnini footer ve legal sayfalarda koru.
- [ ] Monetizasyonu Riot ürün kaydı/onayı ve anlamlı ücretsiz katman incelemesi tamamlanana kadar kapalı tut.

Riot politikası, ürün kaydı, görünür non-endorsement bildirimi ve veri/ürün uyumu gerektirir. Doğrulama: **2026-07-16**. Sınıflandırma: **confirmed / compliance gate**. Yeniden doğrulama: legal metin, monetizasyon, veri kullanımı veya Riot politikası değiştiğinde. Resmî kaynaklar: [Riot General Policies](https://developer.riotgames.com/policies/general), [Riot API Terms](https://developer.riotgames.com/terms).

## Daha sonraki onaylar

- [ ] Riot Sign On başvurusunu production uygulama onayından sonra yap; RSO onayından önce saved player ilişkisini Riot-account ownership olarak sunma.
- [ ] Native companion geliştirmeden ve dağıtmadan önce Live Client özellik envanterini Riot'a yeniden gönder.
- [ ] Ücretli özellikleri açmadan önce Riot ürün/monetizasyon incelemesini tamamla.
- [ ] Windows code-signing sertifikası edin.
- [ ] Performance Score için bağımsız istatistik ve insan değerlendirmesi ayarla.
- [ ] Ayrı analytics store kararını ancak en az iki aylık PostgreSQL ölçümleri toplandıktan sonra değerlendir.

RSO ayrı bir onay kapısıdır. Doğrulama: **2026-07-16**. Sınıflandırma: **confirmed / ownership gate**. Yeniden doğrulama: RSO başvurusu öncesinde ve Riot hesap sahipliği özelliği değiştiğinde. Resmî kaynak: [Riot RSO guidance](https://developer.riotgames.com/docs/faqs).

## Codex'e aktarılacak bilgiler

Secret göndermeden yalnızca aşağıdakileri paylaş:

- Domain adı ve hangi ortam için kullanılacağı.
- Seçilen sağlayıcıların adları ve hazır/bekliyor durumu.
- Riot başvurusunun gönderildi/onaylandı/reddedildi durumu ve tarih.
- Kullanmak istediğin yerel PostgreSQL/Redis portları; parola veya bağlantı dizesi değil.
- Legal sayfalarda kullanılacak kamuya açık işletme ve destek bilgileri.
