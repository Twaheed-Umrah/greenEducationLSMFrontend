"use client";

import Link from "next/link";
import { Mail, ArrowLeft, ArrowRight } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useState } from "react";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      if (!codeSent) {
        const result = await api.auth.forgotPassword(String(form.get("email") ?? ""));
        setEmail(String(form.get("email") ?? ""));
        setCodeSent(true);
        setMessage(result.detail);
      } else {
        const result = await api.auth.resetPassword(
          email,
          String(form.get("code") ?? ""),
          String(form.get("new_password") ?? ""),
        );
        setMessage(result.detail);
        setCodeSent(false);
      }
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to process the password request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-b from-emerald-50/60 to-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-none border border-slate-200 bg-white p-8 shadow-xl">
        <Logo />
        <h1 className="mt-8 font-heading text-2xl font-bold text-slate-900">Forgot your password?</h1>
        <p className="mt-2 text-sm text-slate-600">Enter the email address on your account and we&apos;ll send a password reset code.</p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {!codeSent ? (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="h-11 w-full rounded-none border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-emerald-500" />
            </div>
          </div>
          ) : (
            <>
              <p className="text-sm text-slate-600">A reset code was requested for <strong>{email}</strong>.</p>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Reset code</label>
                <input name="code" required inputMode="numeric" autoComplete="one-time-code" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-emerald-500" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">New password</label>
                <input name="new_password" type="password" required minLength={10} autoComplete="new-password" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-emerald-500" />
              </div>
            </>
          )}
          <button disabled={busy} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-none bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
            {busy ? "Please wait..." : codeSent ? "Reset Password" : "Send Reset Code"} <ArrowRight className="h-4 w-4" />
          </button>
          {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
        </form>
        <div className="mt-6 flex flex-wrap items-center gap-4 text-sm font-medium">
          <Link href="/login/student" className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800"><ArrowLeft className="h-4 w-4" /> Student Login</Link>
        </div>
      </div>
    </div>
  );
}
