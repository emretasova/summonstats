export const riotOwnershipCapability = {
  state: "disabled_pending_riot_approval",
  ownershipClaimsAllowed: false,
  providerConfigured: false,
} as const;

export function assertRsoOwnershipUnavailable(): never {
  throw new Error(
    "Riot ownership linking is disabled pending explicit RSO approval.",
  );
}
