const OPAQUE_PLAYER_ID_PATTERN = /^ply_[A-Za-z0-9_-]+$/;

export function parseFocusedPlayerId(
  value: string | string[] | undefined,
): string | undefined {
  if (typeof value !== "string" || !OPAQUE_PLAYER_ID_PATTERN.test(value)) {
    return undefined;
  }
  return value;
}

export function selectFocusedParticipant<T extends { playerId?: string }>(
  participants: readonly T[],
  focusedPlayerId?: string,
): T | undefined {
  if (focusedPlayerId) {
    const focused = participants.find(
      (participant) => participant.playerId === focusedPlayerId,
    );
    if (focused) return focused;
  }
  return participants[0];
}
