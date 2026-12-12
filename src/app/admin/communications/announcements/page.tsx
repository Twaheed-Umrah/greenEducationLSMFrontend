"use client";

import { useState } from "react";
import { CalendarClock, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Announcement = {
  id: number;
  course: number | null;
  title: string;
  body: string;
  is_pinned: boolean;
  audience: "all" | "students" | "teachers";
  publish_at: string | null;
  notified_at: string | null;
  status: string;
  author: string | null;
  created_at: string;
};
type Draft = { title: string; body: string; is_pinned: boolean; audience: Announcement["audience"]; publish_at: string };

function localDateValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const emptyDraft: Draft = { title: "", body: "", is_pinned: false, audience: "all", publish_at: "" };

export default function AdminAnnouncementsPage() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resource = useApiResource<Page<Announcement> | Announcement[]>(`/admin/announcements/?page=${page}`);
  const announcements = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  function startCreate() {
    setEditing(null);
    setDraft(emptyDraft);
    setError("");
    setNotice("");
  }

  async function startEdit(item: Announcement) {
    setBusyId(item.id);
    setError("");
    try {
      const current = await request<Announcement>(`/admin/announcements/${item.id}/`);
      setEditing(current);
      setDraft({
        title: current.title,
        body: current.body,
        is_pinned: current.is_pinned,
        audience: current.audience,
        publish_at: localDateValue(current.publish_at),
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load announcement.");
    } finally {
      setBusyId(null);
    }
  }

  async function saveAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const publishAt = draft.publish_at ? new Date(draft.publish_at).toISOString() : null;
    const fullBody = {
      title: draft.title.trim(),
      body: draft.body.trim(),
      is_pinned: draft.is_pinned,
      audience: draft.audience,
      publish_at: publishAt,
    };
    let payload: Partial<typeof fullBody> = fullBody;
    if (editing) {
      payload = {};
      if (fullBody.title !== editing.title) payload.title = fullBody.title;
      if (fullBody.body !== editing.body) payload.body = fullBody.body;
      if (fullBody.is_pinned !== editing.is_pinned) payload.is_pinned = fullBody.is_pinned;
      if (fullBody.audience !== editing.audience) payload.audience = fullBody.audience;
      const oldPublishAt = editing.publish_at ? new Date(editing.publish_at).toISOString() : null;
      if (publishAt !== oldPublishAt) payload.publish_at = publishAt;
      if (!Object.keys(payload).length) {
        setNotice("No changes to save.");
        return;
      }
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (editing) await request<Announcement>(`/admin/announcements/${editing.id}/`, { method: "PATCH", body: payload });
      else await request<Announcement>("/admin/announcements/", { method: "POST", body: fullBody });
      setNotice(editing ? "Announcement updated." : "Announcement created.");
      startCreate();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save announcement.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAnnouncement(item: Announcement) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await request<void>(`/admin/announcements/${item.id}/`, { method: "DELETE" });
      if (editing?.id === item.id) startCreate();
      setNotice("Announcement deleted.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete announcement.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Communications</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Platform announcements</h1><p className="mt-1 text-slate-600">Post now or schedule an announcement for students, teachers, or everyone.</p></div><button type="button" onClick={startCreate} className="inline-flex items-center gap-2 bg-emerald-800 px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" />New announcement</button></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(360px,0.7fr)]">
        <section className="space-y-3"><RequestNotice loading={resource.loading} error={resource.error} />{announcements.map((item) => <article key={item.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{item.title}</h2><p className="mt-1 text-xs capitalize text-slate-500">{item.audience} · {item.status}{item.is_pinned ? " · pinned" : ""} · by {item.author ?? "system"}</p></div><div className="flex gap-2"><button type="button" disabled={busyId === item.id} onClick={() => void startEdit(item)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">Edit</button><button type="button" disabled={busyId === item.id} onClick={() => void deleteAnnouncement(item)} aria-label={`Delete ${item.title}`} className="border border-rose-200 p-2 text-rose-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div></div><p className="whitespace-pre-wrap text-sm text-slate-700">{item.body}</p><p className="flex items-center gap-1 text-xs text-slate-500"><CalendarClock className="h-3.5 w-3.5" />{item.notified_at ? `Sent ${new Date(item.notified_at).toLocaleString()}` : item.publish_at ? `Scheduled for ${new Date(item.publish_at).toLocaleString()}` : "Publishing now"}</p></article>)}{!resource.loading && !resource.error && announcements.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No platform announcements yet.</p>}
          {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageData.count} announcements · page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}</section>
        <form onSubmit={saveAnnouncement} className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{editing ? "Edit announcement" : "Create announcement"}</h2><p className="mt-1 text-xs text-slate-500">{editing?.notified_at ? "Sent announcements cannot be rescheduled." : "Publishing immediately notifies the selected audience."}</p></div>{editing && <button type="button" onClick={startCreate} aria-label="Close announcement editor" className="p-1 text-slate-500"><X className="h-4 w-4" /></button>}</div>
          <label className="block text-xs font-medium text-slate-700">Title<input required maxLength={200} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Message<textarea required maxLength={5000} rows={6} value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Audience<select value={draft.audience} onChange={(event) => setDraft((current) => ({ ...current, audience: event.target.value as Announcement["audience"] }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="all">Everyone</option><option value="students">Students</option><option value="teachers">Teachers</option></select></label>
          <label className="block text-xs font-medium text-slate-700">Schedule at (leave empty to publish now)<input type="datetime-local" value={draft.publish_at} onChange={(event) => setDraft((current) => ({ ...current, publish_at: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.is_pinned} onChange={(event) => setDraft((current) => ({ ...current, is_pinned: event.target.checked }))} />Pin announcement</label>
          <button type="submit" disabled={busy} className="w-full bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Publish / schedule"}</button>
        </form>
      </div>
    </div>
  );
}
