"use client";

import { useMemo, useState } from "react";
import { Video, Plus, XCircle, ExternalLink } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string };
type LiveClassRow = {
  id: number;
  title: string;
  description: string;
  start_at: string;
  duration_minutes: number;
  provider: string;
  is_cancelled: boolean;
  join_url?: string;
};

export default function TeacherLiveClassesPage() {
  const coursesRes = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = useMemo(() => listResults(coursesRes.data ?? []), [coursesRes.data]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const courseId = selectedCourseId ?? courses[0]?.id ?? null;

  const classesRes = useApiResource<Page<LiveClassRow> | LiveClassRow[]>(
    courseId ? `/teacher/courses/${courseId}/live-classes/` : null,
  );
  const classes = listResults(classesRes.data ?? []);

  const [form, setForm] = useState({ title: "", start_at: "", duration_minutes: "60", provider: "zoom", join_url: "" });
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function scheduleClass(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !form.title.trim() || !form.start_at) return;
    setNotice("");
    setBusy(true);
    try {
      await request(`/teacher/courses/${courseId}/live-classes/`, {
        method: "POST",
        body: {
          title: form.title.trim(),
          start_at: new Date(form.start_at).toISOString(),
          duration_minutes: Number(form.duration_minutes) || 60,
          provider: form.provider,
          join_url: form.join_url.trim(),
        },
      });
      setForm({ title: "", start_at: "", duration_minutes: "60", provider: "zoom", join_url: "" });
      setNotice("Live class scheduled.");
      await classesRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to schedule live class.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelClass(id: number) {
    setNotice("");
    await request(`/teacher/live-classes/${id}/`, { method: "DELETE" });
    setNotice("Live class cancelled.");
    await classesRes.reload();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Live Classes</h1>
          <p className="mt-1 text-slate-600">Schedule live sessions and manage class links for your courses.</p>
        </div>
        <select value={courseId ?? ""} onChange={(e) => setSelectedCourseId(Number(e.target.value))} className="h-10 border border-slate-200 bg-white px-3 text-sm">
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </div>

      {notice && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}
      <RequestNotice loading={coursesRes.loading || classesRes.loading} error={coursesRes.error ?? classesRes.error} />

      <form onSubmit={scheduleClass} className="grid gap-3 border border-slate-200 bg-white p-5 sm:grid-cols-5">
        <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="Session title" required className="h-10 border border-slate-200 px-3 text-sm sm:col-span-2" />
        <input type="datetime-local" value={form.start_at} onChange={(e) => setForm((p) => ({ ...p, start_at: e.target.value }))} required className="h-10 border border-slate-200 px-3 text-sm" />
        <select value={form.provider} onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))} className="h-10 border border-slate-200 px-2 text-sm">
          <option value="zoom">Zoom</option>
          <option value="google_meet">Google Meet</option>
          <option value="jitsi">Jitsi</option>
        </select>
        <input type="number" min="10" value={form.duration_minutes} onChange={(e) => setForm((p) => ({ ...p, duration_minutes: e.target.value }))} placeholder="Minutes" className="h-10 border border-slate-200 px-3 text-sm" />
        <input value={form.join_url} onChange={(e) => setForm((p) => ({ ...p, join_url: e.target.value }))} placeholder="https:// meeting link" required className="h-10 border border-slate-200 px-3 text-sm sm:col-span-4" />
        <button type="submit" disabled={busy || !courseId} className="inline-flex h-10 items-center justify-center gap-1.5 bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          <Plus className="h-4 w-4" /> Schedule
        </button>
      </form>

      <div className="divide-y divide-slate-100 border border-slate-200 bg-white">
        {classes.map((lc) => (
          <div key={lc.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
            <div className="flex items-start gap-3">
              <Video className="mt-0.5 h-5 w-5 text-blue-600" />
              <div>
                <p className="font-semibold text-slate-900">{lc.title}</p>
                <p className="text-xs text-slate-500">
                  {new Date(lc.start_at).toLocaleString()} · {lc.duration_minutes} min · {lc.provider} {lc.is_cancelled ? "· Cancelled" : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {lc.join_url && (
                <a href={lc.join_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border border-slate-200 px-3 py-1.5 font-medium text-blue-700 hover:bg-slate-50">
                  Open Link <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {!lc.is_cancelled && (
                <button type="button" onClick={() => void cancelClass(lc.id)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-50">
                  <XCircle className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>
          </div>
        ))}
        {!classesRes.loading && classes.length === 0 && (
          <p className="p-6 text-sm text-slate-500">No live classes scheduled for this course.</p>
        )}
      </div>
    </div>
  );
}
