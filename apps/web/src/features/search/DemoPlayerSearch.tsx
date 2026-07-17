"use client";

import { ArrowRight, Globe2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import type { Locale } from "@summonstats/contracts";
import { getCopy } from "@/lib/i18n";
import { parseRiotId } from "./riot-id";

const platforms = [
  { value: "EUW1", en: "EU West", tr: "Batı Avrupa" },
  { value: "KR", en: "Korea", tr: "Kore" },
  { value: "TR1", en: "Türkiye", tr: "Türkiye" },
  { value: "NA1", en: "North America", tr: "Kuzey Amerika" },
] as const;

export function DemoPlayerSearch({
  locale,
  compact = false,
}: {
  locale: Locale;
  compact?: boolean;
}) {
  const copy = getCopy(locale);
  const router = useRouter();
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const [riotId, setRiotId] = useState("Atlas Seven#EUW");
  const [platform, setPlatform] = useState("EUW1");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseRiotId(riotId);
    if (!parsed) {
      setError(
        locale === "tr"
          ? "GameName#TagLine biçimini kullanın."
          : "Use the GameName#TagLine format.",
      );
      return;
    }
    if (
      platform !== "EUW1" ||
      parsed.gameName.toLocaleLowerCase("en") !== "atlas seven" ||
      parsed.tagLine.toLocaleUpperCase("en") !== "EUW"
    ) {
      setError(
        locale === "tr"
          ? "Bu oyuncu izole demo fixture’ında yok."
          : "That player is not present in the isolated demo fixture.",
      );
      return;
    }
    setError("");
    router.push(`/${locale}/player/atlas-7`);
  }

  return (
    <form
      className="ss-player-search"
      data-compact={compact || undefined}
      id={compact ? undefined : "player-search"}
      onSubmit={submit}
      noValidate
    >
      <div className="ss-player-search__heading">
        <Globe2 size={19} aria-hidden="true" />
        <div>
          <strong>{copy.home.searchLabel}</strong>
          {!compact ? <span>{copy.home.searchHint}</span> : null}
        </div>
      </div>
      <div className="ss-player-search__controls">
        <label>
          <span className="sr-only">Region</span>
          <select
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
            aria-label="Region"
          >
            {platforms.map((item) => (
              <option value={item.value} key={item.value}>
                {item[locale]}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={inputId}>
          <span className="sr-only">{copy.home.gameName}</span>
          <input
            id={inputId}
            value={riotId}
            onChange={(event) => setRiotId(event.target.value)}
            placeholder={copy.home.gameName}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
          />
        </label>
        <button className="ss-button ss-button--primary" type="submit">
          {copy.home.action}
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
      {error ? (
        <p className="ss-form-error" id={errorId}>
          {error}
        </p>
      ) : null}
    </form>
  );
}
