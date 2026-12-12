"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Enrollment = {
  id: number;
  user: { id: number; name: string; email: string };
  course: { id: number; slug: string; title: string };
  status: string;
  display_status: string;
  source: string;
  reason: string;
  progress_percent: string;
  expires_at: string | null;
  completed_at: string | null;
  created_at: string;
};
type EnrollmentDetail = Enrollment & {
  events: { id: number; action: string; reason: string; created_at: string }[];
};
type Course = { id: number; title: string; slug: string };

const badge = (status: string) => {
  if (status === "completed") return "bg-emerald-50 text-emerald-700";
  if (status === "active") return "bg-blue-50 text-blue-700";
  if (status === "expired" || status === "revoked") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
};

export default function AdminEnrollmentsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [student, setStudent] = useState("");
  const [courseId, setCourseId] = useState("");
  const [reason, setReason] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const query = new URLSearchParams();
  if (search.trim()) query.set("q", search.trim());
  if (status) query.set("status", status);
  const queryString = query.toString();
  const enrollmentResource = useApiResource<Page<Enrollment> | Enrollment[]>(
    `/admin/enrollments/${queryString ? `?${queryString}` : ""}`,
  );
  const courseResource = useApiResource<Page<Course> | Course[]>("/admin/courses/");
  const detailResource = useApiResource<EnrollmentDetail>(
    selectedId ? `/admin/enrollments/${selectedId}/` : "",
    true,
    Boolean(selectedId),
  );
  const enrollments = listResults(enrollmentResource.data ?? []);
  const courses = listResults(courseResource.data ?? []);

  async function createEnrollment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const created = await request<Enrollment>("/admin/enrollments/", {
        method: "POST",
        body: { user: student.trim(), course: courseId, reason: reason.trim() },
      });
      setActionMessage(`Enrollment #${created.id} created for ${created.user.name}.`);
      setFormOpen(false);
      setStudent("");
      setCourseId("");
      setReason("");
      await enrollmentResource.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to create the enrollment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Enrollments</h1>
          <p className="mt-1 text-slate-600">Manage learner access and track progress across courses.</p>
        </div>
        <button type="button" onClick={() => setFormOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">
          <Plus className="h-4 w-4" /> Manual Enroll
        </button>
      </div>

      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}

      {formOpen && (
        <form onSubmit={createEnrollment} className="grid gap-4 rounded-none border border-slate-200 bg-white p-5 md:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">Student email or user ID
            <input required value={student} onChange={(event) => setStudent(event.target.value)} className="mt-1 h-10 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-violet-500" />
          </label>
          <label className="text-sm font-medium text-slate-700">Course
            <select required value={courseId} onChange={(event) => setCourseId(event.target.value)} className="mt-1 h-10 w-full rounded-none border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500">
              <option value="">Select a course</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
            <RequestNotice loading={courseResource.loading} error={courseResource.error} />
          </label>
          <label className="text-sm font-medium text-slate-700">Reason (required)
            <input required maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 h-10 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-violet-500" />
          </label>
          <div className="flex justify-end gap-2 md:col-span-3">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
            <button disabled={busy} className="rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Creating..." : "Create enrollment"}</button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by student or course..." className="h-10 w-full max-w-md rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-violet-500" />
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter enrollment status" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700">
          <option value="">All statuses</option><option value="active">Active</option><option value="completed">Completed</option><option value="expired">Expired</option><option value="revoked">Revoked</option>
        </select>
      </div>

      <RequestNotice loading={enrollmentResource.loading} error={enrollmentResource.error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Student</th><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Enrolled</th><th className="px-5 py-3 font-medium">Progress</th><th className="px-5 py-3 font-medium">Access expires</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Details</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {enrollments.map((enrollment) => {
                const progress = Number(enrollment.progress_percent);
                return (
                  <tr key={enrollment.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-4"><p className="font-medium text-slate-900">{enrollment.user.name}</p><p className="text-xs text-slate-500">{enrollment.user.email}</p></td>
                    <td className="px-5 py-4 text-slate-600">{enrollment.course.title}</td>
                    <td className="px-5 py-4 text-slate-500">{new Date(enrollment.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-4"><div className="flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-violet-500" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} /></div><span className="text-xs text-slate-600">{progress}%</span></div></td>
                    <td className="px-5 py-4 text-slate-600">{enrollment.expires_at ? new Date(enrollment.expires_at).toLocaleDateString() : "Lifetime"}</td>
                    <td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${badge(enrollment.status)}`}>{enrollment.display_status}</span></td>
                    <td className="px-5 py-4 text-right"><button type="button" onClick={() => setSelectedId(enrollment.id)} className="rounded-none border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">View</button></td>
                  </tr>
                );
              })}
              {enrollments.length === 0 && !enrollmentResource.loading && !enrollmentResource.error &&
                <tr><td colSpan={7} className="px-5 py-8 text-center text-slate-500">No enrollments match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selectedId && (
        <div role="dialog" aria-modal="true" aria-label="Enrollment details" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <section className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-none bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-heading text-lg font-bold text-slate-900">Enrollment #{selectedId}</h2><p className="text-sm text-slate-500">{detailResource.data?.user.name} · {detailResource.data?.course.title}</p></div>
              <button type="button" onClick={() => setSelectedId(null)} className="text-sm font-semibold text-violet-700 hover:underline">Close</button>
            </div>
            <div className="mt-4"><RequestNotice loading={detailResource.loading} error={detailResource.error} /></div>
            {detailResource.data && (
              <>
                <p className="mt-3 text-sm text-slate-700">Status: {detailResource.data.display_status} · Source: {detailResource.data.source} · Progress: {detailResource.data.progress_percent}%</p>
                <p className="mt-1 text-sm text-slate-500">Reason: {detailResource.data.reason || "—"}</p>
                <h3 className="mt-5 font-semibold text-slate-900">Access history</h3>
                <ul className="mt-2 space-y-2 text-sm text-slate-600">
                  {detailResource.data.events.map((event) => <li key={event.id} className="border-l-2 border-violet-200 pl-3">{event.action} · {new Date(event.created_at).toLocaleString()}{event.reason ? ` · ${event.reason}` : ""}</li>)}
                  {detailResource.data.events.length === 0 && <li>No history recorded.</li>}
                </ul>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
