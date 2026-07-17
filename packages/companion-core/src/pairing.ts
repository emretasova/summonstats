import {
  COMPANION_PAIRING_VERSION,
  type CreatedPairingTicket,
  type PairingCryptoPort,
  type PairingTicketRecord,
} from "./types";

const PAIRING_TTL_MS = 5 * 60 * 1000;

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

function validateHash(value: string): void {
  if (!/^[a-f0-9]{64}$/u.test(value)) {
    throw new Error("invalid_pairing_hash");
  }
}

export async function createPairingTicket(
  crypto: PairingCryptoPort,
  now: Date,
): Promise<CreatedPairingTicket> {
  if (!Number.isFinite(now.getTime())) throw new Error("invalid_pairing_time");
  const bytes = crypto.randomBytes(16);
  if (bytes.length !== 16) throw new Error("invalid_pairing_entropy");
  const ticket = base64Url(bytes);
  const ticketHash = await crypto.hashTicket(ticket);
  validateHash(ticketHash);
  return {
    ticket,
    record: {
      version: COMPANION_PAIRING_VERSION,
      ticketHash,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + PAIRING_TTL_MS).toISOString(),
      consumedAt: null,
    },
  };
}

export async function consumePairingTicket(input: {
  crypto: Pick<PairingCryptoPort, "hashTicket">;
  record: {
    version: string;
    ticketHash: string;
    createdAt: string;
    expiresAt: string;
    consumedAt: string | null;
  };
  ticket: string;
  now: Date;
}): Promise<PairingTicketRecord> {
  if (input.record.version !== COMPANION_PAIRING_VERSION) {
    throw new Error("pairing_version_not_supported");
  }
  if (input.record.consumedAt) throw new Error("pairing_ticket_consumed");
  if (input.now.getTime() >= new Date(input.record.expiresAt).getTime()) {
    throw new Error("pairing_ticket_expired");
  }
  const candidate = await input.crypto.hashTicket(input.ticket);
  validateHash(candidate);
  if (candidate !== input.record.ticketHash) {
    throw new Error("pairing_ticket_invalid");
  }
  return {
    ...input.record,
    version: COMPANION_PAIRING_VERSION,
    consumedAt: input.now.toISOString(),
  };
}
