"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, downloadFile, listResults, request, saveTokens, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Session = {
  id: number;
  device: string;
  ip_address: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  current: boolean;
};

type LoginEvent = {
  id: number;
  success: boolean;
  ip_address: string | null;
  user_agent: string;
  created_at: string;
};

type Consent = {
  kind: string;
  version: string;
  granted: boolean;
  created_at: string;
};

type AccountState = {
  two_factor_enabled: boolean;
};

type TwoFactorSetup = {
  otpauth_url: string;
  secret: string;
  qr: string;
};

const fieldClass = "mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500";
const buttonClass = "bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";

export default function AccountSecuritySettings() {
  const router = useRouter();
  const account = useApiResource<AccountState>("/me/");
  const sessionsResource = useApiResource<Page<Session> | Session[]>("/me/sessions/");
  const loginHistoryResource = useApiResource<Page<LoginEvent> | LoginEvent[]>("/me/login-history/");
  const consentsResource = useApiResource<Consent[]>("/me/consents/");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [emailRequested, setEmailRequested] = useState(false);
  const [mobileRequested, setMobileRequested] = useState(false);
  const [stepUpCode, setStepUpCode] = useState("");
  const sessions = listResults(sessionsResource.data ?? []);
  const loginHistory = listResults(loginHistoryResource.data ?? []);

  async function runAction(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function requestEmailChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runAction(async () => {
      await request("/me/email/change/", {
        method: "POST",
        body: { new_email: String(form.get("new_email") ?? ""), password: String(form.get("password") ?? "") },
      });
      setEmailRequested(true);
    }, "If the request is valid, a confirmation code has been sent to the new email address.");
  }

  async function confirmEmailChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runAction(async () => {
      await request("/me/email/confirm/", {
        method: "POST",
        body: { new_email: String(form.get("new_email") ?? ""), code: String(form.get("code") ?? "") },
      });
      setEmailRequested(false);
    }, "Email updated. Sign in again to continue.");
  }

  async function requestMobileVerification(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runAction(async () => {
      await request("/me/mobile/request/", { method: "POST", body: { mobile: String(form.get("mobile") ?? "") } });
      setMobileRequested(true);
    }, "If the request is valid, a verification code has been sent.");
  }

  async function confirmMobile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runAction(async () => {
      await request("/me/mobile/confirm/", {
        method: "POST",
        body: { mobile: String(form.get("mobile") ?? ""), code: String(form.get("code") ?? "") },
      });
      setMobileRequested(false);
    }, "Mobile number verified.");
  }

  async function startTwoFactor() {
    await runAction(async () => {
      const response = await request<TwoFactorSetup>("/me/2fa/setup/", { method: "POST" });
      setSetup(response);
      setBackupCodes([]);
    }, "Scan the QR code with your authenticator app, then enter its current code.");
  }

  async function confirmTwoFactor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runAction(async () => {
      const response = await request<{ backup_codes: string[] }>("/me/2fa/confirm/", {
        method: "POST",
        body: { code: String(form.get("code") ?? "") },
      });
      setBackupCodes(response.backup_codes);
      setSetup(null);
      await account.reload();
    }, "Two-factor authentication enabled. Save these backup codes now; they will not be shown again.");
  }

  async function disableTwoFactor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runAction(async () => {
      await request("/me/2fa/disable/", {
        method: "POST",
        body: { password: String(form.get("password") ?? ""), code: String(form.get("code") ?? "") },
      });
      await account.reload();
    }, "Two-factor authentication disabled. You may need to sign in again.");
  }

  async function stepUpSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runAction(async () => {
      const response = await api.auth.stepUpMfa(stepUpCode.trim());
      saveTokens(response.access);
      setStepUpCode("");
    }, "This session now has elevated MFA verification.");
  }

  async function logoutAll() {
    await runAction(async () => {
      await request("/auth/logout-all/", { method: "POST" });
      localStorage.removeItem("lms.access");
      localStorage.removeItem("lms.refresh");
      router.replace("/login");
    }, "All sessions were revoked.");
  }

  async function requestDeletion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runAction(async () => {
      await request("/me/delete/", {
        method: "POST",
        body: { password: String(form.get("password") ?? ""), reason: String(form.get("reason") ?? "") },
      });
    }, "Account deletion was scheduled. Sign in during the grace period to cancel it.");
  }

  async function cancelDeletion() {
    await runAction(async () => {
      const response = await request<{ cancelled: boolean }>("/me/delete/cancel/", { method: "POST", body: {} });
      if (!response.cancelled) throw new Error("There is no pending deletion request to cancel.");
    }, "Pending account deletion cancelled.");
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Account security & privacy</h1>
        <p className="mt-1 text-slate-600">Manage sign-in protection, contact verification, sessions, and your personal data.</p>
      </header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

      <section className="space-y-4 border border-slate-200 bg-white p-5">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">Two-factor authentication</h2>
          <p className="mt-1 text-sm text-slate-600">Status: {account.loading ? "Checking…" : account.data?.two_factor_enabled ? "Enabled" : "Not enabled"}</p>
        </div>
        <RequestNotice loading={account.loading} error={account.error} />
        {!account.data?.two_factor_enabled ? (
          <button type="button" disabled={busy || account.loading} onClick={() => void startTwoFactor()} className={buttonClass}>Set up authenticator</button>
        ) : (
          <form onSubmit={disableTwoFactor} className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-medium text-slate-700">Password<input className={fieldClass} type="password" name="password" autoComplete="current-password" required /></label>
            <label className="text-sm font-medium text-slate-700">Authenticator code<input className={fieldClass} name="code" inputMode="numeric" autoComplete="one-time-code" required /></label>
            <button disabled={busy} className={`${buttonClass} self-end bg-rose-700 hover:bg-rose-800`}>Disable 2FA</button>
          </form>
        )}
        {setup && (
          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[160px_1fr]">
            <img src={setup.qr} alt="Authenticator setup QR code" className="h-40 w-40 border border-slate-200 p-2" />
            <div className="space-y-3">
              <p className="break-all text-xs text-slate-600">Manual setup key: <code>{setup.secret}</code></p>
              <form onSubmit={confirmTwoFactor} className="flex flex-wrap gap-2">
                <input name="code" required inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" className="h-10 border border-slate-200 px-3 text-sm" />
                <button disabled={busy} className={buttonClass}>Confirm setup</button>
              </form>
            </div>
          </div>
        )}
        {backupCodes.length > 0 && <div className="border border-amber-200 bg-amber-50 p-4"><h3 className="font-semibold text-amber-900">Save your backup codes</h3><ul className="mt-2 grid gap-1 font-mono text-sm text-amber-900 sm:grid-cols-2">{backupCodes.map((code) => <li key={code}>{code}</li>)}</ul></div>}
        {account.data?.two_factor_enabled && <form onSubmit={stepUpSession} className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_auto]"><label className="text-sm font-medium text-slate-700">Re-verify this session with an authenticator code<input required inputMode="numeric" autoComplete="one-time-code" value={stepUpCode} onChange={(event) => setStepUpCode(event.target.value)} className={fieldClass} /></label><button disabled={busy} className={`${buttonClass} self-end`}>Verify session</button></form>}
      </section>

      <section className="space-y-4 border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-heading text-lg font-bold text-slate-900">Signed-in sessions</h2><p className="mt-1 text-sm text-slate-600">Revoke sessions you no longer recognize.</p></div>
          <button type="button" disabled={busy} onClick={() => void logoutAll()} className={`${buttonClass} bg-slate-900 hover:bg-slate-800`}>Log out all devices</button>
        </div>
        <RequestNotice loading={sessionsResource.loading} error={sessionsResource.error} />
        <ul className="divide-y divide-slate-100">
          {sessions.map((session) => <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <div><p className="font-medium text-slate-900">{session.device || "Unknown device"} {session.current && <span className="ml-1 text-emerald-700">(this device)</span>}</p><p className="text-slate-500">{session.ip_address || "IP unavailable"} · Last active {new Date(session.last_seen_at).toLocaleString()}</p></div>
            {!session.current && <button type="button" disabled={busy} onClick={() => void runAction(async () => { await request(`/me/sessions/${session.id}/`, { method: "DELETE" }); await sessionsResource.reload(); }, "Session revoked.")} className="border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Revoke</button>}
          </li>)}
          {!sessionsResource.loading && !sessionsResource.error && sessions.length === 0 && <li className="py-3 text-sm text-slate-500">No active sessions found.</li>}
        </ul>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-4 border border-slate-200 bg-white p-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Change email</h2>
          {!emailRequested ? <form onSubmit={requestEmailChange} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">New email<input name="new_email" type="email" required className={fieldClass} /></label>
            <label className="block text-sm font-medium text-slate-700">Current password<input name="password" type="password" required autoComplete="current-password" className={fieldClass} /></label>
            <button disabled={busy} className={buttonClass}>Send confirmation code</button>
          </form> : <form onSubmit={confirmEmailChange} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">New email<input name="new_email" type="email" required className={fieldClass} /></label>
            <label className="block text-sm font-medium text-slate-700">Confirmation code<input name="code" required autoComplete="one-time-code" className={fieldClass} /></label>
            <button disabled={busy} className={buttonClass}>Confirm email change</button>
          </form>}
        </div>
        <div className="space-y-4 border border-slate-200 bg-white p-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Verify mobile number</h2>
          {!mobileRequested ? <form onSubmit={requestMobileVerification} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">Mobile number<input name="mobile" type="tel" required maxLength={20} className={fieldClass} /></label>
            <button disabled={busy} className={buttonClass}>Send verification code</button>
          </form> : <form onSubmit={confirmMobile} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">Mobile number<input name="mobile" type="tel" required maxLength={20} className={fieldClass} /></label>
            <label className="block text-sm font-medium text-slate-700">Verification code<input name="code" required autoComplete="one-time-code" className={fieldClass} /></label>
            <button disabled={busy} className={buttonClass}>Verify mobile</button>
          </form>}
        </div>
      </section>

      <section className="space-y-4 border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-heading text-lg font-bold text-slate-900">Login history & consent records</h2><p className="mt-1 text-sm text-slate-600">Recent access history and recorded terms/privacy choices.</p></div>
          <button type="button" disabled={busy} onClick={() => void runAction(() => downloadFile("/me/export/", "my-data.json"), "Your data export has been downloaded.")} className="border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 disabled:opacity-50">Download my data</button>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div><h3 className="text-sm font-semibold text-slate-800">Recent logins</h3><RequestNotice loading={loginHistoryResource.loading} error={loginHistoryResource.error} /><ul className="mt-2 divide-y divide-slate-100">{loginHistory.slice(0, 10).map((item) => <li key={item.id} className="py-2 text-sm"><span className={item.success ? "text-emerald-700" : "text-rose-700"}>{item.success ? "Successful" : "Failed"}</span><span className="text-slate-500"> · {item.ip_address || "IP unavailable"} · {new Date(item.created_at).toLocaleString()}</span></li>)}{!loginHistoryResource.loading && !loginHistoryResource.error && loginHistory.length === 0 && <li className="py-2 text-sm text-slate-500">No login history available.</li>}</ul></div>
          <div><h3 className="text-sm font-semibold text-slate-800">Consent records</h3><RequestNotice loading={consentsResource.loading} error={consentsResource.error} /><ul className="mt-2 divide-y divide-slate-100">{(consentsResource.data ?? []).map((item) => <li key={`${item.kind}-${item.version}-${item.created_at}`} className="py-2 text-sm"><span className="font-medium capitalize text-slate-800">{item.kind}</span><span className="text-slate-500"> · version {item.version} · {item.granted ? "granted" : "withdrawn"} · {new Date(item.created_at).toLocaleDateString()}</span></li>)}{!consentsResource.loading && !consentsResource.error && !(consentsResource.data ?? []).length && <li className="py-2 text-sm text-slate-500">No consent records available.</li>}</ul></div>
        </div>
      </section>

      <section className="space-y-4 border border-rose-200 bg-white p-5">
        <div><h2 className="font-heading text-lg font-bold text-rose-800">Delete account</h2><p className="mt-1 text-sm text-slate-600">This schedules deletion after the service grace period. You can cancel by signing in and choosing cancel below.</p></div>
        <form onSubmit={requestDeletion} className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">Current password<input name="password" type="password" required autoComplete="current-password" className={fieldClass} /></label>
          <label className="text-sm font-medium text-slate-700">Reason (optional)<input name="reason" maxLength={300} className={fieldClass} /></label>
          <button disabled={busy} className={`${buttonClass} self-end bg-rose-700 hover:bg-rose-800`}>Schedule deletion</button>
        </form>
        <button type="button" disabled={busy} onClick={() => void cancelDeletion()} className="border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel pending deletion</button>
      </section>
    </div>
  );
}
