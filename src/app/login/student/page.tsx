"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  PlayCircle,
  BookOpen,
  FileCheck2,
  TrendingUp,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/AuthProvider";
import { api, saveTokens } from "@/lib/api";

function StudentLoginForm() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"password" | "otp">("password");
  const [otpSent, setOtpSent] = useState(false);
  const { signIn, reloadUser } = useAuth();
  const router = useRouter();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const user = await signIn(
        String(form.get("identifier") ?? ""),
        String(form.get("password") ?? ""),
        form.get("remember_me") === "on",
        String(form.get("totp_code") ?? ""),
      );
      router.push(user.role === "student"
        ? "/student/dashboard"
        : user.role === "teacher"
          ? "/teacher/dashboard"
          : "/admin/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function requestOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await api.auth.requestLoginOtp(String(form.get("identifier") ?? ""));
      setOtpSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to request a sign-in code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const tokens = await api.auth.loginWithOtp({
        identifier: String(form.get("identifier") ?? ""),
        code: String(form.get("code") ?? ""),
        totp_code: String(form.get("totp_code") ?? ""),
        remember_me: form.get("remember_me") === "on",
      });
      saveTokens(tokens.access, tokens.refresh);
      const user = await reloadUser();
      if (!user) throw new Error("Sign-in succeeded but the account could not be loaded.");
      router.push(user.role === "student"
        ? "/student/dashboard"
        : user.role === "teacher"
          ? "/teacher/dashboard"
          : "/admin/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to verify the sign-in code.");
    } finally {
      setBusy(false);
    }
  }

  const features = [
    { icon: PlayCircle, label: "Video Lectures" },
    { icon: BookOpen, label: "Study Materials" },
    { icon: FileCheck2, label: "Assignments & Projects" },
    { icon: TrendingUp, label: "Track Your Progress" },
  ];

  return (
    <div className="min-h-screen bg-slate-100 p-3 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden rounded-none border border-slate-200 bg-white shadow-xl sm:min-h-[calc(100vh-3rem)] lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden p-10 lg:flex">
          <div className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="relative">
            <Logo />
            <h1 className="mt-12 font-heading text-4xl font-extrabold leading-tight text-slate-900">
              Learn Today,<br /><span className="text-emerald-700">Build Tomorrow</span>
            </h1>
            <p className="mt-4 max-w-md text-slate-600">
              Access your courses, track your progress and achieve your goals — all in one place.
            </p>
            <ul className="mt-8 space-y-4">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <li key={f.label} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-emerald-50 text-emerald-600"><Icon className="h-[18px] w-[18px]" /></span>
                    {f.label}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="relative mt-8">
            <img src="https://images.pexels.com/photos/8199137/pexels-photo-8199137.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200" alt="Learning at Green Education" className="h-52 w-full rounded-none object-cover shadow-md" />
            <div className="mt-3 flex flex-wrap gap-2">
              {["AUTOCAD", "SKETCHUP", "RENDERING", "AI & TECH"].map((t) => (
                <span key={t} className="rounded-none border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold tracking-wider text-emerald-700">{t}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mb-6 flex items-center justify-between lg:justify-end">
            <div className="lg:hidden"><Logo /></div>
            <Link href="/" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> Back to Home</Link>
          </div>
          <div className="mx-auto w-full max-w-md">
            <span className="inline-flex rounded-none bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">Student Portal</span>
            <h2 className="mt-4 font-heading text-3xl font-bold text-slate-900">Student Login</h2>
            <p className="mt-2 text-sm text-slate-600">Welcome back! Please enter your details to continue.</p>

            <div className="mt-8 grid grid-cols-2 border-b border-slate-200 text-sm">
              <button type="button" onClick={() => { setMode("password"); setOtpSent(false); setError(""); }} className={`border-b-2 px-3 py-2 font-semibold ${mode === "password" ? "border-emerald-700 text-emerald-800" : "border-transparent text-slate-500"}`}>Password</button>
              <button type="button" onClick={() => { setMode("otp"); setOtpSent(false); setError(""); }} className={`border-b-2 px-3 py-2 font-semibold ${mode === "otp" ? "border-emerald-700 text-emerald-800" : "border-transparent text-slate-500"}`}>Email / mobile code</button>
            </div>
            {mode === "password" ? <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Email or Mobile Number</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input name="identifier" type="text" required autoComplete="username" placeholder="you@example.com" className="h-11 w-full rounded-none border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-emerald-500" />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input name="password" type={show ? "text" : "password"} required autoComplete="current-password" placeholder="Enter your password" className="h-11 w-full rounded-none border border-slate-200 bg-white pl-10 pr-11 text-sm outline-none placeholder:text-slate-400 focus:border-emerald-500" />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Authenticator code (if enabled)</label>
                  <input name="totp_code" inputMode="numeric" autoComplete="one-time-code" className="h-11 w-full rounded-none border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500" />
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-slate-600"><input name="remember_me" type="checkbox" className="h-4 w-4 rounded-none border-slate-300 text-emerald-600" /> Remember me</label>
                <Link href="/forgot-password" className="font-medium text-emerald-700 hover:text-emerald-800">Forgot Password?</Link>
              </div>
              <button type="submit" disabled={busy} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-none bg-emerald-600 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60">
                {busy ? "Signing in..." : "Login"} <ArrowRight className="h-4 w-4" />
              </button>
              {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            </form> : !otpSent ? <form className="mt-4 space-y-4" onSubmit={requestOtp}>
              <label className="block text-sm font-medium text-slate-700">Email or verified mobile number<input name="identifier" type="text" required autoComplete="username" placeholder="you@example.com" className="mt-1 h-11 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" /></label>
              <button type="submit" disabled={busy} className="h-11 w-full bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? "Sending..." : "Send sign-in code"}</button>
              {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            </form> : <form className="mt-4 space-y-4" onSubmit={verifyOtp}>
              <label className="block text-sm font-medium text-slate-700">Email or verified mobile number<input name="identifier" type="text" required autoComplete="username" className="mt-1 h-11 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" /></label>
              <label className="block text-sm font-medium text-slate-700">Sign-in code<input name="code" required autoComplete="one-time-code" className="mt-1 h-11 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" /></label>
              <label className="block text-sm font-medium text-slate-700">Authenticator code (if enabled)<input name="totp_code" autoComplete="one-time-code" className="mt-1 h-11 w-full border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" /></label>
              <label className="flex items-center gap-2 text-sm text-slate-600"><input name="remember_me" type="checkbox" className="h-4 w-4 border-slate-300 text-emerald-600" /> Remember me</label>
              <button type="submit" disabled={busy} className="h-11 w-full bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? "Verifying..." : "Verify and sign in"}</button>
              <button type="button" onClick={() => setOtpSent(false)} className="text-sm font-semibold text-emerald-800 hover:underline">Request a new code</button>
              {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            </form>}

            <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" /> OR <div className="h-px flex-1 bg-slate-200" />
            </div>
            <button className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-none border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-none bg-white text-[11px] font-bold text-[#4285F4]">G</span>
              Continue with Google
            </button>
            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account? <Link href="/register" className="font-semibold text-emerald-700 hover:text-emerald-800">Create student account</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudentLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
      <StudentLoginForm />
    </Suspense>
  );
}
