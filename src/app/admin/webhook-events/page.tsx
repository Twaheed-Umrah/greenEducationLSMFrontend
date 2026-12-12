"use client";

import { useState } from "react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type WebhookEvent = { id: number; event_id: string; event_type: string; status: string; attempts: number; last_error: string; razorpay_order_id: string; razorpay_payment_id: string; created_at: string; processed_at: string | null };
export default function AdminWebhookEventsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [eventType, setEventType] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  if (eventType) params.set("event_type", eventType);
  if (search.trim()) params.set("search", search.trim());
  const resource = useApiResource<Page<WebhookEvent> | WebhookEvent[]>(`/admin/webhook-events/?${params.toString()}`);
  const events = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  async function retry(item: WebhookEvent) {
    if (!window.confirm(`Retry webhook event ${item.event_id}? Processing may trigger idempotent payment/refund side effects.`)) return;
    setBusyId(item.id); setError(""); setNotice("");
    try { const updated = await request<WebhookEvent>(`/admin/webhook-events/${item.id}/retry/`, { method: "POST" }); setNotice(`Event ${updated.event_id} processed with status "${updated.status}".`); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to retry webhook event."); }
    finally { setBusyId(null); }
  }
  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Finance · webhooks</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Payment webhook events</h1><p className="mt-1 text-slate-600">Inspect recorded gateway events and retry processing where permitted. Raw payloads and secrets are not exposed.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid gap-3 sm:grid-cols-3"><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter webhook status" className="h-10 border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option>{["received", "processed", "failed", "ignored"].map((item) => <option key={item} value={item}>{item}</option>)}</select><input value={eventType} onChange={(event) => { setEventType(event.target.value); setPage(1); }} placeholder="Event type" aria-label="Filter webhook event type" className="h-10 border border-slate-200 bg-white px-3 text-sm" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Event ID / Razorpay ID" aria-label="Search webhook events" className="h-10 border border-slate-200 bg-white px-3 text-sm" /></div>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="space-y-3">{events.map((item) => <article key={item.id} className="space-y-2 border border-slate-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{item.event_type} · {item.status}</h2><p className="text-xs text-slate-500">{item.event_id} · {new Date(item.created_at).toLocaleString()} · attempts {item.attempts}</p></div><span className="text-xs text-slate-500">#{item.id}</span></div><p className="text-xs text-slate-600">Order {item.razorpay_order_id || "—"} · Payment {item.razorpay_payment_id || "—"}</p>{item.last_error && <p className="border-l-2 border-rose-300 pl-3 text-sm text-rose-700">{item.last_error}</p>}<div className="flex items-center justify-between"><p className="text-xs text-slate-500">{item.processed_at ? `Processed ${new Date(item.processed_at).toLocaleString()}` : "Not processed"}</p><button type="button" disabled={busyId === item.id || item.status === "processed" || item.status === "ignored"} onClick={() => void retry(item)} className="border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800 disabled:opacity-40">{busyId === item.id ? "Retrying…" : "Retry processing"}</button></div></article>)}{events.length === 0 && !resource.loading && !resource.error && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No webhook events match.</p>}</div>
      {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} events · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
