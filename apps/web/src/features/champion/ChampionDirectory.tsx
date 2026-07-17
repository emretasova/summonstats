"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { Locale } from "@summonstats/contracts";
import { ChampionAsset } from "@web/features/shared/PublicComponents";
import { getPublicCopy } from "@web/localization/public-copy";
import type { ChampionViewModel } from "@web/view-models/public";

export function ChampionDirectory({
  locale,
  champions,
  base = "",
}: {
  locale: Locale;
  champions: readonly ChampionViewModel[];
  base?: string;
}) {
  const copy = getPublicCopy(locale);
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(locale);
    return normalized
      ? champions.filter((champion) =>
          champion.name.toLocaleLowerCase(locale).includes(normalized),
        )
      : champions;
  }, [champions, locale, query]);
  return (
    <>
      <label className="ss-directory-search">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">{copy.champions.search}</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={copy.champions.search}
        />
      </label>
      <div className="ss-champion-directory" aria-live="polite">
        {visible.map((champion) => (
          <article key={champion.id}>
            <ChampionAsset champion={champion} size="large" />
            <div>
              <h2>{champion.name}</h2>
              <p>{champion.roles.join(" · ")}</p>
            </div>
            <nav aria-label={`${champion.name} roles`}>
              {base ? (
                <Link href={`${base}/${locale}/champions/${champion.slug}`}>
                  {copy.champions.chooseRole}
                </Link>
              ) : (
                champion.roles.map((role) => (
                  <Link
                    href={`${base}/${locale}/champions/${champion.slug}/${role}`}
                    key={role}
                  >
                    {role}
                  </Link>
                ))
              )}
            </nav>
          </article>
        ))}
      </div>
    </>
  );
}
