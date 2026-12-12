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
type BulkResult = { row: number; email: string; course: string; result: string; message?: string; code?: string };
type BulkSummary = { dry_run: boolean; total: number; enrolled: number; already_enrolled: number; error: number; results: BulkResult[] };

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
  const [page, setPage] = useState(1);
  const [extendDays, setExtendDays] = useState("30");
  const [transferTo, setTransferTo] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [bulkResult, setBulkResult] = useState<BulkSummary | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const query = new URLSearchParams();
  if (search.trim()) query.set("q", search.trim());
  if (status) query.set("status", status);
  query.set("page", String(page));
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
  const pageInfo = enrollmentResource.data && !Array.isArray(enrollmentResource.data) ? enrollmentResource.data : null;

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

  async function runSelectedAction(path: string, body: Record<string, string>, success: string) {
    if (!selectedId) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(path, { method: "POST", body });
      setActionMessage(success);
      setActionReason("");
      setTransferTo("");
      await Promise.all([detailResource.reload(), enrollmentResource.reload()]);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to update this enrollment.");
    } finally {
      setBusy(false);
    }
  }

  async function bulkEnroll(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setActionError("");
    setActionMessage("");
    setBulkResult(null);
    try {
      const result = await request<BulkSummary>("/admin/enrollments/bulk/", { method: "POST", body: form });
      setBulkResult(result);
      setActionMessage(result.dry_run ? "CSV validation completed; no enrollments were created." : "Bulk enrollment processing completed.");
      if (!result.dry_run) await enrollmentResource.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to process the CSV file.");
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
      <form onSubmit={bulkEnroll} className="grid gap-3 border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><h2 className="font-heading text-lg font-bold text-slate-900">Bulk enrollment from CSV</h2><p className="mt-1 text-xs text-slate-500">CSV columns: email, course, and optional expires_at. Run a dry validation before creating enrollments.</p></div>
        <label className="text-sm font-medium text-slate-700">CSV file<input required name="file" type="file" accept=".csv,text/csv" className="mt-1 block w-full text-sm" /></label>
        <label className="text-sm font-medium text-slate-700">Reason<input name="reason" maxLength={300} defaultValue="Bulk enrollment" className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input name="dry_run" type="checkbox" value="true" defaultChecked />Validate only (dry run)</label>
        <div className="flex justify-end"><button type="submit" disabled={busy} className="bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Processing..." : "Process CSV"}</button></div>
        {bulkResult && <div className="space-y-2 sm:col-span-2"><p className="text-sm font-semibold text-slate-800">{bulkResult.total} rows · {bulkResult.enrolled} enrollable/created · {bulkResult.already_enrolled} already enrolled · {bulkResult.error} errors</p><div className="max-h-64 overflow-auto border border-slate-100"><table className="min-w-full text-left text-xs"><thead className="sticky top-0 bg-slate-50"><tr><th className="p-2">Row</th><th className="p-2">Email</th><th className="p-2">Course</th><th className="p-2">Result</th><th className="p-2">Details</th></tr></thead><tbody className="divide-y divide-slate-100">{bulkResult.results.map((item) => <tr key={`${item.row}-${item.email}`}><td className="p-2">{item.row}</td><td className="p-2">{item.email}</td><td className="p-2">{item.course}</td><td className="p-2">{item.result}</td><td className="p-2">{item.message ?? ""}</td></tr>)}</tbody></table></div></div>}
      </form>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by student or course..." className="h-10 w-full max-w-md rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-violet-500" />
        </div>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter enrollment status" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700">
          <option value="">All statuses</option><option value="active">Active</option><option value="completed">Completed</option><option value="expired">Expired</option><option value="revoked">Revoked</option>
        </select>
      </div>
      {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || enrollmentResource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} enrollments · page {page}</span><button type="button" disabled={!pageInfo.next || enrollmentResource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}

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
                <section className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <h3 className="font-semibold text-slate-900">Access actions</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-medium text-slate-700">Extend access (days)<input type="number" min="1" max="3650" value={extendDays} onChange={(event) => setExtendDays(event.target.value)} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label>
                    <button type="button" disabled={busy || !/^\d+$/.test(extendDays) || Number(extendDays) < 1 || Number(extendDays) > 3650} onClick={() => void runSelectedAction(`/admin/enrollments/${selectedId}/extend/`, { days: extendDays, reason: actionReason.trim() }, "Enrollment access extended.")} className="self-end border border-violet-700 px-3 py-2 text-xs font-semibold text-violet-800 disabled:opacity-40">Extend</button>
                    <label className="text-xs font-medium text-slate-700 sm:col-span-2">Action reason<input maxLength={300} value={actionReason} onChange={(event) => setActionReason(event.target.value)} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label>
                    <label className="text-xs font-medium text-slate-700">Transfer to user email or ID<input value={transferTo} onChange={(event) => setTransferTo(event.target.value)} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label>
                    <button type="button" disabled={busy || !transferTo.trim() || !actionReason.trim()} onClick={() => void runSelectedAction(`/admin/enrollments/${selectedId}/transfer/`, { to_user: transferTo.trim(), reason: actionReason.trim() }, "Enrollment transferred.")} className="self-end border border-blue-700 px-3 py-2 text-xs font-semibold text-blue-800 disabled:opacity-40">Transfer</button>
                    <button type="button" disabled={busy || !actionReason.trim() || ["revoked", "expired"].includes(detailResource.data.status)} onClick={() => { if (window.confirm("Revoke this learner's course access?")) void runSelectedAction(`/admin/enrollments/${selectedId}/revoke/`, { reason: actionReason.trim() }, "Enrollment revoked."); }} className="border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-40">Revoke access</button>
                  </div>
                </section>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
