"use client";

import { useState } from "react";
import { Download, Search } from "lucide-react";
import { downloadFile, listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type AuditEntry = { id: number; created_at: string; actor: number | null; actor_email: string; action: string; target_type: string; target_id: string; target_repr: string; metadata: Record<string, unknown>; ip_address: string | null; request_id: string };
export default function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [targetType, setTargetType] = useState("");
  const [targetId, setTargetId] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (actor.trim()) params.set("actor", actor.trim());
  if (action.trim()) params.set("action", action.trim());
  if (targetType.trim()) params.set("target_type", targetType.trim());
  if (targetId.trim()) params.set("target_id", targetId.trim());
  if (query.trim()) params.set("q", query.trim());
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const resource = useApiResource<Page<AuditEntry> | AuditEntry[]>(`/admin/audit-logs/?${params.toString()}`);
  const entries = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  async function exportLogs(fmt: "csv" | "xlsx") {
    setBusy(true); setError("");
    try { await downloadFile(`/admin/audit-logs/export/?${params.toString()}&fmt=${fmt}`, `audit-log.${fmt}`); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to export audit logs."); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Platform operations · immutable</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Audit logs</h1><p className="mt-1 text-slate-600">Search and export the append-only administrator activity trail. Entries cannot be edited or deleted.</p></div><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void exportLogs("csv")} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50"><Download className="h-4 w-4" />CSV</button><button type="button" disabled={busy} onClick={() => void exportLogs("xlsx")} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50"><Download className="h-4 w-4" />XLSX</button></div></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label className="relative"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} aria-label="Search audit log" placeholder="Search actor/action/target" className="h-10 w-full border border-slate-200 bg-white pl-9 pr-3 text-sm" /></label><input type="number" min="1" value={actor} onChange={(event) => { setActor(event.target.value); setPage(1); }} aria-label="Filter audit actor ID" placeholder="Actor user ID" className="h-10 border border-slate-200 bg-white px-3 text-sm" /><input value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }} aria-label="Filter audit action prefix" placeholder="Action prefix" className="h-10 border border-slate-200 bg-white px-3 text-sm" /><input value={targetType} onChange={(event) => { setTargetType(event.target.value); setPage(1); }} aria-label="Filter audit target type" placeholder="Target type" className="h-10 border border-slate-200 bg-white px-3 text-sm" /><input value={targetId} onChange={(event) => { setTargetId(event.target.value); setPage(1); }} aria-label="Filter audit target ID" placeholder="Target ID" className="h-10 border border-slate-200 bg-white px-3 text-sm" /><label className="text-xs font-medium text-slate-600">From<input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm" /></label><label className="text-xs font-medium text-slate-600">To<input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm" /></label></div>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <section className="space-y-3">{entries.map((entry) => <article key={entry.id} className="space-y-2 border border-slate-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="font-semibold text-slate-900">{entry.action}</h2><p className="text-xs text-slate-500">{new Date(entry.created_at).toLocaleString()} · {entry.actor_email || "system"} · actor #{entry.actor ?? "—"}</p></div><span className="text-xs text-slate-500">#{entry.id}</span></div><p className="text-sm text-slate-700">{entry.target_type || "—"} {entry.target_id && `#${entry.target_id}`} · {entry.target_repr || "—"}</p><div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500"><span>IP: {entry.ip_address ?? "—"}</span><span>Request: {entry.request_id || "—"}</span></div><details><summary className="cursor-pointer text-xs font-semibold text-emerald-800">Metadata</summary><pre className="mt-2 overflow-auto bg-slate-50 p-3 text-xs">{JSON.stringify(entry.metadata, null, 2)}</pre></details></article>)}{entries.length === 0 && !resource.loading && !resource.error && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No audit entries match these filters.</p>}</section>
      {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} entries · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
