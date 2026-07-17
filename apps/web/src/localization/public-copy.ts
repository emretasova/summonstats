import type { Locale } from "@summonstats/contracts";

type PublicDictionary = {
  common: {
    overview: string;
    viewAll: string;
    unavailable: string;
    demoOnly: string;
    officialRank: string;
    sample: string;
    confidence: string;
    source: string;
    method: string;
    limitations: string;
    patch: string;
    role: string;
    region: string;
    updated: string;
    back: string;
    freshness: string;
  };
  home: {
    eyebrow: string;
    title: string;
    description: string;
    proof: string;
    pillars: readonly [string, string, string];
    pillarCopy: readonly [string, string, string];
    trustTitle: string;
    trustCopy: string;
    finalTitle: string;
  };
  player: {
    title: string;
    recentMatches: string;
    history: string;
    unsupportedTitle: string;
    unsupportedCopy: string;
    scoreNotice: string;
  };
  match: {
    title: string;
    teams: string;
    build: string;
    runes: string;
    findings: string;
    timelineGate: string;
    evidence: string;
  };
  champions: {
    directoryTitle: string;
    directoryCopy: string;
    search: string;
    chooseRole: string;
    metrics: string;
    buildGate: string;
  };
  matchups: {
    finderTitle: string;
    finderCopy: string;
    ownChampion: string;
    opponent: string;
    open: string;
    statistics: string;
    editorial: string;
    editorialEmpty: string;
    causalNotice: string;
  };
  specialists: {
    boardTitle: string;
    boardCopy: string;
    profileTitle: string;
    scoreNotice: string;
    breakdownGate: string;
  };
  trust: {
    methodologyTitle: string;
    methodologyCopy: string;
    sources: string;
    freshness: string;
    scores: string;
    findings: string;
    ai: string;
    legalDraft: string;
    terms: string;
    privacy: string;
    deletion: string;
    accessibility: string;
  };
  system: {
    notFound: string;
    error: string;
    retry: string;
    loading: string;
    safeCode: string;
  };
};

const en: PublicDictionary = {
  common: {
    overview: "Overview",
    viewAll: "View all",
    unavailable: "Not available with the current data contract",
    demoOnly: "Fictional demo data",
    officialRank: "Official rank",
    sample: "Sample",
    confidence: "Confidence",
    source: "Source",
    method: "Method",
    limitations: "Limitations",
    patch: "Patch",
    role: "Role",
    region: "Region",
    updated: "Updated",
    back: "Back",
    freshness: "Freshness",
  },
  home: {
    eyebrow: "RANKED INTELLIGENCE, WITHOUT THE GUESSWORK",
    title: "Read the game behind the result.",
    description:
      "Role-aware player tracking, specialist discovery and evidence-first match review built around observable Riot data.",
    proof:
      "Every derived result keeps its sample, confidence, method and limitations visible.",
    pillars: ["Player analytics", "Matchup context", "Specialist discovery"],
    pillarCopy: [
      "Follow ranked results and deterministic evidence without hidden-MMR claims.",
      "Compare role-specific cohorts without turning correlation into causation.",
      "Find observable champion specialization, never a general-skill ladder.",
    ],
    trustTitle: "Method before marketing",
    trustCopy:
      "Riot facts, SummonStats calculations and editorial text are labeled separately.",
    finalTitle: "Start with a Riot ID and region.",
  },
  player: {
    title: "Player profile",
    recentMatches: "Recent Ranked Solo/Duo matches",
    history: "Open full match history",
    unsupportedTitle: "Additional player intelligence is gated",
    unsupportedCopy:
      "Mastery, champion-role trends and player build aggregates will appear only after their public contracts exist.",
    scoreNotice:
      "Specialist Score measures observable champion specialization. It is not MMR, Elo or general skill.",
  },
  match: {
    title: "Match review",
    teams: "Participants by team",
    build: "Observed purchase path",
    runes: "Observed perks",
    findings: "Deterministic findings",
    timelineGate: "Objective and economy timeline is not contracted yet.",
    evidence: "Evidence",
  },
  champions: {
    directoryTitle: "Champion directory",
    directoryCopy:
      "Pinned official Data Dragon assets with locale-aware names and controlled fallbacks.",
    search: "Search champions",
    chooseRole: "Choose a supported role",
    metrics: "Role-specific statistics",
    buildGate: "Build and rune archetypes require a separate public contract.",
  },
  matchups: {
    finderTitle: "Matchup finder",
    finderCopy: "Choose two allowlisted champions and a supported role.",
    ownChampion: "Your champion",
    opponent: "Opponent",
    open: "Open matchup",
    statistics: "Statistical observations",
    editorial: "Editorial guidance",
    editorialEmpty: "No reviewed editorial source is attached to this matchup.",
    causalNotice:
      "Observed paths describe cohorts; they do not prove an item or rune caused a win.",
  },
  specialists: {
    boardTitle: "Specialist Index",
    boardCopy:
      "Observable champion commitment, adjusted results, consistency and activity. This is not a skill ladder.",
    profileTitle: "Specialist profile",
    scoreNotice:
      "Official rank is context only and remains separate from the specialization score.",
    breakdownGate:
      "Player-specific score component breakdown is not available in the current contract.",
  },
  trust: {
    methodologyTitle: "Methodology and data boundaries",
    methodologyCopy:
      "See how sources, freshness, cohort statistics, findings and AI explanations are separated.",
    sources: "Data sources",
    freshness: "Freshness states",
    scores: "Score methods",
    findings: "Deterministic findings",
    ai: "AI boundary",
    legalDraft: "Draft pending owner/legal review",
    terms: "Terms",
    privacy: "Privacy",
    deletion: "Data deletion",
    accessibility: "Accessibility",
  },
  system: {
    notFound: "We could not find that SummonStats page.",
    error: "This surface could not be rendered safely.",
    retry: "Try again",
    loading: "Loading the requested analytics surface…",
    safeCode: "Safe error code",
  },
};

const tr = {
  common: {
    overview: "Genel bakış",
    viewAll: "Tümünü gör",
    unavailable: "Mevcut veri sözleşmesiyle kullanılamıyor",
    demoOnly: "Kurgusal demo verisi",
    officialRank: "Resmî derece",
    sample: "Örneklem",
    confidence: "Güven",
    source: "Kaynak",
    method: "Yöntem",
    limitations: "Sınırlamalar",
    patch: "Yama",
    role: "Rol",
    region: "Bölge",
    updated: "Güncelleme",
    back: "Geri",
    freshness: "Güncellik",
  },
  home: {
    eyebrow: "TAHMİNSİZ, KANITA DAYALI DERECELİ ANALİZ",
    title: "Sonucun arkasındaki oyunu oku.",
    description:
      "Gözlemlenebilir Riot verileri üzerine kurulu rol odaklı oyuncu takibi, uzman keşfi ve kanıt temelli maç incelemesi.",
    proof:
      "Her türetilmiş sonuç örneklemini, güvenini, yöntemini ve sınırlarını gösterir.",
    pillars: ["Oyuncu analizi", "Eşleşme bağlamı", "Uzman keşfi"],
    pillarCopy: [
      "Gizli MMR iddiası olmadan dereceli sonuçları ve deterministik kanıtları takip et.",
      "Korelasyonu nedensellik gibi göstermeden rol bazlı kohortları karşılaştır.",
      "Genel beceri sıralaması değil, gözlemlenebilir şampiyon uzmanlığını keşfet.",
    ],
    trustTitle: "Pazarlamadan önce yöntem",
    trustCopy:
      "Riot gerçekleri, SummonStats hesapları ve editoryal metinler ayrı etiketlenir.",
    finalTitle: "Riot ID ve bölgeyle başla.",
  },
  player: {
    title: "Oyuncu profili",
    recentMatches: "Son Dereceli Tek/Çift maçları",
    history: "Tüm maç geçmişini aç",
    unsupportedTitle: "Ek oyuncu analizi kapalı",
    unsupportedCopy:
      "Ustalık, şampiyon-rol eğilimleri ve oyuncu build istatistikleri yalnız public sözleşmeleri oluştuğunda gösterilecek.",
    scoreNotice:
      "Uzmanlık Skoru gözlemlenebilir şampiyon uzmanlığını ölçer; MMR, Elo veya genel beceri değildir.",
  },
  match: {
    title: "Maç incelemesi",
    teams: "Takımlara göre katılımcılar",
    build: "Gözlemlenen satın alma yolu",
    runes: "Gözlemlenen rünler",
    findings: "Deterministik bulgular",
    timelineGate: "Hedef ve ekonomi zaman çizelgesi henüz sözleşmede yok.",
    evidence: "Kanıt",
  },
  champions: {
    directoryTitle: "Şampiyon dizini",
    directoryCopy:
      "Sabitlenmiş resmî Data Dragon varlıkları, yerelleştirilmiş adlar ve kontrollü fallback.",
    search: "Şampiyon ara",
    chooseRole: "Desteklenen bir rol seç",
    metrics: "Rol bazlı istatistikler",
    buildGate: "Build ve rün arketipleri ayrı bir public sözleşme gerektirir.",
  },
  matchups: {
    finderTitle: "Eşleşme bulucu",
    finderCopy: "İzinli iki şampiyon ve desteklenen bir rol seç.",
    ownChampion: "Şampiyonun",
    opponent: "Rakip",
    open: "Eşleşmeyi aç",
    statistics: "İstatistiksel gözlemler",
    editorial: "Editoryal rehber",
    editorialEmpty: "Bu eşleşmeye bağlı incelenmiş editoryal kaynak yok.",
    causalNotice:
      "Gözlemlenen yollar kohortları betimler; bir eşya veya rünün galibiyete neden olduğunu kanıtlamaz.",
  },
  specialists: {
    boardTitle: "Uzmanlık Endeksi",
    boardCopy:
      "Gözlemlenebilir şampiyon bağlılığı, düzeltilmiş sonuçlar, tutarlılık ve aktivite. Bu bir beceri sıralaması değildir.",
    profileTitle: "Uzman profili",
    scoreNotice:
      "Resmî derece yalnız bağlamdır ve uzmanlık skorundan ayrı kalır.",
    breakdownGate:
      "Oyuncuya özel skor bileşeni dökümü mevcut sözleşmede bulunmuyor.",
  },
  trust: {
    methodologyTitle: "Metodoloji ve veri sınırları",
    methodologyCopy:
      "Kaynakların, güncelliğin, kohort istatistiklerinin, bulguların ve AI açıklamalarının nasıl ayrıldığını incele.",
    sources: "Veri kaynakları",
    freshness: "Güncellik durumları",
    scores: "Skor yöntemleri",
    findings: "Deterministik bulgular",
    ai: "AI sınırı",
    legalDraft: "Sahip/hukuk incelemesi bekleyen taslak",
    terms: "Koşullar",
    privacy: "Gizlilik",
    deletion: "Veri silme",
    accessibility: "Erişilebilirlik",
  },
  system: {
    notFound: "Bu SummonStats sayfasını bulamadık.",
    error: "Bu yüzey güvenli biçimde görüntülenemedi.",
    retry: "Tekrar dene",
    loading: "İstenen analiz yüzeyi yükleniyor…",
    safeCode: "Güvenli hata kodu",
  },
} as const satisfies PublicDictionary;

export function getPublicCopy(locale: Locale): PublicDictionary {
  return locale === "tr" ? tr : en;
}

const roleLabels = {
  en: {
    top: "Top",
    jungle: "Jungle",
    middle: "Middle",
    bottom: "Bottom",
    support: "Support",
    utility: "Support",
  },
  tr: {
    top: "Üst koridor",
    jungle: "Orman",
    middle: "Orta koridor",
    bottom: "Alt koridor",
    support: "Destek",
    utility: "Destek",
  },
} as const;

export function formatRole(locale: Locale, role: string): string {
  const normalized = role.trim().toLowerCase();
  return (
    roleLabels[locale][normalized as keyof (typeof roleLabels)[Locale]] ?? role
  );
}

const confidenceLabels = {
  en: { high: "High", medium: "Medium", low: "Low" },
  tr: { high: "Yüksek", medium: "Orta", low: "Düşük" },
} as const;

export function formatConfidence(
  locale: Locale,
  confidence: "high" | "medium" | "low",
): string {
  return confidenceLabels[locale][confidence];
}

const sourceLabels = {
  en: {
    riot_fact: "Riot fact",
    derived: "SummonStats calculation",
    editorial: "Editorial",
  },
  tr: {
    riot_fact: "Riot gerçeği",
    derived: "SummonStats hesabı",
    editorial: "Editoryal",
  },
} as const;

export function formatSource(
  locale: Locale,
  source: "riot_fact" | "derived" | "editorial",
): string {
  return sourceLabels[locale][source];
}

export type { PublicDictionary };
