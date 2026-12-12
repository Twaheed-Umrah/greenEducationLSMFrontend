"use client";

import { useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { request } from "@/lib/api";

type Action = "confirm" | "unsubscribe";

export function NewsletterTokenAction({ token, action }: { token: string; action: Action }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const isConfirm = action === "confirm";

  async function submit() {
    if (!token) {
      setError("This email link is missing its security token. Request a new link and try again.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await request<{ detail: string }>(`/cms/newsletter/${action}/`, {
        method: "POST",
        authenticated: false,
        body: { token },
      });
      setMessage(result.detail);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Unable to ${action} this subscription.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicLayout>
      <section className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <div className="rounded-2xl border border-emerald-100 bg-white p-7 text-center shadow-sm sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-2xl text-emerald-800">{isConfirm ? "✓" : "↗"}</span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Green Education · Newsletter</p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-slate-900">{isConfirm ? "Confirm your subscription" : "Unsubscribe from updates"}</h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
            {isConfirm
              ? "Confirm your email to receive Green Education news and learning updates."
              : "You can stop newsletter emails using this secure unsubscribe link."}
          </p>
          {message && <p role="status" className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
          {error && <p role="alert" className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
          {!message && <button type="button" disabled={busy} onClick={() => void submit()} className="mt-6 rounded-md bg-emerald-800 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">{busy ? "Please wait..." : isConfirm ? "Confirm subscription" : "Unsubscribe"}</button>}
        </div>
      </section>
    </PublicLayout>
  );
}
