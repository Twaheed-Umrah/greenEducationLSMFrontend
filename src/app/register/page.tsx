"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, Phone, ArrowLeft, ArrowRight, Eye, EyeOff, BadgeCheck, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/Logo";
import { api } from "@/lib/api";

function RegisterForm() {
  const [show, setShow] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const accent = {
    btn: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20",
    link: "text-emerald-700",
    focus: "focus:border-emerald-500",
    panel: "from-emerald-700 to-teal-600",
  };

  async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    try {
      const result = await api.auth.register({
        role: "student",
        name: String(form.get("name") ?? ""),
        email,
        mobile: String(form.get("mobile") ?? ""),
        password: String(form.get("password") ?? ""),
        accept_terms: form.get("accept_terms") === "on",
        accept_privacy: form.get("accept_terms") === "on",
      });
      setPendingEmail(email);
      setNotice(result.detail);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to register.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await api.auth.verifyEmail(
        pendingEmail,
        String(form.get("code") ?? ""),
      );
      setNotice(result.detail);
      router.push("/login/student");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to verify email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 p-3 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden rounded-none border border-slate-200 bg-white shadow-xl sm:min-h-[calc(100vh-3rem)] lg:grid-cols-2">
        <div className={`relative hidden flex-col justify-between bg-gradient-to-br ${accent.panel} p-10 text-white lg:flex`}>
          <div>
            <Logo light href="/" />
            <h1 className="mt-12 font-heading text-4xl font-extrabold leading-tight">
              Start your learning journey today.
            </h1>
            <p className="mt-4 max-w-md text-white/85">
              Join Green Education to access practical courses, track progress, and earn certificates.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-white/90">
              {[
                "Access industry-relevant courses & projects",
                "Learn at your own pace with lifetime access",
                "Track progress, take quizzes, and earn certificates",
                "Build real-world skills with expert instructors",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 flex-none" /> <span>{t}</span></li>
              ))}
            </ul>
            <div className="mt-8 flex items-start gap-3 rounded-none border border-white/20 bg-white/10 p-4 text-sm text-white/90">
              <ShieldCheck className="mt-0.5 h-4 w-4 flex-none" />
              <p><span className="font-semibold text-white">Teacher accounts:</span> Teacher profiles are created and managed by platform administrators/super admins. Public signup is available for students only.</p>
            </div>
          </div>
          <p className="text-sm text-white/70">Trusted by 25,000+ learners worldwide.</p>
        </div>

        <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mb-6 flex items-center justify-between">
            <div className="lg:hidden"><Logo /></div>
            <Link href="/" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> Back to Home</Link>
          </div>
          <div className="mx-auto w-full max-w-md">
            <span className="inline-flex rounded-none bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">Student Registration</span>
            <h2 className="mt-4 font-heading text-3xl font-bold text-slate-900">Create your student account</h2>
            <p className="mt-2 text-sm text-slate-600">Join Green Education and start learning today. Teacher accounts are provisioned by administrators.</p>

            {pendingEmail ? (
              <form className="mt-8 space-y-4" onSubmit={handleVerify}>
                <p className="text-sm text-slate-600">Enter the verification code sent to <strong>{pendingEmail}</strong>.</p>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Email verification code</label>
                  <input name="code" required inputMode="numeric" autoComplete="one-time-code" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-emerald-500" />
                </div>
                <button disabled={busy} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-none text-sm font-semibold text-white shadow-lg disabled:opacity-60 ${accent.btn}`}>
                  {busy ? "Verifying..." : "Verify Email"} <ArrowRight className="h-4 w-4" />
                </button>
                <button type="button" disabled={busy} onClick={async () => {
                  setNotice("");
                  setBusy(true);
                  try {
                    const result = await api.auth.resendVerification(pendingEmail);
                    setNotice(result.detail);
                  } catch (reason) {
                    setNotice(reason instanceof Error ? reason.message : "Unable to resend the verification code.");
                  } finally {
                    setBusy(false);
                  }
                }} className="w-full text-sm font-semibold text-emerald-800 hover:underline disabled:opacity-50">Resend verification code</button>
                {notice && <p role="status" className="text-sm text-slate-600">{notice}</p>}
              </form>
            ) : (
            <form className="mt-8 grid gap-4 sm:grid-cols-2" onSubmit={handleRegister}>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Full Name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input name="name" required minLength={2} placeholder="John Doe" className={`h-11 w-full rounded-none border border-slate-200 pl-10 pr-4 text-sm outline-none ${accent.focus}`} />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input name="email" type="email" required placeholder="you@example.com" className={`h-11 w-full rounded-none border border-slate-200 pl-10 pr-4 text-sm outline-none ${accent.focus}`} />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Mobile Number</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input name="mobile" type="tel" placeholder="+91 98765 43210" className={`h-11 w-full rounded-none border border-slate-200 pl-10 pr-4 text-sm outline-none ${accent.focus}`} />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input name="password" type={show ? "text" : "password"} required minLength={6} autoComplete="new-password" placeholder="At least 6 characters" className={`h-11 w-full rounded-none border border-slate-200 pl-10 pr-11 text-sm outline-none ${accent.focus}`} />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <label className="flex items-start gap-2 text-sm text-slate-600 sm:col-span-2">
                <input name="accept_terms" type="checkbox" required className="mt-0.5 h-4 w-4 rounded-none border-slate-300" />
                <span>I agree to the <Link href="/terms-and-conditions" className={`font-medium ${accent.link}`}>Terms of Service</Link> and <Link href="/privacy-policy" className={`font-medium ${accent.link}`}>Privacy Policy</Link>.</span>
              </label>
              <button type="submit" disabled={busy} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-none text-sm font-semibold text-white shadow-lg sm:col-span-2 disabled:opacity-60 ${accent.btn}`}>
                {busy ? "Creating account..." : "Create Student Account"} <ArrowRight className="h-4 w-4" />
              </button>
              {notice && <p role="alert" className="text-sm text-rose-700 sm:col-span-2">{notice}</p>}
            </form>
            )}
            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account? <Link href="/login/student" className={`font-semibold ${accent.link}`}>Student Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
      <RegisterForm />
    </Suspense>
  );
}
