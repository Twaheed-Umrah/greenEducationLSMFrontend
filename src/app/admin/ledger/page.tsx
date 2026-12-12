"use client";

import { useState } from "react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Entry = { id: number; entry_type: string; amount: string; currency: string; order: number | null; payment: number | null; refund: number | null; description: string; created_at: string };
const entryTypes = ["payment", "refund", "tax_collected", "tax_reversed", "correction"];

export default function AdminLedgerPage() {
  const [page, setPage] = useState(1);
  const [entryType, setEntryType] = useState("");
  const [orderId, setOrderId] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (entryType) params.set("entry_type", entryType);
  if (orderId.trim()) params.set("order", orderId.trim());
  const resource = useApiResource<Page<Entry> | Entry[]>(`/admin/ledger/?${params.toString()}`);
  const entries = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Finance · restricted</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Immutable finance ledger</h1><p className="mt-1 text-slate-600">Inspect posted accounting entries. This screen is read-only and requires sensitive-finance permission.</p></header>
      <div className="grid gap-3 sm:grid-cols-2"><select value={entryType} onChange={(event) => { setEntryType(event.target.value); setPage(1); }} aria-label="Filter ledger entry type" className="h-10 border border-slate-200 bg-white px-3 text-sm"><option value="">All entry types</option>{entryTypes.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select><input type="number" min="1" value={orderId} onChange={(event) => { setOrderId(event.target.value); setPage(1); }} aria-label="Filter ledger by order ID" placeholder="Order ID" className="h-10 border border-slate-200 bg-white px-3 text-sm" /></div>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="overflow-x-auto border border-slate-200 bg-white"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">Entry</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">References</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Created</th></tr></thead><tbody className="divide-y divide-slate-100">{entries.map((entry) => <tr key={entry.id}><td className="px-4 py-3 font-medium">#{entry.id}</td><td className="px-4 py-3 capitalize">{entry.entry_type.replaceAll("_", " ")}</td><td className="px-4 py-3 font-semibold">{entry.currency} {Number(entry.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td><td className="px-4 py-3 text-xs text-slate-500">{[entry.order && `order ${entry.order}`, entry.payment && `payment ${entry.payment}`, entry.refund && `refund ${entry.refund}`].filter(Boolean).join(" · ") || "—"}</td><td className="px-4 py-3 text-slate-600">{entry.description}</td><td className="px-4 py-3 text-slate-500">{new Date(entry.created_at).toLocaleString()}</td></tr>)}{entries.length === 0 && !resource.loading && !resource.error && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No ledger entries match.</td></tr>}</tbody></table></div>
      {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} entries · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
