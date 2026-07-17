"use server";

import { redirect } from "next/navigation";

import { isLocale } from "@/lib/i18n";
import { resolveLocalPlayer } from "@/lib/local-riot-data";

export async function resolvePlayerAction(formData: FormData) {
  const localeValue = formData.get("locale");
  const locale =
    typeof localeValue === "string" && isLocale(localeValue)
      ? localeValue
      : "en";
  const accepted = await resolveLocalPlayer({
    platform: formData.get("platform"),
    gameName: formData.get("gameName"),
    tagLine: formData.get("tagLine"),
  });
  redirect(`/local/${locale}/status/${accepted.statusId}`);
}
