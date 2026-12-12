"use client";

import { useState } from "react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Payout = {
  id: number; gross_amount: string; tds_rate: string; tds_amount: string; net_amount: string; status: string;
  requested_at: string; decided_at: string | null; reject_reason: string; paid_at: string | null; payment_reference: string;
  statement: Record<string, unknown>; teacher: { id: number; name: string; email: string };
};
type FinanceSummary = { earnings_pending: string; earnings_available: string; earnings_locked: string; earnings_paid: string; payouts: Record<string, { count: number; net: string; tds: string }>; ledger_issues: unknown[] };
type Action = "reject" | "paid" | "failed";
const money = (value: string | number) => `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const statuses = ["requested", "approved", "rejected", "paid", "failed"];

export default function AdminPayoutsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [teacher, setTeacher] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [actionValue, setActionValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  if (teacher.trim()) params.set("teacher", teacher.trim());
  const resource = useApiResource<Page<Payout> | Payout[]>(`/admin/payouts/?${params.toString()}`);
  const summaryResource = useApiResource<FinanceSummary>("/admin/finance/summary/");
  const detail = useApiResource<Payout>(selectedId ? `/admin/payouts/${selectedId}/` : null, true, Boolean(selectedId));
  const payouts = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  const summary = summaryResource.data;

  async function approve(payout: Payout) {
    if (!window.confirm(`Approve payout #${payout.id} for ${money(payout.net_amount)} net to ${payout.teacher.name}?`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request<Payout>(`/admin/payouts/${payout.id}/approve/`, { method: "POST" });
      setNotice(`Payout #${payout.id} approved.`); await Promise.all([resource.reload(), summaryResource.reload()]);
      if (selectedId === payout.id) await detail.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to approve payout."); }
    finally { setBusy(false); }
  }

  async function submitAction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || !action || !actionValue.trim()) return;
    const endpoint = action === "paid" ? "paid" : action;
    const payload = action === "paid" ? { reference: actionValue.trim() } : { reason: actionValue.trim() };
    setBusy(true); setError(""); setNotice("");
    try {
      await request<Payout>(`/admin/payouts/${selectedId}/${endpoint}/`, { method: "POST", body: payload });
      setNotice(action === "paid" ? "Payout marked paid." : `Payout marked ${action}.`);
      setAction(null); setActionValue("");
      await Promise.all([resource.reload(), summaryResource.reload(), detail.reload()]);
    } catch (reason) { setError(reason instanceof Error ? reason.message : `Unable to mark payout ${action}.`); }
    finally { setBusy(false); }
  }

  function openAction(nextAction: Action, payout: Payout) {
    setSelectedId(payout.id);
    setAction(nextAction);
    setActionValue("");
    setError("");
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Finance</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Teacher payouts</h1><p className="mt-1 text-slate-600">Review requests, inspect frozen statements, and record approval or settlement outcomes.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <RequestNotice loading={summaryResource.loading} error={summaryResource.error} />
      {summary && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[["Pending earnings", summary.earnings_pending], ["Available", summary.earnings_available], ["Locked in payouts", summary.earnings_locked], ["Paid earnings", summary.earnings_paid]].map(([label, amount]) => <article key={label} className="border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-bold text-slate-900">{money(amount)}</p></article>)}</div>}
      {summary && summary.ledger_issues.length > 0 && <p role="alert" className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Finance ledger check reports {summary.ledger_issues.length} issue(s); review before processing payouts.</p>}
      <div className="grid gap-3 sm:grid-cols-2"><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter payout status" className="h-10 border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value}</option>)}</select><input type="number" min="1" value={teacher} onChange={(event) => { setTeacher(event.target.value); setPage(1); }} aria-label="Filter by teacher ID" placeholder="Teacher user ID" className="h-10 border border-slate-200 bg-white px-3 text-sm" /></div>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="space-y-3">{payouts.map((payout) => <article key={payout.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Payout #{payout.id} · {payout.teacher.name}</h2><p className="text-sm text-slate-500">{payout.teacher.email} · {new Date(payout.requested_at).toLocaleString()}</p></div><span className="border border-slate-200 px-2.5 py-1 text-xs font-semibold capitalize">{payout.status}</span></div><div className="grid gap-3 sm:grid-cols-3"><p className="text-sm">Gross <strong>{money(payout.gross_amount)}</strong></p><p className="text-sm">TDS ({payout.tds_rate}%) <strong>{money(payout.tds_amount)}</strong></p><p className="text-sm">Net <strong>{money(payout.net_amount)}</strong></p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => { setSelectedId(payout.id); setAction(null); }} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">View statement</button>{payout.status === "requested" && <><button type="button" disabled={busy} onClick={() => void approve(payout)} className="bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Approve</button><button type="button" disabled={busy} onClick={() => openAction("reject", payout)} className="border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Reject</button></>}{payout.status === "approved" && <><button type="button" disabled={busy} onClick={() => openAction("paid", payout)} className="bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Mark paid</button><button type="button" disabled={busy} onClick={() => openAction("failed", payout)} className="border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Mark failed</button></>}</div></article>)}{payouts.length === 0 && !resource.loading && !resource.error && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No payout requests match these filters.</p>}</div>
      {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} payouts · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}
      {selectedId && !action && <div role="dialog" aria-modal="true" aria-label="Payout statement" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto bg-white p-5 shadow-xl"><div className="flex justify-between"><div><h2 className="font-heading text-lg font-bold">Payout statement #{selectedId}</h2><p className="text-sm text-slate-500">Bank details are masked by the server.</p></div><button type="button" onClick={() => setSelectedId(null)} className="text-sm font-semibold text-emerald-800">Close</button></div><div className="mt-3"><RequestNotice loading={detail.loading} error={detail.error} /></div>{detail.data && <div className="mt-4 space-y-3"><p className="text-sm">{detail.data.teacher.name} · {detail.data.teacher.email}</p><p className="text-sm">Status: {detail.data.status} · requested {new Date(detail.data.requested_at).toLocaleString()}</p><div className="grid grid-cols-3 gap-3 text-sm"><p>Gross {money(detail.data.gross_amount)}</p><p>TDS {money(detail.data.tds_amount)}</p><p>Net {money(detail.data.net_amount)}</p></div><pre className="overflow-auto border border-slate-100 bg-slate-50 p-3 text-xs">{JSON.stringify(detail.data.statement, null, 2)}</pre>{detail.data.reject_reason && <p className="text-sm text-rose-700">Rejection: {detail.data.reject_reason}</p>}{detail.data.payment_reference && <p className="text-sm text-slate-600">Payment reference: {detail.data.payment_reference}</p>}</div>}</section></div>}
      {selectedId && action && <div role="dialog" aria-modal="true" aria-label={`${action} payout`} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><form onSubmit={submitAction} className="w-full max-w-md space-y-4 bg-white p-5 shadow-xl"><h2 className="font-heading text-lg font-bold capitalize">{action === "paid" ? "Record payout payment" : `${action} payout`}</h2><p className="text-sm text-slate-600">{action === "paid" ? "Enter the bank / UTR payment reference." : action === "reject" ? "A rejection reason is required; the available earnings will be returned to the teacher." : "A failure reason is required; the earnings will be returned to the teacher."}</p><label className="block text-sm font-medium">{action === "paid" ? "Reference" : "Reason"}<textarea required maxLength={300} value={actionValue} onChange={(event) => setActionValue(event.target.value)} rows={3} className="mt-1 w-full border border-slate-200 p-3" /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => { setAction(null); setActionValue(""); }} className="border border-slate-300 px-4 py-2 text-sm">Cancel</button><button disabled={busy} className="bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Confirm"}</button></div></form></div>}
    </div>
  );
}
