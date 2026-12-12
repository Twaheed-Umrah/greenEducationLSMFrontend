"use client";

import { useEffect, useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { ShieldCheck, Search } from "lucide-react";
import { request } from "@/lib/api";

type Verification = {
  valid: boolean;
  status: string;
  number: string;
  holder_name: string;
  course_title: string;
  issued_at: string;
  completed_on: string;
  issuer: string;
  revoked_at: string | null;
};

export default function VerifyCertificatePage() {
  const [verification, setVerification] = useState<Verification | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => {
      setCode(new URLSearchParams(window.location.search).get("code") ?? "");
    });
  }, []);

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setVerification(null);
    setBusy(true);
    try {
      setVerification(await request<Verification>(
        `/certificates/verify/${encodeURIComponent(code.trim())}/`,
        { authenticated: false },
      ));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Certificate verification failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicLayout>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-none border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-none bg-emerald-50 text-emerald-600"><ShieldCheck className="h-7 w-7" /></span>
          <h1 className="mt-5 font-heading text-3xl font-bold text-slate-900">Verify a Certificate</h1>
          <p className="mt-2 text-slate-600">Enter the certificate ID or scan the QR code to confirm authenticity.</p>
          <form className="mx-auto mt-8 flex max-w-lg gap-2" onSubmit={verify}>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input name="code" required value={code} onChange={(event) => setCode(event.target.value)} placeholder="e.g. GE-CERT-2026-000123" className="h-11 w-full rounded-none border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-emerald-500" />
            </div>
            <button disabled={busy} className="rounded-none bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{busy ? "Checking..." : "Verify"}</button>
          </form>
          {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
          {verification && (
            <div className={`mx-auto mt-6 max-w-lg border p-5 text-left ${verification.valid ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}>
              <p className={`font-semibold ${verification.valid ? "text-emerald-800" : "text-rose-800"}`}>
                {verification.valid ? "Certificate is valid" : `Certificate status: ${verification.status}`}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-slate-500">Certificate ID</dt><dd className="font-medium text-slate-800">{verification.number}</dd></div>
                <div><dt className="text-slate-500">Issued to</dt><dd className="font-medium text-slate-800">{verification.holder_name}</dd></div>
                <div className="col-span-2"><dt className="text-slate-500">Course</dt><dd className="font-medium text-slate-800">{verification.course_title}</dd></div>
                <div><dt className="text-slate-500">Issuer</dt><dd className="font-medium text-slate-800">{verification.issuer}</dd></div>
                <div><dt className="text-slate-500">Issued</dt><dd className="font-medium text-slate-800">{new Date(verification.issued_at).toLocaleDateString()}</dd></div>
              </dl>
            </div>
          )}
          <p className="mt-4 text-xs text-slate-500">Certificates issued by Green Education include a unique ID and QR code for public verification.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
