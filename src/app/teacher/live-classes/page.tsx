"use client";

import { useMemo, useState } from "react";
import { Video, Plus, XCircle, ExternalLink, ClipboardCheck, Film } from "lucide-react";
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
  recording_url?: string;
};
type Student = { id: number; user: { id: number; name: string; email: string }; status: string };
type Attendance = { id: number; user: { id: number; name: string }; status: "present" | "late" | "absent"; joined_at: string | null };
type AttendanceReport = { enrolled: number; present: number; attendance_rate: number; results: Attendance[] };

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
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [attendanceUser, setAttendanceUser] = useState("");
  const [attendanceStatus, setAttendanceStatus] = useState<Attendance["status"]>("present");
  const studentsRes = useApiResource<Page<Student> | Student[]>(
    selectedClassId && courseId ? `/teacher/courses/${courseId}/students/` : null,
    true,
    Boolean(selectedClassId && courseId),
  );
  const attendanceRes = useApiResource<AttendanceReport>(
    selectedClassId ? `/teacher/live-classes/${selectedClassId}/attendance/` : null,
    true,
    Boolean(selectedClassId),
  );
  const students = listResults(studentsRes.data ?? []);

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
    setBusy(true);
    try {
      await request(`/teacher/live-classes/${id}/`, { method: "DELETE" });
      setNotice("Live class cancelled.");
      await classesRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to cancel live class.");
    } finally {
      setBusy(false);
    }
  }

  async function saveRecording(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedClassId) return;
    setBusy(true);
    setNotice("");
    try {
      await request(`/teacher/live-classes/${selectedClassId}/recording/`, { method: "PUT", body: { recording_url: recordingUrl.trim() } });
      setNotice("Recording link saved.");
      await classesRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save recording link.");
    } finally {
      setBusy(false);
    }
  }

  async function markAttendance(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedClassId || !attendanceUser) return;
    setBusy(true);
    setNotice("");
    try {
      await request(`/teacher/live-classes/${selectedClassId}/attendance/`, {
        method: "POST",
        body: { user: Number(attendanceUser), status: attendanceStatus },
      });
      setNotice("Attendance saved.");
      await attendanceRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save attendance.");
    } finally {
      setBusy(false);
    }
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
                <>
                <button type="button" onClick={() => { setSelectedClassId(lc.id); setAttendanceUser(""); }} className="inline-flex items-center gap-1 border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
                  <ClipboardCheck className="h-3.5 w-3.5" /> Attendance
                </button>
                <button type="button" onClick={() => { setSelectedClassId(lc.id); setRecordingUrl(lc.recording_url ?? ""); }} className="inline-flex items-center gap-1 border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
                  <Film className="h-3.5 w-3.5" /> Recording
                </button>
                <button type="button" disabled={busy} onClick={() => void cancelClass(lc.id)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50">
                  <XCircle className="h-3.5 w-3.5" /> Cancel
                </button>
                </>
              )}
            </div>
          </div>
        ))}
        {!classesRes.loading && classes.length === 0 && (
          <p className="p-6 text-sm text-slate-500">No live classes scheduled for this course.</p>
        )}
      </div>
      {selectedClassId && <div role="dialog" aria-modal="true" aria-label="Manage live class attendance and recording" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><section className="max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-heading text-xl font-bold text-slate-900">Class attendance &amp; recording</h2><button type="button" onClick={() => setSelectedClassId(null)} className="border border-slate-300 px-3 py-1.5 text-sm">Close</button></div><RequestNotice loading={studentsRes.loading || attendanceRes.loading} error={studentsRes.error ?? attendanceRes.error} /><div className="border border-slate-100 p-4"><h3 className="font-semibold text-slate-900">Attendance summary</h3>{attendanceRes.data && <p className="mt-1 text-sm text-slate-600">{attendanceRes.data.present} present/late of {attendanceRes.data.enrolled} enrolled · {attendanceRes.data.attendance_rate}%</p>}<ul className="mt-3 space-y-2 text-sm">{(attendanceRes.data?.results ?? []).map((row) => <li key={row.id} className="flex justify-between border-t border-slate-100 pt-2"><span>{row.user.name}</span><span className="capitalize">{row.status}</span></li>)}</ul>{attendanceRes.data?.results.length === 0 && <p className="mt-2 text-xs text-slate-500">No attendance has been marked yet.</p>}</div><form onSubmit={markAttendance} className="grid gap-3 border border-slate-100 p-4 sm:grid-cols-[1fr_auto_auto]"><label className="text-xs font-medium text-slate-700">Learner<select required value={attendanceUser} onChange={(event) => setAttendanceUser(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-2 text-sm"><option value="">Select learner</option>{students.map((student) => <option key={student.id} value={student.user.id}>{student.user.name} · {student.user.email}</option>)}</select></label><label className="text-xs font-medium text-slate-700">Attendance<select value={attendanceStatus} onChange={(event) => setAttendanceStatus(event.target.value as Attendance["status"])} className="mt-1 h-10 border border-slate-200 bg-white px-2 text-sm"><option value="present">Present</option><option value="late">Late</option><option value="absent">Absent</option></select></label><button type="submit" disabled={busy || !attendanceUser} className="self-end bg-blue-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Save attendance</button></form><form onSubmit={saveRecording} className="grid gap-3 border border-slate-100 p-4 sm:grid-cols-[1fr_auto]"><label className="text-xs font-medium text-slate-700">Recording URL (HTTPS)<input type="url" pattern="https://.*" maxLength={500} value={recordingUrl} onChange={(event) => setRecordingUrl(event.target.value)} placeholder="https://..." className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><button type="submit" disabled={busy} className="self-end border border-blue-700 px-3 py-2 text-xs font-semibold text-blue-800 disabled:opacity-50">Save recording</button></form></section></div>}
    </div>
  );
}
