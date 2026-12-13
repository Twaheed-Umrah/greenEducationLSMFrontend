"use client";

import { useState } from "react";
import { Download, Mail, Search, X } from "lucide-react";
import { downloadFile, listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string; status: string };
type Student = {
  id: number;
  user: { id: number; name: string; email: string };
  status: string;
  progress_percent: string;
  quiz_score: string | null;
  quizzes: { attempted: number; total: number };
  assignments: { submitted: number; graded: number; total: number };
  last_active: string | null;
  enrolled_at: string;
};
type StudentDetail = {
  id: number;
  user: { name: string; email: string };
  status: string;
  progress_percent: string;
  quiz_score: string | null;
  lessons: { id: number; title: string; completed: boolean }[];
  quiz_attempts: { quiz: string; percent: string | null; passed: boolean | null }[];
  submissions: { assignment: string; status: string; marks: string | null }[];
};

const dateText = (date: string | null) => date ? new Date(date).toLocaleDateString() : "Never";

export default function TeacherStudentsPage() {
  const courseResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = listResults(courseResource.data ?? []);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [messageOpen, setMessageOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [nudgeMessage, setNudgeMessage] = useState("");
  const [removeReason, setRemoveReason] = useState("");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const course = courses.find((item) => String(item.id) === selectedCourseId) ?? courses[0];
  const query = new URLSearchParams();
  if (search.trim()) query.set("q", search.trim());
  if (status) query.set("status", status);
  const queryString = query.toString();
  const studentsResource = useApiResource<Page<Student> | Student[]>(
    course ? `/teacher/courses/${course.id}/students/${queryString ? `?${queryString}` : ""}` : "",
    true,
    Boolean(course),
  );
  const detailResource = useApiResource<StudentDetail>(
    course && selectedEnrollmentId ? `/teacher/courses/${course.id}/students/${selectedEnrollmentId}/` : "",
    true,
    Boolean(course && selectedEnrollmentId),
  );
  const detail = detailResource.data?.id === selectedEnrollmentId ? detailResource.data : null;
  const students = listResults(studentsResource.data ?? []);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!course) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const result = await request<{ recipients: number; sent: number; skipped_duplicates: number }>(
        `/teacher/courses/${course.id}/students/remind/`,
        { method: "POST", body: { all: true, message } },
      );
      setActionMessage(`Message sent to ${result.sent} of ${result.recipients} learners.`);
      setMessage("");
      setMessageOpen(false);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to send the message.");
    } finally {
      setBusy(false);
    }
  }

  async function exportStudents() {
    if (!course) return;
    setBusy(true);
    setActionError("");
    try {
      await downloadFile(`/teacher/courses/${course.id}/students/export/?fmt=csv`, `students-${course.id}.csv`);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to export students.");
    } finally {
      setBusy(false);
    }
  }

  async function nudgeStudent() {
    if (!course || !selectedEnrollmentId || !detail || detail.status !== "active") return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/teacher/courses/${course.id}/students/${selectedEnrollmentId}/nudge/`, {
        method: "POST",
        body: { message: nudgeMessage.trim() },
      });
      setActionMessage("Study reminder sent.");
      setNudgeMessage("");
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to send a reminder.");
    } finally {
      setBusy(false);
    }
  }

  async function removeStudent() {
    if (!course || !selectedEnrollmentId || !detail || detail.status !== "active" || !removeReason.trim()) {
      setActionError("Provide a reason before removing this learner.");
      return;
    }
    if (!window.confirm("Remove this learner from the course? This revokes their course access.")) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/teacher/courses/${course.id}/students/${selectedEnrollmentId}/remove/`, {
        method: "POST",
        body: { reason: removeReason.trim() },
      });
      setActionMessage("Learner removed and course access revoked.");
      setRemoveReason("");
      setSelectedEnrollmentId(null);
      await studentsResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to remove this learner.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Students</h1>
          <p className="mt-1 text-slate-600">View enrolled learners, monitor progress, and communicate with them.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={!course || busy} onClick={() => setMessageOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Mail className="h-4 w-4" /> Message All
          </button>
          <button type="button" disabled={!course || busy} onClick={exportStudents} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      <RequestNotice loading={courseResource.loading} error={courseResource.error} />
      {courses.length > 0 && (
        <label className="block max-w-md text-sm font-medium text-slate-700">
          Course
          <select value={course?.id ?? ""} onChange={(event) => { setSelectedCourseId(event.target.value); setSelectedEnrollmentId(null); setRemoveReason(""); }} className="mt-1 h-10 w-full rounded-none border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500">
            {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
      )}
      {!courseResource.loading && !courseResource.error && courses.length === 0 &&
        <p className="text-sm text-slate-500">No courses are available for this teacher account.</p>}

      {messageOpen && (
        <form onSubmit={sendMessage} className="rounded-none border border-slate-200 bg-white p-4">
          <label className="block text-sm font-medium text-slate-700">
            Message active learners in {course?.title}
            <textarea required maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} rows={3} className="mt-2 w-full rounded-none border border-slate-200 p-3 text-sm outline-none focus:border-blue-500" />
          </label>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => setMessageOpen(false)} className="rounded-none border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Cancel</button>
            <button disabled={busy} className="rounded-none bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sending..." : "Send message"}</button>
          </div>
        </form>
      )}
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-blue-500" />
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by enrollment status" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700">
          <option value="">All statuses</option><option value="active">Active</option><option value="completed">Completed</option><option value="expired">Expired</option>
        </select>
      </div>

      <RequestNotice loading={studentsResource.loading} error={studentsResource.error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Student</th><th className="px-5 py-3 font-medium">Progress</th><th className="px-5 py-3 font-medium">Quiz Avg</th><th className="px-5 py-3 font-medium">Last Active</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => {
                const progress = Number(student.progress_percent);
                return (
                  <tr key={student.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-4"><p className="font-medium text-slate-900">{student.user.name}</p><p className="text-xs text-slate-500">{student.user.email}</p></td>
                    <td className="px-5 py-4"><div className="flex items-center gap-2"><div className="h-1.5 w-24 overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-blue-600" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} /></div><span className="text-xs text-slate-600">{progress}%</span></div></td>
                    <td className="px-5 py-4 text-slate-700">{student.quiz_score ? `${student.quiz_score}%` : "—"}</td>
                    <td className="px-5 py-4 text-slate-500">{dateText(student.last_active)}</td>
                    <td className="px-5 py-4 text-slate-600">{student.status}</td>
                    <td className="px-5 py-4 text-right"><button type="button" onClick={() => { setRemoveReason(""); setSelectedEnrollmentId(student.id); }} className="rounded-none border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">View</button></td>
                  </tr>
                );
              })}
              {students.length === 0 && !studentsResource.loading && !studentsResource.error &&
                <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No learners match this course and filter.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selectedEnrollmentId && (
        <div role="dialog" aria-modal="true" aria-label="Student progress details" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-none bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-heading text-lg font-bold text-slate-900">{detail?.user.name ?? "Student progress"}</h2><p className="text-sm text-slate-500">{detail?.user.email}</p></div>
              <button type="button" onClick={() => { setSelectedEnrollmentId(null); setRemoveReason(""); }} aria-label="Close student details" className="rounded-none p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4"><RequestNotice loading={detailResource.loading} error={detailResource.error} /></div>
            {detail && (
              <div className="mt-4 space-y-5">
                <p className="text-sm text-slate-700">Status: {detail.status} · Progress: {detail.progress_percent}% · Quiz average: {detail.quiz_score ? `${detail.quiz_score}%` : "—"}</p>
                <div><h3 className="font-semibold text-slate-900">Lessons</h3><ul className="mt-2 space-y-1 text-sm text-slate-600">{detail.lessons.map((lesson) => <li key={lesson.id}>{lesson.completed ? "Completed" : "Not completed"} · {lesson.title}</li>)}</ul></div>
                <div><h3 className="font-semibold text-slate-900">Quiz attempts</h3><ul className="mt-2 space-y-1 text-sm text-slate-600">{detail.quiz_attempts.map((attempt, index) => <li key={`${attempt.quiz}-${index}`}>{attempt.quiz} · {attempt.percent ? `${attempt.percent}%` : "Ungraded"} · {attempt.passed ? "Passed" : "Not passed"}</li>)}</ul></div>
                <div><h3 className="font-semibold text-slate-900">Assignment submissions</h3><ul className="mt-2 space-y-1 text-sm text-slate-600">{detail.submissions.map((submission, index) => <li key={`${submission.assignment}-${index}`}>{submission.assignment} · {submission.status} · {submission.marks ?? "Not graded"}</li>)}</ul></div>
                {detail.status === "active" && <section className="space-y-3 border-t border-slate-100 pt-4"><div><h3 className="font-semibold text-slate-900">Send study nudge</h3><p className="mt-1 text-xs text-slate-500">Reminders are limited to one per learner per day. Leave the message blank to send the default reminder.</p></div><textarea maxLength={1000} value={nudgeMessage} onChange={(event) => setNudgeMessage(event.target.value)} rows={2} placeholder="Optional message" className="w-full border border-slate-200 p-3 text-sm" /><button type="button" disabled={busy} onClick={() => void nudgeStudent()} className="bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sending..." : "Send reminder"}</button></section>}
                {detail.status === "active" && <section className="space-y-3 border-t border-rose-100 pt-4"><div><h3 className="font-semibold text-rose-800">Remove learner</h3><p className="mt-1 text-xs text-slate-500">This revokes the learner&apos;s course enrollment. A reason is required and will be recorded.</p></div><label className="block text-sm text-slate-700">Reason<textarea required maxLength={300} value={removeReason} onChange={(event) => setRemoveReason(event.target.value)} rows={2} className="mt-1 w-full border border-slate-200 p-3" /></label><button type="button" disabled={busy || !removeReason.trim()} onClick={() => void removeStudent()} className="border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">{busy ? "Removing..." : "Remove from course"}</button></section>}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
