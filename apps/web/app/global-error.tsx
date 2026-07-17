"use client";

import { useEffect } from "react";

import { SystemStatePage } from "@web/features/system/SystemStatePage";

import "@summonstats/ui/styles.css";
import "@web/styles/frontend.css";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Retain only the framework digest boundary; never render or log raw errors.
    void error.digest;
  }, [error.digest]);

  const locale =
    typeof navigator !== "undefined" && navigator.language.startsWith("tr")
      ? "tr"
      : "en";
  return (
    <html lang={locale} data-design-profile="immersive-esports-v1">
      <body>
        <SystemStatePage kind="global_error" locale={locale} />
      </body>
    </html>
  );
}
