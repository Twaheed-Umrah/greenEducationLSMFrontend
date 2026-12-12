"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { downloadFile, listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Subscriber = { id: number; email: string; status: "pending" | "confirmed" | "unsubscribed"; confirmed_at: string | null; unsubscribed_at: string | null; created_at: string };
const input = "h-10 rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";

export default function SubscribersPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resource = useApiResource<Page<Subscriber> | Subscriber[]>(`/admin/cms/subscribers/?page=${page}${status ? `&status=${status}` : ""}`);
  const subscribers = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;

  async function exportList(format: "csv" | "xlsx") {
    setBusy(true); setError("");
    try { await downloadFile(`/admin/cms/subscribers/export/?fmt=${format}`, `newsletter-subscribers.${format}`); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to export subscribers."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Audience</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Newsletter subscribers</h1><p className="mt-1 text-sm text-slate-600">Review double-opt-in status. Exports include only confirmed, active subscribers.</p></header>
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <section className="overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div><h2 className="font-heading text-lg font-semibold text-slate-900">Audience list</h2><p className="mt-1 text-sm text-slate-500">Confirmation and unsubscribe dates come from the backend.</p></div>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="subscriber-status">Filter subscriber status</label><select id="subscriber-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={input}><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="pending">Pending</option><option value="unsubscribed">Unsubscribed</option></select>
            <button type="button" disabled={busy} onClick={() => void exportList("csv")} className="inline-flex items-center gap-2 rounded-md border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"><Download className="h-4 w-4" />CSV</button>
            <button type="button" disabled={busy} onClick={() => void exportList("xlsx")} className="inline-flex items-center gap-2 rounded-md bg-emerald-800 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Download className="h-4 w-4" />Excel</button>
          </div>
        </div>
        <RequestNotice loading={resource.loading} error={resource.error} />
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-emerald-50/60 text-xs uppercase tracking-wide text-emerald-900"><tr><th className="px-5 py-3 font-semibold">Email</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Confirmed</th><th className="px-5 py-3 font-semibold">Joined</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {subscribers.map((subscriber) => <tr key={subscriber.id}><td className="px-5 py-3 font-medium text-slate-800">{subscriber.email}</td><td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${subscriber.status === "confirmed" ? "bg-emerald-50 text-emerald-800" : subscriber.status === "pending" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{subscriber.status}</span></td><td className="px-5 py-3 text-slate-600">{subscriber.confirmed_at ? new Date(subscriber.confirmed_at).toLocaleDateString() : "—"}</td><td className="px-5 py-3 text-slate-600">{new Date(subscriber.created_at).toLocaleDateString()}</td></tr>)}
            </tbody>
          </table>
        </div>
        {!resource.loading && !resource.error && subscribers.length === 0 && <p className="p-6 text-sm text-slate-500">No subscribers match this filter.</p>}
        {pageInfo && <nav aria-label="Subscriber pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((v) => Math.max(1, v - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} subscribers</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((v) => v + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button></nav>}
      </section>
    </div>
  );
}
