"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Eye, EyeOff, GraduationCap, Lock, Mail, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/AuthProvider";

export default function TeacherLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const user = await signIn(
        String(form.get("email") ?? ""),
        String(form.get("password") ?? ""),
        form.get("remember") === "on",
        String(form.get("totp_code") ?? ""),
      );
      router.push(user.role === "student"
        ? "/student/dashboard"
        : user.role === "teacher"
          ? "/teacher/dashboard"
          : "/admin/dashboard");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  const roles = [
    { icon: GraduationCap, label: "Teachers" },
    { icon: BriefcaseBusiness, label: "Employees" },
    { icon: ShieldCheck, label: "Administrators" },
  ];

  return (
    <main className="min-h-screen bg-slate-100 p-3 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden border border-slate-200 bg-white shadow-xl sm:min-h-[calc(100vh-3rem)] lg:grid-cols-2">
        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 to-blue-900 p-10 text-white lg:flex">
          <div>
            <Logo light />
            <h1 className="mt-12 font-heading text-4xl font-extrabold leading-tight">
              Teacher & Staff Portal
              <span className="mt-2 block text-blue-300">One login, role-based access</span>
            </h1>
            <p className="mt-4 max-w-md text-slate-200">
              Teachers, employees, and administrators use the same sign-in page. Your account role determines your access.
            </p>
            <ul className="mt-8 space-y-4">
              {roles.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm font-medium">
                  <span className="inline-flex h-9 w-9 items-center justify-center bg-white/10 text-blue-200">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <p className="border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
            No role selector is shown. Access is assigned to your account.
          </p>
        </section>

        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mb-6 flex items-center justify-between lg:justify-end">
            <div className="lg:hidden"><Logo /></div>
            <Link href="/login" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
              <ArrowLeft className="h-4 w-4" /> Login options
            </Link>
          </div>
          <div className="mx-auto w-full max-w-md">
            <span className="inline-flex bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
              Teacher • Employee • Admin
            </span>
            <h2 className="mt-4 font-heading text-3xl font-bold text-slate-900">Teacher & Staff Login</h2>
            <p className="mt-2 text-sm text-slate-600">
              Sign in with your staff account. Your role and permissions come from your account.
            </p>

            <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="staff-email" className="mb-1.5 block text-sm font-medium text-slate-700">Email or Staff ID</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input id="staff-email" name="email" type="text" autoComplete="username" required placeholder="staff@greeneducation.com" className="h-11 w-full border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500" />
                </div>
              </div>
              <div>
                <label htmlFor="staff-password" className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input id="staff-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required placeholder="Enter your password" className="h-11 w-full border border-slate-200 bg-white pl-10 pr-11 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500" />
                  <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div>
                  <label htmlFor="staff-totp" className="mb-1.5 block text-sm font-medium text-slate-700">Authenticator code (if enabled)</label>
                  <input id="staff-totp" name="totp_code" inputMode="numeric" autoComplete="one-time-code" className="h-11 w-full border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500" />
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-slate-600">
                  <input type="checkbox" name="remember" className="h-4 w-4 border-slate-300 text-blue-600" />
                  Remember me
                </label>
                <Link href="/forgot-password" className="font-medium text-blue-700 hover:text-blue-800">Forgot Password?</Link>
              </div>
              <button type="submit" disabled={busy} className="inline-flex h-11 w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60">
                {busy ? "Signing in..." : "Sign In"} <ArrowRight className="h-4 w-4" />
              </button>
              {message && <p role="alert" className="text-sm text-rose-700">{message}</p>}
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Student? <Link href="/login/student" className="font-semibold text-emerald-700 hover:text-emerald-800">Student Login</Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
