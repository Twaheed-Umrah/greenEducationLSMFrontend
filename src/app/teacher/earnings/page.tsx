"use client";

import { useState } from "react";
import { ArrowUpRight, Download, DollarSign, Wallet } from "lucide-react";
import { downloadFile, listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type EarningSummary = {
  pending: string;
  available: string;
  locked: string;
  paid: string;
  clawback_pending: string;
  lifetime_earned: string;
  min_payout: string;
  open_payout: number | null;
};
type Earning = {
  id: number;
  course: number;
  course_title: string;
  sale_amount: string;
  platform_fee: string;
  teacher_amount: string;
  reversed_amount: string;
  payable: string;
  status: string;
  created_at: string;
};
type Payout = {
  id: number;
  gross_amount: string;
  tds_amount: string;
  net_amount: string;
  status: string;
  requested_at: string;
  reject_reason: string;
  paid_at: string | null;
  payment_reference: string;
};

const money = (amount: string | number | undefined) =>
  amount === undefined ? "—" : `₹${Number(amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const statusClass = (status: string) =>
  ["paid", "completed"].includes(status) ? "bg-emerald-50 text-emerald-700" :
  ["requested", "approved", "processing"].includes(status) ? "bg-amber-50 text-amber-700" :
  ["rejected", "failed"].includes(status) ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-700";

export default function EarningsPage() {
  const { data: summary, loading, error } = useApiResource<EarningSummary>("/teacher/earnings/summary/");
  const earningsResource = useApiResource<Page<Earning>>("/teacher/earnings/");
  const payoutsResource = useApiResource<Page<Payout>>("/teacher/payouts/");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedPayoutId, setSelectedPayoutId] = useState<number | null>(null);
  const payoutDetailResource = useApiResource<Payout & { statement: Record<string, unknown> }>(
    selectedPayoutId ? `/teacher/payouts/${selectedPayoutId}/` : null,
    true,
    Boolean(selectedPayoutId),
  );

  const earnings = listResults(earningsResource.data ?? []);
  const payouts = listResults(payoutsResource.data ?? []);
  const cards = [
    { label: "Lifetime Earnings", value: summary?.lifetime_earned, icon: DollarSign },
    { label: "Available Balance", value: summary?.available, icon: Wallet },
    { label: "Pending Earnings", value: summary?.pending, icon: ArrowUpRight },
    { label: "Paid Out", value: summary?.paid, icon: DollarSign },
  ];

  async function requestPayout() {
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const payout = await request<Payout>("/teacher/payouts/", { method: "POST" });
      setActionMessage(`Payout request #${payout.id} submitted.`);
      await Promise.all([payoutsResource.reload(), earningsResource.reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to request a payout.");
    } finally {
      setBusy(false);
    }
  }

  async function exportEarnings() {
    setBusy(true);
    setActionError("");
    try {
      await downloadFile("/teacher/earnings/export/?fmt=csv", "teacher-earnings.csv");
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to download the earnings statement.");
    } finally {
      setBusy(false);
    }
  }

  async function exportPayout(payout: Payout) {
    setBusy(true);
    setActionError("");
    try {
      await downloadFile(`/teacher/payouts/${payout.id}/export/?fmt=csv`, `payout-${payout.id}.csv`);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to download the payout statement.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Earnings &amp; Payouts</h1>
          <p className="mt-1 text-slate-600">Track your revenue, commissions, and payout history.</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={exportEarnings}
          className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4" /> Download Statement
        </button>
      </div>
      <RequestNotice loading={loading} error={error} />
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-none border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-none bg-blue-50 text-blue-700"><Icon className="h-5 w-5" /></span>
              <div><p className="text-xs text-slate-500">{label}</p><p className="font-heading text-xl font-bold text-slate-900">{money(value)}</p></div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-heading text-lg font-bold text-slate-900">Earnings by Course</h2>
          <RequestNotice loading={earningsResource.loading} error={earningsResource.error} />
          <div className="mt-4 space-y-4">
            {earnings.map((earning) => (
              <div key={earning.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0">
                <div><p className="font-medium text-slate-800">{earning.course_title}</p><p className="text-xs text-slate-500">{new Date(earning.created_at).toLocaleDateString()} · {earning.status}</p></div>
                <span className="text-sm font-semibold text-slate-900">{money(earning.payable)}</span>
              </div>
            ))}
            {earnings.length === 0 && !earningsResource.loading && !earningsResource.error &&
              <p className="text-sm text-slate-500">No earnings have been recorded yet.</p>}
          </div>
          {summary && <p className="mt-4 text-xs text-slate-500">Clawback balance: {money(summary.clawback_pending)} · Minimum payout: {money(summary.min_payout)}</p>}
        </section>

        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-slate-900">Payout History</h2>
            <button
              type="button"
              disabled={busy || Boolean(summary?.open_payout) || Number(summary?.available ?? 0) < Number(summary?.min_payout ?? 0)}
              onClick={requestPayout}
              className="rounded-none bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {summary?.open_payout ? `Payout #${summary.open_payout} pending` : "Request Payout"}
            </button>
          </div>
          <RequestNotice loading={payoutsResource.loading} error={payoutsResource.error} />
          <div className="mt-4 space-y-3">
            {payouts.map((payout) => (
              <div key={payout.id} className="rounded-none border border-slate-100 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-slate-900">Payout #{payout.id}</p>
                  <span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${statusClass(payout.status)}`}>{payout.status}</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-slate-600">
                  <div><p className="text-slate-400">Gross</p><p className="font-medium text-slate-800">{money(payout.gross_amount)}</p></div>
                  <div><p className="text-slate-400">TDS</p><p className="font-medium text-slate-800">{money(payout.tds_amount)}</p></div>
                  <div><p className="text-slate-400">Net</p><p className="font-medium text-slate-800">{money(payout.net_amount)}</p></div>
                </div>
                <p className="mt-2 text-xs text-slate-500">{new Date(payout.requested_at).toLocaleDateString()}{payout.payment_reference ? ` · Ref: ${payout.payment_reference}` : ""}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => setSelectedPayoutId(payout.id)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">View statement</button>
                  <button type="button" disabled={busy} onClick={() => void exportPayout(payout)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">Export CSV</button>
                </div>
              </div>
            ))}
            {payouts.length === 0 && !payoutsResource.loading && !payoutsResource.error &&
              <p className="text-sm text-slate-500">No payouts have been requested.</p>}
          </div>
        </section>
      </div>
      {selectedPayoutId && <div role="dialog" aria-modal="true" aria-label="Payout statement details" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-none bg-white p-5 shadow-xl"><div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Payout statement #{selectedPayoutId}</h2><p className="text-sm text-slate-500">The server masks sensitive bank details.</p></div><button type="button" onClick={() => setSelectedPayoutId(null)} className="text-sm font-semibold text-blue-700">Close</button></div><div className="mt-4"><RequestNotice loading={payoutDetailResource.loading} error={payoutDetailResource.error} /></div>{payoutDetailResource.data && <div className="mt-4 space-y-3"><p className="text-sm capitalize text-slate-700">{payoutDetailResource.data.status} · requested {new Date(payoutDetailResource.data.requested_at).toLocaleString()}</p><div className="grid grid-cols-3 gap-3 text-sm"><p>Gross {money(payoutDetailResource.data.gross_amount)}</p><p>TDS {money(payoutDetailResource.data.tds_amount)}</p><p>Net {money(payoutDetailResource.data.net_amount)}</p></div>{payoutDetailResource.data.reject_reason && <p className="text-sm text-rose-700">Rejection: {payoutDetailResource.data.reject_reason}</p>}{payoutDetailResource.data.payment_reference && <p className="text-sm text-slate-600">Reference: {payoutDetailResource.data.payment_reference}</p>}<pre className="overflow-auto border border-slate-100 bg-slate-50 p-3 text-xs">{JSON.stringify(payoutDetailResource.data.statement, null, 2)}</pre></div>}</section></div>}
    </div>
  );
}
