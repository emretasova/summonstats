"use client";

import { Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import type { Locale } from "@summonstats/contracts";
import { getPublicCopy } from "@web/localization/public-copy";
import type { ChampionViewModel } from "@web/view-models/public";

export function MatchupFinder({
  locale,
  champions,
  base = "",
}: {
  locale: Locale;
  champions: readonly ChampionViewModel[];
  base?: string;
}) {
  const copy = getPublicCopy(locale);
  const router = useRouter();
  const [own, setOwn] = useState("ahri");
  const [opponent, setOpponent] = useState("syndra");
  const [role, setRole] = useState("middle");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ownChampion = champions.find((champion) => champion.slug === own);
    const opponentChampion = champions.find(
      (champion) => champion.slug === opponent,
    );
    if (
      !ownChampion ||
      !opponentChampion ||
      ownChampion.slug === opponentChampion.slug ||
      !ownChampion.roles.includes(role)
    )
      return;
    router.push(
      `${base}/${locale}/matchups/${ownChampion.slug}/${role}/${opponentChampion.slug}`,
    );
  }
  return (
    <form className="ss-matchup-finder" onSubmit={submit}>
      <label>
        {copy.matchups.ownChampion}
        <select value={own} onChange={(event) => setOwn(event.target.value)}>
          {champions.map((champion) => (
            <option value={champion.slug} key={champion.id}>
              {champion.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {copy.common.role}
        <select value={role} onChange={(event) => setRole(event.target.value)}>
          {["top", "jungle", "middle", "bottom", "support"].map((value) => (
            <option value={value} key={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
      <label>
        {copy.matchups.opponent}
        <select
          value={opponent}
          onChange={(event) => setOpponent(event.target.value)}
        >
          {champions
            .filter((champion) => champion.slug !== own)
            .map((champion) => (
              <option value={champion.slug} key={champion.id}>
                {champion.name}
              </option>
            ))}
        </select>
      </label>
      <button className="ss-button ss-button--primary" type="submit">
        <Swords size={17} />
        {copy.matchups.open}
      </button>
    </form>
  );
}
