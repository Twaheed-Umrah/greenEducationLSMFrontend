"use client";

import { useState } from "react";
import { CalendarClock, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string; status: string };
type Announcement = { id: number; course: number | null; title: string; body: string; is_pinned: boolean; audience: string; publish_at: string | null; notified_at: string | null; status: string; author: string | null; created_at: string };
type Draft = { title: string; body: string; is_pinned: boolean; publish_at: string };
const emptyDraft: Draft = { title: "", body: "", is_pinned: false, publish_at: "" };

function localDateValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function TeacherAnnouncementsPage() {
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = listResults(coursesResource.data ?? []);
  const [courseId, setCourseId] = useState("");
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resource = useApiResource<Page<Announcement> | Announcement[]>(courseId ? `/teacher/courses/${courseId}/announcements/` : null, true, Boolean(courseId));
  const announcements = listResults(resource.data ?? []);

  function resetEditor() {
    setEditing(null);
    setDraft(emptyDraft);
    setError("");
  }

  function startEdit(item: Announcement) {
    setEditing(item);
    setDraft({ title: item.title, body: item.body, is_pinned: item.is_pinned, publish_at: localDateValue(item.publish_at) });
    setError("");
  }

  async function saveAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courseId) return;
    const publishAt = draft.publish_at ? new Date(draft.publish_at).toISOString() : null;
    const fullBody = { title: draft.title.trim(), body: draft.body.trim(), is_pinned: draft.is_pinned, publish_at: publishAt };
    let payload: Partial<typeof fullBody> = fullBody;
    if (editing) {
      payload = {};
      if (fullBody.title !== editing.title) payload.title = fullBody.title;
      if (fullBody.body !== editing.body) payload.body = fullBody.body;
      if (fullBody.is_pinned !== editing.is_pinned) payload.is_pinned = fullBody.is_pinned;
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
      if (editing) await request<Announcement>(`/teacher/announcements/${editing.id}/`, { method: "PATCH", body: payload });
      else await request<Announcement>(`/teacher/courses/${courseId}/announcements/`, { method: "POST", body: fullBody });
      setNotice(editing ? "Course announcement updated." : "Course announcement published or scheduled.");
      resetEditor();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save course announcement.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAnnouncement(item: Announcement) {
    if (!window.confirm(`Delete "${item.title}"? This removes the announcement from the course.`)) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await request<void>(`/teacher/announcements/${item.id}/`, { method: "DELETE" });
      if (editing?.id === item.id) resetEditor();
      setNotice("Course announcement deleted.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete course announcement.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Teaching</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course announcements</h1><p className="mt-1 text-slate-600">Notify enrolled learners now or schedule a course update.</p></div><button type="button" onClick={resetEditor} disabled={!courseId} className="inline-flex items-center gap-2 bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Plus className="h-4 w-4" />New announcement</button></header>
      <label className="block max-w-xl text-sm font-medium text-slate-700">Course<select value={courseId} onChange={(event) => { setCourseId(event.target.value); resetEditor(); setNotice(""); }} className="mt-1 h-11 w-full border border-slate-200 bg-white px-3"><option value="">Select a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title} ({course.status})</option>)}</select></label>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <RequestNotice loading={coursesResource.loading} error={coursesResource.error} />
      {courseId && <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <section className="space-y-3"><RequestNotice loading={resource.loading} error={resource.error} />{announcements.map((item) => <article key={item.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{item.title}</h2><p className="mt-1 text-xs capitalize text-slate-500">{item.status}{item.is_pinned ? " · pinned" : ""} · {item.audience}</p></div><div className="flex gap-2"><button type="button" disabled={busyId === item.id} onClick={() => startEdit(item)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">Edit</button><button type="button" disabled={busyId === item.id} onClick={() => void deleteAnnouncement(item)} aria-label={`Delete ${item.title}`} className="border border-rose-200 p-2 text-rose-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div></div><p className="whitespace-pre-wrap text-sm text-slate-700">{item.body}</p><p className="flex items-center gap-1 text-xs text-slate-500"><CalendarClock className="h-3.5 w-3.5" />{item.notified_at ? `Sent ${new Date(item.notified_at).toLocaleString()}` : item.publish_at ? `Scheduled ${new Date(item.publish_at).toLocaleString()}` : "Publishing now"}</p></article>)}{!resource.loading && !resource.error && announcements.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No announcements for this course yet.</p>}</section>
        <form onSubmit={saveAnnouncement} className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{editing ? "Edit course announcement" : "Create course announcement"}</h2><p className="mt-1 text-xs text-slate-500">{editing?.notified_at ? "Already-notified learners are not notified again; sent announcements cannot be rescheduled." : "Learners enrolled in the course are notified when published."}</p></div>{editing && <button type="button" onClick={resetEditor} aria-label="Close announcement editor" className="p-1 text-slate-500"><X className="h-4 w-4" /></button>}</div>
          <label className="block text-xs font-medium text-slate-700">Title<input required maxLength={200} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Message<textarea required maxLength={5000} rows={6} value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Schedule at (empty = publish now)<input type="datetime-local" value={draft.publish_at} onChange={(event) => setDraft((current) => ({ ...current, publish_at: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.is_pinned} onChange={(event) => setDraft((current) => ({ ...current, is_pinned: event.target.checked }))} />Pin announcement</label>
          <button type="submit" disabled={busy} className="w-full bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Publish / schedule"}</button>
        </form>
      </div>}
    </div>
  );
}
