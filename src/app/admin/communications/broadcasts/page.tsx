"use client";

import { useState } from "react";
import { CalendarClock, Megaphone, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Broadcast = {
  id: number;
  title: string;
  body: string;
  channels: string[];
  audience: { role?: "student" | "teacher" | "all"; course?: number };
  status: string;
  scheduled_at: string | null;
  sent_at: string | null;
  recipient_count: number;
  created_at: string;
};
type Draft = { title: string; body: string; channels: string[]; role: "student" | "teacher" | "all"; course: string; scheduled_at: string };
const channelOptions = ["in_app", "email", "sms", "whatsapp", "push"];
const initialDraft: Draft = { title: "", body: "", channels: ["in_app"], role: "all", course: "", scheduled_at: "" };

function localDateValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function AdminBroadcastsPage() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Broadcast | null>(null);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recipientCount, setRecipientCount] = useState<number | null>(null);
  const resource = useApiResource<Page<Broadcast> | Broadcast[]>(`/admin/broadcasts/?page=${page}`);
  const broadcasts = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  function audienceFromDraft() {
    return { role: draft.role, ...(draft.course.trim() ? { course: Number(draft.course) } : {}) };
  }

  function resetEditor() {
    setEditing(null);
    setDraft(initialDraft);
    setRecipientCount(null);
    setError("");
  }

  async function editBroadcast(item: Broadcast) {
    setBusyId(item.id);
    setError("");
    try {
      const current = await request<Broadcast>(`/admin/broadcasts/${item.id}/`);
      setEditing(current);
      setDraft({
        title: current.title,
        body: current.body,
        channels: current.channels,
        role: current.audience.role ?? "all",
        course: current.audience.course ? String(current.audience.course) : "",
        scheduled_at: localDateValue(current.scheduled_at),
      });
      setRecipientCount(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load broadcast.");
    } finally {
      setBusyId(null);
    }
  }

  async function previewAudience() {
    setBusy(true);
    setError("");
    setRecipientCount(null);
    try {
      const result = await request<{ recipients: number }>("/admin/broadcasts/preview/", { method: "POST", body: { audience: audienceFromDraft() } });
      setRecipientCount(result.recipients);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to preview this audience.");
    } finally {
      setBusy(false);
    }
  }

  async function saveBroadcast(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.channels.length) {
      setError("Choose at least one delivery channel.");
      return;
    }
    const body = {
      title: draft.title.trim(),
      body: draft.body.trim(),
      channels: draft.channels,
      audience: audienceFromDraft(),
      scheduled_at: draft.scheduled_at ? new Date(draft.scheduled_at).toISOString() : null,
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (editing) await request<Broadcast>(`/admin/broadcasts/${editing.id}/`, { method: "PATCH", body });
      else await request<Broadcast>("/admin/broadcasts/", { method: "POST", body });
      setNotice(editing ? "Broadcast updated." : "Broadcast draft/schedule created.");
      resetEditor();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save broadcast.");
    } finally {
      setBusy(false);
    }
  }

  async function sendBroadcast(item: Broadcast) {
    if (!window.confirm(`Send "${item.title}" to ${item.recipient_count || "the selected"} recipient(s) over ${item.channels.join(", ")}? This queues external delivery and cannot be undone.`)) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await request<Broadcast>(`/admin/broadcasts/${item.id}/send/`, { method: "POST" });
      setNotice("Broadcast send job queued. Check its status and recipient count after processing.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send broadcast.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteBroadcast(item: Broadcast) {
    if (!window.confirm(`Delete broadcast "${item.title}"? Sent or sending broadcasts cannot be deleted.`)) return;
    setBusyId(item.id);
    setError("");
    try {
      await request<void>(`/admin/broadcasts/${item.id}/`, { method: "DELETE" });
      if (editing?.id === item.id) resetEditor();
      setNotice("Broadcast deleted.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete broadcast.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Communications</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Broadcasts</h1><p className="mt-1 text-slate-600">Preview the audience before drafting, scheduling, or queuing a delivery.</p></div><button type="button" onClick={resetEditor} className="inline-flex items-center gap-2 bg-emerald-800 px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" />New broadcast</button></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(380px,0.85fr)]">
        <section className="space-y-3"><RequestNotice loading={resource.loading} error={resource.error} />{broadcasts.map((item) => <article key={item.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{item.title}</h2><p className="mt-1 text-xs capitalize text-slate-500">{item.status} · {item.recipient_count} recipients · {item.channels.join(", ")}</p></div><span className="text-xs text-slate-500">#{item.id}</span></div><p className="whitespace-pre-wrap text-sm text-slate-700">{item.body}</p><p className="flex items-center gap-1 text-xs text-slate-500"><CalendarClock className="h-3.5 w-3.5" />{item.sent_at ? `Sent ${new Date(item.sent_at).toLocaleString()}` : item.scheduled_at ? `Scheduled ${new Date(item.scheduled_at).toLocaleString()}` : "Not scheduled"}</p><div className="flex flex-wrap gap-2"><button type="button" disabled={busyId === item.id || ["sent", "sending"].includes(item.status)} onClick={() => void editBroadcast(item)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Edit</button><button type="button" disabled={busyId === item.id || ["sent", "sending"].includes(item.status)} onClick={() => void sendBroadcast(item)} className="inline-flex items-center gap-1 bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"><Megaphone className="h-3.5 w-3.5" />Send now</button><button type="button" disabled={busyId === item.id || ["sent", "sending"].includes(item.status)} onClick={() => void deleteBroadcast(item)} aria-label={`Delete broadcast ${item.id}`} className="border border-rose-200 p-2 text-rose-700 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" /></button></div></article>)}{!resource.loading && !resource.error && broadcasts.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No broadcasts created yet.</p>}
          {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageData.count} broadcasts · page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}</section>
        <form onSubmit={saveBroadcast} className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{editing ? `Edit broadcast #${editing.id}` : "Draft / schedule broadcast"}</h2><p className="mt-1 text-xs text-slate-500">Delivery provider availability depends on environment configuration.</p></div>{editing && <button type="button" onClick={resetEditor} aria-label="Close broadcast editor" className="p-1 text-slate-500"><X className="h-4 w-4" /></button>}</div>
          <label className="block text-xs font-medium text-slate-700">Title<input required maxLength={200} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Message<textarea required rows={5} value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <fieldset className="space-y-2"><legend className="text-xs font-medium text-slate-700">Delivery channels (choose one or more)</legend><div className="flex flex-wrap gap-3">{channelOptions.map((channel) => <label key={channel} className="flex items-center gap-1 text-xs capitalize text-slate-700"><input type="checkbox" checked={draft.channels.includes(channel)} onChange={(event) => setDraft((current) => ({ ...current, channels: event.target.checked ? [...current.channels, channel] : current.channels.filter((value) => value !== channel) }))} />{channel.replaceAll("_", " ")}</label>)}</div></fieldset>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Role<select value={draft.role} onChange={(event) => setDraft((current) => ({ ...current, role: event.target.value as Draft["role"] }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="all">All roles</option><option value="student">Students</option><option value="teacher">Teachers</option></select></label><label className="text-xs font-medium text-slate-700">Optional course ID<input type="number" min="1" value={draft.course} onChange={(event) => setDraft((current) => ({ ...current, course: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <div className="flex flex-wrap items-end gap-3"><label className="min-w-[220px] flex-1 text-xs font-medium text-slate-700">Schedule at (empty = draft)<input type="datetime-local" value={draft.scheduled_at} onChange={(event) => setDraft((current) => ({ ...current, scheduled_at: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><button type="button" disabled={busy} onClick={() => void previewAudience()} className="h-10 border border-emerald-700 px-3 text-sm font-semibold text-emerald-800 disabled:opacity-50">Preview audience</button></div>
          {recipientCount !== null && <p role="status" className="border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">Estimated recipients: {recipientCount}</p>}
          <button type="submit" disabled={busy || (editing !== null && ["sent", "sending"].includes(editing.status))} className="w-full bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create draft / schedule"}</button>
        </form>
      </div>
    </div>
  );
}
