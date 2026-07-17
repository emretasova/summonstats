import type { Locale } from "@summonstats/contracts";

export const locales: Locale[] = ["en", "tr"];

export const copy = {
  en: {
    demo: "DEMO DATA · RIOT API NOT CONNECTED",
    nav: {
      home: "Overview",
      champions: "Champions",
      specialists: "Specialists",
      methodology: "Methodology",
      account: "Account",
    },
    home: {
      eyebrow: "RANKED INTELLIGENCE, WITHOUT THE GUESSWORK",
      title: "Read the game behind the result.",
      description:
        "Role-aware player tracking, specialist discovery and evidence-first match review—built around observable Riot data.",
      searchLabel: "Find a ranked player",
      searchHint:
        "Region is required until Riot supports League active-shard lookup.",
      gameName: "GameName#TagLine",
      action: "Analyze player",
      proof:
        "Every calculation shows its sample, patch window, confidence and limits.",
      specialistTitle: "Specialists setting the pace",
      specialistDescription:
        "Champion commitment, adjusted results and recent activity—not hidden MMR.",
      matchupTitle: "Plan the lane with evidence",
      matchupDescription:
        "Role-specific matchups separate statistics from human-authored strategy.",
      reviewTitle: "A review you can audit",
      reviewDescription:
        "Deterministic findings cite the exact match evidence that produced them.",
    },
    labels: {
      officialRank: "Official rank",
      recentForm: "Recent form",
      championShare: "Champion share",
      role: "Primary role",
      matches: "matches",
      confidence: "confidence",
      sample: "sample",
      patch: "Patch",
      source: "Source",
      methodology: "Methodology",
      limitations: "Limitations",
      adjustedWinRate: "Adjusted win rate",
      score: "Specialist Score",
      latestMatch: "Latest match",
      evidence: "Evidence",
      finding: "Deterministic finding",
    },
    legal: {
      title: "Data and product notice",
      body: "This prototype uses isolated fictional fixtures. It does not call Riot APIs and must not be interpreted as a live player lookup.",
      riot: "SummonStats is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.",
    },
    account: {
      eyebrow: "PRIVATE APPLICATION ACCOUNT",
      title: "Your SummonStats account",
      description:
        "Manage private preferences, saved public analytics and privacy requests. Saving a player never proves Riot account ownership.",
      unavailableTitle: "Account services are not enabled",
      unavailableBody:
        "This build has no configured account backend or transactional email. No fictional account data is shown.",
      misconfiguredTitle: "Account configuration needs attention",
      misconfiguredBody:
        "The server rejected its account configuration. Sign-in and private data remain unavailable.",
      loading: "Loading your private account…",
      signedOutTitle: "Sign in to continue",
      signedOutBody:
        "Use an email magic link when account services are enabled. Riot Sign On is not available.",
      signIn: "Sign in with email",
      preferences: "Preferences",
      savedPlayers: "Saved players",
      savedMatchups: "Saved matchups",
      devices: "Connected devices",
      devicesDescription:
        "Companion devices appear here only after secure pairing is available.",
      noDevices: "No active connected devices.",
      personalAnalysis: "Private performance review",
      personalAnalysisDescription:
        "Deterministic category scores, evidence coverage, weekly trends and your goals. This is not MMR or a general skill rating.",
      analysisOwnershipRequired:
        "Verified Riot ownership is required. This remains unavailable until Riot Sign On is separately approved and configured.",
      analysisAwaitingBenchmarks:
        "Your account is verified, but no score is shown until every required benchmark cohort has at least 500 effective samples.",
      analysisEmpty: "No private analysis report is available yet.",
      latestScore: "Latest private score",
      scoreSuppressed: "Score withheld",
      evidenceCount: "evidence points",
      minimumSample: "minimum cohort sample",
      weeklyReview: "Weekly review",
      improvementGoals: "Improvement goals",
      noGoals: "No active improvement goal.",
      noWeeklyReview: "No weekly review is available yet.",
      goalCategory: "Goal category",
      goalDirection: "Direction",
      targetValue: "Target value",
      windowMatches: "Window",
      minimumSnapshots: "Minimum snapshots",
      createGoal: "Create private goal",
      pauseGoal: "Pause",
      resumeGoal: "Resume",
      archiveGoal: "Archive",
      atLeast: "At least",
      atMost: "At most",
      currentValue: "Current rolling value",
      coveredMatches: "covered matches",
      reports: "reports",
      recentFindings: "Recent deterministic findings",
      noFindings: "No eligible finding is available.",
      findingConfidence: "Evidence confidence",
      aiExplanations: "Grounded explanations",
      aiExplanationsDescription:
        "AI may restate only the selected validated findings. Evidence remains primary, and deterministic text is used whenever generation is unavailable or invalid.",
      generateExplanation: "Explain selected findings",
      noExplanations: "No grounded explanation has been requested.",
      explanationQueued: "Explanation queued",
      explanationProcessing: "Explanation is being validated",
      explanationGenerated: "Validated generated explanation",
      explanationFallback: "Deterministic fallback explanation",
      explanationFailed: "Explanation could not be produced safely",
      explanationEvidenceFirst: "Source findings",
      lastSeen: "Last seen",
      neverSeen: "Never connected",
      revokeDevice: "Revoke device",
      signOut: "Sign out",
      privacy: "Privacy controls",
      locale: "Language",
      timezone: "Timezone",
      analyticsConsent: "Allow privacy-conscious product analytics",
      productEmailConsent: "Allow product emails",
      savePreferences: "Save preferences",
      playerId: "Opaque player ID",
      relationship: "Relationship",
      savePlayer: "Save player",
      noSavedPlayers: "No saved players.",
      championId: "Champion ID",
      opponentChampionId: "Opponent champion ID",
      role: "Role",
      saveMatchup: "Save matchup",
      noSavedMatchups: "No saved matchups.",
      remove: "Remove",
      requestExport: "Request data export",
      requestDeletion: "Request account deletion",
      deleteWarning:
        "Deletion immediately revokes sessions and devices. The purge continues asynchronously.",
      deleteConfirm:
        "Request account deletion and immediately revoke your sessions and devices?",
      riotOwnershipDisabled:
        "Riot account ownership is disabled pending separate Riot approval.",
      saved: "Saved",
      followed: "Followed",
      success: "Your change was accepted.",
      rateLimited: "Too many changes. Try again in {seconds} seconds.",
      error: "The account request could not be completed.",
    },
  },
  tr: {
    demo: "DEMO VERİ · RIOT API BAĞLANTISI YOK",
    nav: {
      home: "Genel Bakış",
      champions: "Şampiyonlar",
      specialists: "Uzmanlar",
      methodology: "Metodoloji",
      account: "Hesap",
    },
    home: {
      eyebrow: "TAHMİNSİZ, KANITA DAYALI DERECELİ ANALİZ",
      title: "Sonucun arkasındaki oyunu oku.",
      description:
        "Gözlemlenebilir Riot verileri üzerine kurulu rol odaklı oyuncu takibi, uzman keşfi ve kanıt temelli maç incelemesi.",
      searchLabel: "Dereceli oyuncu bul",
      searchHint:
        "Riot, League active-shard desteği sunana kadar bölge seçimi zorunludur.",
      gameName: "GameName#TagLine",
      action: "Oyuncuyu analiz et",
      proof:
        "Her hesaplama örneklemini, yama aralığını, güvenini ve sınırlarını gösterir.",
      specialistTitle: "Tempoyu belirleyen uzmanlar",
      specialistDescription:
        "Gizli MMR değil; şampiyon bağlılığı, düzeltilmiş sonuçlar ve güncel aktivite.",
      matchupTitle: "Koridoru kanıtla planla",
      matchupDescription:
        "Rol bazlı eşleşmeler istatistik ile insan yazımı stratejiyi ayırır.",
      reviewTitle: "Denetlenebilir maç incelemesi",
      reviewDescription:
        "Deterministik bulgular, onları oluşturan maç kanıtını açıkça gösterir.",
    },
    labels: {
      officialRank: "Resmî derece",
      recentForm: "Son form",
      championShare: "Şampiyon oranı",
      role: "Ana rol",
      matches: "maç",
      confidence: "güven",
      sample: "örneklem",
      patch: "Yama",
      source: "Kaynak",
      methodology: "Metodoloji",
      limitations: "Sınırlamalar",
      adjustedWinRate: "Düzeltilmiş kazanma oranı",
      score: "Uzmanlık Skoru",
      latestMatch: "Son maç",
      evidence: "Kanıt",
      finding: "Deterministik bulgu",
    },
    legal: {
      title: "Veri ve ürün bildirimi",
      body: "Bu prototip izole kurgusal demo verileri kullanır. Riot API çağrısı yapmaz ve canlı oyuncu sorgusu olarak yorumlanmamalıdır.",
      riot: "SummonStats, Riot Games tarafından desteklenmemektedir ve Riot Games'in ya da Riot Games ürünlerinin üretimi veya yönetiminde resmî olarak yer alan herhangi bir kişinin görüşlerini yansıtmaz. Riot Games ve ilişkili tüm özellikler Riot Games, Inc.'in ticari markaları veya tescilli ticari markalarıdır.",
    },
    account: {
      eyebrow: "ÖZEL UYGULAMA HESABI",
      title: "SummonStats hesabın",
      description:
        "Özel tercihlerini, kaydettiğin herkese açık analizleri ve gizlilik taleplerini yönet. Bir oyuncuyu kaydetmek Riot hesabı sahipliğini kanıtlamaz.",
      unavailableTitle: "Hesap servisleri etkin değil",
      unavailableBody:
        "Bu yapıda hesap backend'i veya işlem e-postası yapılandırılmadı. Kurgusal hesap verisi gösterilmez.",
      misconfiguredTitle: "Hesap yapılandırması düzeltilmeli",
      misconfiguredBody:
        "Sunucu hesap yapılandırmasını reddetti. Giriş ve özel veriler kullanılamaz durumda kalır.",
      loading: "Özel hesabın yükleniyor…",
      signedOutTitle: "Devam etmek için giriş yap",
      signedOutBody:
        "Hesap servisleri etkinleştirildiğinde e-posta sihirli bağlantısını kullan. Riot Sign On mevcut değildir.",
      signIn: "E-posta ile giriş yap",
      preferences: "Tercihler",
      savedPlayers: "Kaydedilen oyuncular",
      savedMatchups: "Kaydedilen eşleşmeler",
      devices: "Bağlı cihazlar",
      devicesDescription:
        "Yardımcı uygulama cihazları yalnızca güvenli eşleştirme kullanıma açıldıktan sonra burada görünür.",
      noDevices: "Etkin bağlı cihaz yok.",
      personalAnalysis: "Özel performans incelemesi",
      personalAnalysisDescription:
        "Deterministik kategori skorları, kanıt kapsamı, haftalık eğilimler ve hedeflerin. Bu, MMR veya genel beceri derecesi değildir.",
      analysisOwnershipRequired:
        "Doğrulanmış Riot hesabı sahipliği gerekir. Riot Sign On ayrıca onaylanıp yapılandırılana kadar bu alan kullanılamaz.",
      analysisAwaitingBenchmarks:
        "Hesabın doğrulandı; ancak gerekli her benchmark kohortu en az 500 etkin örnekleme ulaşmadan skor gösterilmez.",
      analysisEmpty: "Henüz özel analiz raporu yok.",
      latestScore: "Son özel skor",
      scoreSuppressed: "Skor gösterilmedi",
      evidenceCount: "kanıt noktası",
      minimumSample: "asgari kohort örneklemi",
      weeklyReview: "Haftalık inceleme",
      improvementGoals: "Gelişim hedefleri",
      noGoals: "Etkin gelişim hedefi yok.",
      noWeeklyReview: "Henüz haftalık inceleme yok.",
      goalCategory: "Hedef kategorisi",
      goalDirection: "Yön",
      targetValue: "Hedef değer",
      windowMatches: "Pencere",
      minimumSnapshots: "Asgari anlık görüntü",
      createGoal: "Özel hedef oluştur",
      pauseGoal: "Duraklat",
      resumeGoal: "Sürdür",
      archiveGoal: "Arşivle",
      atLeast: "En az",
      atMost: "En fazla",
      currentValue: "Güncel hareketli değer",
      coveredMatches: "kapsanan maç",
      reports: "rapor",
      recentFindings: "Son deterministik bulgular",
      noFindings: "Uygun bulgu yok.",
      findingConfidence: "Kanıt güveni",
      aiExplanations: "Kanıta bağlı açıklamalar",
      aiExplanationsDescription:
        "Yapay zekâ yalnızca seçilen doğrulanmış bulguları yeniden ifade edebilir. Kanıt birincil kalır; üretim kullanılamadığında veya geçersiz olduğunda deterministik metin gösterilir.",
      generateExplanation: "Seçili bulguları açıkla",
      noExplanations: "Henüz kanıta bağlı açıklama istenmedi.",
      explanationQueued: "Açıklama kuyruğa alındı",
      explanationProcessing: "Açıklama doğrulanıyor",
      explanationGenerated: "Doğrulanmış üretilen açıklama",
      explanationFallback: "Deterministik yedek açıklama",
      explanationFailed: "Açıklama güvenli biçimde üretilemedi",
      explanationEvidenceFirst: "Kaynak bulgular",
      lastSeen: "Son görülme",
      neverSeen: "Hiç bağlanmadı",
      revokeDevice: "Cihazı iptal et",
      signOut: "Oturumu kapat",
      privacy: "Gizlilik kontrolleri",
      locale: "Dil",
      timezone: "Saat dilimi",
      analyticsConsent: "Gizlilik odaklı ürün analitiğine izin ver",
      productEmailConsent: "Ürün e-postalarına izin ver",
      savePreferences: "Tercihleri kaydet",
      playerId: "Opak oyuncu kimliği",
      relationship: "İlişki",
      savePlayer: "Oyuncuyu kaydet",
      noSavedPlayers: "Kaydedilen oyuncu yok.",
      championId: "Şampiyon kimliği",
      opponentChampionId: "Rakip şampiyon kimliği",
      role: "Rol",
      saveMatchup: "Eşleşmeyi kaydet",
      noSavedMatchups: "Kaydedilen eşleşme yok.",
      remove: "Kaldır",
      requestExport: "Veri dışa aktarma talebi oluştur",
      requestDeletion: "Hesap silme talebi oluştur",
      deleteWarning:
        "Silme talebi oturumları ve cihazları hemen iptal eder. Temizleme işlemi eşzamansız devam eder.",
      deleteConfirm:
        "Hesap silme talebi oluşturulsun ve oturumların ile cihazların hemen iptal edilsin mi?",
      riotOwnershipDisabled:
        "Riot hesabı sahipliği, ayrı Riot onayı beklenirken devre dışıdır.",
      saved: "Kayıtlı",
      followed: "Takip ediliyor",
      success: "Değişikliğin kabul edildi.",
      rateLimited:
        "Çok fazla değişiklik yapıldı. {seconds} saniye sonra tekrar dene.",
      error: "Hesap talebi tamamlanamadı.",
    },
  },
} as const;

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function getCopy(locale: Locale) {
  return copy[locale];
}

export type AccountCopy = (typeof copy)[Locale]["account"];
