import { CapabilityGate } from "@summonstats/ui";

import { SignInForm } from "@web/features/account/SignInForm";
import { readAuthRuntimeConfig } from "@/lib/auth-config";
import { pageLocale } from "@/lib/page-locale";

export const dynamic = "force-dynamic";

export default async function SignInPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = await pageLocale(params);
  const tr = locale === "tr";
  let readiness: "ready" | "disabled" | "misconfigured";
  try {
    readiness = readAuthRuntimeConfig().mode === "email" ? "ready" : "disabled";
  } catch {
    readiness = "misconfigured";
  }
  return (
    <main className="page-width inner-page ss-public-page ss-sign-in">
      <header className="ss-index-hero">
        <p className="eyebrow accent">EMAIL MAGIC LINK</p>
        <h1>{tr ? "SummonStats’a giriş yap" : "Sign in to SummonStats"}</h1>
        <p>
          {tr
            ? "Bu giriş yalnız uygulama hesabın içindir; Riot hesabı sahipliğini doğrulamaz."
            : "This signs into your application account only; it does not verify Riot account ownership."}
        </p>
      </header>
      {readiness === "ready" ? (
        <SignInForm locale={locale} />
      ) : (
        <CapabilityGate
          title={
            readiness === "disabled"
              ? tr
                ? "E-posta girişi etkin değil"
                : "Email sign-in is not enabled"
              : tr
                ? "Giriş yapılandırması geçersiz"
                : "Sign-in configuration is invalid"
          }
          description={
            tr
              ? "Özel hesap verileri kapalı kalır."
              : "Private account data remains unavailable."
          }
          safeCode={
            readiness === "disabled" ? "auth_disabled" : "auth_misconfigured"
          }
        />
      )}
    </main>
  );
}
