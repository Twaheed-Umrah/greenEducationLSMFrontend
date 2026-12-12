"use client";

import { useState } from "react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Reconciliation = { id: number; kind: string; reference: string; outcome: string; detail: unknown; created_at: string };
type RunResult = { payments: unknown; refunds: unknown };
export default function AdminReconciliationPage() {
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState("");
  const [outcome, setOutcome] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const params = new URLSearchParams({ page: String(page) });
  if (kind) params.set("kind", kind);
  if (outcome) params.set("outcome", outcome);
  const resource = useApiResource<Page<Reconciliation> | Reconciliation[]>(`/admin/reconciliation/?${params.toString()}`);
  const records = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  async function runReconciliation() {
    if (!window.confirm("Run payment and refund reconciliation now? This calls the gateway reconciliation logic and writes audit results.")) return;
    setBusy(true); setError(""); setResult(null);
    try { setResult(await request<RunResult>("/admin/reconciliation/run/", { method: "POST" })); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to run reconciliation."); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Finance · controls</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Payment reconciliation</h1><p className="mt-1 text-slate-600">Review prior reconciliation results or trigger a fresh payment/refund check.</p></div><button type="button" disabled={busy} onClick={() => void runReconciliation()} className="bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Reconciling…" : "Run reconciliation"}</button></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{result && <div role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><p className="font-semibold">Reconciliation run result</p><pre className="mt-2 overflow-auto text-xs">{JSON.stringify(result, null, 2)}</pre></div>}
      <div className="grid gap-3 sm:grid-cols-2"><input value={kind} onChange={(event) => { setKind(event.target.value); setPage(1); }} aria-label="Filter reconciliation kind" placeholder="Kind" className="h-10 border border-slate-200 bg-white px-3 text-sm" /><input value={outcome} onChange={(event) => { setOutcome(event.target.value); setPage(1); }} aria-label="Filter reconciliation outcome" placeholder="Outcome" className="h-10 border border-slate-200 bg-white px-3 text-sm" /></div>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="overflow-x-auto border border-slate-200 bg-white"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">Created</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Outcome</th><th className="px-4 py-3">Detail</th></tr></thead><tbody className="divide-y divide-slate-100">{records.map((item) => <tr key={item.id}><td className="px-4 py-3 text-slate-500">{new Date(item.created_at).toLocaleString()}</td><td className="px-4 py-3">{item.kind}</td><td className="px-4 py-3 font-mono text-xs">{item.reference}</td><td className="px-4 py-3">{item.outcome}</td><td className="px-4 py-3 text-slate-600"><pre className="whitespace-pre-wrap text-xs">{JSON.stringify(item.detail)}</pre></td></tr>)}{records.length === 0 && !resource.loading && !resource.error && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No reconciliation records.</td></tr>}</tbody></table></div>
      {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} records · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
