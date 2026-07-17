import type {
  CompanionIntent,
  CompanionLocale,
} from "@summonstats/companion-core";

const copy = {
  en: {
    title: "Review fixture",
    locale: "Language",
    reviewTitle: "Riot review fixture",
    review:
      "No Game Client access, relay, pairing, overlay, Tauri bridge, or network connection is active.",
    stateEyebrow: "Approved self state",
    stateTitle: "Local snapshot",
    fixture: "Fixture only",
    health: "Own health",
    gold: "Own gold",
    level: "Level",
    time: "Game time",
    conditions: "Self/team conditions",
    optionsEyebrow: "Player keeps control",
    optionsTitle: "Available alternatives",
    empty:
      "No option is shown until the approved self-state evidence is sufficient.",
    footer:
      "This review surface is not endorsed by Riot Games and cannot connect to League of Legends.",
    conditionsMap: {
      even: "Even",
      ahead: "Ahead",
      behind: "Behind",
      recall_window: "Recall window",
    },
    intent: { safe: "Safe", tempo: "Tempo", aggressive: "Aggressive" },
    titleKeys: {
      "companion.options.createSpace": "Create space",
      "companion.options.shortSafeWindow": "Use a short safe window",
      "companion.options.takeRecallWindow": "Take the recall window",
      "companion.options.finishShortCycle": "Finish a short cycle",
      "companion.options.protectLead": "Protect the current lead",
      "companion.options.buildTempo": "Build tempo",
      "companion.options.acceptHigherRisk": "Accept a higher-risk line",
    },
    limitation: "Self-state evidence only; you choose the action.",
  },
  tr: {
    title: "İnceleme prototipi",
    locale: "Dil",
    reviewTitle: "Riot inceleme prototipi",
    review:
      "Game Client erişimi, relay, eşleştirme, overlay, Tauri köprüsü veya ağ bağlantısı etkin değildir.",
    stateEyebrow: "Onay kapsamındaki öz durum",
    stateTitle: "Yerel anlık durum",
    fixture: "Yalnızca fixture",
    health: "Kendi canın",
    gold: "Kendi altının",
    level: "Seviye",
    time: "Oyun süresi",
    conditions: "Kendi/takım koşulları",
    optionsEyebrow: "Karar oyuncuda kalır",
    optionsTitle: "Mevcut alternatifler",
    empty: "Onaylı öz durum kanıtı yeterli olmadan seçenek gösterilmez.",
    footer:
      "Bu inceleme yüzeyi Riot Games tarafından desteklenmez ve League of Legends'a bağlanamaz.",
    conditionsMap: {
      even: "Dengede",
      ahead: "Önde",
      behind: "Geride",
      recall_window: "Üs dönüş aralığı",
    },
    intent: { safe: "Güvenli", tempo: "Tempo", aggressive: "Agresif" },
    titleKeys: {
      "companion.options.createSpace": "Alan oluştur",
      "companion.options.shortSafeWindow": "Kısa güvenli aralığı kullan",
      "companion.options.takeRecallWindow": "Üs dönüş aralığını kullan",
      "companion.options.finishShortCycle": "Kısa döngüyü tamamla",
      "companion.options.protectLead": "Mevcut avantajı koru",
      "companion.options.buildTempo": "Tempo oluştur",
      "companion.options.acceptHigherRisk":
        "Daha riskli bir seçenek değerlendir",
    },
    limitation: "Yalnızca öz durum kanıtı; eylemi sen seçersin.",
  },
} as const;

export function companionCopy(locale: CompanionLocale) {
  return copy[locale];
}

export function intentLabel(locale: CompanionLocale, intent: CompanionIntent) {
  return copy[locale].intent[intent];
}
