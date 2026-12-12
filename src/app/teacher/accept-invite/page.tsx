"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { request } from "@/lib/api";
import { Logo } from "@/components/Logo";

function AcceptTeacherInvitationForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function accept(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await request("/auth/teacher/accept-invite/", {
        method: "POST",
        authenticated: false,
        body: {
          token,
          name: String(form.get("name") ?? ""),
          password: String(form.get("password") ?? ""),
        },
      });
      setComplete(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to accept this invitation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-emerald-50/60 p-4">
      <section className="w-full max-w-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Logo />
        {complete ? <>
          <h1 className="mt-8 font-heading text-2xl font-bold text-slate-900">Invitation accepted</h1>
          <p className="mt-2 text-sm text-slate-600">Your teacher account is ready. Sign in to open your instructor workspace.</p>
          <Link href="/login/teacher" className="mt-6 inline-flex bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">Continue to teacher login</Link>
        </> : <>
          <h1 className="mt-8 font-heading text-2xl font-bold text-slate-900">Accept teacher invitation</h1>
          <p className="mt-2 text-sm text-slate-600">Choose your account name and password to finish teacher onboarding.</p>
          {!token && <p role="alert" className="mt-4 border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">This invitation link is missing its token. Open the complete link from your invitation email.</p>}
          <form onSubmit={accept} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-slate-700">Full name<input name="name" required minLength={2} maxLength={150} autoComplete="name" className="mt-1 h-11 w-full border border-slate-200 px-3 text-sm focus:border-emerald-600 focus:outline-none" /></label>
            <label className="block text-sm font-medium text-slate-700">Password<input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className="mt-1 h-11 w-full border border-slate-200 px-3 text-sm focus:border-emerald-600 focus:outline-none" /></label>
            {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            <button type="submit" disabled={busy || !token} className="w-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">{busy ? "Accepting..." : "Create teacher account"}</button>
          </form>
        </>}
      </section>
    </main>
  );
}

export default function AcceptTeacherInvitationPage() {
  return <Suspense fallback={<main className="min-h-screen bg-emerald-50/60" />}><AcceptTeacherInvitationForm /></Suspense>;
}
