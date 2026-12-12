"use client";

import { useState } from "react";
import { Search, Check, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Payment = {
  id: number;
  order: number;
  order_number: string;
  status: string;
  amount_paise: number;
  currency: string;
  method: string;
  captured_at: string | null;
  error_description: string;
  created_at: string;
};
type Refund = {
  id: number;
  order: number;
  order_number: string;
  order_item: number;
  amount: string;
  reason: string;
  status: string;
  reject_reason: string;
  requested_by_email: string | null;
  created_at: string;
};
type Dashboard = {
  revenue?: { month: string; orders: number; refunded: string; total: string };
  pending?: { refunds?: number; payouts?: number };
};
type FinanceSummary = {
  earnings_pending: string;
  earnings_available: string;
  earnings_locked: string;
  earnings_paid: string;
  payouts: Record<string, { count: number; net: string; tds: string }>;
  ledger_issues: unknown[];
};

const money = (amount: string | number, currency = "INR") =>
  `${currency} ${Number(amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const refundBadge = (status: string) => status === "succeeded" || status === "approved" ? "bg-emerald-50 text-emerald-700" : status === "requested" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700";

export default function AdminPaymentsPage() {
  const [search, setSearch] = useState("");
  const [refundToReject, setRefundToReject] = useState<Refund | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const paymentParams = new URLSearchParams();
  if (search.trim()) paymentParams.set("search", search.trim());
  const paymentPath = `/admin/payments/${paymentParams.toString() ? `?${paymentParams}` : ""}`;
  const paymentsResource = useApiResource<Page<Payment> | Payment[]>(paymentPath);
  const refundsResource = useApiResource<Page<Refund> | Refund[]>("/admin/refunds/");
  const dashboardResource = useApiResource<Dashboard>("/admin/dashboard/");
  const financeResource = useApiResource<FinanceSummary>("/admin/finance/summary/");
  const payments = listResults(paymentsResource.data ?? []);
  const refunds = listResults(refundsResource.data ?? []);
  const revenue = dashboardResource.data?.revenue;
  const payouts = financeResource.data?.payouts;
  const stats = [
    { label: "Revenue (Month)", value: revenue ? money(revenue.month) : "Restricted" },
    { label: "Transactions", value: revenue?.orders ?? "—" },
    { label: "Refunds (Pending)", value: dashboardResource.data?.pending?.refunds ?? "—" },
    { label: "Payout Pipeline", value: payouts ? money((Number(payouts.requested?.net ?? 0) + Number(payouts.approved?.net ?? 0)).toString()) : "Restricted" },
  ];

  async function approveRefund(refund: Refund) {
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/refunds/${refund.id}/approve/`, { method: "POST" });
      setActionMessage(`Refund ${refund.order_number} approved.`);
      await Promise.all([refundsResource.reload(), dashboardResource.reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to approve the refund.");
    } finally {
      setBusy(false);
    }
  }

  async function rejectRefund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!refundToReject) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/refunds/${refundToReject.id}/reject/`, { method: "POST", body: { reason: reason.trim() } });
      setActionMessage(`Refund ${refundToReject.order_number} rejected.`);
      setRefundToReject(null);
      setReason("");
      await Promise.all([refundsResource.reload(), dashboardResource.reload()]);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to reject the refund.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div><h1 className="font-heading text-2xl font-bold text-slate-900">Payments &amp; Finance</h1><p className="mt-1 text-slate-600">Monitor transactions, refunds, revenue, and teacher payout liability.</p></div>
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}
      {dashboardResource.error && <p role="alert" className="text-sm text-rose-700">{dashboardResource.error}</p>}
      <div className="grid gap-4 sm:grid-cols-4">{stats.map((stat) => <div key={stat.label} className="rounded-none border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{stat.label}</p><p className="mt-1 font-heading text-xl font-bold text-slate-900">{stat.value}</p></div>)}</div>
      {financeResource.error && <p className="text-sm text-slate-500">Payout liability summary: {financeResource.error}</p>}

      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-heading text-lg font-bold text-slate-900">Payment Transactions</h2><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order or payment..." className="h-9 rounded-none border border-slate-200 pl-9 pr-3 text-sm outline-none" /></div></div>
        <RequestNotice loading={paymentsResource.loading} error={paymentsResource.error} />
        <div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="text-slate-500"><tr><th className="py-2 pr-4 font-medium">Payment</th><th className="py-2 pr-4 font-medium">Order</th><th className="py-2 pr-4 font-medium">Amount</th><th className="py-2 pr-4 font-medium">Method</th><th className="py-2 pr-4 font-medium">Date</th><th className="py-2 font-medium">Status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{payments.map((payment) => <tr key={payment.id}><td className="py-3 pr-4 font-medium text-slate-900">#{payment.id}</td><td className="py-3 pr-4 text-slate-700">{payment.order_number}</td><td className="py-3 pr-4 font-medium">{money(payment.amount_paise / 100, payment.currency)}</td><td className="py-3 pr-4 text-slate-600">{payment.method || "—"}</td><td className="py-3 pr-4 text-slate-500">{new Date(payment.created_at).toLocaleDateString()}</td><td className="py-3"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${refundBadge(payment.status)}`}>{payment.status}</span>{payment.error_description && <p className="mt-1 text-xs text-rose-700">{payment.error_description}</p>}</td></tr>)}
          {payments.length === 0 && !paymentsResource.loading && !paymentsResource.error && <tr><td colSpan={6} className="py-8 text-center text-slate-500">No payments found.</td></tr>}</tbody>
        </table></div>
      </section>

      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Refund Requests</h2>
        <RequestNotice loading={refundsResource.loading} error={refundsResource.error} />
        <div className="mt-4 space-y-3">{refunds.map((refund) => <div key={refund.id} className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-slate-100 p-4">
          <div><p className="font-medium text-slate-900">Refund #{refund.id} · Order {refund.order_number} <span className="text-slate-500">({money(refund.amount)})</span></p><p className="text-sm text-slate-500">Reason: {refund.reason}{refund.requested_by_email ? ` · ${refund.requested_by_email}` : ""}</p></div>
          <div className="flex items-center gap-2">{refund.status === "requested" ? <><button type="button" disabled={busy} onClick={() => approveRefund(refund)} className="inline-flex items-center gap-1 rounded-none bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> Approve</button><button type="button" disabled={busy} onClick={() => setRefundToReject(refund)} className="inline-flex items-center gap-1 rounded-none bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50"><X className="h-3.5 w-3.5" /> Reject</button></> : <span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${refundBadge(refund.status)}`}>{refund.status}</span>}</div>
        </div>)}
        {refunds.length === 0 && !refundsResource.loading && !refundsResource.error && <p className="text-sm text-slate-500">No refund requests.</p>}</div>
      </section>

      {refundToReject && <div role="dialog" aria-modal="true" aria-label="Reject refund request" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><form onSubmit={rejectRefund} className="w-full max-w-md rounded-none bg-white p-5 shadow-xl"><h2 className="font-heading text-lg font-bold text-slate-900">Reject refund #{refundToReject.id}</h2><label className="mt-4 block text-sm font-medium text-slate-700">Reason<textarea required maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className="mt-1 w-full rounded-none border border-slate-200 p-3" /></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setRefundToReject(null)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button disabled={busy} className="rounded-none bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Reject refund"}</button></div></form></div>}
    </div>
  );
}
