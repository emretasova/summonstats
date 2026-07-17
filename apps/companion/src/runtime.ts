export const COMPANION_REVIEW_MODE = "review_fixture" as const;

export function resolveCompanionReviewMode(value: string | undefined) {
  const mode = value?.trim() ?? COMPANION_REVIEW_MODE;
  if (mode !== COMPANION_REVIEW_MODE) {
    throw new Error("companion_live_mode_requires_riot_review");
  }
  return {
    mode: COMPANION_REVIEW_MODE,
    localGameClientEnabled: false,
    relayEnabled: false,
    pairingEnabled: false,
    tauriEnabled: false,
  } as const;
}
