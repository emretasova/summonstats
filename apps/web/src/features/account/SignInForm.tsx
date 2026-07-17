"use client";

import { Mail } from "lucide-react";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

import type { Locale } from "@summonstats/contracts";

export function SignInForm({ locale }: { locale: Locale }) {
  const tr = locale === "tr";
  const [state, setState] = useState<"idle" | "pending" | "sent" | "error">(
    "idle",
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(
      new FormData(event.currentTarget).get("email") ?? "",
    ).trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setState("error");
      return;
    }
    setState("pending");
    try {
      await signIn("resend", {
        email,
        redirect: false,
        redirectTo: `/${locale}/account`,
      });
      setState("sent");
    } catch {
      setState("error");
    }
  }
  return (
    <form className="ss-sign-in-form" onSubmit={submit}>
      <label>
        {tr ? "E-posta adresi" : "Email address"}
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <button
        className="ss-button ss-button--primary"
        disabled={state === "pending"}
      >
        <Mail size={16} />
        {state === "pending"
          ? tr
            ? "Gönderiliyor…"
            : "Sending…"
          : tr
            ? "Sihirli bağlantı gönder"
            : "Send magic link"}
      </button>
      <p aria-live="polite">
        {state === "sent"
          ? tr
            ? "Bağlantı gönderildi. E-postanı kontrol et."
            : "Link sent. Check your email."
          : state === "error"
            ? tr
              ? "Bağlantı güvenli biçimde gönderilemedi."
              : "The link could not be sent safely."
            : ""}
      </p>
    </form>
  );
}
