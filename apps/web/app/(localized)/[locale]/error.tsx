"use client";

import { TriangleAlert } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect } from "react";

export default function LocalizedError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const params = useParams<{ locale?: string }>();
  const tr = params.locale === "tr";
  useEffect(() => {
    // Intentionally report only the safe framework digest; never render or log the raw error.
    void error.digest;
  }, [error.digest]);
  return (
    <main className="not-found" role="alert">
      <TriangleAlert size={42} aria-hidden="true" />
      <p className="eyebrow accent">SAFE ERROR · UI_RENDER_FAILED</p>
      <h1>
        {tr
          ? "Yüzey güvenli biçimde açılamadı"
          : "The surface could not render safely"}
      </h1>
      <p>
        {tr
          ? "Ham hata bilgisi gösterilmedi."
          : "Raw error details were not exposed."}
      </p>
      <button
        className="ss-button ss-button--primary"
        type="button"
        onClick={reset}
      >
        {tr ? "Tekrar dene" : "Try again"}
      </button>
    </main>
  );
}
