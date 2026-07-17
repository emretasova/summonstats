import { describe, expect, it } from "vitest";

import { consumePairingTicket, createPairingTicket } from "./pairing";
import type { PairingCryptoPort } from "./types";

async function hash(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(`summonstats-pairing-v1:${value}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

const cryptoPort: PairingCryptoPort = {
  randomBytes: (length) =>
    Uint8Array.from({ length }, (_, index) => (index * 17) % 256),
  hashTicket: hash,
};

describe("companion pairing protocol", () => {
  it("creates a 128-bit, five-minute, hash-only record", async () => {
    const created = await createPairingTicket(
      cryptoPort,
      new Date("2026-07-16T12:00:00.000Z"),
    );
    expect(created.ticket).toHaveLength(22);
    expect(created.record.ticketHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(created.record).not.toHaveProperty("ticket");
    expect(created.record.expiresAt).toBe("2026-07-16T12:05:00.000Z");
  });

  it("consumes exactly once before expiry", async () => {
    const created = await createPairingTicket(
      cryptoPort,
      new Date("2026-07-16T12:00:00.000Z"),
    );
    const consumed = await consumePairingTicket({
      crypto: cryptoPort,
      record: created.record,
      ticket: created.ticket,
      now: new Date("2026-07-16T12:01:00.000Z"),
    });
    expect(consumed.consumedAt).toBe("2026-07-16T12:01:00.000Z");
    await expect(
      consumePairingTicket({
        crypto: cryptoPort,
        record: consumed,
        ticket: created.ticket,
        now: new Date("2026-07-16T12:01:01.000Z"),
      }),
    ).rejects.toThrow("pairing_ticket_consumed");
  });

  it("rejects wrong, expired, and insufficient entropy tickets", async () => {
    const created = await createPairingTicket(
      cryptoPort,
      new Date("2026-07-16T12:00:00.000Z"),
    );
    await expect(
      consumePairingTicket({
        crypto: cryptoPort,
        record: created.record,
        ticket: "wrong-ticket",
        now: new Date("2026-07-16T12:01:00.000Z"),
      }),
    ).rejects.toThrow("pairing_ticket_invalid");
    await expect(
      consumePairingTicket({
        crypto: cryptoPort,
        record: created.record,
        ticket: created.ticket,
        now: new Date("2026-07-16T12:05:00.000Z"),
      }),
    ).rejects.toThrow("pairing_ticket_expired");
    await expect(
      createPairingTicket(
        { ...cryptoPort, randomBytes: () => new Uint8Array(15) },
        new Date(),
      ),
    ).rejects.toThrow("invalid_pairing_entropy");
  });
});
