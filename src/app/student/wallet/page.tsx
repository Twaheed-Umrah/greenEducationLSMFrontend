"use client";

import { useState } from "react";
import { Copy, Wallet } from "lucide-react";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type WalletData = {
  credit_balance: string;
  referral_code: string;
  referrals: number;
  rewarded: number;
  history: { amount: string; reason: string; created_at: string }[];
};

export default function StudentWalletPage() {
  const resource = useApiResource<WalletData>("/me/wallet/");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  async function copyReferralCode() {
    if (!resource.data?.referral_code) return;
    setCopyError("");
    try {
      await navigator.clipboard.writeText(resource.data.referral_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyError("Clipboard access is unavailable. Select and copy the referral code manually.");
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Payments</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Wallet &amp; referrals</h1><p className="mt-1 text-slate-600">View your available credit, referral activity, and wallet ledger.</p></header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {resource.data && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <article className="border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-emerald-800"><Wallet className="h-5 w-5" /><span className="text-sm font-semibold">Available credit</span></div><p className="mt-3 font-heading text-2xl font-bold text-slate-900">{resource.data.credit_balance}</p></article>
          <article className="border border-slate-200 bg-white p-5"><p className="text-sm font-semibold text-slate-600">Referrals</p><p className="mt-3 font-heading text-2xl font-bold text-slate-900">{resource.data.referrals}</p><p className="mt-1 text-xs text-slate-500">{resource.data.rewarded} rewarded</p></article>
          <article className="border border-slate-200 bg-white p-5"><p className="text-sm font-semibold text-slate-600">Your referral code</p><div className="mt-3 flex items-center justify-between gap-2"><code className="font-bold text-slate-900">{resource.data.referral_code}</code><button type="button" onClick={() => void copyReferralCode()} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"><Copy className="h-3.5 w-3.5" />{copied ? "Copied" : "Copy"}</button></div>{copyError && <p role="status" className="mt-2 text-xs text-amber-700">{copyError}</p>}</article>
        </div>
        <section className="border border-slate-200 bg-white"><div className="border-b border-slate-100 p-4"><h2 className="font-heading text-lg font-bold text-slate-900">Credit history</h2></div><div className="divide-y divide-slate-100">{resource.data.history.map((entry, index) => <article key={`${entry.created_at}-${index}`} className="flex flex-wrap justify-between gap-3 p-4 text-sm"><div><p className="font-medium text-slate-900">{entry.reason.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-slate-500">{new Date(entry.created_at).toLocaleString()}</p></div><span className={`font-semibold ${Number(entry.amount) < 0 ? "text-rose-700" : "text-emerald-700"}`}>{entry.amount}</span></article>)}{resource.data.history.length === 0 && <p className="p-5 text-sm text-slate-500">No wallet activity yet.</p>}</div></section>
      </>}
    </div>
  );
}
