"use client";

import { BookmarkCheck, BookmarkPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import type { Locale } from "@summonstats/contracts";
import { roleForSavedMatchup } from "./save-public-item";

type SaveState =
  | "idle"
  | "pending"
  | "saved"
  | "signed_out"
  | "rate_limited"
  | "unavailable"
  | "error";

const copy = {
  en: {
    player: "Save player",
    matchup: "Save matchup",
    pending: "Saving…",
    saved: "Saved",
    signed_out: "Sign in to save this public analysis.",
    rate_limited: "Too many save requests. Try again later.",
    unavailable: "Account saving is not enabled in this environment.",
    error: "This item could not be saved safely.",
    signIn: "Sign in",
  },
  tr: {
    player: "Oyuncuyu kaydet",
    matchup: "Eşleşmeyi kaydet",
    pending: "Kaydediliyor…",
    saved: "Kaydedildi",
    signed_out: "Bu public analizi kaydetmek için giriş yap.",
    rate_limited: "Çok fazla kaydetme isteği. Daha sonra tekrar dene.",
    unavailable: "Bu ortamda hesap kaydetme özelliği etkin değil.",
    error: "Bu öğe güvenli biçimde kaydedilemedi.",
    signIn: "Giriş yap",
  },
} as const;

function stateForStatus(status: number): SaveState {
  if (status === 401) return "signed_out";
  if (status === 429) return "rate_limited";
  if (status === 503) return "unavailable";
  return "error";
}

function SaveAction({
  locale,
  kind,
  request,
}: {
  locale: Locale;
  kind: "player" | "matchup";
  request: () => Promise<Response>;
}) {
  const labels = copy[locale];
  const [state, setState] = useState<SaveState>("idle");

  async function save() {
    setState("pending");
    try {
      const response = await request();
      setState(response.ok ? "saved" : stateForStatus(response.status));
    } catch {
      setState("error");
    }
  }

  const message =
    state === "signed_out" ||
    state === "rate_limited" ||
    state === "unavailable" ||
    state === "error"
      ? labels[state]
      : "";
  return (
    <div className="ss-save-action">
      <button
        className="ss-button"
        type="button"
        disabled={state === "pending" || state === "saved"}
        aria-describedby={message ? `save-${kind}-status` : undefined}
        onClick={() => void save()}
      >
        {state === "saved" ? (
          <BookmarkCheck size={16} aria-hidden="true" />
        ) : (
          <BookmarkPlus size={16} aria-hidden="true" />
        )}
        {state === "pending"
          ? labels.pending
          : state === "saved"
            ? labels.saved
            : labels[kind]}
      </button>
      <span id={`save-${kind}-status`} role="status" aria-live="polite">
        {message}
        {state === "signed_out" ? (
          <Link href={`/${locale}/sign-in`}>{labels.signIn}</Link>
        ) : null}
      </span>
    </div>
  );
}

export function SavePlayerAction({
  locale,
  playerId,
}: {
  locale: Locale;
  playerId: string;
}) {
  return (
    <SaveAction
      locale={locale}
      kind="player"
      request={() =>
        fetch(`/api/account/saved-players/${encodeURIComponent(playerId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ relationship: "saved" }),
        })
      }
    />
  );
}

export function SaveMatchupAction({
  locale,
  championId,
  opponentChampionId,
  role,
}: {
  locale: Locale;
  championId: number;
  opponentChampionId: number;
  role: string;
}) {
  const savedRole = roleForSavedMatchup(role);
  if (!savedRole) return null;
  return (
    <SaveAction
      locale={locale}
      kind="matchup"
      request={() =>
        fetch("/api/account/saved-matchups", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            championId,
            opponentChampionId,
            role: savedRole,
          }),
        })
      }
    />
  );
}
