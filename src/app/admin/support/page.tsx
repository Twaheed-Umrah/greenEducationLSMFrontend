"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Ticket = {
  id: number;
  number: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  customer: { id: number; name: string } | null;
  assigned_to: { id: number; name: string } | null;
  created_at: string;
  updated_at: string;
};
type TicketReply = { id: number; author: { name: string; is_staff: boolean } | null; body: string; is_internal: boolean; created_at: string };
type TicketDetail = Ticket & { replies: TicketReply[] };
type TicketStats = { by_status: Record<string, number>; open_by_priority: Record<string, number>; unassigned: number };

const badge = (status: string) => status === "open" || status === "pending" ? "bg-amber-50 text-amber-700" : status === "closed" ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700";
const priorityClass = (priority: string) => priority === "high" ? "text-rose-600" : priority === "normal" ? "text-amber-600" : "text-slate-600";

export default function AdminSupportPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [assigned, setAssigned] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reply, setReply] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (query.trim()) params.set("q", query.trim());
  if (status) params.set("status", status);
  if (priority) params.set("priority", priority);
  if (category) params.set("category", category);
  if (assignedUserId) params.set("assigned", assignedUserId);
  else if (assigned) params.set("assigned", assigned);
  const queryString = params.toString();
  const ticketsResource = useApiResource<Page<Ticket> | Ticket[]>(`/admin/support/tickets/${queryString ? `?${queryString}` : ""}`);
  const statsResource = useApiResource<TicketStats>("/admin/support/tickets/stats/");
  const detailResource = useApiResource<TicketDetail>(selectedId ? `/admin/support/tickets/${selectedId}/` : "", true, Boolean(selectedId));
  const tickets = listResults(ticketsResource.data ?? []);
  const pageInfo = ticketsResource.data && !Array.isArray(ticketsResource.data) ? ticketsResource.data : null;
  const stats = statsResource.data;

  async function updateTicket(patch: { status?: string; priority?: string }) {
    if (!selectedId) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/support/tickets/${selectedId}/`, { method: "PATCH", body: patch });
      setActionMessage("Ticket updated.");
      await Promise.all([detailResource.reload(), ticketsResource.reload(), statsResource.reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to update the ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/support/tickets/${selectedId}/`, {
        method: "POST",
        body: { body: reply.trim(), is_internal: internal },
      });
      setReply("");
      setActionMessage(internal ? "Internal note added." : "Reply sent.");
      await Promise.all([detailResource.reload(), ticketsResource.reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to send the ticket reply.");
    } finally {
      setBusy(false);
    }
  }

  async function assignTicket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/support/tickets/${selectedId}/assign/`, {
        method: "POST",
        body: { assignee: assigneeId.trim() || null },
      });
      setActionMessage(assigneeId.trim() ? "Ticket assignment updated." : "Ticket unassigned.");
      await Promise.all([detailResource.reload(), ticketsResource.reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to assign this ticket.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div><h1 className="font-heading text-2xl font-bold text-slate-900">Support Tickets</h1><p className="mt-1 text-slate-600">Manage support requests, respond to customers, and track resolutions.</p></div>
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}
      <RequestNotice loading={statsResource.loading} error={statsResource.error} />
      <div className="grid gap-4 sm:grid-cols-4">{[
        { label: "Open", value: stats?.by_status.open ?? "—" },
        { label: "Pending", value: stats?.by_status.pending ?? "—" },
        { label: "Resolved", value: stats?.by_status.resolved ?? "—" },
        { label: "Unassigned", value: stats?.unassigned ?? "—" },
      ].map((item) => <div key={item.label} className="rounded-none border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{item.label}</p><p className="mt-1 font-heading text-xl font-bold text-slate-900">{item.value}</p></div>)}</div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search tickets..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-violet-500" /></div>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter support ticket status" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="">All statuses</option><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select>
        <select value={priority} onChange={(event) => { setPriority(event.target.value); setPage(1); }} aria-label="Filter support ticket priority" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="">All priorities</option><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select>
        <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} aria-label="Filter support ticket category" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="">All categories</option><option value="payment">Payment</option><option value="course">Course</option><option value="technical">Technical</option><option value="account">Account</option><option value="other">Other</option></select>
        <select value={assigned} onChange={(event) => { setAssigned(event.target.value); setAssignedUserId(""); setPage(1); }} aria-label="Filter support ticket assignment" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="">All assignments</option><option value="me">Assigned to me</option><option value="none">Unassigned</option></select>
        <input type="number" min="1" value={assignedUserId} onChange={(event) => { setAssignedUserId(event.target.value); setAssigned(""); setPage(1); }} aria-label="Filter by assignee user ID" placeholder="Assignee user ID" className="h-10 border border-slate-200 bg-white px-3 text-sm" />
      </div>
      <RequestNotice loading={ticketsResource.loading} error={ticketsResource.error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Ticket</th><th className="px-5 py-3 font-medium">Customer</th><th className="px-5 py-3 font-medium">Subject</th><th className="px-5 py-3 font-medium">Priority</th><th className="px-5 py-3 font-medium">Assignee</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Updated</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{tickets.map((ticket) => <tr key={ticket.id} className="cursor-pointer hover:bg-slate-50/50" onClick={() => { setSelectedId(ticket.id); setAssigneeId(ticket.assigned_to ? String(ticket.assigned_to.id) : ""); setActionError(""); setActionMessage(""); }}>
          <td className="px-5 py-4 font-medium text-slate-900">{ticket.number}</td><td className="px-5 py-4 text-slate-700">{ticket.customer?.name ?? "—"}</td><td className="px-5 py-4 text-slate-700">{ticket.subject}</td><td className={`px-5 py-4 font-medium ${priorityClass(ticket.priority)}`}>{ticket.priority}</td><td className="px-5 py-4 text-slate-600">{ticket.assigned_to?.name ?? "Unassigned"}</td><td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${badge(ticket.status)}`}>{ticket.status.replaceAll("_", " ")}</span></td><td className="px-5 py-4 text-slate-500">{new Date(ticket.updated_at).toLocaleDateString()}</td>
        </tr>)}
        {tickets.length === 0 && !ticketsResource.loading && !ticketsResource.error && <tr><td colSpan={7} className="px-5 py-8 text-center text-slate-500">No tickets match this filter.</td></tr>}
        </tbody>
      </table></div></div>
      {pageInfo && (pageInfo.previous || pageInfo.next) && <nav aria-label="Ticket pagination" className="flex items-center justify-between border border-slate-200 bg-white px-5 py-3"><button type="button" disabled={!pageInfo.previous || ticketsResource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} tickets · page {page}</span><button type="button" disabled={!pageInfo.next || ticketsResource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Next</button></nav>}

      {selectedId && <div role="dialog" aria-modal="true" aria-label="Support ticket thread" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><section className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-none bg-white p-5 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{detailResource.data?.number} · {detailResource.data?.subject ?? "Ticket"}</h2><p className="text-sm text-slate-500">{detailResource.data?.customer?.name} · {detailResource.data?.category}</p></div><button type="button" onClick={() => setSelectedId(null)} className="text-sm font-semibold text-violet-700 hover:underline">Close</button></div>
        <div className="mt-4"><RequestNotice loading={detailResource.loading} error={detailResource.error} /></div>
        {detailResource.data && <>
          <div className="mt-4 flex flex-wrap gap-3"><label className="text-xs font-medium text-slate-500">Status<select value={detailResource.data.status} disabled={busy} onChange={(event) => updateTicket({ status: event.target.value })} className="ml-2 h-9 rounded-none border border-slate-200 bg-white px-2 text-sm text-slate-700"><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label><label className="text-xs font-medium text-slate-500">Priority<select value={detailResource.data.priority} disabled={busy} onChange={(event) => updateTicket({ priority: event.target.value })} className="ml-2 h-9 rounded-none border border-slate-200 bg-white px-2 text-sm text-slate-700"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label></div>
          <form onSubmit={assignTicket} className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4"><label className="text-xs font-medium text-slate-600">Assignee user ID (leave blank to unassign)<input type="number" min="1" value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)} placeholder={detailResource.data.assigned_to?.id ? String(detailResource.data.assigned_to.id) : "Unassigned"} className="mt-1 h-9 w-56 border border-slate-200 px-3 text-sm" /></label><button type="submit" disabled={busy} className="h-9 bg-violet-600 px-4 text-sm font-semibold text-white disabled:opacity-50">Save assignment</button></form>
          <div className="mt-5 space-y-3">{detailResource.data.replies.map((item) => <article key={item.id} className={`border p-4 ${item.is_internal ? "border-amber-200 bg-amber-50/50" : "border-slate-100"}`}><p className="text-xs font-semibold text-slate-500">{item.author?.name ?? "Customer"} · {new Date(item.created_at).toLocaleString()}{item.is_internal ? " · Internal note" : ""}</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{item.body}</p></article>)}</div>
          <form onSubmit={sendReply} className="mt-5 border-t border-slate-100 pt-4"><label className="block text-sm font-medium text-slate-700">{internal ? "Internal note" : "Reply to customer"}<textarea required maxLength={5000} rows={4} value={reply} onChange={(event) => setReply(event.target.value)} className="mt-1 w-full rounded-none border border-slate-200 p-3 text-sm" /></label><label className="mt-2 flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} /> Internal note (not visible to customer)</label><button disabled={busy} className="mt-3 rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sending..." : internal ? "Add note" : "Send reply"}</button></form>
        </>}
      </section></div>}
    </div>
  );
}
